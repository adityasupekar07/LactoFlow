import crypto from "node:crypto";
import {
  DairyAccountStatus,
  SubscriptionBillingCycle,
  SubscriptionPaymentStatus,
  SubscriptionStatus,
} from "@prisma/client";
import { prisma } from "../../db/index.js";
import { cache } from "../../services/cache.service.js";
import ApiError from "../../utils/ApiError.js";
import { cacheKeys } from "../../utils/cacheKeys.js";

export function computeRazorpaySignature(
  orderId: string,
  paymentId: string,
  secret: string
): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const expected = computeRazorpaySignature(orderId, paymentId, secret);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function calculateDaysRemaining(endDate: Date | null | undefined): number {
  if (!endDate) return 0;
  const diffMs = endDate.getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export async function getPlatformTrialSettings() {
  return prisma.platformSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      defaultTrialDays: 15,
      defaultTrialPlanCode: "PRO",
    },
  });
}

export async function provisionTrialForDairy(adminId: string) {
  const settings = await getPlatformTrialSettings();
  const plan =
    (await prisma.subscriptionPlan.findUnique({
      where: { code: settings.defaultTrialPlanCode },
    })) ||
    (await prisma.subscriptionPlan.findFirst({
      where: { isActive: true },
      orderBy: { priceMonthly: "asc" },
    }));

  if (!plan) return null;

  const now = new Date();
  const endDate = new Date(
    now.getTime() + settings.defaultTrialDays * 24 * 60 * 60 * 1000
  );

  const [subscription] = await prisma.$transaction([
    prisma.dairySubscription.create({
      data: {
        adminId,
        planId: plan.id,
        status: SubscriptionStatus.TRIAL,
        billingCycle: SubscriptionBillingCycle.MONTHLY,
        startDate: now,
        endDate,
        notes: `${settings.defaultTrialDays}-day free trial`,
      },
      include: { plan: true },
    }),
    prisma.admin.update({
      where: { id: adminId },
      data: { accountStatus: DairyAccountStatus.TRIAL },
    }),
  ]);

  return subscription;
}

export async function getEffectiveSubscription(adminId: string) {
  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: {
      id: true,
      mobile: true,
      accountStatus: true,
      statusReason: true,
      subscriptions: {
        orderBy: { endDate: "desc" },
        take: 1,
        include: { plan: true },
      },
    },
  });

  if (!admin) {
    throw new ApiError(404, "Dairy account not found", { code: "ADMIN_NOT_FOUND" });
  }

  const latestSub = admin.subscriptions[0] || null;
  const now = new Date();

  let accountStatus = admin.accountStatus;
  let subStatus: SubscriptionStatus | null = latestSub?.status ?? null;
  let isExpired = false;

  if (accountStatus === DairyAccountStatus.SUSPENDED) {
    return {
      accountStatus,
      statusReason: admin.statusReason,
      subscription: latestSub,
      plan: latestSub?.plan || null,
      daysRemaining: 0,
      isTrial: false,
      isExpired: false,
      isSuspended: true,
      isRestricted: true,
    };
  }

  if (!latestSub) {
    isExpired = accountStatus === DairyAccountStatus.EXPIRED;
  } else if (latestSub.endDate < now || latestSub.status === SubscriptionStatus.EXPIRED) {
    isExpired = true;
    subStatus = SubscriptionStatus.EXPIRED;

    if (
      latestSub.status !== SubscriptionStatus.EXPIRED ||
      accountStatus !== DairyAccountStatus.EXPIRED
    ) {
      await prisma.$transaction([
        prisma.dairySubscription.update({
          where: { id: latestSub.id },
          data: { status: SubscriptionStatus.EXPIRED },
        }),
        prisma.admin.update({
          where: { id: admin.id },
          data: {
            accountStatus: DairyAccountStatus.EXPIRED,
            statusReason:
              latestSub.status === SubscriptionStatus.TRIAL
                ? "Free trial period ended. Please subscribe to continue."
                : "Subscription plan expired. Please renew to continue.",
          },
        }),
      ]);
      await Promise.all([
        cache.del(cacheKeys.adminSession(admin.id)),
        cache.del(cacheKeys.adminByMobile(admin.mobile)),
      ]);
      accountStatus = DairyAccountStatus.EXPIRED;
    }
  }

  const daysRemaining = isExpired ? 0 : calculateDaysRemaining(latestSub?.endDate);

  return {
    accountStatus,
    statusReason: admin.statusReason,
    subscription: latestSub ? { ...latestSub, status: subStatus } : null,
    plan: latestSub?.plan || null,
    daysRemaining,
    isTrial: subStatus === SubscriptionStatus.TRIAL && !isExpired,
    isExpired,
    isSuspended: false,
    isRestricted: isExpired,
  };
}

