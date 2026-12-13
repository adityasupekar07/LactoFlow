import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/index.js";
import ApiError from "../../utils/ApiError.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import {
  getSuperAdminJwtSecret,
  superAdminAuthMiddleware,
} from "./superAdmin.auth.middleware.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

function getSuperAdminCookieOptions() {
  const isSecure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
  return {
    httpOnly: true,
    secure: isSecure,
    sameSite: (isSecure ? "none" : "lax") as "none" | "lax",
    path: "/",
    maxAge: 1000 * 60 * 60 * 12, // 12 hours
  };
}

router.post(
  "/login",
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid login payload", {
        code: "INVALID_LOGIN_INPUT",
      });
    }

    const email = parsed.data.email.toLowerCase();
    const superAdmin = await prisma.superAdmin.findUnique({
      where: { email },
    });

    if (!superAdmin) {
      throw new ApiError(401, "Invalid email or password", {
        code: "INVALID_CREDENTIALS",
      });
    }

    if (!superAdmin.isActive) {
      throw new ApiError(403, "Super Admin account is disabled", {
        code: "SUPER_ADMIN_DISABLED",
      });
    }

    const isValid = await bcrypt.compare(parsed.data.password, superAdmin.password);
    if (!isValid) {
      throw new ApiError(401, "Invalid email or password", {
        code: "INVALID_CREDENTIALS",
      });
    }

    await prisma.superAdmin.update({
      where: { id: superAdmin.id },
      data: { lastLoginAt: new Date() },
    });

    await prisma.superAdminAuditLog.create({
      data: {
        superAdminId: superAdmin.id,
        action: "SUPER_ADMIN_LOGIN",
        targetType: "SuperAdmin",
        targetId: superAdmin.id,
        ipAddress: req.ip,
      },
    });

    const token = jwt.sign(
      {
        id: superAdmin.id,
        role: superAdmin.role,
        scope: "SUPER_ADMIN",
      },
      getSuperAdminJwtSecret(),
      { algorithm: "HS256", expiresIn: "12h" }
    );

    res.cookie("superAdminAccessToken", token, getSuperAdminCookieOptions());

    res.status(200).json(
      new ApiResponse(200, "Super Admin login successful", {
        superAdmin: {
          id: superAdmin.id,
          name: superAdmin.name,
          email: superAdmin.email,
          role: superAdmin.role,
        },
      })
    );
  })
);

router.post(
  "/logout",
  asyncHandler(async (_req: Request, res: Response) => {
    const opts = getSuperAdminCookieOptions();
    res.clearCookie("superAdminAccessToken", {
      httpOnly: opts.httpOnly,
      secure: opts.secure,
      sameSite: opts.sameSite,
      path: opts.path,
    });
    res.status(200).json(new ApiResponse(200, "Logged out successfully", null));
  })
);

router.get(
  "/me",
  superAdminAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json(
      new ApiResponse(200, "Super Admin session active", {
        superAdmin: req.superAdmin,
      })
    );
  })
);

export default router;
