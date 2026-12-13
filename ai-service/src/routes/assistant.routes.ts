import { Router } from "express";
import { z } from "zod";
import { getEnv } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { gatewayAuthMiddleware } from "../middleware/gatewayAuth.js";
import { getLlmProvider } from "../providers/factory.js";
import { ApiError } from "../utils/ApiError.js";
import conversationsRouter from "./conversations.routes.js";

const router = Router();

router.use(gatewayAuthMiddleware);
router.use("/conversations", conversationsRouter);

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required").max(4000, "Message too long"),
  conversationId: z.string().uuid().nullable().optional(),
  language: z.enum(["auto", "en", "hi", "mr"]).optional(),
});

router.post("/chat", async (req, res, next) => {
  try {
    const identity = req.gatewayIdentity!;
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message || "Invalid chat request", "INVALID_CHAT_REQUEST");
    }

    const env = getEnv();
    const { message, conversationId, language } = parsed.data;
    const expiresAt = new Date(Date.now() + env.CONVERSATION_TTL_DAYS * 24 * 60 * 60 * 1000);

    let activeConversationId = conversationId ?? null;
    if (activeConversationId) {
      const existing = await prisma.conversation.findFirst({
        where: {
          id: activeConversationId,
          dairyId: identity.dairyId,
          userId: identity.userId,
        },
        select: { id: true },
      });
      if (!existing) {
        throw new ApiError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
      }
    } else {
      const created = await prisma.conversation.create({
        data: {
          dairyId: identity.dairyId,
          userId: identity.userId,
          title: message.slice(0, 60),
          expiresAt,
        },
        select: { id: true },
      });
      activeConversationId = created.id;
    }

    await prisma.message.create({
      data: {
        conversationId: activeConversationId,
        role: "USER",
        content: message,
      },
    });

    const history = await prisma.message.findMany({
      where: { conversationId: activeConversationId },
      orderBy: { createdAt: "asc" },
      take: 20,
      select: { role: true, content: true },
    });

    const llm = getLlmProvider();
    const systemPrompt = [
      "You are Smart Dairy Assistant, helping a dairy collection center owner in India.",
      "Reply concisely and clearly. Support English, Hindi, and Marathi.",
      language && language !== "auto" ? `Preferred response language: ${language}.` : "",
      "Note: Live dairy analytics tools will be connected in Day 2; do not fabricate numbers.",
    ]
      .filter(Boolean)
      .join(" ");

    const llmResult = await llm.generate({
      system: systemPrompt,
      messages: history.map((m) => ({
        role: m.role === "ASSISTANT" ? "assistant" : "user",
        content: m.content,
      })),
    });

    await prisma.message.create({
      data: {
        conversationId: activeConversationId,
        role: "ASSISTANT",
        content: llmResult.text,
        responseType: "TEXT",
        promptTokens: llmResult.usage.promptTokens,
        completionTokens: llmResult.usage.completionTokens,
        totalTokens: llmResult.usage.totalTokens,
      },
    });

    await prisma.conversation.update({
      where: { id: activeConversationId },
      data: { updatedAt: new Date(), expiresAt },
    });

    res.status(200).json({
      response: llmResult.text,
      status: "COMPLETED",
      conversationId: activeConversationId,
      type: "TEXT",
      data: null,
      speech: null,
      autoPlaySpeech: false,
      metadata: {
        isComplete: true,
        retrievedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
