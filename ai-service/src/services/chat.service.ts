import { getEnv } from "../config/env.js";
import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import type { GatewayIdentity } from "../middleware/gatewayAuth.js";
import { getLlmProvider } from "../providers/factory.js";
import { createDairyTools, createToolTracker } from "../tools/dairyTools.js";
import { ApiError } from "../utils/ApiError.js";
import { generateSpeechForTenant } from "./speech.service.js";

export interface SyncChatInput {
  identity: GatewayIdentity;
  message: string;
  conversationId?: string | null;
  language?: "auto" | "en" | "hi" | "mr";
  voiceOutputMode?: "TEXT_ONLY" | "VOICE_ONLY" | "TEXT_AND_VOICE";
  voice?: string;
}

export function formatTextForSpeech(rawText: string): string {
  if (!rawText) return "";

  let cleaned = rawText
    // Remove parenthetical notes/dates like (2026-12-13) or (Note: ...)
    .replace(/\([^)]*\)/g, " ")
    // Strip markdown bold/italic/headings/code
    .replace(/[*_`#>]+/g, "")
    // Remove phone/mobile lines so TTS doesn't read 10-digit numbers
    .replace(/^\s*[-•]?\s*(mobile|phone|contact)\s*:.*$/gim, "")
    // Simplify trailing .000 / .00 decimals (e.g. 126.000 -> 126)
    .replace(/(\d+)\.0{2,3}\b/g, "$1")
    // Speak ₹ nicely
    .replace(/₹\s*([\d,]+(?:\.\d+)?)/g, "$1 rupees")
    // Collapse newlines and spaces into natural pauses
    .replace(/\r?\n+/g, ". ")
    .replace(/\s*\.\s*\./g, ".")
    .replace(/\s{2,}/g, " ")
    .trim();

  // Keep only the first 2-3 key sentences (max ~280 chars)
  const sentences = cleaned
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) return cleaned.slice(0, 280);

  let spoken = "";
  for (const sentence of sentences.slice(0, 3)) {
    const candidate = spoken ? `${spoken} ${sentence}` : sentence;
    if (candidate.length > 280 && spoken) break;
    spoken = candidate;
  }

  return spoken || sentences[0].slice(0, 280);
}

function inferSpeechLanguage(
  requested: "auto" | "en" | "hi" | "mr" | undefined,
  text: string
): "en" | "hi" | "mr" {
  if (requested && requested !== "auto") return requested;
  if (/[\u0900-\u097F]/.test(text)) {
    return /(आहे|किती|आजचे|शेतकरी|यांचे|संकलन|बाकी)/.test(text) ? "mr" : "hi";
  }
  return "en";
}

export async function tryGenerateSpeech(
  identity: GatewayIdentity,
  text: string,
  options: {
    voiceOutputMode?: "TEXT_ONLY" | "VOICE_ONLY" | "TEXT_AND_VOICE";
    language?: "auto" | "en" | "hi" | "mr";
    voice?: string;
  }
) {
  if (!options.voiceOutputMode || options.voiceOutputMode === "TEXT_ONLY" || !text.trim()) {
    return null;
  }
  const spokenText = formatTextForSpeech(text);
  if (!spokenText) return null;

  const ttsLang = inferSpeechLanguage(options.language, spokenText);
  try {
    return await generateSpeechForTenant(identity, {
      text: spokenText,
      language: ttsLang,
      voice: options.voice,
    });
  } catch (err: any) {
    logger.warn("Best-effort TTS for chat response skipped/failed", {
      requestId: identity.requestId,
      error: err?.message,
    });
    return null;
  }
}

export function buildDairySystemPrompt(language?: "auto" | "en" | "hi" | "mr"): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  return [
    "You are Smart Dairy Assistant, an AI copilot for a dairy collection center in India.",
    `Today's date is ${todayIso}.`,
    "Always use the provided read-only dairy tools to fetch real-time numbers for milk collection, farmers, feed stock, expenses, pending payments, and business analytics.",
    "Never fabricate or guess financial figures, farmer balances, or quantities.",
    "If a tool returns an error or partial data, clearly state what could not be retrieved.",
    "Only reply in English, Hindi, or Marathi (never use Tamil, Gujarati, or other unrelated scripts). Always use standard ASCII digits (0-9) for all dates and numbers (never Arabic-Indic/Urdu digits). Lead with the most important numbers first in 1-3 short sentences, without repeating raw phone numbers or unnecessary metadata.",
    language && language !== "auto" ? `Preferred response language: ${language}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export async function ensureConversation(
  identity: GatewayIdentity,
  conversationId: string | null | undefined,
  initialTitleSeed: string,
  expiresAt: Date
): Promise<string> {
  if (conversationId) {
    const existing = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        dairyId: identity.dairyId,
        userId: identity.userId,
      },
      select: { id: true },
    });
    if (!existing) {
      throw new ApiError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
    }
    return existing.id;
  }

  const created = await prisma.conversation.create({
    data: {
      dairyId: identity.dairyId,
      userId: identity.userId,
      title: initialTitleSeed.slice(0, 60) || "New Conversation",
      expiresAt,
    },
    select: { id: true },
  });
  return created.id;
}

export async function runSyncChat(input: SyncChatInput) {
  const env = getEnv();
  const expiresAt = new Date(Date.now() + env.CONVERSATION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const activeConversationId = await ensureConversation(
    input.identity,
    input.conversationId,
    input.message,
    expiresAt
  );

  await prisma.message.create({
    data: {
      conversationId: activeConversationId,
      role: "USER",
      content: input.message,
    },
  });

  const history = await prisma.message.findMany({
    where: { conversationId: activeConversationId },
    orderBy: { createdAt: "asc" },
    take: 20,
    select: { role: true, content: true },
  });

  const tracker = createToolTracker();
  const tools = createDairyTools(input.identity, tracker);
  const llm = getLlmProvider();

  const llmResult = await llm.generate({
    system: buildDairySystemPrompt(input.language),
    messages: history.map((m) => ({
      role: m.role === "ASSISTANT" ? "assistant" : "user",
      content: m.content,
    })),
    tools,
    maxSteps: 6,
  });

  const availableDomains = Array.from(tracker.availableDomains);
  const unavailableDomains = Array.from(tracker.unavailableDomains);
  const isComplete = unavailableDomains.length === 0;
  const metadata = {
    availableDomains,
    unavailableDomains,
    isComplete,
    retrievedAt: new Date().toISOString(),
  };

  await prisma.message.create({
    data: {
      conversationId: activeConversationId,
      role: "ASSISTANT",
      content: llmResult.text,
      responseType: tracker.responseType,
      data: tracker.data ?? undefined,
      metadata,
      promptTokens: llmResult.usage.promptTokens,
      completionTokens: llmResult.usage.completionTokens,
      totalTokens: llmResult.usage.totalTokens,
    },
  });

  await prisma.conversation.update({
    where: { id: activeConversationId },
    data: { updatedAt: new Date(), expiresAt },
  });

  const speech = await tryGenerateSpeech(input.identity, llmResult.text, {
    voiceOutputMode: input.voiceOutputMode,
    language: input.language,
    voice: input.voice,
  });

  return {
    response: llmResult.text,
    status: isComplete ? "COMPLETED" : "PARTIAL",
    conversationId: activeConversationId,
    type: tracker.responseType,
    data: tracker.data,
    speech,
    autoPlaySpeech: Boolean(speech && input.voiceOutputMode !== "TEXT_ONLY"),
    metadata,
  };
}
