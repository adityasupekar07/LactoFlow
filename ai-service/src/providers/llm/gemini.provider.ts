import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, stepCountIs, streamText } from "ai";
import { getEnv } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { ApiError } from "../../utils/ApiError.js";
import type {
  LlmGenerateRequest,
  LlmGenerateResult,
  LlmProvider,
} from "../interfaces.js";

function composeAbortSignal(timeoutMs: number, externalSignal?: AbortSignal): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) return timeoutSignal;
  return AbortSignal.any([externalSignal, timeoutSignal]);
}

export class GeminiLlmProvider implements LlmProvider {
  public readonly providerName = "gemini";
  public readonly modelName: string;
  private readonly apiKey: string;
  private readonly defaultTimeoutMs: number;
  private readonly defaultMaxRetries: number;

  constructor(modelName?: string) {
    const env = getEnv();
    const apiKey = env.GEMINI_API_KEY || env.GOOGLE_GENERATIVE_AI_API_KEY || "";
    if (!apiKey) {
      throw new ApiError(
        503,
        "Gemini API key is not configured (set GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY)",
        "LLM_NOT_CONFIGURED"
      );
    }
    this.apiKey = apiKey;
    this.modelName = modelName || env.LLM_MODEL;
    this.defaultTimeoutMs = env.LLM_TIMEOUT_MS;
    this.defaultMaxRetries = env.LLM_MAX_RETRIES;
  }

  private getModel() {
    const google = createGoogleGenerativeAI({ apiKey: this.apiKey });
    return google(this.modelName);
  }

  async generate(request: LlmGenerateRequest): Promise<LlmGenerateResult> {
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;
    const maxRetries = request.maxRetries ?? this.defaultMaxRetries;
    const signal = composeAbortSignal(timeoutMs, request.abortSignal);
    const startTime = Date.now();

    try {
      const result = await generateText({
        model: this.getModel(),
        system: request.system,
        messages: request.messages,
        tools: request.tools,
        stopWhen: stepCountIs(request.maxSteps ?? 5),
        maxRetries,
        abortSignal: signal,
      });

      const usage = {
        promptTokens: result.usage?.inputTokens ?? 0,
        completionTokens: result.usage?.outputTokens ?? 0,
        totalTokens: result.usage?.totalTokens ?? 0,
      };

      logger.info("LLM generation completed", {
        provider: this.providerName,
        model: this.modelName,
        durationMs: Date.now() - startTime,
        ...usage,
      });

      return {
        text: result.text,
        usage,
        finishReason: result.finishReason,
        provider: this.providerName,
        model: this.modelName,
      };
    } catch (err: any) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      logger.error("LLM generation failed", {
        provider: this.providerName,
        model: this.modelName,
        durationMs: Date.now() - startTime,
        isTimeout,
        error: err?.message || "LLM_ERROR",
      });
      throw new ApiError(
        isTimeout ? 504 : 502,
        isTimeout ? "AI model request timed out" : "AI model request failed",
        isTimeout ? "LLM_TIMEOUT" : "LLM_UPSTREAM_ERROR"
      );
    }
  }

  stream(request: LlmGenerateRequest) {
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;
    const maxRetries = request.maxRetries ?? this.defaultMaxRetries;
    const signal = composeAbortSignal(timeoutMs, request.abortSignal);

    return streamText({
      model: this.getModel(),
      system: request.system,
      messages: request.messages,
      tools: request.tools,
      stopWhen: stepCountIs(request.maxSteps ?? 5),
      maxRetries,
      abortSignal: signal,
    });
  }
}
