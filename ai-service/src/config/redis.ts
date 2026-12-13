import { createClient, type RedisClientType } from "redis";
import { logger } from "./logger.js";

let client: RedisClientType | null = null;
let connectingPromise: Promise<RedisClientType | null> | null = null;

export async function getRedisClient(): Promise<RedisClientType | null> {
  const url = process.env.REDIS_URL;
  if (!url) return null;

  if (client?.isOpen) return client;
  if (connectingPromise) return connectingPromise;

  connectingPromise = (async () => {
    try {
      const nextClient: RedisClientType = createClient({ url });
      nextClient.on("error", (err) => {
        logger.warn("Redis client error", { error: err?.message || "UNKNOWN_REDIS_ERROR" });
      });
      await nextClient.connect();
      client = nextClient;
      return client;
    } catch (err: any) {
      logger.warn("Redis unavailable; continuing without cache", {
        error: err?.message || "REDIS_CONNECT_FAILED",
      });
      return null;
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}

export async function checkRedisHealth(): Promise<"ok" | "disabled" | "down"> {
  if (!process.env.REDIS_URL) return "disabled";
  try {
    const redis = await getRedisClient();
    if (!redis) return "down";
    const pong = await redis.ping();
    return pong === "PONG" ? "ok" : "down";
  } catch {
    return "down";
  }
}

export async function closeRedisClient(): Promise<void> {
  if (client?.isOpen) {
    await client.quit();
    client = null;
  }
}
