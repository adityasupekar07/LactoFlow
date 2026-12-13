import { getEnv } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import type { LlmProvider, SttProvider, TtsProvider } from "./interfaces.js";
import { GeminiLlmProvider } from "./llm/gemini.provider.js";

export function getLlmProvider(): LlmProvider {
  const env = getEnv();
  switch (env.LLM_PROVIDER) {
    case "gemini":
      return new GeminiLlmProvider(env.LLM_MODEL);
    default:
      throw new ApiError(500, `Unsupported LLM provider: ${env.LLM_PROVIDER}`, "UNSUPPORTED_LLM_PROVIDER");
  }
}

export function getSttProvider(): SttProvider {
  const env = getEnv();
  throw new ApiError(
    501,
    `STT provider '${env.STT_PROVIDER}' will be implemented in Day 4`,
    "STT_NOT_IMPLEMENTED"
  );
}

export function getTtsProvider(): TtsProvider {
  const env = getEnv();
  throw new ApiError(
    501,
    `TTS provider '${env.TTS_PROVIDER}' will be implemented in Day 4`,
    "TTS_NOT_IMPLEMENTED"
  );
}
