import crypto from "node:crypto";
import { logger } from "../config/logger.js";
import { getRedisClient } from "../config/redis.js";
import type { GatewayIdentity } from "../middleware/gatewayAuth.js";
import { getTtsProvider } from "../providers/factory.js";
import { ApiError } from "../utils/ApiError.js";

const TTS_AUDIO_TTL_SECONDS = 600; // 10 minutes
const MAX_FALLBACK_ENTRIES = 100;

interface CachedAudioRecord {
  dairyId: string;
  audioBase64: string;
  expiresAtMs: number;
}

const memoryFallbackCache = new Map<string, CachedAudioRecord>();

function audioRedisKey(audioId: string): string {
  return `tts:audio:${audioId}`;
}

export async function storeAudioForTenant(
  dairyId: string,
  audioId: string,
  audioBuffer: Buffer
): Promise<void> {
  const payload: CachedAudioRecord = {
    dairyId,
    audioBase64: audioBuffer.toString("base64"),
    expiresAtMs: Date.now() + TTS_AUDIO_TTL_SECONDS * 1000,
  };

  const redis = await getRedisClient();
  if (redis) {
    try {
      await redis.set(audioRedisKey(audioId), JSON.stringify(payload), {
        EX: TTS_AUDIO_TTL_SECONDS,
      });
      return;
    } catch (err: any) {
      logger.warn("Failed to store TTS audio in Redis; falling back to memory", {
        audioId,
        error: err?.message,
      });
    }
  }

  if (memoryFallbackCache.size >= MAX_FALLBACK_ENTRIES) {
    const oldestKey = memoryFallbackCache.keys().next().value;
    if (oldestKey) memoryFallbackCache.delete(oldestKey);
  }
  memoryFallbackCache.set(audioId, payload);
}

export async function getAudioForTenant(dairyId: string, audioId: string): Promise<Buffer> {
  let rawRecord: string | null = null;
  const redis = await getRedisClient();

  if (redis) {
    try {
      rawRecord = await redis.get(audioRedisKey(audioId));
    } catch (err: any) {
      logger.warn("Failed to read TTS audio from Redis", {
        audioId,
        error: err?.message,
      });
    }
  }

  let record: CachedAudioRecord | null = null;
  if (rawRecord) {
    try {
      record = JSON.parse(rawRecord) as CachedAudioRecord;
    } catch {
      record = null;
    }
  } else {
    const mem = memoryFallbackCache.get(audioId);
    if (mem) {
      if (mem.expiresAtMs > Date.now()) {
        record = mem;
      } else {
        memoryFallbackCache.delete(audioId);
      }
    }
  }

  if (!record || record.dairyId !== dairyId) {
    throw new ApiError(404, "Audio clip not found or expired", "AUDIO_NOT_FOUND");
  }

  return Buffer.from(record.audioBase64, "base64");
}

export async function generateSpeechForTenant(
  identity: GatewayIdentity,
  input: {
    text: string;
    language: "en" | "hi" | "mr";
    voice?: string;
  }
) {
  const tts = getTtsProvider();
  const synthesized = await tts.synthesize(input.text, {
    language: input.language,
    voice: input.voice,
  });

  const audioId = crypto.randomUUID();
  await storeAudioForTenant(identity.dairyId, audioId, synthesized.audioBuffer);

  return {
    success: true,
    audioUrl: `/api/assistant/speech/audio/${audioId}`,
    audioFormat: synthesized.audioFormat,
    language: synthesized.language,
    voice: synthesized.voice,
    spokenText: input.text,
  };
}
