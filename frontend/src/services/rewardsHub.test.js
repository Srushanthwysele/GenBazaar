import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  addDemoReferral,
  claimDemoVoucher,
  completeDemoReferral,
  getCustomerDemoVouchers,
  getCustomerGiftCardSummary,
  getCustomerReferralSummary,
  getCustomerScratchVoucherRecords,
  getCustomerRewardsHubSummary,
  markCustomerDemoVoucherUsed,
  redeemDemoGiftCard,
  recordDemoGiftCardPreview,
} from "./rewardsHub.js";
import { ensureTodayScratchReward, revealCustomerScratchReward } from "./scratchRewards.js";

const originalStorage = globalThis.localStorage;

function installStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

afterEach(() => {
  if (originalStorage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = originalStorage;
});

test("claims vouchers once per customer and records redemption status", () => {
  installStorage();
  const now = new Date("2026-12-18T10:00:00.000Z");
  const first = claimDemoVoucher("customer-a", "fashion-15", now);
  const duplicate = claimDemoVoucher("customer-a", "fashion-15", now);
  assert.equal(first.claimed, true);
  assert.equal(duplicate.claimed, false);
  assert.equal(getCustomerDemoVouchers("customer-a", now).filter((voucher) => voucher.claimedAt).length, 1);
  assert.equal(getCustomerDemoVouchers("customer-b", now).find((voucher) => voucher.id === "fashion-15").status, "available");

  const used = markCustomerDemoVoucherUsed("customer-a", first.voucher.code, "order-1", now);
  assert.equal(used.orderId, "order-1");
  assert.throws(() => markCustomerDemoVoucherUsed("customer-a", first.voucher.code, "order-2", now), /already been used/);
});

test("expires claimed vouchers from their configured validity window", () => {
  installStorage();
  const now = new Date("2026-12-18T10:00:00.000Z");
  claimDemoVoucher("customer-a", "grocery-50", now);
  const afterExpiry = new Date("2027-01-02T10:00:00.000Z");
  assert.equal(getCustomerDemoVouchers("customer-a", afterExpiry).find((voucher) => voucher.id === "grocery-50").status, "expired");
  assert.throws(() => markCustomerDemoVoucherUsed("customer-a", "DMV-GROCERY50", "order-1", afterExpiry), /already been used or has expired/);
});

test("includes revealed scratch coins and coupons in Rewards Hub history without duplicates", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 20, 12) });
  installStorage();
  const customerId = "scratch-rewards-customer";
  const firstDay = new Date("2026-12-18T12:00:00");

  for (let dayOffset = 0; dayOffset < 3; dayOffset += 1) {
    const now = new Date(firstDay);
    now.setDate(firstDay.getDate() + dayOffset);
    const { reward, created } = ensureTodayScratchReward(customerId, now);
    assert.equal(created, true);
    revealCustomerScratchReward(customerId, reward.day, now);
    revealCustomerScratchReward(customerId, reward.day, now);
  }

  const summary = getCustomerRewardsHubSummary(customerId);
  const coupon = getCustomerScratchVoucherRecords(customerId, new Date("2026-12-20T12:00:00"))[0];
  assert.equal(summary.coinBalance, 15);
  assert.equal(summary.history.filter((item) => item.source === "Scratch & Win").length, 3);
  assert.equal(coupon.rewardType, "coupon");
  assert.equal(summary.history.find((item) => item.code === coupon.code).status, "available");

  const refreshedCard = ensureTodayScratchReward(customerId, new Date("2026-12-20T12:00:00"));
  assert.equal(refreshedCard.created, false);
  assert.equal(getCustomerScratchVoucherRecords(customerId).length, 1);
  assert.equal(getCustomerRewardsHubSummary(customerId).coinBalance, 15);
});

test("keeps referral invites unique and awards demo coins once after explicit completion", async () => {
  installStorage();
  const now = new Date("2026-12-18T10:00:00.000Z");
  await assert.rejects(addDemoReferral("customer-a", "me@example.com", "ME@example.com", now), /cannot refer yourself/);
  const referral = await addDemoReferral("customer-a", "me@example.com", "friend@example.com", now);
  assert.equal(getCustomerReferralSummary("customer-a").pendingReferrals, 1);
  await assert.rejects(addDemoReferral("customer-a", "me@example.com", "friend@example.com", now), /already been added/);
  const completed = completeDemoReferral("customer-a", referral.id, now);
  assert.equal(completed.awardedCoins, 25);
  assert.equal(getCustomerReferralSummary("customer-a").rewardsEarned, 25);
  assert.equal(getCustomerRewardsHubSummary("customer-a").coinBalance, 25);
  assert.throws(() => completeDemoReferral("customer-a", referral.id, now), /already been completed/);
  assert.equal(getCustomerReferralSummary("customer-b").totalReferrals, 0);
});

test("gift card previews store no recipient details and demo redemption cannot be repeated", () => {
  installStorage();
  const preview = recordDemoGiftCardPreview("customer-a", "Birthday", 500);
  assert.equal(preview.status, "preview-only");
  const firstRedemption = redeemDemoGiftCard("customer-a", "DMGC-DEMO-500");
  assert.equal(firstRedemption.remainingBalance, 500);
  assert.equal(getCustomerGiftCardSummary("customer-a").availableDemoBalance, 500);
  assert.equal(getCustomerGiftCardSummary("customer-a").sent[0].occasion, "Birthday");
  assert.throws(() => redeemDemoGiftCard("customer-a", "DMGC-DEMO-500"), /already been redeemed/);
  assert.throws(() => redeemDemoGiftCard("customer-b", "INVALID"), /not a valid/);
});
