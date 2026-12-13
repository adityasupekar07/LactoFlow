import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import { resetEnvCacheForTest } from "../config/env.js";
import type { GatewayIdentity } from "../middleware/gatewayAuth.js";
import { BackendAnalyticsClient } from "../services/backendClient.js";
import { createDairyTools, createToolTracker } from "../tools/dairyTools.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/smart_dairy?schema=ai_assistant";
process.env.APP_SECURITY_API_KEY = "test-api-key-at-least-16-chars";
process.env.AI_INTERNAL_TOKEN_SECRET = "test-internal-hmac-secret-at-least-32-chars-long";
resetEnvCacheForTest();

const recordedRequests: Array<{ url: string; token: string | undefined }> = [];

const mockServer = http.createServer((req, res) => {
  recordedRequests.push({
    url: req.url || "",
    token: req.headers["x-ai-service-token"] as string | undefined,
  });

  if (req.url?.includes("/api/v1/ai/feed/stock")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        statusCode: 200,
        data: { totalStockQuantity: 25, totalStockValue: 32500, items: [] },
      })
    );
    return;
  }

  if (req.url?.includes("/api/v1/ai/expenses/summary")) {
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "Simulated outage" }));
    return;
  }

  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ statusCode: 200, data: { ok: true, path: req.url } }));
});

await new Promise<void>((resolve) => mockServer.listen(0, "127.0.0.1", resolve));
const address = mockServer.address();
assert.ok(address && typeof address === "object");

const client = new BackendAnalyticsClient(`http://127.0.0.1:${address.port}`, 5000);
const identity: GatewayIdentity = {
  dairyId: "dairy-999",
  userId: "user-999",
  role: "OWNER",
  requestId: "req-day2-test",
};

try {
  const tracker = createToolTracker();
  const tools = createDairyTools(identity, tracker, client);

  const expectedToolNames = [
    "getTodayCollection",
    "getCollectionSummary",
    "searchFarmers",
    "getFarmerLedger",
    "getFeedStock",
    "getExpenseSummary",
    "getDailyAnalytics",
    "getPendingPayments",
    "getFarmerOutstandingSummary",
    "getFarmerBusinessSummary",
    "getBusinessOverview",
    "compareBusinessPeriods",
  ];
  assert.deepEqual(Object.keys(tools).sort(), expectedToolNames.sort());

  // Execute all 12 tools
  const exec = (name: string, args: any) =>
    (tools[name] as any).execute(args, { toolCallId: `call-${name}`, messages: [] });

  await exec("getTodayCollection", { page: 1, limit: 10 });
  assert.equal(tracker.responseType, "COLLECTION_SUMMARY");

  await exec("getCollectionSummary", { startDate: "2026-12-01", endDate: "2026-12-13" });
  await exec("searchFarmers", { q: "Suresh" });
  assert.equal(tracker.responseType, "FARMER_DETAILS");

  await exec("getFarmerLedger", { farmerIdOrCode: "4" });
  await exec("getFeedStock", {});
  assert.equal(tracker.responseType, "INVENTORY_SUMMARY");
  assert.equal((tracker.data as any)?.totalStockQuantity, 25);

  // Simulated 503 should be tracked in unavailableDomains without throwing
  const errResult = await exec("getExpenseSummary", {});
  assert.ok(errResult?.error);
  assert.ok(tracker.unavailableDomains.has("expenses"));

  await exec("getDailyAnalytics", {});
  await exec("getPendingPayments", {});
  assert.equal(tracker.responseType, "PAYMENT_SUMMARY");

  await exec("getFarmerOutstandingSummary", { hasPendingPayment: true, milkType: "COW" });
  await exec("getFarmerBusinessSummary", { farmerCode: 4 });
  await exec("getBusinessOverview", {});
  await exec("compareBusinessPeriods", {
    currentStartDate: "2026-12-07",
    currentEndDate: "2026-12-13",
    previousStartDate: "2026-11-30",
    previousEndDate: "2026-12-06",
  });
  assert.equal(tracker.responseType, "ANALYTICS");

  assert.equal(recordedRequests.length, 12);
  for (const r of recordedRequests) {
    assert.ok(r.token, "Every backend call must attach X-AI-Service-Token");
    const decoded = jwt.verify(r.token!, process.env.AI_INTERNAL_TOKEN_SECRET!, {
      algorithms: ["HS256"],
      audience: "dairy-backend-ai",
      issuer: "smart-dairy-ai-service",
    }) as jwt.JwtPayload;
    assert.equal(decoded.adminId, "dairy-999");
  }

  console.log("✅ ai-service Day 2 tests passed all assertions (12/12 tools verified)");
} finally {
  mockServer.close();
}
