import assert from "node:assert/strict";
import {
  createPlanSchema,
  createTeamAdminSchema,
  recordPaymentSchema,
  renewSubscriptionSchema,
  updateDairySchema,
} from "../modules/superAdmin/superAdmin.validation.js";

// 1. Dairy update schema rejects empty payload & accepts status toggle
assert.equal(updateDairySchema.safeParse({}).success, false);
assert.equal(
  updateDairySchema.safeParse({ accountStatus: "SUSPENDED", statusReason: "Overdue invoice" }).success,
  true
);

// 2. Plan schema uppercases code
const planParsed = createPlanSchema.parse({
  name: "Starter",
  code: "starter",
  priceMonthly: 299,
  priceYearly: 2990,
});
assert.equal(planParsed.code, "STARTER");

// 3. Renewal schema defaults & validation
const renewParsed = renewSubscriptionSchema.parse({
  planId: "plan-1",
  billingCycle: "YEARLY",
});
assert.equal(renewParsed.billingCycle, "YEARLY");
assert.equal(renewParsed.paymentMethod, "UPI");

// 4. Payment schema rejects non-positive amount
assert.equal(recordPaymentSchema.safeParse({ adminId: "a1", amount: 0 }).success, false);
assert.equal(recordPaymentSchema.safeParse({ adminId: "a1", amount: 999 }).success, true);

// 5. Team admin schema lowercases email & enforces 8+ char password
assert.equal(
  createTeamAdminSchema.safeParse({ name: "Bob", email: "bob@test.com", password: "123" }).success,
  false
);
const teamParsed = createTeamAdminSchema.parse({
  name: "Billing Ops",
  email: "Billing@SmartDairy.in",
  password: "StrongPassword123",
  role: "BILLING_ADMIN",
});
assert.equal(teamParsed.email, "billing@smartdairy.in");
assert.equal(teamParsed.role, "BILLING_ADMIN");

console.log("✅ superAdminDay2.test.ts passed all assertions");
