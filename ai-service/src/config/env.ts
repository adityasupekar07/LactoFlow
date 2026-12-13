import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8080),
  LOG_LEVEL: z.enum(["error", "warn", "info", "debug"]).default("info"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().optional(),

  APP_SECURITY_API_KEY: z.string().min(16, "APP_SECURITY_API_KEY must be at least 16 characters"),
  AI_INTERNAL_TOKEN_SECRET: z
    .string()
    .min(32, "AI_INTERNAL_TOKEN_SECRET must be at least 32 characters"),
  DAIRY_BACKEND_BASE_URL: z.string().url().default("http://localhost:5000"),

  LLM_PROVIDER: z.enum(["gemini"]).default("gemini"),
  LLM_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  GEMINI_API_KEY: z.string().optional(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),

  STT_PROVIDER: z.enum(["groq"]).default("groq"),
  STT_MODEL: z.string().min(1).default("whisper-large-v3-turbo"),
  GROQ_API_KEY: z.string().optional(),

  TTS_PROVIDER: z.enum(["google", "edge"]).default("edge"),
  TTS_VOICE_EN: z.string().min(1).default("en-IN-Standard-A"),
  TTS_VOICE_HI: z.string().min(1).default("hi-IN-Standard-A"),
  TTS_VOICE_MR: z.string().min(1).default("mr-IN-Standard-A"),
  GOOGLE_TTS_API_KEY: z.string().optional(),

  LLM_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(25000),
  LLM_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  CONVERSATION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCacheForTest(): void {
  cachedEnv = null;
}
