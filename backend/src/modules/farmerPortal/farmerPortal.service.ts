import { CollectionShift } from "@prisma/client";
import { prisma } from "../../db/index.js";
import ApiError from "../../utils/ApiError.js";
import { buildMobileVariants } from "./farmer.auth.middleware.js";

export async function resolveFarmerForDairy(adminId: string, mobile: string) {
  const variants = buildMobileVariants(mobile);
  if (!adminId || variants.length === 0) {
    throw new ApiError(400, "Valid dairy ID is required", { code: "INVALID_DAIRY_ID" });
  }

  const customer = await prisma.customer.findFirst({
    where: {
      adminId,
      mobile: { in: variants },
      isActive: true,
    },
    include: {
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
          paymentPeriod: true,
          accountStatus: true,
        },
      },
    },
  });

  if (!customer) {
    throw new ApiError(403, "You are not registered as an active farmer in this dairy.", {
      code: "FARMER_NOT_REGISTERED_IN_DAIRY",
    });
  }

  return customer;
}

export async function getFarmerOverview(adminId: string, mobile: string) {
  const customer = await resolveFarmerForDairy(adminId, mobile);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const [todayAgg, unsettledAgg, allTimeAgg, feedAgg, advanceAgg, recentEntries] =
    await Promise.all([
      prisma.milkEntry.aggregate({
        where: {
          customerId: customer.id,
          isReversed: false,
          date: { gte: startOfToday, lte: endOfToday },
        },
        _sum: { quantity: true, totalAmount: true },
        _avg: { fat: true, snf: true },
        _count: { _all: true },
      }),
      prisma.milkEntry.aggregate({
        where: {
          customerId: customer.id,
          isReversed: false,
          isSettled: false,
        },
        _sum: { quantity: true, totalAmount: true },
        _count: { _all: true },
      }),
      prisma.milkEntry.aggregate({
        where: {
          customerId: customer.id,
          isReversed: false,
        },
        _sum: { quantity: true, totalAmount: true },
        _count: { _all: true },
      }),
      prisma.foodSale.aggregate({
        where: {
          adminId,
          customerId: customer.id,
        },
        _sum: { totalAmount: true, amountPaid: true, pendingAmount: true },
      }),
      prisma.advance.aggregate({
        where: {
          adminId,
          customerId: customer.id,
          status: "ACTIVE",
        },
        _sum: { pendingAmount: true, originalAmount: true, recoveredAmount: true },
      }),
      prisma.milkEntry.findMany({
        where: {
          customerId: customer.id,
          isReversed: false,
        },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: 5,
        select: {
          id: true,
          date: true,
          shift: true,
          milkType: true,
          quantity: true,
          fat: true,
          snf: true,
          rate: true,
          totalAmount: true,
          isSettled: true,
        },
      }),
    ]);

  const unsettledAmount = Number(unsettledAgg._sum.totalAmount || 0);
  const pendingFeedDues = Number(feedAgg._sum.pendingAmount || 0);
  const pendingAdvanceBalance = Number(advanceAgg._sum.pendingAmount || 0);
  const estimatedNetPayable = unsettledAmount - pendingFeedDues - pendingAdvanceBalance;

  return {
    farmer: {
      id: customer.id,
      code: customer.code,
      name: customer.name,
      mobile: customer.mobile,
      milkType: customer.milkType,
      address: customer.address,
    },
    dairy: customer.admin,
    today: {
      entries: todayAgg._count._all,
      litres: Number(todayAgg._sum.quantity || 0),
      amount: Number(todayAgg._sum.totalAmount || 0),
      avgFat: Number(todayAgg._avg.fat || 0),
      avgSnf: Number(todayAgg._avg.snf || 0),
    },
    unsettled: {
      entries: unsettledAgg._count._all,
      litres: Number(unsettledAgg._sum.quantity || 0),
      amount: unsettledAmount,
    },
    allTime: {
      entries: allTimeAgg._count._all,
      litres: Number(allTimeAgg._sum.quantity || 0),
      amount: Number(allTimeAgg._sum.totalAmount || 0),
    },
    dues: {
      pendingFeedDues,
      pendingAdvanceBalance,
      estimatedNetPayable,
    },
    recentEntries: recentEntries.map((e) => ({
      ...e,
      quantity: Number(e.quantity),
      fat: Number(e.fat || 0),
      snf: Number(e.snf || 0),
      rate: Number(e.rate || 0),
      totalAmount: Number(e.totalAmount || 0),
    })),
  };
}

