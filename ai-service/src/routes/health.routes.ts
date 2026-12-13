import { Router } from "express";
import { getEnv } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { checkRedisHealth } from "../config/redis.js";

const router = Router();

router.get("/health/live", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "smart-dairy-ai-service",
    timestamp: new Date().toISOString(),
  });
});

async function handleReadiness(_req: any, res: any) {
  const env = getEnv();
  let dbStatus: "ok" | "down" = "ok";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = "down";
  }

  const redisStatus = await checkRedisHealth();
  const llmConfigured = Boolean(env.GEMINI_API_KEY || env.GOOGLE_GENERATIVE_AI_API_KEY);

  const isReady = dbStatus === "ok" && redisStatus !== "down";
  res.status(isReady ? 200 : 503).json({
    status: isReady ? "UP" : "DOWN",
    service: "smart-dairy-ai-service",
    checks: {
      database: dbStatus,
      redis: redisStatus,
      llm: {
        provider: env.LLM_PROVIDER,
        model: env.LLM_MODEL,
        configured: llmConfigured,
      },
      stt: {
        provider: env.STT_PROVIDER,
        model: env.STT_MODEL,
        configured: Boolean(env.GROQ_API_KEY),
      },
      tts: {
        provider: env.TTS_PROVIDER,
        configured: env.TTS_PROVIDER === "edge" ? true : Boolean(env.GOOGLE_TTS_API_KEY),
      },
    },
    timestamp: new Date().toISOString(),
  });
}

router.get("/health/ready", handleReadiness);
router.get("/actuator/health/readiness", handleReadiness);

export default router;
