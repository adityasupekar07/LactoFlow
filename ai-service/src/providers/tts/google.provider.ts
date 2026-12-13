import { getEnv } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { ApiError } from "../../utils/ApiError.js";
import type {
  TtsProvider,
  TtsSynthesizeOptions,
  TtsSynthesizeResult,
} from "../interfaces.js";

const LANGUAGE_CODE_MAP: Record<"en" | "hi" | "mr", string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
};

export class GoogleCloudTtsProvider implements TtsProvider {
  public readonly providerName = "google";
  private readonly apiKey: string;
  private readonly endpointUrl: string;

  constructor(endpointUrl = "https://texttospeech.googleapis.com/v1/text:synthesize") {
    const env = getEnv();
    const apiKey = env.GOOGLE_TTS_API_KEY || "";
    if (!apiKey) {
      throw new ApiError(
        503,
        "Google Cloud TTS API key is not configured (set GOOGLE_TTS_API_KEY)",
        "TTS_NOT_CONFIGURED"
      );
    }
    this.apiKey = apiKey;
    this.endpointUrl = endpointUrl;
  }

  private resolveVoiceName(language: "en" | "hi" | "mr", requestedVoice?: string): string {
    if (requestedVoice && requestedVoice !== "default") {
      return requestedVoice;
    }
    const env = getEnv();
    switch (language) {
      case "hi":
        return env.TTS_VOICE_HI;
      case "mr":
        return env.TTS_VOICE_MR;
      default:
        return env.TTS_VOICE_EN;
    }
  }

  async synthesize(
    text: string,
    options: TtsSynthesizeOptions
  ): Promise<TtsSynthesizeResult> {
    const cleaned = text.trim();
    if (!cleaned) {
      throw new ApiError(400, "Speech text is required", "MISSING_SPEECH_TEXT");
    }

    const languageCode = LANGUAGE_CODE_MAP[options.language] || "en-IN";
    const voiceName = this.resolveVoiceName(options.language, options.voice);
    const timeoutMs = options.timeoutMs ?? 15000;
    const startTime = Date.now();

    let response: globalThis.Response;
    try {
      const separator = this.endpointUrl.includes("?") ? "&" : "?";
      response = await fetch(`${this.endpointUrl}${separator}key=${encodeURIComponent(this.apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: cleaned },
          voice: {
            languageCode,
            name: voiceName,
          },
          audioConfig: {
            audioEncoding: "MP3",
          },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err: any) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      logger.error("Google Cloud TTS request failed", {
        languageCode,
        voiceName,
        isTimeout,
        durationMs: Date.now() - startTime,
        error: err?.message,
      });
      throw new ApiError(
        isTimeout ? 504 : 502,
        isTimeout ? "Text-to-Speech request timed out" : "Text-to-Speech service unavailable",
        isTimeout ? "TTS_TIMEOUT" : "TTS_UPSTREAM_ERROR"
      );
    }

    const rawText = await response.text();
    let parsed: any = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    if (!response.ok || typeof parsed?.audioContent !== "string") {
      logger.warn("Google Cloud TTS returned error", {
        statusCode: response.status,
        languageCode,
        voiceName,
        detail: parsed?.error?.message,
      });
      throw new ApiError(
        response.status >= 400 && response.status < 500 ? response.status : 502,
        parsed?.error?.message || "Speech synthesis failed",
        "TTS_SYNTHESIS_FAILED"
      );
    }

    const audioBuffer = Buffer.from(parsed.audioContent, "base64");
    logger.info("Google Cloud TTS synthesis completed", {
      languageCode,
      voiceName,
      bytes: audioBuffer.length,
      durationMs: Date.now() - startTime,
    });

    return {
      audioBuffer,
      audioFormat: "mp3",
      language: options.language,
      voice: voiceName,
      provider: this.providerName,
    };
  }
}
