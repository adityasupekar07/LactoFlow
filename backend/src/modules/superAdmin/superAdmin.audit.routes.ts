import { Router, Request, Response } from "express";
import { prisma } from "../../db/index.js";
import ApiError from "../../utils/ApiError.js";
import ApiResponse from "../../utils/ApiResponse.js";
import asyncHandler from "../../utils/asyncHandler.js";
import { superAdminAuthMiddleware } from "./superAdmin.auth.middleware.js";
import { paginationQuerySchema } from "./superAdmin.validation.js";

const router = Router();

router.use(superAdminAuthMiddleware);

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = paginationQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid query parameters");
    }

    const { page, limit } = parsed.data;
    const action = typeof req.query.action === "string" ? req.query.action.trim() : undefined;
    const where: any = {};
    if (action) {
      where.action = { contains: action, mode: "insensitive" };
    }

    const [total, logs] = await Promise.all([
      prisma.superAdminAuditLog.count({ where }),
      prisma.superAdminAuditLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          superAdmin: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      }),
    ]);

    res.status(200).json(
      new ApiResponse(200, "Super Admin audit logs fetched", {
        logs,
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

export default router;
