import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  ensureTodayScratchReward,
  getCustomerScratchRewardByCode,
  getCustomerScratchRewardSummary,
  getCustomerScratchRewards,
  getScratchRewardStatus,
  markCustomerScratchRewardUsed,
  revealCustomerScratchReward,
} from "./scratchRewards.js";

const LEGACY_STORAGE_KEY = "genbazaar:scratch-rewards:v1";
const STORAGE_KEY = "genbazaar:scratch-rewards:v2";
const originalStorage = globalThis.localStorage;

function installStorage(initialValues = {}) {
  const values = new Map(Object.entries(initialValues));
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

function nextDay(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function reveal(customerId, dayOffset, initialDate) {
  const { reward } = ensureTodayScratchReward(customerId, nextDay(initialDate, dayOffset));
  return revealCustomerScratchReward(customerId, reward.day, nextDay(initialDate, dayOffset));
}

afterEach(() => {
  if (originalStorage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = originalStorage;
});

test("follows the same 5-coin, 10-coin, coupon sequence for each customer", () => {
  installStorage();
  const customerId = "customer-1";
  const firstDay = new Date(2026, 11, 18, 12);
  const first = ensureTodayScratchReward(customerId, firstDay);
  const again = ensureTodayScratchReward(customerId, firstDay);

  assert.equal(first.reward.rewardType, "coins");
  assert.equal(first.reward.coins, 5);
  assert.equal(again.created, false);
  assert.equal(again.reward.day, first.reward.day);

  revealCustomerScratchReward(customerId, first.reward.day, firstDay);
  revealCustomerScratchReward(customerId, first.reward.day, firstDay);
  assert.equal(getCustomerScratchRewardSummary(customerId).coinBalance, 5);

  const second = reveal(customerId, 1, firstDay);
  assert.equal(second.coins, 10);
  const coupon = reveal(customerId, 2, firstDay);
  assert.equal(coupon.rewardType, "coupon");
  assert.equal(coupon.value, 5);
  assert.match(coupon.code, /^GB-\d{6}-\d{4}$/);
  assert.ok(coupon.expiresAt);

  const nextCycle = ensureTodayScratchReward(customerId, nextDay(firstDay, 3)).reward;
  assert.equal(nextCycle.rewardType, "coins");
  assert.equal(nextCycle.coins, 5);
  assert.equal(getCustomerScratchRewardSummary(customerId).coinBalance, 15);
});

test("keeps customer balances and scratch sequences isolated", () => {
  installStorage();
  const now = new Date(2026, 11, 18, 12);
  const customerOne = ensureTodayScratchReward("customer-one", now).reward;
  revealCustomerScratchReward("customer-one", customerOne.day, now);
  const customerTwo = ensureTodayScratchReward("customer-two", now).reward;

  assert.equal(customerTwo.coins, 5);
  assert.equal(getCustomerScratchRewardSummary("customer-one").coinBalance, 5);
  assert.equal(getCustomerScratchRewardSummary("customer-two").coinBalance, 0);
});

test("does not allow a used coupon to be redeemed again", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 20, 12) });
  installStorage();
  const customerId = "coupon-customer";
  const firstDay = new Date(2026, 11, 18, 12);
  reveal(customerId, 0, firstDay);
  reveal(customerId, 1, firstDay);
  const coupon = reveal(customerId, 2, firstDay);

  assert.equal(getScratchRewardStatus(coupon), "available");
  assert.equal(getCustomerScratchRewardByCode(customerId, coupon.code).code, coupon.code);
  const used = markCustomerScratchRewardUsed(customerId, coupon.code, "order-1", nextDay(firstDay, 2));
  assert.equal(getScratchRewardStatus(used, nextDay(firstDay, 2)), "used");
  assert.throws(() => markCustomerScratchRewardUsed(customerId, coupon.code, "order-2", nextDay(firstDay, 2)), /already been used/);
  assert.equal(getCustomerScratchRewards(customerId).filter((reward) => reward.rewardType === "coupon").length, 1);
});

test("migrates only previously revealed legacy coupons without removing their saved history", () => {
  const oldCoupon = {
    id: "grocery-fifty",
    title: "₹50 off groceries",
    kind: "fixed",
    value: 50,
    code: "GB-261218-1234",
    day: "2026-12-18",
    revealedAt: "2026-12-18T12:00:00.000Z",
    expiresAt: "2026-12-25T12:00:00.000Z",
  };
  installStorage({
    [LEGACY_STORAGE_KEY]: JSON.stringify({
      customer: [oldCoupon, { ...oldCoupon, code: "GB-261219-1234", day: "2026-12-19", revealedAt: "" }],
    }),
  });

  const rewards = getCustomerScratchRewards("customer");
  assert.equal(rewards.length, 1);
  assert.equal(rewards[0].code, oldCoupon.code);
  assert.equal(rewards[0].rewardType, "coupon");
  assert.ok(globalThis.localStorage.getItem(STORAGE_KEY));
  assert.ok(globalThis.localStorage.getItem(LEGACY_STORAGE_KEY));
});

test("marks a coupon expired after its saved expiry time", () => {
  const now = new Date(2026, 11, 26, 12);
  const status = getScratchRewardStatus({
    rewardType: "coupon",
    revealedAt: new Date(2026, 11, 18, 12).toISOString(),
    expiresAt: new Date(2026, 11, 25, 12).toISOString(),
  }, now);

  assert.equal(status, "expired");
});