export async function getFarmerMilkEntries(
  adminId: string,
  mobile: string,
  query: {
    page: number;
    limit: number;
    from?: string;
    to?: string;
    shift?: CollectionShift;
  }
) {
  const customer = await resolveFarmerForDairy(adminId, mobile);
  const where: any = {
    customerId: customer.id,
    isReversed: false,
  };

  if (query.shift) {
    where.shift = query.shift;
  }
  if (query.from || query.to) {
    where.date = {};
    if (query.from) {
      where.date.gte = new Date(query.from);
    }
    if (query.to) {
      const end = new Date(query.to);
      end.setHours(23, 59, 59, 999);
      where.date.lte = end;
    }
  }

  const [total, entries] = await Promise.all([
    prisma.milkEntry.count({ where }),
    prisma.milkEntry.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        date: true,
        shift: true,
        milkType: true,
        quantity: true,
        fat: true,
        snf: true,
        rate: true,
        totalAmount: true,
        isSettled: true,
      },
    }),
  ]);

  return {
    entries: entries.map((e) => ({
      ...e,
      quantity: Number(e.quantity),
      fat: Number(e.fat || 0),
      snf: Number(e.snf || 0),
      rate: Number(e.rate || 0),
      totalAmount: Number(e.totalAmount || 0),
    })),
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getFarmerAdvances(adminId: string, mobile: string) {
  const customer = await resolveFarmerForDairy(adminId, mobile);
  const advances = await prisma.advance.findMany({
    where: { adminId, customerId: customer.id },
    orderBy: { givenDate: "desc" },
    include: {
      transactions: {
        orderBy: { createdAt: "desc" },
        take: 25,
      },
    },
  });

  const summary = advances.reduce(
    (acc, a) => {
      acc.totalOriginal += Number(a.originalAmount);
      acc.totalRecovered += Number(a.recoveredAmount);
      acc.totalPending += Number(a.pendingAmount);
      return acc;
    },
    { totalOriginal: 0, totalRecovered: 0, totalPending: 0 }
  );

  return {
    summary,
    advances: advances.map((a) => ({
      ...a,
      originalAmount: Number(a.originalAmount),
      recoveredAmount: Number(a.recoveredAmount),
      pendingAmount: Number(a.pendingAmount),
      transactions: a.transactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
      })),
    })),
  };
}

export async function getFarmerFeedSales(adminId: string, mobile: string) {
  const customer = await resolveFarmerForDairy(adminId, mobile);
  const sales = await prisma.foodSale.findMany({
    where: { adminId, customerId: customer.id },
    orderBy: { saleDate: "desc" },
    select: {
      id: true,
      foodName: true,
      quantity: true,
      sellRate: true,
      totalAmount: true,
      amountPaid: true,
      pendingAmount: true,
      isCashPayment: true,
      saleDate: true,
    },
  });

  const summary = sales.reduce(
    (acc, s) => {
      acc.totalAmount += Number(s.totalAmount || 0);
      acc.totalPaid += Number(s.amountPaid || 0);
      acc.totalPending += Number(s.pendingAmount || 0);
      return acc;
    },
    { totalAmount: 0, totalPaid: 0, totalPending: 0 }
  );

  return { summary, sales };
}

export async function getFarmerSettlements(adminId: string, mobile: string) {
  const customer = await resolveFarmerForDairy(adminId, mobile);
  const settlements = await prisma.billSettlement.findMany({
    where: { adminId, customerId: customer.id },
    orderBy: { cycleEndDate: "desc" },
    select: {
      id: true,
      settlementNumber: true,
      paymentPeriod: true,
      cycleStartDate: true,
      cycleEndDate: true,
      totalLitres: true,
      avgFat: true,
      avgSnf: true,
      grossMilkAmount: true,
      previousFeedPending: true,
      feedDeductionAmount: true,
      remainingFeedBalance: true,
      previousAdvancePending: true,
      advanceDeductionAmount: true,
      remainingAdvanceBalance: true,
      netPayableAmount: true,
      paymentMode: true,
      status: true,
      remarks: true,
      createdAt: true,
    },
  });

  return {
    settlements: settlements.map((s) => ({
      ...s,
      totalLitres: Number(s.totalLitres),
      avgFat: Number(s.avgFat),
      avgSnf: Number(s.avgSnf),
      grossMilkAmount: Number(s.grossMilkAmount),
      previousFeedPending: Number(s.previousFeedPending),
      feedDeductionAmount: Number(s.feedDeductionAmount),
      remainingFeedBalance: Number(s.remainingFeedBalance),
      previousAdvancePending: Number(s.previousAdvancePending),
      advanceDeductionAmount: Number(s.advanceDeductionAmount),
      remainingAdvanceBalance: Number(s.remainingAdvanceBalance),
      netPayableAmount: Number(s.netPayableAmount),
    })),
  };
}
