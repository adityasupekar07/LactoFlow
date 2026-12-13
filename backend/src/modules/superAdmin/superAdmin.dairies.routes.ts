import {
  DairyAccountStatus,
  SubscriptionBillingCycle,
  SubscriptionPaymentStatus,
  SubscriptionStatus,
  SuperAdminRole,
} from "@prisma/client";
import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/index.js";
import { cache } from "../../services/cache.service.js";
import ApiError from "../../utils/ApiError.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import { cacheKeys } from "../../utils/cacheKeys.js";
import {
  calculateDaysRemaining,
  getPlatformTrialSettings,
} from "../subscription/subscription.service.js";
import {
  requireSuperAdminRoles,
  superAdminAuthMiddleware,
} from "./superAdmin.auth.middleware.js";
import {
  listDairiesQuerySchema,
  renewSubscriptionSchema,
  updateDairySchema,
} from "./superAdmin.validation.js";

const router = Router();

router.use(superAdminAuthMiddleware);

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = listDairiesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid query parameters");
    }

    const { page, limit, search, accountStatus, planId } = parsed.data;
    const where: any = {};

    if (accountStatus) {
      where.accountStatus = accountStatus;
    }

    if (search) {
      where.OR = [
        { dairyName: { contains: search, mode: "insensitive" } },
        { ownerName: { contains: search, mode: "insensitive" } },
        { mobile: { contains: search, mode: "insensitive" } },
        { district: { contains: search, mode: "insensitive" } },
        { village: { contains: search, mode: "insensitive" } },
      ];
    }

    if (planId) {
      where.subscriptions = {
        some: {
          planId,
          status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] },
        },
      };
    }

    const [total, dairies] = await Promise.all([
      prisma.admin.count({ where }),
      prisma.admin.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          ownerName: true,
          mobile: true,
          dairyName: true,
          village: true,
          taluka: true,
          district: true,
          state: true,
          collectionType: true,
          milkType: true,
          paymentPeriod: true,
          accountStatus: true,
          statusReason: true,
          createdAt: true,
          _count: {
            select: {
              customers: true,
              rateCharts: true,
              billSettlements: true,
            },
          },
          subscriptions: {
            orderBy: { endDate: "desc" },
            take: 1,
            include: {
              plan: {
                select: { id: true, name: true, code: true, priceMonthly: true, priceYearly: true },
              },
            },
          },
        },
      }),
    ]);

    const dairiesWithRemaining = dairies.map((d) => ({
      ...d,
      daysRemaining: calculateDaysRemaining(d.subscriptions?.[0]?.endDate),
    }));

    res.status(200).json(
      new ApiResponse(200, "Dairies fetched", {
        dairies: dairiesWithRemaining,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      })
    );
  })
);

router.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id);
    const [dairy, milkAgg] = await Promise.all([
      prisma.admin.findUnique({
        where: { id },
        select: {
          id: true,
          ownerName: true,
          mobile: true,
          dairyName: true,
          village: true,
          taluka: true,
          district: true,
          state: true,
          collectionType: true,
          milkType: true,
          collectionShift: true,
          paymentPeriod: true,
          accountStatus: true,
          statusReason: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              customers: true,
              rateCharts: true,
              billSettlements: true,
              foodSales: true,
              advances: true,
            },
          },
          subscriptions: {
            orderBy: { createdAt: "desc" },
            include: {
              plan: true,
            },
          },
          subscriptionPayments: {
            orderBy: { paidAt: "desc" },
            take: 25,
            include: {
              recordedBy: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      }),
      prisma.milkEntry.aggregate({
        where: { customer: { adminId: id }, isReversed: false },
        _sum: { quantity: true, totalAmount: true },
        _count: { _all: true },
      }),
    ]);

    if (!dairy) {
      throw new ApiError(404, "Registered dairy not found", { code: "DAIRY_NOT_FOUND" });
    }

    const daysRemaining = calculateDaysRemaining(dairy.subscriptions?.[0]?.endDate);

    res.status(200).json(
      new ApiResponse(200, "Dairy details fetched", {
        dairy: {
          ...dairy,
          daysRemaining,
          milkStats: {
            totalEntries: milkAgg._count._all,
            totalLitres: Number(milkAgg._sum.quantity || 0),
            totalAmount: Number(milkAgg._sum.totalAmount || 0),
          },
        },
      })
    );
  })
);

