import jwt from "jsonwebtoken";
import { getEnv } from "../config/env.js";
import type { GatewayIdentity } from "../middleware/gatewayAuth.js";

/**
 * Signs a short-lived HS256 JWT accepted by node-backend's aiServiceAuthMiddleware.
 */
export function signInternalServiceToken(identity: Pick<GatewayIdentity, "dairyId" | "userId" | "role">): string {
  const env = getEnv();
  return jwt.sign(
    {
      sub: identity.userId,
      adminId: identity.dairyId,
      role: identity.role,
      service: "smart-dairy-ai-service",
    },
    env.AI_INTERNAL_TOKEN_SECRET,
    {
      algorithm: "HS256",
      issuer: "smart-dairy-ai-service",
      audience: "dairy-backend-ai",
      expiresIn: "60s",
    }
  );
}
