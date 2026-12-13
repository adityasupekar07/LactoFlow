import cors from "cors";
import express from "express";
import helmet from "helmet";
import { getEnv } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { closeRedisClient } from "./config/redis.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import assistantRoutes from "./routes/assistant.routes.js";
import healthRoutes from "./routes/health.routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));

  app.use(healthRoutes);
  app.use("/api/assistant", assistantRoutes);
  app.use(errorMiddleware);

  return app;
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isDirectRun) {
  const env = getEnv();
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info("Smart Dairy Node.js AI service started", {
      port: env.PORT,
      llmProvider: env.LLM_PROVIDER,
      llmModel: env.LLM_MODEL,
      sttProvider: env.STT_PROVIDER,
      ttsProvider: env.TTS_PROVIDER,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info("Shutting down ai-service", { signal });
    server.close(async () => {
      await closeRedisClient();
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}
