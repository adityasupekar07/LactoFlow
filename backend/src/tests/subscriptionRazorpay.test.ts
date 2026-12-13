import assert from "node:assert/strict";
import {
  calculateDaysRemaining,
  computeRazorpaySignature,
  verifyRazorpaySignature,
} from "../modules/subscription/subscription.service.js";

// 1. Razorpay HMAC-SHA256 signature verification
const secret = "test_razorpay_secret_key";
const orderId = "order_Test123456";
const paymentId = "pay_Test987654";

const validSig = computeRazorpaySignature(orderId, paymentId, secret);
assert.equal(verifyRazorpaySignature(orderId, paymentId, validSig, secret), true);

// Tampered signature or paymentId must fail
assert.equal(verifyRazorpaySignature(orderId, "pay_Tampered", validSig, secret), false);
assert.equal(verifyRazorpaySignature(orderId, paymentId, "0".repeat(validSig.length), secret), false);

// 2. Days remaining calculation
const in15Days = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
assert.equal(calculateDaysRemaining(in15Days), 15);

const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
assert.equal(calculateDaysRemaining(yesterday), 0);
assert.equal(calculateDaysRemaining(null), 0);

console.log("✅ subscriptionRazorpay.test.ts passed all assertions");
