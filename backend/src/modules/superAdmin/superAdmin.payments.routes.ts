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
import { listPaymentsQuerySchema, recordPaymentSchema } from "./superAdmin.validation.js";

const router = Router();

router.use(superAdminAuthMiddleware);

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = listPaymentsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid query parameters");
    }

    const { page, limit, adminId, status } = parsed.data;
    const where: any = {};
    if (adminId) where.adminId = adminId;
    if (status) where.status = status;

    const [total, payments] = await Promise.all([
      prisma.subscriptionPayment.count({ where }),
      prisma.subscriptionPayment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { paidAt: "desc" },
        include: {
          admin: {
            select: { id: true, dairyName: true, ownerName: true, mobile: true },
          },
          subscription: {
            select: {
              id: true,
              billingCycle: true,
              plan: { select: { name: true, code: true } },
            },
          },
          recordedBy: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
    ]);

    res.status(200).json(
      new ApiResponse(200, "Subscription payments fetched", {
        payments,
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

router.post(
  "/",
  requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN, SuperAdminRole.BILLING_ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = recordPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid payment payload");
    }

    const dairy = await prisma.admin.findUnique({
      where: { id: parsed.data.adminId },
      select: { id: true },
    });
    if (!dairy) {
      throw new ApiError(404, "Registered dairy not found", { code: "DAIRY_NOT_FOUND" });
    }

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.subscriptionPayment.create({
        data: {
          adminId: parsed.data.adminId,
          subscriptionId: parsed.data.subscriptionId,
          amount: parsed.data.amount,
          paymentMethod: parsed.data.paymentMethod,
          referenceNo: parsed.data.referenceNo,
          status: parsed.data.status,
          paidAt: parsed.data.paidAt ? new Date(parsed.data.paidAt) : new Date(),
          notes: parsed.data.notes,
          recordedById: req.superAdmin!.id,
        },
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "RECORD_PAYMENT",
          targetType: "SubscriptionPayment",
          targetId: created.id,
          details: {
            adminId: parsed.data.adminId,
            amount: parsed.data.amount,
            method: parsed.data.paymentMethod,
            status: parsed.data.status,
          },
          ipAddress: req.ip,
        },
      });

      return created;
    });

    res.status(201).json(new ApiResponse(201, "Subscription payment recorded", { payment }));
  })
);

export default router;
