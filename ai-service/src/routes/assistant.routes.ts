import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { gatewayAuthMiddleware } from "../middleware/gatewayAuth.js";
import { formatTextForSpeech, runSyncChat } from "../services/chat.service.js";
import { generateSpeechForTenant, getAudioForTenant } from "../services/speech.service.js";
import { formatSseEvent, runStreamChat } from "../services/stream.service.js";
import { processVoiceInput } from "../services/voice.service.js";
import { ApiError } from "../utils/ApiError.js";
import conversationsRouter from "./conversations.routes.js";

const router = Router();

const voiceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
});

router.use(gatewayAuthMiddleware);
router.use("/conversations", conversationsRouter);

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required").max(4000, "Message too long"),
  conversationId: z.string().uuid().nullable().optional(),
  language: z.enum(["auto", "en", "hi", "mr"]).optional(),
  voiceOutputMode: z.enum(["TEXT_ONLY", "VOICE_ONLY", "TEXT_AND_VOICE"]).optional(),
  voice: z.string().max(64).optional(),
});

router.post("/chat", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid chat request",
        "INVALID_CHAT_REQUEST"
      );
    }

    const result = await runSyncChat({
      identity,
      message: parsed.data.message,
      conversationId: parsed.data.conversationId,
      language: parsed.data.language,
      voiceOutputMode: parsed.data.voiceOutputMode,
      voice: parsed.data.voice,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/chat/stream", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid chat stream request",
        "INVALID_CHAT_REQUEST"
      );
    }

    const abortController = new AbortController();
    res.on("close", () => {
      if (!res.writableFinished) {
        abortController.abort();
      }
    });

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    await runStreamChat({
      identity,
      message: parsed.data.message,
      conversationId: parsed.data.conversationId,
      language: parsed.data.language,
      voiceOutputMode: parsed.data.voiceOutputMode,
      voice: parsed.data.voice,
      abortSignal: abortController.signal,
      writeEvent: (event) => {
        if (!res.writableEnded) {
          res.write(formatSseEvent(event));
        }
      },
    });

    if (!res.writableEnded) {
      res.end();
    }
  } catch (err) {
    next(err);
  }
});

const speechRequestSchema = z.object({
  text: z.string().trim().min(1, "Speech text is required").max(4000, "Speech text exceeds 4000 characters"),
  language: z.enum(["en", "hi", "mr", "auto"]).optional().default("en"),
  voice: z.string().trim().max(100).optional(),
});

const audioIdParamSchema = z.object({
  audioId: z.string().regex(/^[a-zA-Z0-9-]+$/, "Invalid audio identifier"),
});

router.post("/voice", voiceUpload.single("audio"), async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    if (!req.file?.buffer || req.file.buffer.length === 0) {
      throw new ApiError(400, "Audio file is required", "MISSING_AUDIO_FILE");
    }

    const rawLang = typeof req.body?.language === "string" ? req.body.language.trim().toLowerCase() : "auto";
    const language = (["auto", "en", "hi", "mr"].includes(rawLang) ? rawLang : "auto") as
      | "auto"
      | "en"
      | "hi"
      | "mr";

    const rawConvId = typeof req.body?.conversationId === "string" ? req.body.conversationId.trim() : "";
    const conversationId = rawConvId && z.string().uuid().safeParse(rawConvId).success ? rawConvId : null;

    const result = await processVoiceInput({
      identity,
      audioBuffer: req.file.buffer,
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      language,
      conversationId,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/speech", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsed = speechRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid speech request",
        "INVALID_SPEECH_REQUEST"
      );
    }

    const rawLang = parsed.data.language;
    const spokenText = formatTextForSpeech(parsed.data.text) || parsed.data.text;
    const language: "en" | "hi" | "mr" =
      rawLang !== "auto"
        ? rawLang
        : /[\u0900-\u097F]/.test(spokenText)
          ? /(आहे|किती|आजचे|शेतकरी|यांचे|संकलन|बाकी)/.test(spokenText)
            ? "mr"
            : "hi"
          : "en";
    const result = await generateSpeechForTenant(identity, {
      text: spokenText,
      language,
      voice: parsed.data.voice,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.get("/speech/audio/:audioId", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsed = audioIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      throw new ApiError(400, "Invalid audio identifier", "INVALID_AUDIO_ID");
    }

    const audioBuffer = await getAudioForTenant(identity.dairyId, parsed.data.audioId);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", audioBuffer.length);
    res.setHeader("Cache-Control", "private, no-store");
    res.status(200).send(audioBuffer);
  } catch (err) {
    next(err);
  }
});

export default router;
