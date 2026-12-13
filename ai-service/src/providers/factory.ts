import { getEnv } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import type { LlmProvider, SttProvider, TtsProvider } from "./interfaces.js";
import { GeminiLlmProvider } from "./llm/gemini.provider.js";
import { GroqWhisperSttProvider } from "./stt/groq.provider.js";
import { EdgeTtsProvider } from "./tts/edge.provider.js";
import { GoogleCloudTtsProvider } from "./tts/google.provider.js";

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
  switch (env.STT_PROVIDER) {
    case "groq":
      return new GroqWhisperSttProvider(env.STT_MODEL);
    default:
      throw new ApiError(500, `Unsupported STT provider: ${env.STT_PROVIDER}`, "UNSUPPORTED_STT_PROVIDER");
  }
}

export function getTtsProvider(): TtsProvider {
  const env = getEnv();
  switch (env.TTS_PROVIDER) {
    case "edge":
      return new EdgeTtsProvider();
    case "google":
      return new GoogleCloudTtsProvider();
    default:
      throw new ApiError(500, `Unsupported TTS provider: ${env.TTS_PROVIDER}`, "UNSUPPORTED_TTS_PROVIDER");
  }
}
