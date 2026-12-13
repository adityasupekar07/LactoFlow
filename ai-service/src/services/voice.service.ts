import type { GatewayIdentity } from "../middleware/gatewayAuth.js";
import { getSttProvider } from "../providers/factory.js";
import { runSyncChat } from "./chat.service.js";

export interface ProcessVoiceInput {
  identity: GatewayIdentity;
  audioBuffer: Buffer;
  filename?: string;
  mimetype?: string;
  language?: "auto" | "en" | "hi" | "mr";
  conversationId?: string | null;
}

function normalizeLanguageCode(
  raw?: string,
  requested?: "auto" | "en" | "hi" | "mr",
  transcript?: string
): "en" | "hi" | "mr" {
  if (requested && requested !== "auto") {
    return requested;
  }

  const value = (raw || "").trim().toLowerCase();
  if (value === "mr" || value === "marathi") return "mr";
  if (value === "hi" || value === "hindi") return "hi";
  if (value === "en" || value === "english") return "en";

  // Fallback: detect Devanagari script and common Marathi markers
  if (transcript && /[\u0900-\u097F]/.test(transcript)) {
    if (/(आहे|किती|आजचे|शेतकरी|यांचे|संकलन|बाकी|द्या)/.test(transcript)) {
      return "mr";
    }
    return "hi";
  }

  return "en";
}

export async function processVoiceInput(input: ProcessVoiceInput) {
  const stt = getSttProvider();
  const sttResult = await stt.transcribe(input.audioBuffer, {
    language: input.language,
    filename: input.filename,
    mimetype: input.mimetype,
  });

  const transcript = sttResult.transcript.trim();
  const effectiveLang = normalizeLanguageCode(
    sttResult.detectedLanguage,
    input.language,
    transcript
  );

  if (!transcript) {
    return {
      originalTranscript: "",
      normalizedInterpretation: "",
      detectedLanguage: effectiveLang,
      confidence: sttResult.confidence ?? null,
      confirmationRequired: false,
      clarificationRequired: true,
      status: "CLARIFICATION_REQUIRED",
      validatedValues: {},
      assistantResponse: null,
    };
  }

  const assistantResponse = await runSyncChat({
    identity: input.identity,
    message: transcript,
    conversationId: input.conversationId,
    language: effectiveLang,
  });

  return {
    originalTranscript: transcript,
    normalizedInterpretation: transcript,
    detectedLanguage: effectiveLang,
    confidence: sttResult.confidence ?? null,
    confirmationRequired: false,
    clarificationRequired: false,
    status: "COMPLETED",
    validatedValues: {},
    assistantResponse,
  };
}
