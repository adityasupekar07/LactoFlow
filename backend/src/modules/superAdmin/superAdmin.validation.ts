import {
  DairyAccountStatus,
  SubscriptionBillingCycle,
  SubscriptionPaymentStatus,
  SuperAdminRole,
} from "@prisma/client";
import { z } from "zod";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listDairiesQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  accountStatus: z.nativeEnum(DairyAccountStatus).optional(),
  planId: z.string().trim().min(1).optional(),
});

export const updateDairySchema = z
  .object({
    ownerName: z.string().trim().min(2).max(100).optional(),
    dairyName: z.string().trim().min(2).max(120).optional(),
    mobile: z.string().trim().min(8).max(20).optional(),
    village: z.string().trim().min(1).max(80).optional(),
    taluka: z.string().trim().min(1).max(80).optional(),
    district: z.string().trim().min(1).max(80).optional(),
    state: z.string().trim().min(1).max(80).optional(),
    accountStatus: z.nativeEnum(DairyAccountStatus).optional(),
    statusReason: z.string().trim().max(250).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field must be provided for update",
  });

export const createPlanSchema = z.object({
  name: z.string().trim().min(2).max(80),
  code: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .transform((v) => v.toUpperCase()),
  description: z.string().trim().max(300).optional(),
  priceMonthly: z.coerce.number().nonnegative(),
  priceYearly: z.coerce.number().nonnegative(),
  maxFarmers: z.coerce.number().int().min(1).max(100000).default(500),
  aiEnabled: z.boolean().default(true),
  features: z.array(z.string().trim().min(1)).optional(),
  isActive: z.boolean().default(true),
});

export const updatePlanSchema = createPlanSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: "At least one plan field must be provided" }
);

export const renewSubscriptionSchema = z.object({
  planId: z.string().trim().min(1, "planId is required"),
  billingCycle: z.nativeEnum(SubscriptionBillingCycle).default(SubscriptionBillingCycle.MONTHLY),
  durationMonths: z.coerce.number().int().min(1).max(36).optional(),
  amount: z.coerce.number().nonnegative().optional(),
  paymentMethod: z.string().trim().min(2).max(40).default("UPI"),
  referenceNo: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(300).optional(),
  autoRenew: z.boolean().optional(),
});

export const listPaymentsQuerySchema = paginationQuerySchema.extend({
  adminId: z.string().trim().min(1).optional(),
  status: z.nativeEnum(SubscriptionPaymentStatus).optional(),
});

export const recordPaymentSchema = z.object({
  adminId: z.string().trim().min(1, "adminId is required"),
  subscriptionId: z.string().trim().min(1).optional(),
  amount: z.coerce.number().positive("Payment amount must be greater than 0"),
  paymentMethod: z.string().trim().min(2).max(40).default("UPI"),
  referenceNo: z.string().trim().max(100).optional(),
  status: z.nativeEnum(SubscriptionPaymentStatus).default(SubscriptionPaymentStatus.PAID),
  paidAt: z.string().datetime().optional(),
  notes: z.string().trim().max(300).optional(),
});

export const createTeamAdminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .email("Valid email is required")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.nativeEnum(SuperAdminRole).default(SuperAdminRole.BILLING_ADMIN),
});

export const updateTeamAdminSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    role: z.nativeEnum(SuperAdminRole).optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8, "Password must be at least 8 characters").optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one team field must be provided",
  });
