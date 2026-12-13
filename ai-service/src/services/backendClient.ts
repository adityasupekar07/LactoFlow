import { getEnv } from "../config/env.js";
import { logger } from "../config/logger.js";
import type { GatewayIdentity } from "../middleware/gatewayAuth.js";
import { ApiError } from "../utils/ApiError.js";
import { signInternalServiceToken } from "./internalAuth.js";

export type QueryValue = string | number | boolean | undefined | null;

function buildQueryString(params?: Record<string, QueryValue>): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export class BackendAnalyticsClient {
  private readonly explicitBaseUrl?: string;
  private readonly timeoutMs: number;

  constructor(baseUrl?: string, timeoutMs = 10000) {
    this.explicitBaseUrl = baseUrl?.replace(/\/+$/, "");
    this.timeoutMs = timeoutMs;
  }

  private resolveBaseUrl(): string {
    return (this.explicitBaseUrl || getEnv().DAIRY_BACKEND_BASE_URL).replace(/\/+$/, "");
  }

  async get<T = Record<string, unknown>>(
    path: string,
    identity: GatewayIdentity,
    query?: Record<string, QueryValue>
  ): Promise<T> {
    const url = `${this.resolveBaseUrl()}/api/v1/ai${path}${buildQueryString(query)}`;
    const token = signInternalServiceToken(identity);
    const startTime = Date.now();

    let response: globalThis.Response;
    try {
      response = await fetch(url, {
        method: "GET",
        headers: {
          "X-AI-Service-Token": token,
          "X-Request-ID": identity.requestId,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err: any) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      logger.error("Backend analytics request failed", {
        path,
        dairyId: identity.dairyId,
        requestId: identity.requestId,
        isTimeout,
        error: err?.message,
      });
      throw new ApiError(
        isTimeout ? 504 : 503,
        isTimeout ? "Dairy backend analytics timed out" : "Dairy backend analytics unavailable",
        isTimeout ? "BACKEND_TIMEOUT" : "BACKEND_UNAVAILABLE"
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
      logger.warn("Backend analytics returned error", {
        path,
        statusCode: response.status,
        dairyId: identity.dairyId,
        requestId: identity.requestId,
      });
      throw new ApiError(
        response.status,
        parsed?.message || `Backend analytics error (${response.status})`,
        parsed?.code || "BACKEND_ANALYTICS_ERROR"
      );
    }

    logger.debug("Backend analytics call succeeded", {
      path,
      dairyId: identity.dairyId,
      requestId: identity.requestId,
      durationMs: Date.now() - startTime,
    });

    return (parsed?.data !== undefined ? parsed.data : parsed) as T;
  }

  getTodayCollection(identity: GatewayIdentity, query?: { page?: number; limit?: number }) {
    return this.get("/collection/today", identity, query);
  }

  getCollectionSummary(
    identity: GatewayIdentity,
    query?: { startDate?: string; endDate?: string; page?: number; limit?: number }
  ) {
    return this.get("/collection/summary", identity, query);
  }

  searchFarmers(
    identity: GatewayIdentity,
    query?: { q?: string; page?: number; limit?: number }
  ) {
    return this.get("/farmers/search", identity, query);
  }

  getFarmerLedger(
    identity: GatewayIdentity,
    farmerIdOrCode: string,
    query?: { startDate?: string; endDate?: string }
  ) {
    return this.get(`/farmers/${encodeURIComponent(farmerIdOrCode)}/ledger`, identity, query);
  }

  getFeedStock(identity: GatewayIdentity, query?: { page?: number; limit?: number }) {
    return this.get("/feed/stock", identity, query);
  }

  getExpenseSummary(
    identity: GatewayIdentity,
    query?: { startDate?: string; endDate?: string; page?: number; limit?: number }
  ) {
    return this.get("/expenses/summary", identity, query);
  }

  getDailyAnalytics(
    identity: GatewayIdentity,
    query?: { startDate?: string; endDate?: string; page?: number; limit?: number }
  ) {
    return this.get("/analytics/daily", identity, query);
  }

  getPendingPayments(identity: GatewayIdentity, query?: { page?: number; limit?: number }) {
    return this.get("/payments/pending", identity, query);
  }

  getFarmerOutstandingSummary(
    identity: GatewayIdentity,
    query?: {
      farmerId?: string;
      farmerCode?: number;
      startDate?: string;
      endDate?: string;
      hasMilkCollection?: boolean;
      hasOutstandingFeed?: boolean;
      hasOutstandingAdvance?: boolean;
      hasPendingPayment?: boolean;
      purchasedFeedOnCreditInPeriod?: boolean;
      milkType?: "COW" | "BUFFALO";
      sortBy?: string;
      sortOrder?: "asc" | "desc";
      page?: number;
      limit?: number;
    }
  ) {
    return this.get("/analytics/farmer-outstanding-summary", identity, query);
  }

  getFarmerBusinessSummary(
    identity: GatewayIdentity,
    query: {
      farmerId?: string;
      farmerCode?: number;
      startDate?: string;
      endDate?: string;
    }
  ) {
    return this.get("/analytics/farmer-business-summary", identity, query);
  }

  getBusinessOverview(
    identity: GatewayIdentity,
    query?: { startDate?: string; endDate?: string }
  ) {
    return this.get("/analytics/business-overview", identity, query);
  }

  compareBusinessPeriods(
    identity: GatewayIdentity,
    query: {
      currentStartDate: string;
      currentEndDate: string;
      previousStartDate: string;
      previousEndDate: string;
    }
  ) {
    return this.get("/analytics/period-comparison", identity, query);
  }
}

export const backendClient = new BackendAnalyticsClient();
