import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { calculateCartSummary } from "./cartPricing.js";
import {
  ensureTodayScratchReward,
  markCustomerScratchRewardUsed,
  revealCustomerScratchReward,
} from "./scratchRewards.js";
import { claimDemoVoucher, markCustomerDemoVoucherUsed } from "./rewardsHub.js";

const originalStorage = globalThis.localStorage;

function installStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

function createEarnedCoupon(customerId) {
  const start = new Date(2026, 11, 18, 12);
  let coupon;
  for (let offset = 0; offset < 3; offset += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    const { reward } = ensureTodayScratchReward(customerId, date);
    coupon = revealCustomerScratchReward(customerId, reward.day, date);
  }
  return coupon;
}

afterEach(() => {
  if (originalStorage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = originalStorage;
});

test("applies the earned 5% demo coupon to the eligible cart subtotal", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 20, 12) });
  installStorage();
  const customerId = "scratch-customer";
  const coupon = createEarnedCoupon(customerId);

  const summary = calculateCartSummary([
    { price: 1000, quantity: 1, category: "Fashion - Men" },
    { price: 1000, quantity: 1, category: "Grocery & Essentials" },
  ], coupon.code, null, customerId);

  assert.equal(summary.couponEligible, true);
  assert.equal(summary.couponDiscount, 100);
  assert.equal(summary.subtotal, 2000);
});

test("rejects another customer's coupon and prevents a used coupon from applying again", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 20, 12) });
  installStorage();
  const customerId = "coupon-owner";
  const coupon = createEarnedCoupon(customerId);
  const cart = [{ price: 800, quantity: 1, category: "Home & Kitchen" }];

  const otherCustomer = calculateCartSummary(cart, coupon.code, null, "different-customer");
  assert.equal(otherCustomer.couponEligible, false);
  assert.equal(otherCustomer.couponDiscount, 0);

  markCustomerScratchRewardUsed(customerId, coupon.code, "order-1");
  const reused = calculateCartSummary(cart, coupon.code, null, customerId);
  assert.equal(reused.couponEligible, false);
  assert.equal(reused.couponDiscount, 0);
  assert.match(reused.couponMessage, /already been used/);
});

test("keeps existing catalogue coupons available with their configured minimum", () => {
  const belowMinimum = calculateCartSummary([{ price: 400, quantity: 1 }], "LOCAL10");
  const eligible = calculateCartSummary([{ price: 1000, quantity: 1 }], "LOCAL10");

  assert.equal(belowMinimum.couponEligible, false);
  assert.equal(belowMinimum.couponDiscount, 0);
  assert.equal(eligible.couponEligible, true);
  assert.equal(eligible.couponDiscount, 100);
});

test("does not add platform, handling, or convenience charges to the cart total", () => {
  const summary = calculateCartSummary(
    [{ price: 500, quantity: 1 }],
    "",
    { pinCode: "560001" },
  );

  assert.equal(summary.platformFee, 0);
  assert.equal(summary.handlingFee, 0);
  assert.equal(summary.convenienceFee, 0);
  assert.equal(summary.total, summary.subtotal + summary.deliveryFee);
});

test("applies claimed category vouchers only to matching products", () => {
  installStorage();
  const { voucher } = claimDemoVoucher("voucher-customer", "fashion-15");
  const eligible = calculateCartSummary([
    { price: 2000, quantity: 1, category: "Fashion - Women" },
  ], voucher.code, null, "voucher-customer");
  const unrelated = calculateCartSummary([
    { price: 2000, quantity: 1, category: "Grocery & Essentials" },
  ], voucher.code, null, "voucher-customer");
  const belowMinimum = calculateCartSummary([
    { price: 500, quantity: 1, category: "Fashion - Women" },
  ], voucher.code, null, "voucher-customer");
  const unclaimed = calculateCartSummary([
    { price: 2000, quantity: 1, category: "Fashion - Women" },
  ], voucher.code, null, "another-customer");

  assert.equal(eligible.couponEligible, true);
  assert.equal(eligible.couponDiscount, 300);
  assert.equal(unrelated.couponEligible, false);
  assert.equal(unrelated.couponDiscount, 0);
  assert.match(unrelated.couponMessage, /only applies to fashion/);
  assert.equal(belowMinimum.couponEligible, false);
  assert.equal(unclaimed.couponEligible, false);

  markCustomerDemoVoucherUsed("voucher-customer", voucher.code, "order-1");
  const reused = calculateCartSummary([
    { price: 2000, quantity: 1, category: "Fashion - Women" },
  ], voucher.code, null, "voucher-customer");
  assert.equal(reused.couponEligible, false);
  assert.equal(reused.couponDiscount, 0);
  assert.match(reused.couponMessage, /already been used/);
});

test("excludes demo gift card previews from all voucher discounts", () => {
  installStorage();
  const { voucher } = claimDemoVoucher("gift-card-customer", "general-5");
  const result = calculateCartSummary([
    { price: 1000, quantity: 1, category: "Gift Cards", isDemoGiftCard: true },
  ], voucher.code, null, "gift-card-customer");

  assert.equal(result.couponEligible, false);
  assert.equal(result.couponDiscount, 0);
});
