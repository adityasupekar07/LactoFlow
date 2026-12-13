import { PrismaClient } from "@prisma/client";
import { logger } from "./logger.js";

export const prisma = new PrismaClient({
  log: [{ emit: "event", level: "error" }],
});

prisma.$on("error", (event) => {
  logger.error("Prisma client error", { message: event.message, target: event.target });
});
