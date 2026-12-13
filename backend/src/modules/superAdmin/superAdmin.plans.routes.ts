import { SuperAdminRole } from "@prisma/client";
import { Router, Request, Response } from "express";
import { prisma } from "../../db/index.js";
import ApiError from "../../utils/ApiError.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import {
  requireSuperAdminRoles,
  superAdminAuthMiddleware,
} from "./superAdmin.auth.middleware.js";
import { createPlanSchema, updatePlanSchema } from "./superAdmin.validation.js";

const router = Router();

router.use(superAdminAuthMiddleware);

router.get(
  "/",
  asyncHandler(async (_req: Request, res: Response) => {
    const plans = await prisma.subscriptionPlan.findMany({
      orderBy: { priceMonthly: "asc" },
      include: {
        _count: {
          select: { subscriptions: true },
        },
      },
    });
    res.status(200).json(new ApiResponse(200, "Subscription plans fetched", { plans }));
  })
);

router.post(
  "/",
  requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = createPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid plan payload");
    }

    const existing = await prisma.subscriptionPlan.findUnique({
      where: { code: parsed.data.code },
      select: { id: true },
    });
    if (existing) {
      throw new ApiError(409, `Plan with code '${parsed.data.code}' already exists`, {
        code: "DUPLICATE_PLAN_CODE",
      });
    }

    const plan = await prisma.$transaction(async (tx) => {
      const created = await tx.subscriptionPlan.create({
        data: parsed.data,
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "CREATE_PLAN",
          targetType: "SubscriptionPlan",
          targetId: created.id,
          details: { code: created.code, name: created.name },
          ipAddress: req.ip,
        },
      });

      return created;
    });

    res.status(201).json(new ApiResponse(201, "Subscription plan created", { plan }));
  })
);

router.patch(
  "/:id",
  requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id);
    const parsed = updatePlanSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid plan update payload");
    }

    const existing = await prisma.subscriptionPlan.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new ApiError(404, "Subscription plan not found", { code: "PLAN_NOT_FOUND" });
    }

    const plan = await prisma.$transaction(async (tx) => {
      const updated = await tx.subscriptionPlan.update({
        where: { id },
        data: parsed.data,
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "UPDATE_PLAN",
          targetType: "SubscriptionPlan",
          targetId: id,
          details: parsed.data as any,
          ipAddress: req.ip,
        },
      });

      return updated;
    });

    res.status(200).json(new ApiResponse(200, "Subscription plan updated", { plan }));
  })
);

export default router;
