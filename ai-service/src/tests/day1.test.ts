import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { getEnv, resetEnvCacheForTest } from "../config/env.js";
import { gatewayAuthMiddleware } from "../middleware/gatewayAuth.js";
import { getLlmProvider, getSttProvider, getTtsProvider } from "../providers/factory.js";
import { signInternalServiceToken } from "../services/internalAuth.js";
import { createApp } from "../server.js";

// Setup isolated test environment variables
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/smart_dairy?schema=ai_assistant";
process.env.APP_SECURITY_API_KEY = "test-api-key-at-least-16-chars";
process.env.AI_INTERNAL_TOKEN_SECRET = "test-internal-hmac-secret-at-least-32-chars-long";
process.env.LLM_PROVIDER = "gemini";
process.env.LLM_MODEL = "gemini-2.5-flash";
process.env.GEMINI_API_KEY = "";
resetEnvCacheForTest();

// 1. Env config validation
const env = getEnv();
assert.equal(env.LLM_PROVIDER, "gemini");
assert.equal(env.LLM_MODEL, "gemini-2.5-flash");

// 2. Internal HS256 JWT matches backend/src/modules/ai/ai-auth.middleware.ts
const token = signInternalServiceToken({
  dairyId: "dairy-123",
  userId: "user-123",
  role: "OWNER",
});
const decoded = jwt.verify(token, env.AI_INTERNAL_TOKEN_SECRET, {
  algorithms: ["HS256"],
  audience: "dairy-backend-ai",
  issuer: "smart-dairy-ai-service",
}) as jwt.JwtPayload;
assert.equal(decoded.adminId, "dairy-123");
assert.equal(decoded.role, "OWNER");
assert.equal(decoded.service, "smart-dairy-ai-service");

// 3. Gateway auth middleware checks
{
  let capturedErr: any = null;
  gatewayAuthMiddleware(
    { headers: {} } as any,
    {} as any,
    (err?: any) => {
      capturedErr = err;
    }
  );
  assert.equal(capturedErr?.statusCode, 401);
}

{
  let capturedErr: any = null;
  const req = {
    headers: {
      "x-api-key": env.APP_SECURITY_API_KEY,
      "x-dairy-id": "admin-abc",
      "x-user-role": "owner",
    },
  } as any;
  gatewayAuthMiddleware(req, {} as any, (err?: any) => {
    capturedErr = err;
  });
  assert.equal(capturedErr, undefined);
  assert.equal(req.gatewayIdentity.dairyId, "admin-abc");
  assert.equal(req.gatewayIdentity.role, "OWNER");
}

// 4. Provider factory & missing key safety
assert.throws(
  () => getLlmProvider(),
  (err: any) => err?.statusCode === 503 && err?.code === "LLM_NOT_CONFIGURED"
);

process.env.GEMINI_API_KEY = "dummy-test-key-for-factory-instantiation";
resetEnvCacheForTest();
const llm = getLlmProvider();
assert.equal(llm.providerName, "gemini");
assert.equal(llm.modelName, "gemini-2.5-flash");

assert.throws(() => getSttProvider(), (err: any) => err?.statusCode === 503 && err?.code === "STT_NOT_CONFIGURED");
assert.throws(() => getTtsProvider(), (err: any) => err?.statusCode === 503 && err?.code === "TTS_NOT_CONFIGURED");

// 5. Health endpoint smoke test via ephemeral HTTP server
const app = createApp();
const server = app.listen(0);
const address = server.address();
assert.ok(address && typeof address === "object");

try {
  const res = await fetch(`http://127.0.0.1:${address.port}/health/live`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { status: string; service: string };
  assert.equal(body.status, "ok");
  assert.equal(body.service, "smart-dairy-ai-service");
} finally {
  server.close();
}

console.log("✅ ai-service Day 1 tests passed all assertions");
