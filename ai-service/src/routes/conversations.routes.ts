import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/ApiError.js";

const router = Router();

const uuidParamSchema = z.object({
  id: z.string().uuid("Invalid conversation identifier"),
});

const renameBodySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120, "Title must be <= 120 characters"),
});

router.get("/", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const conversations = await prisma.conversation.findMany({
      where: {
        dairyId: identity.dairyId,
        userId: identity.userId,
        expiresAt: { gt: new Date() },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        dairyId: true,
        userId: true,
        title: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    res.status(200).json(conversations);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsedParams = uuidParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new ApiError(400, "Invalid conversation identifier", "INVALID_CONVERSATION_ID");
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: parsedParams.data.id,
        dairyId: identity.dairyId,
        userId: identity.userId,
        expiresAt: { gt: new Date() },
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            role: true,
            content: true,
            createdAt: true,
          },
        },
      },
    });

    if (!conversation) {
      throw new ApiError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
    }

    res.status(200).json(conversation);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsedParams = uuidParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new ApiError(400, "Invalid conversation identifier", "INVALID_CONVERSATION_ID");
    }

    const parsedBody = renameBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new ApiError(400, parsedBody.error.issues[0]?.message || "Invalid title", "INVALID_TITLE");
    }

    const existing = await prisma.conversation.findFirst({
      where: {
        id: parsedParams.data.id,
        dairyId: identity.dairyId,
        userId: identity.userId,
      },
      select: { id: true },
    });

    if (!existing) {
      throw new ApiError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
    }

    const updated = await prisma.conversation.update({
      where: { id: existing.id },
      data: { title: parsedBody.data.title },
      select: {
        id: true,
        dairyId: true,
        userId: true,
        title: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsedParams = uuidParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new ApiError(400, "Invalid conversation identifier", "INVALID_CONVERSATION_ID");
    }

    const deleted = await prisma.conversation.deleteMany({
      where: {
        id: parsedParams.data.id,
        dairyId: identity.dairyId,
        userId: identity.userId,
      },
    });

    if (deleted.count === 0) {
      throw new ApiError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
