import {
  DairyAccountStatus,
  SubscriptionBillingCycle,
  SubscriptionPaymentStatus,
  SubscriptionStatus,
} from "@prisma/client";
import { Router, Request, Response } from "express";
import { prisma } from "../../db/index.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import { superAdminAuthMiddleware } from "./superAdmin.auth.middleware.js";

const router = Router();

router.use(superAdminAuthMiddleware);

router.get(
  "/overview",
  asyncHandler(async (_req: Request, res: Response) => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const nextThirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [
      dairyCountsByStatus,
      totalFarmers,
      milkAgg,
      paymentTotals,
      recent30dPayments,
      activeSubscriptions,
      expiringSoon,
      recentDairies,
    ] = await Promise.all([
      prisma.admin.groupBy({
        by: ["accountStatus"],
        _count: { _all: true },
      }),
      prisma.customer.count(),
      prisma.milkEntry.aggregate({
        where: { isReversed: false },
        _sum: { quantity: true, totalAmount: true },
        _count: { _all: true },
      }),
      prisma.subscriptionPayment.aggregate({
        where: { status: SubscriptionPaymentStatus.PAID },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.subscriptionPayment.aggregate({
        where: {
          status: SubscriptionPaymentStatus.PAID,
          paidAt: { gte: thirtyDaysAgo },
        },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.dairySubscription.findMany({
        where: { status: SubscriptionStatus.ACTIVE },
        include: {
          plan: { select: { priceMonthly: true, priceYearly: true } },
        },
      }),
      prisma.dairySubscription.findMany({
        where: {
          status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] },
          endDate: { gte: now, lte: nextThirtyDays },
        },
        orderBy: { endDate: "asc" },
        take: 10,
        include: {
          admin: { select: { id: true, dairyName: true, ownerName: true, mobile: true } },
          plan: { select: { id: true, name: true, code: true } },
        },
      }),
      prisma.admin.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          dairyName: true,
          ownerName: true,
          district: true,
          accountStatus: true,
          createdAt: true,
        },
      }),
    ]);

    const statusMap: Record<DairyAccountStatus, number> = {
      ACTIVE: 0,
      SUSPENDED: 0,
      TRIAL: 0,
      EXPIRED: 0,
    };
    let totalDairies = 0;
    for (const row of dairyCountsByStatus) {
      statusMap[row.accountStatus] = row._count._all;
      totalDairies += row._count._all;
    }

    let estimatedMrr = 0;
    for (const sub of activeSubscriptions) {
      if (sub.billingCycle === SubscriptionBillingCycle.YEARLY) {
        estimatedMrr += Number(sub.plan.priceYearly) / 12;
      } else {
        estimatedMrr += Number(sub.plan.priceMonthly);
      }
    }

    res.status(200).json(
      new ApiResponse(200, "Platform analytics fetched", {
        dairies: {
          total: totalDairies,
          active: statusMap.ACTIVE,
          suspended: statusMap.SUSPENDED,
          trial: statusMap.TRIAL,
          expired: statusMap.EXPIRED,
        },
        revenue: {
          totalCollected: Number(paymentTotals._sum.amount || 0),
          totalPaidCount: paymentTotals._count._all,
          last30DaysCollected: Number(recent30dPayments._sum.amount || 0),
          estimatedMrr: Number(estimatedMrr.toFixed(2)),
          activeSubscriptions: activeSubscriptions.length,
        },
        platformUsage: {
          totalFarmers,
          totalMilkEntries: milkAgg._count._all,
          totalMilkLitres: Number(milkAgg._sum.quantity || 0),
          totalMilkValuation: Number(milkAgg._sum.totalAmount || 0),
        },
        expiringSoon,
        recentDairies,
      })
    );
  })
);

export default router;
