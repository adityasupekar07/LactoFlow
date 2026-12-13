import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { SuperAdminRole } from "@prisma/client";
import {
  getSuperAdminJwtSecret,
  requireSuperAdminRoles,
  superAdminAuthMiddleware,
} from "../modules/superAdmin/superAdmin.auth.middleware.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-for-super-admin-day1";

// 1. Missing token -> 401
await new Promise<void>((resolve) => {
  superAdminAuthMiddleware(
    { cookies: {}, headers: {} } as any,
    {} as any,
    (err?: any) => {
      assert.equal(err?.statusCode, 401);
      assert.equal(err?.code, "SUPER_ADMIN_UNAUTHORIZED");
      resolve();
    }
  );
});

// 2. Dairy Admin token without SUPER_ADMIN scope -> 403
const dairyAdminToken = jwt.sign({ id: "dairy-admin-1" }, getSuperAdminJwtSecret());
await new Promise<void>((resolve) => {
  superAdminAuthMiddleware(
    { cookies: { superAdminAccessToken: dairyAdminToken }, headers: {} } as any,
    {} as any,
    (err?: any) => {
      assert.equal(err?.statusCode, 403);
      assert.equal(err?.code, "SUPER_ADMIN_FORBIDDEN_SCOPE");
      resolve();
    }
  );
});

// 3. RBAC guard: SUPER_ADMIN allowed, BILLING_ADMIN blocked
{
  const guard = requireSuperAdminRoles(SuperAdminRole.SUPER_ADMIN);
  let nextErr: any;
  guard({ superAdmin: { role: SuperAdminRole.SUPER_ADMIN } } as any, {} as any, (err?: any) => {
    nextErr = err;
  });
  assert.equal(nextErr, undefined);

  let forbiddenErr: any;
  guard({ superAdmin: { role: SuperAdminRole.BILLING_ADMIN } } as any, {} as any, (err?: any) => {
    forbiddenErr = err;
  });
  assert.equal(forbiddenErr?.statusCode, 403);
  assert.equal(forbiddenErr?.code, "SUPER_ADMIN_FORBIDDEN_ROLE");
}

console.log("✅ superAdminDay1.test.ts passed all assertions");
