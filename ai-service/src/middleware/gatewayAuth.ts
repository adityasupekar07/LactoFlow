import crypto from "node:crypto";
import { NextFunction, Request, Response } from "express";
import { getEnv } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export interface GatewayIdentity {
  dairyId: string;
  userId: string;
  role: "OWNER" | "ADMIN" | "MANAGER" | "OPERATOR" | "ACCOUNTANT";
  requestId: string;
}

declare global {
  namespace Express {
    interface Request {
      gatewayIdentity?: GatewayIdentity;
    }
  }
}

const ALLOWED_ROLES = new Set(["OWNER", "ADMIN", "MANAGER", "OPERATOR", "ACCOUNTANT"]);

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies requests proxied from node-backend using X-API-KEY and extracts
 * immutable tenant/user identity headers (X-DAIRY-ID, X-USER-ID, X-USER-ROLE).
 */
export function gatewayAuthMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const env = getEnv();
  const providedKey = String(req.headers["x-api-key"] || "").trim();

  if (!providedKey || !timingSafeMatch(providedKey, env.APP_SECURITY_API_KEY)) {
    return next(new ApiError(401, "Invalid or missing AI service API key", "INVALID_API_KEY"));
  }

  const dairyId = String(req.headers["x-dairy-id"] || "").trim();
  const userId = String(req.headers["x-user-id"] || dairyId).trim();
  const rawRole = String(req.headers["x-user-role"] || "OWNER").trim().toUpperCase();
  const requestId =
    String(req.headers["x-request-id"] || "").trim() || crypto.randomUUID();

  if (!dairyId) {
    return next(new ApiError(400, "Missing X-DAIRY-ID tenant header", "MISSING_TENANT_HEADER"));
  }

  if (!ALLOWED_ROLES.has(rawRole)) {
    return next(new ApiError(403, "Invalid X-USER-ROLE header", "FORBIDDEN_ROLE"));
  }

  req.gatewayIdentity = {
    dairyId,
    userId,
    role: rawRole as GatewayIdentity["role"],
    requestId,
  };

  next();
}
