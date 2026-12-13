import logger from "../config/logger.js";
import { prisma } from "../db/index.js";

export type DairyEventType =
  | "MILK_ENTRY_CREATED"
  | "BILL_SETTLEMENT_FINALIZED"
  | "ADVANCE_RECORDED"
  | "FEED_SALE_CREATED";

export interface DairyEvent {
  eventId: string;
  eventType: DairyEventType;
  adminId: string;
  dairyName?: string;
  customer: {
    code: number;
    name: string;
    mobile: string | null;
    email?: string | null;
  };
  data: Record<string, unknown>;
}

export async function dispatchDairyEvent(event: DairyEvent): Promise<void> {
  try {
    const baseUrl = process.env.N8N_WEBHOOK_BASE_URL?.trim();
    const secret = process.env.N8N_WEBHOOK_SECRET?.trim();

    if (!baseUrl || !secret) {
      logger.debug("n8n webhook skipped: N8N_WEBHOOK_BASE_URL or N8N_WEBHOOK_SECRET not configured", {
        eventId: event.eventId,
        eventType: event.eventType,
      });
      return;
    }

    let dairyName = event.dairyName;
    if (!dairyName) {
      const admin = await prisma.admin.findUnique({
        where: { id: event.adminId },
        select: { dairyName: true },
      });
      dairyName = admin?.dairyName || "Smart Dairy";
    }

    const payload = {
      ...event,
      dairyName,
      customer: {
        code: event.customer.code,
        name: event.customer.name,
        mobile: event.customer.mobile ?? null,
        email: event.customer.email ?? null,
      },
    };

    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/dairy-events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Secret": secret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new Error(`n8n webhook failed with status ${response.status}`);
    }

    logger.info("Dairy event dispatched to n8n", {
      eventId: event.eventId,
      eventType: event.eventType,
      adminId: event.adminId,
    });
  } catch (error: any) {
    logger.error("Dairy event dispatch failed", {
      eventId: event.eventId,
      eventType: event.eventType,
      error: error?.message || String(error),
    });
  }
}
