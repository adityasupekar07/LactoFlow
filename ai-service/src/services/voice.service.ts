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

function normalizeLanguageCode(raw?: string): "auto" | "en" | "hi" | "mr" {
  const value = (raw || "").trim().toLowerCase();
  if (value === "hi" || value === "hindi") return "hi";
  if (value === "mr" || value === "marathi") return "mr";
  if (value === "en" || value === "english") return "en";
  return "auto";
}

export async function processVoiceInput(input: ProcessVoiceInput) {
  const stt = getSttProvider();
  const sttResult = await stt.transcribe(input.audioBuffer, {
    language: input.language,
    filename: input.filename,
    mimetype: input.mimetype,
  });

  const transcript = sttResult.transcript.trim();
  const detectedLanguage = normalizeLanguageCode(sttResult.detectedLanguage);
  const effectiveLang = detectedLanguage === "auto" ? "en" : detectedLanguage;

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
    language: detectedLanguage,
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