router.patch(
  "/:id",
  requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id);
    const parsed = updateDairySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid dairy update payload");
    }

    const existing = await prisma.admin.findUnique({
      where: { id },
      select: { id: true, accountStatus: true, mobile: true },
    });
    if (!existing) {
      throw new ApiError(404, "Registered dairy not found", { code: "DAIRY_NOT_FOUND" });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const dairy = await tx.admin.update({
        where: { id },
        data: parsed.data,
        select: {
          id: true,
          ownerName: true,
          mobile: true,
          dairyName: true,
          village: true,
          taluka: true,
          district: true,
          state: true,
          accountStatus: true,
          statusReason: true,
          updatedAt: true,
        },
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "UPDATE_DAIRY",
          targetType: "Admin",
          targetId: id,
          details: parsed.data as any,
          ipAddress: req.ip,
        },
      });

      return dairy;
    });

    await Promise.all([
      cache.del(cacheKeys.adminSession(id)),
      cache.del(cacheKeys.adminByMobile(existing.mobile)),
    ]);

    res.status(200).json(new ApiResponse(200, "Dairy updated successfully", { dairy: updated }));
  })
);

router.post(
  "/:id/subscriptions/renew",
  requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN, SuperAdminRole.BILLING_ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const adminId = String(req.params.id);
    const parsed = renewSubscriptionSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid renewal payload");
    }

    const [dairy, plan, trialSettings, priorPaidCount] = await Promise.all([
      prisma.admin.findUnique({ where: { id: adminId }, select: { id: true, mobile: true } }),
      prisma.subscriptionPlan.findUnique({ where: { id: parsed.data.planId } }),
      getPlatformTrialSettings(),
      prisma.subscriptionPayment.count({
        where: { adminId, status: SubscriptionPaymentStatus.PAID },
      }),
    ]);

    if (!dairy) {
      throw new ApiError(404, "Registered dairy not found", { code: "DAIRY_NOT_FOUND" });
    }
    if (!plan) {
      throw new ApiError(404, "Subscription plan not found", { code: "PLAN_NOT_FOUND" });
    }

    const months =
      parsed.data.durationMonths ??
      (parsed.data.billingCycle === SubscriptionBillingCycle.YEARLY ? 12 : 1);

    const defaultAmount =
      parsed.data.billingCycle === SubscriptionBillingCycle.YEARLY
        ? Number(plan.priceYearly)
        : Number(plan.priceMonthly) * months;
    const paymentAmount = parsed.data.amount ?? defaultAmount;

    const bonusTrialDays =
      priorPaidCount === 0 && paymentAmount > 0 && trialSettings.defaultTrialDays > 0
        ? trialSettings.defaultTrialDays
        : 0;

    const now = new Date();
    const endDate = new Date(now);
    endDate.setMonth(endDate.getMonth() + months);
    if (bonusTrialDays > 0) {
      endDate.setDate(endDate.getDate() + bonusTrialDays);
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.dairySubscription.updateMany({
        where: {
          adminId,
          status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] },
        },
        data: { status: SubscriptionStatus.EXPIRED },
      });

      const subscription = await tx.dairySubscription.create({
        data: {
          adminId,
          planId: plan.id,
          status: SubscriptionStatus.ACTIVE,
          billingCycle: parsed.data.billingCycle,
          startDate: now,
          endDate,
          autoRenew: parsed.data.autoRenew ?? false,
          notes: parsed.data.notes,
        },
        include: { plan: true },
      });

      await tx.admin.update({
        where: { id: adminId },
        data: {
          accountStatus: DairyAccountStatus.ACTIVE,
          statusReason: null,
        },
      });

      let payment = null;
      if (paymentAmount > 0) {
        payment = await tx.subscriptionPayment.create({
          data: {
            subscriptionId: subscription.id,
            adminId,
            amount: paymentAmount,
            paymentMethod: parsed.data.paymentMethod,
            referenceNo: parsed.data.referenceNo,
            status: SubscriptionPaymentStatus.PAID,
            paidAt: now,
            notes: parsed.data.notes || `Subscription renewed (${plan.name})`,
            recordedById: req.superAdmin!.id,
          },
        });
      }

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "RENEW_SUBSCRIPTION",
          targetType: "DairySubscription",
          targetId: subscription.id,
          details: {
            adminId,
            planCode: plan.code,
            billingCycle: parsed.data.billingCycle,
            months,
            amount: paymentAmount,
          },
          ipAddress: req.ip,
        },
      });

      return { subscription, payment };
    });

    await Promise.all([
      cache.del(cacheKeys.adminSession(adminId)),
      cache.del(cacheKeys.adminByMobile(dairy.mobile)),
    ]);

    res.status(200).json(new ApiResponse(200, "Subscription renewed successfully", result));
  })
);

