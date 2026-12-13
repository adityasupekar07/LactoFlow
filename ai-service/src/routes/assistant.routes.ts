import { Router } from "express";
import { z } from "zod";
import { gatewayAuthMiddleware } from "../middleware/gatewayAuth.js";
import { runSyncChat } from "../services/chat.service.js";
import { formatSseEvent, runStreamChat } from "../services/stream.service.js";
import { ApiError } from "../utils/ApiError.js";
import conversationsRouter from "./conversations.routes.js";

const router = Router();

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
    req.on("close", () => {
      if (!res.writableEnded) {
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

export default router;
