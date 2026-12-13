import { SubscriptionBillingCycle } from "@prisma/client";
import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/index.js";
import authMiddleware from "../../middleware/auth.middleware.js";
import ApiError from "../../utils/ApiError.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import {
  createRazorpayOrderForDairy,
  getEffectiveSubscription,
  getPlatformTrialSettings,
  verifyAndActivateRazorpayPayment,
} from "./subscription.service.js";

const router = Router();

const createOrderSchema = z.object({
  planId: z.string().trim().min(1, "planId is required"),
  billingCycle: z.nativeEnum(SubscriptionBillingCycle).default(SubscriptionBillingCycle.MONTHLY),
  mode: z.enum(["NEW", "EXTEND"]).optional().default("NEW"),
});

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1, "razorpay_order_id is required"),
  razorpay_payment_id: z.string().trim().min(1, "razorpay_payment_id is required"),
  razorpay_signature: z.string().trim().min(1, "razorpay_signature is required"),
});

router.get(
  "/plans",
  asyncHandler(async (_req: Request, res: Response) => {
    const [plans, trialSettings] = await Promise.all([
      prisma.subscriptionPlan.findMany({
        where: { isActive: true },
        orderBy: { priceMonthly: "asc" },
      }),
      getPlatformTrialSettings(),
    ]);
    res.status(200).json(
      new ApiResponse(200, "Active subscription plans fetched", {
        plans,
        trialSettings: {
          defaultTrialDays: trialSettings.defaultTrialDays,
          defaultTrialPlanCode: trialSettings.defaultTrialPlanCode,
        },
      })
    );
  })
);

router.get(
  "/status",
  authMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const adminId = req.user.id;
    const [status, payments] = await Promise.all([
      getEffectiveSubscription(adminId),
      prisma.subscriptionPayment.findMany({
        where: { adminId },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          amount: true,
          currency: true,
          paymentMethod: true,
          referenceNo: true,
          razorpayOrderId: true,
          razorpayPaymentId: true,
          verifiedAt: true,
          status: true,
          paidAt: true,
          notes: true,
        },
      }),
    ]);

    res.status(200).json(
      new ApiResponse(200, "Subscription status fetched", {
        ...status,
        payments,
      })
    );
  })
);

router.post(
  "/create-order",
  authMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid order payload");
    }

    const order = await createRazorpayOrderForDairy(
      req.user.id,
      parsed.data.planId,
      parsed.data.billingCycle,
      parsed.data.mode
    );

    res.status(200).json(new ApiResponse(200, "Razorpay order created", order));
  })
);

router.post(
  "/verify-payment",
  authMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid payment verification payload");
    }

    const result = await verifyAndActivateRazorpayPayment(req.user.id, {
      razorpayOrderId: parsed.data.razorpay_order_id,
      razorpayPaymentId: parsed.data.razorpay_payment_id,
      razorpaySignature: parsed.data.razorpay_signature,
    });

    res.status(200).json(new ApiResponse(200, "Payment verified and subscription activated", result));
  })
);

export default router;