const extendAccessSchema = z.object({
  extendUntilDate: z.string().trim().min(1, "extendUntilDate is required"),
  notes: z.string().trim().max(500).optional(),
});

router.post(
  "/:id/subscriptions/extend",
  requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN, SuperAdminRole.BILLING_ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const adminId = String(req.params.id);
    const parsed = extendAccessSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid extension payload");
    }

    const rawDate = parsed.data.extendUntilDate;
    const targetEndDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? new Date(`${rawDate}T23:59:59.999`)
      : new Date(rawDate);

    if (Number.isNaN(targetEndDate.getTime())) {
      throw new ApiError(400, "Invalid extendUntilDate format");
    }
    if (targetEndDate.getTime() <= Date.now()) {
      throw new ApiError(400, "Extension date must be in the future");
    }

    const dairy = await prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        mobile: true,
        subscriptions: {
          orderBy: { endDate: "desc" },
          take: 1,
        },
      },
    });

    if (!dairy) {
      throw new ApiError(404, "Registered dairy not found", { code: "DAIRY_NOT_FOUND" });
    }

    const latestSub = dairy.subscriptions?.[0];
    const now = new Date();

    const subscription = await prisma.$transaction(async (tx) => {
      let updatedSub;
      let nextAdminStatus: DairyAccountStatus = DairyAccountStatus.ACTIVE;

      if (latestSub) {
        const nextSubStatus =
          latestSub.status === SubscriptionStatus.TRIAL
            ? SubscriptionStatus.TRIAL
            : SubscriptionStatus.ACTIVE;
        nextAdminStatus =
          nextSubStatus === SubscriptionStatus.TRIAL
            ? DairyAccountStatus.TRIAL
            : DairyAccountStatus.ACTIVE;

        updatedSub = await tx.dairySubscription.update({
          where: { id: latestSub.id },
          data: {
            endDate: targetEndDate,
            status: nextSubStatus,
            notes: parsed.data.notes
              ? `${latestSub.notes ? `${latestSub.notes} | ` : ""}Extended till ${rawDate}: ${parsed.data.notes}`
              : latestSub.notes,
          },
          include: { plan: true },
        });
      } else {
        const fallbackPlan = await tx.subscriptionPlan.findFirst({
          where: { isActive: true },
          orderBy: { priceMonthly: "asc" },
        });
        if (!fallbackPlan) {
          throw new ApiError(404, "No active subscription plan found to attach", { code: "PLAN_NOT_FOUND" });
        }

        updatedSub = await tx.dairySubscription.create({
          data: {
            adminId,
            planId: fallbackPlan.id,
            status: SubscriptionStatus.ACTIVE,
            billingCycle: SubscriptionBillingCycle.MONTHLY,
            startDate: now,
            endDate: targetEndDate,
            autoRenew: false,
            notes: parsed.data.notes || `Access extended till ${rawDate}`,
          },
          include: { plan: true },
        });
      }

      await tx.admin.update({
        where: { id: adminId },
        data: {
          accountStatus: nextAdminStatus,
          statusReason: null,
        },
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "EXTEND_ACCESS",
          targetType: "DairySubscription",
          targetId: updatedSub.id,
          details: {
            adminId,
            extendUntilDate: targetEndDate.toISOString(),
            notes: parsed.data.notes || null,
          },
          ipAddress: req.ip,
        },
      });

      return updatedSub;
    });

    await Promise.all([
      cache.del(cacheKeys.adminSession(adminId)),
      cache.del(cacheKeys.adminByMobile(dairy.mobile)),
    ]);

    res.status(200).json(
      new ApiResponse(200, "Dairy access extended successfully", {
        subscription,
        daysRemaining: calculateDaysRemaining(subscription.endDate),
      })
    );
  })
);

export default router;