export async function createRazorpayOrderForDairy(
  adminId: string,
  planId: string,
  billingCycle: SubscriptionBillingCycle,
  mode: "NEW" | "EXTEND" = "NEW"
) {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  const currency = process.env.RAZORPAY_CURRENCY || "INR";

  if (!keyId || !keySecret) {
    throw new ApiError(503, "Razorpay payment gateway is not configured", {
      code: "RAZORPAY_NOT_CONFIGURED",
    });
  }

  const [dairy, plan] = await Promise.all([
    prisma.admin.findUnique({ where: { id: adminId }, select: { id: true, dairyName: true, ownerName: true, mobile: true } }),
    prisma.subscriptionPlan.findUnique({ where: { id: planId } }),
  ]);

  if (!dairy) {
    throw new ApiError(404, "Dairy account not found", { code: "ADMIN_NOT_FOUND" });
  }
  if (!plan || !plan.isActive) {
    throw new ApiError(404, "Selected subscription plan is not available", {
      code: "PLAN_NOT_FOUND",
    });
  }

  const amountRupees =
    billingCycle === SubscriptionBillingCycle.YEARLY
      ? Number(plan.priceYearly)
      : Number(plan.priceMonthly);

  if (amountRupees <= 0) {
    throw new ApiError(400, "Plan amount must be greater than zero", {
      code: "INVALID_PLAN_AMOUNT",
    });
  }

  const amountPaise = Math.round(amountRupees * 100);
  const receipt = `sd_${adminId.slice(-8)}_${Date.now()}`.slice(0, 40);

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency,
      receipt,
      notes: {
        adminId,
        planId: plan.id,
        planCode: plan.code,
        billingCycle,
        mode,
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  const rzpData: any = await rzpRes.json().catch(() => ({}));
  if (!rzpRes.ok || !rzpData?.id) {
    throw new ApiError(502, rzpData?.error?.description || "Failed to create Razorpay order", {
      code: "RAZORPAY_ORDER_FAILED",
    });
  }

  await prisma.subscriptionPayment.create({
    data: {
      adminId,
      amount: amountRupees,
      currency,
      paymentMethod: "RAZORPAY",
      referenceNo: rzpData.id,
      razorpayOrderId: rzpData.id,
      status: SubscriptionPaymentStatus.PENDING,
      notes: `${plan.id}|${billingCycle}|${mode}|${plan.name}`,
    },
  });

  return {
    orderId: rzpData.id as string,
    amount: amountRupees,
    amountPaise,
    currency,
    keyId,
    plan: {
      id: plan.id,
      name: plan.name,
      code: plan.code,
      billingCycle,
    },
    prefill: {
      name: dairy.ownerName,
      contact: dairy.mobile,
    },
  };
}

export async function verifyAndActivateRazorpayPayment(
  adminId: string,
  input: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }
) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  if (!keySecret) {
    throw new ApiError(503, "Razorpay payment gateway is not configured", {
      code: "RAZORPAY_NOT_CONFIGURED",
    });
  }

  const isSignatureValid = verifyRazorpaySignature(
    input.razorpayOrderId,
    input.razorpayPaymentId,
    input.razorpaySignature,
    keySecret
  );

  if (!isSignatureValid) {
    throw new ApiError(400, "Invalid Razorpay payment signature", {
      code: "INVALID_PAYMENT_SIGNATURE",
    });
  }

  const paymentRecord = await prisma.subscriptionPayment.findFirst({
    where: {
      adminId,
      razorpayOrderId: input.razorpayOrderId,
    },
  });

  if (!paymentRecord) {
    throw new ApiError(404, "Payment order not found for this dairy", {
      code: "PAYMENT_ORDER_NOT_FOUND",
    });
  }

  // Idempotent return if already verified
  if (paymentRecord.status === SubscriptionPaymentStatus.PAID && paymentRecord.verifiedAt) {
    const status = await getEffectiveSubscription(adminId);
    return { alreadyVerified: true, payment: paymentRecord, subscriptionStatus: status };
  }

  const [planId, rawCycle, rawMode] = (paymentRecord.notes || "").split("|");
  const billingCycle =
    rawCycle === SubscriptionBillingCycle.YEARLY
      ? SubscriptionBillingCycle.YEARLY
      : SubscriptionBillingCycle.MONTHLY;
  const mode: "NEW" | "EXTEND" = rawMode === "EXTEND" ? "EXTEND" : "NEW";

  const plan =
    (planId && (await prisma.subscriptionPlan.findUnique({ where: { id: planId } }))) ||
    (await prisma.subscriptionPlan.findFirst({ where: { isActive: true } }));

  if (!plan) {
    throw new ApiError(404, "Subscription plan not found", { code: "PLAN_NOT_FOUND" });
  }

  const [trialSettings, priorPaidCount, activeSub] = await Promise.all([
    getPlatformTrialSettings(),
    prisma.subscriptionPayment.count({
      where: {
        adminId,
        status: SubscriptionPaymentStatus.PAID,
      },
    }),
    prisma.dairySubscription.findFirst({
      where: {
        adminId,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] },
      },
      orderBy: { endDate: "desc" },
    }),
  ]);

  const now = new Date();
  const months = billingCycle === SubscriptionBillingCycle.YEARLY ? 12 : 1;
  const isExtendingActive = mode === "EXTEND" && activeSub && activeSub.endDate > now;
  const baseDate = isExtendingActive ? new Date(activeSub.endDate) : new Date(now);
  const bonusTrialDays =
    !isExtendingActive && priorPaidCount === 0 && trialSettings.defaultTrialDays > 0
      ? trialSettings.defaultTrialDays
      : 0;

  const endDate = new Date(baseDate);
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
        billingCycle,
        startDate: now,
        endDate,
        notes: isExtendingActive
          ? `Razorpay extended (${input.razorpayPaymentId})`
          : bonusTrialDays > 0
          ? `Razorpay verified (${input.razorpayPaymentId}) + ${bonusTrialDays}d first-time free trial`
          : `Razorpay verified (${input.razorpayPaymentId})`,
      },
      include: { plan: true },
    });

    const updatedPayment = await tx.subscriptionPayment.update({
      where: { id: paymentRecord.id },
      data: {
        subscriptionId: subscription.id,
        razorpayPaymentId: input.razorpayPaymentId,
        razorpaySignature: input.razorpaySignature,
        referenceNo: input.razorpayPaymentId,
        verifiedAt: now,
        paidAt: now,
        status: SubscriptionPaymentStatus.PAID,
        notes: `Razorpay ${plan.name} (${billingCycle})`,
      },
    });

    const admin = await tx.admin.update({
      where: { id: adminId },
      data: {
        accountStatus: DairyAccountStatus.ACTIVE,
        statusReason: null,
      },
      select: { id: true, mobile: true },
    });

    return { subscription, payment: updatedPayment, admin };
  });

  await Promise.all([
    cache.del(cacheKeys.adminSession(adminId)),
    cache.del(cacheKeys.adminByMobile(result.admin.mobile)),
  ]);

  const subscriptionStatus = await getEffectiveSubscription(adminId);
  return { alreadyVerified: false, payment: result.payment, subscriptionStatus };
}
