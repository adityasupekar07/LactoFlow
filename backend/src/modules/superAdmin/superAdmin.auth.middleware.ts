import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { SuperAdminRole } from "@prisma/client";
import { prisma } from "../../db/index.js";
import ApiError from "../../utils/ApiError.js";
import asyncHandler from "../../utils/asyncHandler.js";

export interface SuperAdminJwtPayload {
  id: string;
  role: SuperAdminRole;
  scope: "SUPER_ADMIN";
}

export interface SuperAdminContext {
  id: string;
  name: string;
  email: string;
  role: SuperAdminRole;
}

declare global {
  namespace Express {
    interface Request {
      superAdmin?: SuperAdminContext;
    }
  }
}

export function getSuperAdminJwtSecret(): string {
  const secret = process.env.SUPER_ADMIN_JWT_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new ApiError(500, "Super Admin JWT secret is not configured", {
      code: "SERVER_CONFIG_ERROR",
    });
  }
  return secret;
}

export const superAdminAuthMiddleware = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    let token: string | undefined = req.cookies?.superAdminAccessToken;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      throw new ApiError(401, "Super Admin authentication required", {
        code: "SUPER_ADMIN_UNAUTHORIZED",
      });
    }

    let decoded: SuperAdminJwtPayload;
    try {
      decoded = jwt.verify(token, getSuperAdminJwtSecret(), {
        algorithms: ["HS256"],
      }) as SuperAdminJwtPayload;
    } catch {
      throw new ApiError(401, "Invalid or expired Super Admin session", {
        code: "SUPER_ADMIN_INVALID_TOKEN",
      });
    }

    if (decoded.scope !== "SUPER_ADMIN" || !decoded.id) {
      throw new ApiError(403, "Invalid token scope for Super Admin access", {
        code: "SUPER_ADMIN_FORBIDDEN_SCOPE",
      });
    }

    const admin = await prisma.superAdmin.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!admin || !admin.isActive) {
      throw new ApiError(403, "Super Admin account is disabled or does not exist", {
        code: "SUPER_ADMIN_DISABLED",
      });
    }

    req.superAdmin = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };

    next();
  }
);

export function requireSuperAdminRoles(...allowedRoles: SuperAdminRole[]) {
  const allowed = new Set(allowedRoles);
  return (req: Request, _res: Response, next: NextFunction) => {
    const role = req.superAdmin?.role;
    if (!role || !allowed.has(role)) {
      return next(
        new ApiError(403, "Insufficient Super Admin role permissions", {
          code: "SUPER_ADMIN_FORBIDDEN_ROLE",
        })
      );
    }
    return next();
  };
}
