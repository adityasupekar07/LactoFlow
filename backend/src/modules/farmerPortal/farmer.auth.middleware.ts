import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import ApiError from "../../utils/ApiError.js";
import asyncHandler from "../../utils/asyncHandler.js";

export interface FarmerJwtPayload {
  mobile: string;
  scope: "FARMER";
}

export interface FarmerContext {
  mobile: string;
}

declare global {
  namespace Express {
    interface Request {
      farmer?: FarmerContext;
    }
  }
}

export function normalizeIndianMobile(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function buildMobileVariants(last10: string): string[] {
  const clean = normalizeIndianMobile(last10);
  if (!clean) return [];
  return Array.from(new Set([clean, `+91${clean}`, `91${clean}`, `0${clean}`]));
}

export function getFarmerJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new ApiError(500, "JWT secret is not configured", {
      code: "SERVER_CONFIG_ERROR",
    });
  }
  return secret;
}

export const farmerAuthMiddleware = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    let token: string | undefined = req.cookies?.farmerAccessToken;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      throw new ApiError(401, "Unauthorized. Please log in with your mobile number and OTP.", {
        code: "FARMER_NO_TOKEN",
      });
    }

    let decoded: FarmerJwtPayload;
    try {
      decoded = jwt.verify(token, getFarmerJwtSecret()) as FarmerJwtPayload;
    } catch {
      throw new ApiError(401, "Session expired or invalid. Please log in again.", {
        code: "FARMER_INVALID_TOKEN",
      });
    }

    if (!decoded || decoded.scope !== "FARMER" || !decoded.mobile) {
      throw new ApiError(401, "Invalid farmer session token.", {
        code: "FARMER_INVALID_SCOPE",
      });
    }

    req.farmer = { mobile: normalizeIndianMobile(decoded.mobile) };
    next();
  }
);
