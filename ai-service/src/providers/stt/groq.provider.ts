import { getEnv } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { ApiError } from "../../utils/ApiError.js";
import type {
  SttProvider,
  SttTranscribeOptions,
  SttTranscribeResult,
} from "../interfaces.js";

export class GroqWhisperSttProvider implements SttProvider {
  public readonly providerName = "groq";
  public readonly modelName: string;
  private readonly apiKey: string;
  private readonly endpointUrl: string;

  constructor(modelName?: string, endpointUrl = "https://api.groq.com/openai/v1/audio/transcriptions") {
    const env = getEnv();
    const apiKey = env.GROQ_API_KEY || "";
    if (!apiKey) {
      throw new ApiError(
        503,
        "Groq STT API key is not configured (set GROQ_API_KEY)",
        "STT_NOT_CONFIGURED"
      );
    }
    this.apiKey = apiKey;
    this.modelName = modelName || env.STT_MODEL;
    this.endpointUrl = endpointUrl;
  }

  async transcribe(
    audioBuffer: Buffer,
    options?: SttTranscribeOptions
  ): Promise<SttTranscribeResult> {
    if (!audioBuffer || audioBuffer.length === 0) {
      throw new ApiError(400, "Audio buffer is empty", "EMPTY_AUDIO_BUFFER");
    }

    const timeoutMs = options?.timeoutMs ?? 20000;
    const formData = new FormData();
    const audioBlob = new Blob([new Uint8Array(audioBuffer)], {
      type: options?.mimetype || "audio/webm",
    });

    formData.append("file", audioBlob, options?.filename || "voice-input.webm");
    formData.append("model", this.modelName);
    formData.append("response_format", "verbose_json");
    formData.append(
      "prompt",
      "आजचे दूध संकलन किती आहे? आज का दूध संग्रह कितना है? Dairy collection center queries in Marathi, Hindi, or English: milk, fat, SNF, litres, farmer, rate, advance, cattle feed, payment."
    );

    if (options?.language && options.language !== "auto") {
      formData.append("language", options.language);
    }

    const startTime = Date.now();
    let response: globalThis.Response;
    try {
      response = await fetch(this.endpointUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: formData,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err: any) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      logger.error("Groq Whisper STT request failed", {
        model: this.modelName,
        isTimeout,
        durationMs: Date.now() - startTime,
        error: err?.message,
      });
      throw new ApiError(
        isTimeout ? 504 : 502,
        isTimeout ? "Voice transcription timed out" : "Voice transcription service unavailable",
        isTimeout ? "STT_TIMEOUT" : "STT_UPSTREAM_ERROR"
      );
    }

    const rawText = await response.text();
    let parsed: any = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    if (!response.ok) {
      logger.warn("Groq Whisper STT returned error", {
        statusCode: response.status,
        model: this.modelName,
        detail: parsed?.error?.message,
      });
      throw new ApiError(
        response.status >= 400 && response.status < 500 ? response.status : 502,
        parsed?.error?.message || "Voice transcription failed",
        "STT_TRANSCRIPTION_FAILED"
      );
    }

    const transcript = typeof parsed?.text === "string" ? parsed.text.trim() : "";
    const detectedLanguage =
      typeof parsed?.language === "string" && parsed.language.trim()
        ? parsed.language.trim().toLowerCase()
        : options?.language && options.language !== "auto"
          ? options.language
          : "en";

    logger.info("Groq Whisper STT completed", {
      model: this.modelName,
      detectedLanguage,
      transcriptLength: transcript.length,
      durationMs: Date.now() - startTime,
    });

    return {
      transcript,
      detectedLanguage,
      confidence: typeof parsed?.confidence === "number" ? parsed.confidence : undefined,
      provider: this.providerName,
      model: this.modelName,
    };
  }
}
