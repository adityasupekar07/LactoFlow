import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { logger } from "../../config/logger.js";
import { ApiError } from "../../utils/ApiError.js";
import type {
  TtsProvider,
  TtsSynthesizeOptions,
  TtsSynthesizeResult,
} from "../interfaces.js";

const EDGE_VOICE_MAP: Record<"en" | "hi" | "mr", string> = {
  en: "en-IN-NeerjaNeural",
  hi: "hi-IN-SwaraNeural",
  mr: "mr-IN-AarohiNeural",
};

export class EdgeTtsProvider implements TtsProvider {
  public readonly providerName = "edge";

  private resolveVoice(language: "en" | "hi" | "mr", requestedVoice?: string): string {
    if (requestedVoice && requestedVoice !== "default" && requestedVoice.includes("Neural")) {
      return requestedVoice;
    }
    return EDGE_VOICE_MAP[language] || EDGE_VOICE_MAP.en;
  }

  async synthesize(
    text: string,
    options: TtsSynthesizeOptions
  ): Promise<TtsSynthesizeResult> {
    const cleaned = text.trim();
    if (!cleaned) {
      throw new ApiError(400, "Speech text is required", "MISSING_SPEECH_TEXT");
    }

    const voiceName = this.resolveVoice(options.language, options.voice);
    const timeoutMs = options.timeoutMs ?? 15000;
    const startTime = Date.now();

    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(cleaned);

      const audioBuffer = await new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        const timer = setTimeout(() => {
          reject(new Error("EDGE_TTS_TIMEOUT"));
        }, timeoutMs);

        audioStream.on("data", (chunk: Buffer | Uint8Array) => {
          chunks.push(Buffer.from(chunk));
        });
        audioStream.on("end", () => {
          clearTimeout(timer);
          resolve(Buffer.concat(chunks));
        });
        audioStream.on("error", (err: Error) => {
          clearTimeout(timer);
          reject(err);
        });
      });

      logger.info("Edge Neural TTS synthesis completed", {
        language: options.language,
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
    } catch (err: any) {
      const isTimeout = err?.message === "EDGE_TTS_TIMEOUT";
      logger.error("Edge Neural TTS synthesis failed", {
        voiceName,
        isTimeout,
        durationMs: Date.now() - startTime,
        error: err?.message,
      });
      throw new ApiError(
        isTimeout ? 504 : 502,
        isTimeout ? "Text-to-Speech request timed out" : "Text-to-Speech synthesis failed",
        isTimeout ? "TTS_TIMEOUT" : "TTS_SYNTHESIS_FAILED"
      );
    } finally {
      tts.close();
    }
  }
}
