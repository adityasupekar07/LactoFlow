import assert from "node:assert/strict";
import { resetEnvCacheForTest } from "../config/env.js";
import { createApp } from "../server.js";
import {
  formatSseEvent,
  type AssistantStreamEvent,
  type AssistantStreamEventType,
} from "../services/stream.service.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/smart_dairy?schema=ai_assistant";
process.env.APP_SECURITY_API_KEY = "test-api-key-at-least-16-chars";
process.env.AI_INTERNAL_TOKEN_SECRET = "test-internal-hmac-secret-at-least-32-chars-long";
resetEnvCacheForTest();

// 1. Verify SSE framing for all 7 AssistantStreamEventType variants
const eventSamples: AssistantStreamEvent[] = [
  { requestId: "req-1", type: "REQUEST_ACCEPTED", conversationId: "conv-1", message: "Processing..." },
  { requestId: "req-1", type: "TOOL_STARTED", conversationId: "conv-1", domain: "collection", message: "Retrieving collection data..." },
  { requestId: "req-1", type: "TOOL_COMPLETED", conversationId: "conv-1", domain: "collection", status: "COMPLETED" },
  { requestId: "req-1", type: "TEXT_DELTA", conversationId: "conv-1", delta: "Today's collection is " },
  {
    requestId: "req-1",
    type: "CONTENT_BLOCK",
    conversationId: "conv-1",
    contentType: "COLLECTION_SUMMARY",
    data: { totalLitres: 245.5 },
  },
  {
    requestId: "req-1",
    type: "RESPONSE_COMPLETED",
    conversationId: "conv-1",
    status: "COMPLETED",
    isComplete: true,
    contentType: "COLLECTION_SUMMARY",
    data: { totalLitres: 245.5 },
    metadata: {
      availableDomains: ["collection"],
      unavailableDomains: [],
      isComplete: true,
      retrievedAt: new Date().toISOString(),
    },
  },
  { requestId: "req-1", type: "ERROR", conversationId: "conv-1", code: "LLM_TIMEOUT", message: "Timed out" },
];

const seenTypes = new Set<AssistantStreamEventType>();
for (const sample of eventSamples) {
  const frame = formatSseEvent(sample);
  assert.ok(frame.startsWith(`event: ${sample.type}\n`), "Frame must start with event line");
  assert.ok(frame.endsWith("\n\n"), "Frame must end with double newline");

  const dataLine = frame.split("\n").find((l) => l.startsWith("data: "));
  assert.ok(dataLine, "Frame must include data: line");
  const parsed = JSON.parse(dataLine!.slice(6)) as AssistantStreamEvent;
  assert.equal(parsed.type, sample.type);
  seenTypes.add(parsed.type);
}
assert.equal(seenTypes.size, 7);

// 2. HTTP validation tests on POST /api/assistant/chat/stream
const app = createApp();
const server = app.listen(0);
const address = server.address();
assert.ok(address && typeof address === "object");

try {
  const baseUrl = `http://127.0.0.1:${address.port}`;

  // Unauthorized without X-API-KEY
  const unauthRes = await fetch(`${baseUrl}/api/assistant/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "hello" }),
  });
  assert.equal(unauthRes.status, 401);

  // Invalid empty message returns 400
  const badRes = await fetch(`${baseUrl}/api/assistant/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": process.env.APP_SECURITY_API_KEY!,
      "X-DAIRY-ID": "dairy-1",
    },
    body: JSON.stringify({ message: "   " }),
  });
  assert.equal(badRes.status, 400);

  console.log("✅ ai-service Day 3 tests passed all assertions");
} finally {
  server.close();
}
