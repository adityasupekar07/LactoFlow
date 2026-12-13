import { NextFunction, Request, Response } from "express";
import { logger } from "../config/logger.js";
import { ApiError } from "../utils/ApiError.js";

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.gatewayIdentity?.requestId || req.headers["x-request-id"];

  if (err instanceof ApiError) {
    logger.warn("Handled API error", {
      requestId,
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
    });
    res.status(err.statusCode).json({
      detail: err.message,
      message: err.message,
      code: err.code,
    });
    return;
  }

  logger.error("Unhandled error in ai-service", {
    requestId,
    error: err instanceof Error ? err.message : String(err),
  });
  res.status(500).json({
    detail: "Internal AI service error",
    message: "Internal AI service error",
    code: "INTERNAL_ERROR",
  });
}
