import { tool, type ToolSet } from "ai";
import { z } from "zod";
import type { GatewayIdentity } from "../middleware/gatewayAuth.js";
import { BackendAnalyticsClient, backendClient } from "../services/backendClient.js";

export type AssistantResponseType =
  | "TEXT"
  | "COLLECTION_SUMMARY"
  | "FARMER_DETAILS"
  | "PAYMENT_SUMMARY"
  | "INVENTORY_SUMMARY"
  | "ANALYTICS";

export interface ToolExecutionTracker {
  responseType: AssistantResponseType;
  data: Record<string, any> | null;
  availableDomains: Set<string>;
  unavailableDomains: Set<string>;
  onToolStarted?: (domain: string, toolName: string) => void;
  onToolCompleted?: (domain: string, toolName: string, success: boolean) => void;
}

export function createToolTracker(
  callbacks?: Pick<ToolExecutionTracker, "onToolStarted" | "onToolCompleted">
): ToolExecutionTracker {
  return {
    responseType: "TEXT",
    data: null,
    availableDomains: new Set<string>(),
    unavailableDomains: new Set<string>(),
    onToolStarted: callbacks?.onToolStarted,
    onToolCompleted: callbacks?.onToolCompleted,
  };
}

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .describe("Calendar date in YYYY-MM-DD format");

const paginationFields = {
  page: z.number().int().min(1).optional().describe("1-based page number"),
  limit: z.number().int().min(1).max(100).optional().describe("Items per page (1-100)"),
};

async function runTrackedTool<T extends Record<string, any>>(
  tracker: ToolExecutionTracker,
  domain: string,
  toolName: string,
  responseType: AssistantResponseType,
  fn: () => Promise<T>
): Promise<T | { error: string }> {
  tracker.onToolStarted?.(domain, toolName);
  try {
    const data = await fn();
    tracker.availableDomains.add(domain);
    tracker.responseType = responseType;
    tracker.data = data;
    tracker.onToolCompleted?.(domain, toolName, true);
    return data;
  } catch (err: any) {
    tracker.unavailableDomains.add(domain);
    tracker.onToolCompleted?.(domain, toolName, false);
    return { error: err?.message || `Failed to query ${domain}` };
  }
}

