import { SuperAdminRole } from "@prisma/client";
import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/index.js";
import ApiError from "../../utils/ApiError.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import { getPlatformTrialSettings } from "../subscription/subscription.service.js";
import {
  requireSuperAdminRoles,
  superAdminAuthMiddleware,
} from "./superAdmin.auth.middleware.js";

const router = Router();

router.use(superAdminAuthMiddleware);

const updateSettingsSchema = z.object({
  defaultTrialDays: z.coerce.number().int().min(1).max(365),
  defaultTrialPlanCode: z.string().trim().min(2).max(32).transform((v) => v.toUpperCase()),
});

router.get(
  "/",
  asyncHandler(async (_req: Request, res: Response) => {
    const settings = await getPlatformTrialSettings();
    res.status(200).json(new ApiResponse(200, "Platform settings fetched", { settings }));
  })
);

router.patch(
  "/",
  requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = updateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid settings payload");
    }

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { code: parsed.data.defaultTrialPlanCode },
      select: { id: true },
    });
    if (!plan) {
      throw new ApiError(404, `Plan '${parsed.data.defaultTrialPlanCode}' not found`);
    }

    const settings = await prisma.$transaction(async (tx) => {
      const updated = await tx.platformSetting.upsert({
        where: { id: "default" },
        update: {
          defaultTrialDays: parsed.data.defaultTrialDays,
          defaultTrialPlanCode: parsed.data.defaultTrialPlanCode,
          updatedById: req.superAdmin!.id,
        },
        create: {
          id: "default",
          defaultTrialDays: parsed.data.defaultTrialDays,
          defaultTrialPlanCode: parsed.data.defaultTrialPlanCode,
          updatedById: req.superAdmin!.id,
        },
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "UPDATE_TRIAL_SETTINGS",
          targetType: "PlatformSetting",
          targetId: "default",
          details: parsed.data,
          ipAddress: req.ip,
        },
      });

      return updated;
    });

    res.status(200).json(new ApiResponse(200, "Platform trial settings updated", { settings }));
  })
);

export default router;
