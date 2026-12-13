import bcrypt from "bcrypt";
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
import { createTeamAdminSchema, updateTeamAdminSchema } from "./superAdmin.validation.js";

const router = Router();

router.use(superAdminAuthMiddleware);
router.use(requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN));

router.get(
  "/",
  asyncHandler(async (_req: Request, res: Response) => {
    const members = await prisma.superAdmin.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdById: true,
        createdAt: true,
      },
    });
    res.status(200).json(new ApiResponse(200, "Platform admin team fetched", { members }));
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = createTeamAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid admin payload");
    }

    const existing = await prisma.superAdmin.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      throw new ApiError(409, `Admin with email '${parsed.data.email}' already exists`, {
        code: "DUPLICATE_ADMIN_EMAIL",
      });
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 10);

    const member = await prisma.$transaction(async (tx) => {
      const created = await tx.superAdmin.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          password: hashedPassword,
          role: parsed.data.role,
          isActive: true,
          createdById: req.superAdmin!.id,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "CREATE_PLATFORM_ADMIN",
          targetType: "SuperAdmin",
          targetId: created.id,
          details: { email: created.email, role: created.role },
          ipAddress: req.ip,
        },
      });

      return created;
    });

    res.status(201).json(new ApiResponse(201, "Platform admin access granted", { member }));
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id);
    const parsed = updateTeamAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid update payload");
    }

    if (id === req.superAdmin!.id) {
      if (parsed.data.isActive === false) {
        throw new ApiError(400, "You cannot disable your own Super Admin account", {
          code: "CANNOT_SELF_DISABLE",
        });
      }
      if (parsed.data.role && parsed.data.role !== SuperAdminRole.SUPER_ADMIN) {
        throw new ApiError(400, "You cannot demote your own Super Admin role", {
          code: "CANNOT_SELF_DEMOTE",
        });
      }
    }

    const existing = await prisma.superAdmin.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new ApiError(404, "Platform admin not found", { code: "ADMIN_NOT_FOUND" });
    }

    const updateData: any = {};
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
    if (parsed.data.password !== undefined) {
      updateData.password = await bcrypt.hash(parsed.data.password, 10);
    }

    const member = await prisma.$transaction(async (tx) => {
      const updated = await tx.superAdmin.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
          updatedAt: true,
        },
      });

      await tx.superAdminAuditLog.create({
        data: {
          superAdminId: req.superAdmin!.id,
          action: "UPDATE_PLATFORM_ADMIN",
          targetType: "SuperAdmin",
          targetId: id,
          details: {
            role: parsed.data.role,
            isActive: parsed.data.isActive,
            passwordReset: Boolean(parsed.data.password),
          },
          ipAddress: req.ip,
        },
      });

      return updated;
    });

    res.status(200).json(new ApiResponse(200, "Platform admin updated", { member }));
  })
);

export default router;