export function createDairyTools(
  identity: GatewayIdentity,
  tracker: ToolExecutionTracker,
  client: BackendAnalyticsClient = backendClient
): ToolSet {
  return {
    getTodayCollection: tool({
      description: "Get today's milk collection entries and totals for the dairy.",
      inputSchema: z.object(paginationFields),
      execute: async (input) =>
        runTrackedTool(tracker, "collection", "getTodayCollection", "COLLECTION_SUMMARY", () =>
          client.getTodayCollection(identity, input)
        ),
    }),

    getCollectionSummary: tool({
      description: "Get milk collection summary (litres, fat, snf, amount) for a date range.",
      inputSchema: z.object({
        startDate: isoDateSchema.optional(),
        endDate: isoDateSchema.optional(),
        ...paginationFields,
      }),
      execute: async (input) =>
        runTrackedTool(tracker, "collection", "getCollectionSummary", "COLLECTION_SUMMARY", () =>
          client.getCollectionSummary(identity, input)
        ),
    }),

    searchFarmers: tool({
      description: "Search registered farmers by name, numeric code, or mobile number.",
      inputSchema: z.object({
        q: z.string().trim().max(100).optional().describe("Farmer name, code, or mobile query"),
        ...paginationFields,
      }),
      execute: async (input) =>
        runTrackedTool(tracker, "farmers", "searchFarmers", "FARMER_DETAILS", () =>
          client.searchFarmers(identity, input)
        ),
    }),

    getFarmerLedger: tool({
      description: "Get a specific farmer's milk, feed, advance, and settlement ledger by ID or numeric code.",
      inputSchema: z.object({
        farmerIdOrCode: z.string().trim().min(1).max(64).describe("Farmer UUID or numeric code"),
        startDate: isoDateSchema.optional(),
        endDate: isoDateSchema.optional(),
      }),
      execute: async ({ farmerIdOrCode, startDate, endDate }) =>
        runTrackedTool(tracker, "farmers", "getFarmerLedger", "FARMER_DETAILS", () =>
          client.getFarmerLedger(identity, farmerIdOrCode, { startDate, endDate })
        ),
    }),

    getFeedStock: tool({
      description: "Get current cattle feed inventory, remaining stock quantities, and stock value.",
      inputSchema: z.object(paginationFields),
      execute: async (input) =>
        runTrackedTool(tracker, "feed", "getFeedStock", "INVENTORY_SUMMARY", () =>
          client.getFeedStock(identity, input)
        ),
    }),

    getExpenseSummary: tool({
      description: "Get dairy expense and outflow summary (feed purchases, advances, settlements) for a date range.",
      inputSchema: z.object({
        startDate: isoDateSchema.optional(),
        endDate: isoDateSchema.optional(),
        ...paginationFields,
      }),
      execute: async (input) =>
        runTrackedTool(tracker, "expenses", "getExpenseSummary", "ANALYTICS", () =>
          client.getExpenseSummary(identity, input)
        ),
    }),

    getDailyAnalytics: tool({
      description: "Get day-by-day milk collection and financial analytics over a date range.",
      inputSchema: z.object({
        startDate: isoDateSchema.optional(),
        endDate: isoDateSchema.optional(),
        ...paginationFields,
      }),
      execute: async (input) =>
        runTrackedTool(tracker, "analytics", "getDailyAnalytics", "ANALYTICS", () =>
          client.getDailyAnalytics(identity, input)
        ),
    }),

    getPendingPayments: tool({
      description: "Get unsettled farmer milk payouts and pending payment balances.",
      inputSchema: z.object(paginationFields),
      execute: async (input) =>
        runTrackedTool(tracker, "payments", "getPendingPayments", "PAYMENT_SUMMARY", () =>
          client.getPendingPayments(identity, input)
        ),
    }),

    getFarmerOutstandingSummary: tool({
      description: "Get filterable summary of farmers with outstanding feed credit, advances, or pending payments.",
      inputSchema: z.object({
        farmerId: z.string().trim().min(1).max(64).optional(),
        farmerCode: z.number().int().min(1).optional(),
        startDate: isoDateSchema.optional(),
        endDate: isoDateSchema.optional(),
        hasMilkCollection: z.boolean().optional(),
        hasOutstandingFeed: z.boolean().optional(),
        hasOutstandingAdvance: z.boolean().optional(),
        hasPendingPayment: z.boolean().optional(),
        purchasedFeedOnCreditInPeriod: z.boolean().optional(),
        milkType: z.enum(["COW", "BUFFALO"]).optional(),
        sortBy: z
          .enum([
            "milkQuantity",
            "milkCollectionAmount",
            "feedOutstanding",
            "advanceOutstanding",
            "pendingPayment",
            "farmerCode",
            "farmerName",
          ])
          .optional(),
        sortOrder: z.enum(["asc", "desc"]).optional(),
        ...paginationFields,
      }),
      execute: async (input) =>
        runTrackedTool(tracker, "payments", "getFarmerOutstandingSummary", "PAYMENT_SUMMARY", () =>
          client.getFarmerOutstandingSummary(identity, input)
        ),
    }),

    getFarmerBusinessSummary: tool({
      description: "Get comprehensive business summary for one farmer by farmerId or numeric farmerCode.",
      inputSchema: z
        .object({
          farmerId: z.string().trim().min(1).max(64).optional(),
          farmerCode: z.number().int().min(1).optional(),
          startDate: isoDateSchema.optional(),
          endDate: isoDateSchema.optional(),
        })
        .refine((d) => Boolean(d.farmerId || d.farmerCode), {
          message: "Either farmerId or farmerCode is required",
        }),
      execute: async (input) =>
        runTrackedTool(tracker, "farmers", "getFarmerBusinessSummary", "FARMER_DETAILS", () =>
          client.getFarmerBusinessSummary(identity, input)
        ),
    }),

    getBusinessOverview: tool({
      description: "Get overall dairy business overview (collections, payouts, feed sales, advances) for a period.",
      inputSchema: z.object({
        startDate: isoDateSchema.optional(),
        endDate: isoDateSchema.optional(),
      }),
      execute: async (input) =>
        runTrackedTool(tracker, "analytics", "getBusinessOverview", "ANALYTICS", () =>
          client.getBusinessOverview(identity, input)
        ),
    }),

    compareBusinessPeriods: tool({
      description: "Compare dairy business metrics between a current date range and a previous date range.",
      inputSchema: z.object({
        currentStartDate: isoDateSchema,
        currentEndDate: isoDateSchema,
        previousStartDate: isoDateSchema,
        previousEndDate: isoDateSchema,
      }),
      execute: async (input) =>
        runTrackedTool(tracker, "analytics", "compareBusinessPeriods", "ANALYTICS", () =>
          client.compareBusinessPeriods(identity, input)
        ),
    }),
  };
}
