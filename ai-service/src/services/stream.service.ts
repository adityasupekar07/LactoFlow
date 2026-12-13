import { getEnv } from "../config/env.js";
import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import type { GatewayIdentity } from "../middleware/gatewayAuth.js";
import { getLlmProvider } from "../providers/factory.js";
import {
  createDairyTools,
  createToolTracker,
  type AssistantResponseType,
} from "../tools/dairyTools.js";
import { buildDairySystemPrompt, ensureConversation, tryGenerateSpeech } from "./chat.service.js";

export type AssistantStreamEventType =
  | "REQUEST_ACCEPTED"
  | "TOOL_STARTED"
  | "TOOL_COMPLETED"
  | "TEXT_DELTA"
  | "CONTENT_BLOCK"
  | "RESPONSE_COMPLETED"
  | "ERROR";

export interface AssistantStreamEvent {
  requestId?: string;
  type: AssistantStreamEventType;
  conversationId?: string | null;
  domain?: string | null;
  status?: string | null;
  isComplete?: boolean | null;
  message?: string | null;
  delta?: string | null;
  contentType?: AssistantResponseType | string | null;
  data?: Record<string, any> | null;
  speech?: {
    success: boolean;
    audioUrl?: string | null;
    audioFormat?: string | null;
    language?: string | null;
    voice?: string | null;
    spokenText?: string | null;
  } | null;
  metadata?: {
    availableDomains: string[];
    unavailableDomains: string[];
    isComplete: boolean;
    retrievedAt: string;
  } | null;
  code?: string | null;
}

export function formatSseEvent(event: AssistantStreamEvent): string {
  return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

export interface StreamChatInput {
  identity: GatewayIdentity;
  message: string;
  conversationId?: string | null;
  language?: "auto" | "en" | "hi" | "mr";
  voiceOutputMode?: "TEXT_ONLY" | "VOICE_ONLY" | "TEXT_AND_VOICE";
  voice?: string;
  abortSignal?: AbortSignal;
  writeEvent: (event: AssistantStreamEvent) => void;
}

export async function runStreamChat(input: StreamChatInput): Promise<void> {
  const { identity, writeEvent } = input;
  const env = getEnv();
  const expiresAt = new Date(Date.now() + env.CONVERSATION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const startTime = Date.now();
  let activeConversationId: string | null = input.conversationId ?? null;

  try {
    activeConversationId = await ensureConversation(
      identity,
      input.conversationId,
      input.message,
      expiresAt
    );

    writeEvent({
      requestId: identity.requestId,
      type: "REQUEST_ACCEPTED",
      conversationId: activeConversationId,
      message: "Processing your request...",
    });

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

    const tracker = createToolTracker({
      onToolStarted: (domain) => {
        writeEvent({
          requestId: identity.requestId,
          type: "TOOL_STARTED",
          conversationId: activeConversationId,
          domain,
          message: `Retrieving ${domain} data...`,
        });
      },
      onToolCompleted: (domain, _toolName, success) => {
        writeEvent({
          requestId: identity.requestId,
          type: "TOOL_COMPLETED",
          conversationId: activeConversationId,
          domain,
          status: success ? "COMPLETED" : "FAILED",
        });
      },
    });

    const tools = createDairyTools(identity, tracker);
    const llm = getLlmProvider();

    const streamResult = llm.stream({
      system: buildDairySystemPrompt(input.language),
      messages: history.map((m) => ({
        role: m.role === "ASSISTANT" ? "assistant" : "user",
        content: m.content,
      })),
      tools,
      maxSteps: 6,
      abortSignal: input.abortSignal,
    });

    let fullText = "";
    for await (const delta of streamResult.textStream) {
      if (input.abortSignal?.aborted) break;
      if (delta) {
        fullText += delta;
        writeEvent({
          requestId: identity.requestId,
          type: "TEXT_DELTA",
          conversationId: activeConversationId,
          delta,
        });
      }
    }

    if (input.abortSignal?.aborted) {
      logger.info("SSE chat stream aborted by client", {
        requestId: identity.requestId,
        conversationId: activeConversationId,
      });
      return;
    }

    const totalUsage = await streamResult.totalUsage;
    const promptTokens = totalUsage?.inputTokens ?? 0;
    const completionTokens = totalUsage?.outputTokens ?? 0;
    const totalTokens = totalUsage?.totalTokens ?? promptTokens + completionTokens;

    if (tracker.data && tracker.responseType !== "TEXT") {
      writeEvent({
        requestId: identity.requestId,
        type: "CONTENT_BLOCK",
        conversationId: activeConversationId,
        contentType: tracker.responseType,
        data: tracker.data,
      });
    }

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
        content: fullText,
        responseType: tracker.responseType,
        data: tracker.data ?? undefined,
        metadata,
        promptTokens,
        completionTokens,
        totalTokens,
      },
    });

    await prisma.conversation.update({
      where: { id: activeConversationId },
      data: { updatedAt: new Date(), expiresAt },
    });

    logger.info("SSE chat stream completed", {
      requestId: identity.requestId,
      conversationId: activeConversationId,
      durationMs: Date.now() - startTime,
      promptTokens,
      completionTokens,
      totalTokens,
    });

    const speech = await tryGenerateSpeech(identity, fullText, {
      voiceOutputMode: input.voiceOutputMode,
      language: input.language,
      voice: input.voice,
    });

    writeEvent({
      requestId: identity.requestId,
      type: "RESPONSE_COMPLETED",
      conversationId: activeConversationId,
      status: isComplete ? "COMPLETED" : "PARTIAL",
      isComplete,
      contentType: tracker.responseType,
      data: tracker.data,
      speech,
      metadata,
    });
  } catch (err: any) {
    if (input.abortSignal?.aborted) return;

    const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
    logger.error("SSE chat stream failed", {
      requestId: identity.requestId,
      conversationId: activeConversationId,
      durationMs: Date.now() - startTime,
      error: err?.message || "STREAM_ERROR",
    });

    writeEvent({
      requestId: identity.requestId,
      type: "ERROR",
      conversationId: activeConversationId,
      code: err?.code || (isTimeout ? "LLM_TIMEOUT" : "AI_STREAM_ERROR"),
      message: err?.message || "AI assistant stream failed",
    });
  }
}
