import { CollectionShift } from "@prisma/client";
import jwt from "jsonwebtoken";
import { Router, Request, Response } from "express";
import { z } from "zod";
import admin from "../../config/firebase.js";
import { prisma } from "../../db/index.js";
import ApiError from "../../utils/ApiError.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import {
  buildMobileVariants,
  farmerAuthMiddleware,
  getFarmerJwtSecret,
  normalizeIndianMobile,
} from "./farmer.auth.middleware.js";
import {
  getFarmerAdvances,
  getFarmerFeedSales,
  getFarmerMilkEntries,
  getFarmerOverview,
  getFarmerSettlements,
} from "./farmerPortal.service.js";

const router = Router();

const otpLoginSchema = z.object({
  firebaseToken: z.string().trim().min(1, "firebaseToken is required"),
  mobile: z.string().trim().optional(),
});

async function getRegisteredDairiesForMobile(last10: string) {
  const variants = buildMobileVariants(last10);
  if (variants.length === 0) return [];

  const customers = await prisma.customer.findMany({
    where: {
      mobile: { in: variants },
      isActive: true,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      name: true,
      mobile: true,
      milkType: true,
      adminId: true,
      admin: {
        select: {
          id: true,
          dairyName: true,
          ownerName: true,
          village: true,
          taluka: true,
          district: true,
          state: true,
          mobile: true,
          accountStatus: true,
        },
      },
    },
  });

  return customers.map((c) => ({
    adminId: c.adminId,
    dairyName: c.admin.dairyName,
    ownerName: c.admin.ownerName,
    village: c.admin.village,
    taluka: c.admin.taluka,
    district: c.admin.district,
    state: c.admin.state,
    dairyMobile: c.admin.mobile,
    dairyStatus: c.admin.accountStatus,
    customerId: c.id,
    customerCode: c.code,
    customerName: c.name,
    milkType: c.milkType,
  }));
}

function getFarmerCookieOptions() {
  const isSecure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
  return {
    httpOnly: true,
    secure: isSecure,
    sameSite: (isSecure ? "none" : "lax") as "none" | "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

router.post(
  "/auth/otp-login",
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = otpLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid OTP login payload");
    }

    const decodedToken = await admin.auth().verifyIdToken(parsed.data.firebaseToken);
    const rawPhone = decodedToken.phone_number || parsed.data.mobile || "";
    const last10 = normalizeIndianMobile(rawPhone);

    if (!/^\d{10}$/.test(last10)) {
      throw new ApiError(400, "Valid 10-digit mobile number is required", {
        code: "INVALID_PHONE",
      });
    }

    const dairies = await getRegisteredDairiesForMobile(last10);
    const token = jwt.sign(
      { mobile: last10, scope: "FARMER" },
      getFarmerJwtSecret(),
      { expiresIn: "7d" }
    );

    res.cookie("farmerAccessToken", token, getFarmerCookieOptions());

    res.status(200).json(
      new ApiResponse(200, "Farmer authenticated via OTP", {
        mobile: last10,
        dairies,
      })
    );
  })
);

router.get(
  "/auth/me",
  farmerAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const mobile = req.farmer!.mobile;
    const dairies = await getRegisteredDairiesForMobile(mobile);

    res.status(200).json(
      new ApiResponse(200, "Farmer session verified", {
        mobile,
        dairies,
      })
    );
  })
);

router.post(
  "/auth/logout",
  asyncHandler(async (_req: Request, res: Response) => {
    const isSecure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
    res.clearCookie("farmerAccessToken", {
      httpOnly: true,
      secure: isSecure,
      sameSite: (isSecure ? "none" : "lax") as "none" | "lax",
      path: "/",
    });

    res.status(200).json(new ApiResponse(200, "Logged out successfully"));
  })
);

router.get(
  "/dairies",
  farmerAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const dairies = await getRegisteredDairiesForMobile(req.farmer!.mobile);

    res.status(200).json(
      new ApiResponse(200, "Registered dairies fetched", {
        mobile: req.farmer!.mobile,
        dairies,
      })
    );
  })
);

const dairyScopedQuerySchema = z.object({
  adminId: z.string().trim().min(1, "adminId query parameter is required"),
});

const milkEntriesQuerySchema = dairyScopedQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  shift: z.nativeEnum(CollectionShift).optional(),
});

router.get(
  "/overview",
  farmerAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = dairyScopedQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "adminId is required");
    }

    const overview = await getFarmerOverview(parsed.data.adminId, req.farmer!.mobile);
    res.status(200).json(new ApiResponse(200, "Farmer overview fetched", overview));
  })
);

router.get(
  "/milk-entries",
  farmerAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = milkEntriesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid query parameters");
    }

    const data = await getFarmerMilkEntries(parsed.data.adminId, req.farmer!.mobile, {
      page: parsed.data.page,
      limit: parsed.data.limit,
      from: parsed.data.from,
      to: parsed.data.to,
      shift: parsed.data.shift,
    });
    res.status(200).json(new ApiResponse(200, "Milk entries fetched", data));
  })
);

router.get(
  "/advances",
  farmerAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = dairyScopedQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "adminId is required");
    }

    const data = await getFarmerAdvances(parsed.data.adminId, req.farmer!.mobile);
    res.status(200).json(new ApiResponse(200, "Farmer advances fetched", data));
  })
);

router.get(
  "/feed-sales",
  farmerAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = dairyScopedQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "adminId is required");
    }

    const data = await getFarmerFeedSales(parsed.data.adminId, req.farmer!.mobile);
    res.status(200).json(new ApiResponse(200, "Farmer feed sales fetched", data));
  })
);

router.get(
  "/settlements",
  farmerAuthMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = dairyScopedQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "adminId is required");
    }

    const data = await getFarmerSettlements(parsed.data.adminId, req.farmer!.mobile);
    res.status(200).json(new ApiResponse(200, "Farmer bill settlements fetched", data));
  })
);

export default router;
