import { getCustomerScratchRewardSummary, getCustomerScratchRewards, getScratchRewardStatus } from "./scratchRewards.js";

export const REWARDS_HUB_STORAGE_KEY = "dailymrt:rewards-hub:v1";
export const DEMO_GIFT_CARD_CODES = Object.freeze({
  "DMGC-DEMO-500": 500,
  "DMGC-DEMO-1000": 1000,
});
export const DEMO_REFERRAL_REWARD_COINS = 25;

export const DEMO_VOUCHERS = Object.freeze([
  {
    id: "fashion-15",
    category: "Fashion",
    title: "15% off fashion",
    description: "Refresh your wardrobe with a little extra savings.",
    code: "DMV-FASHION15",
    kind: "percent",
    value: 15,
    maximumDiscount: 500,
    minimumSubtotal: 1000,
    eligibleCategories: ["fashion"],
    eligibleCategoryLabel: "Fashion",
    validityDays: 30,
    art: "fashion",
  },
  {
    id: "grocery-50",
    category: "Groceries",
    title: "₹50 off groceries",
    description: "Save on everyday pantry favourites.",
    code: "DMV-GROCERY50",
    kind: "fixed",
    value: 50,
    maximumDiscount: 50,
    minimumSubtotal: 499,
    eligibleCategories: ["grocery"],
    eligibleCategoryLabel: "Groceries",
    validityDays: 14,
    art: "grocery",
  },
  {
    id: "beauty-10",
    category: "Beauty",
    title: "10% off beauty",
    description: "A thoughtful treat for your self-care shelf.",
    code: "DMV-BEAUTY10",
    kind: "percent",
    value: 10,
    maximumDiscount: 300,
    minimumSubtotal: 799,
    eligibleCategories: ["beauty"],
    eligibleCategoryLabel: "Beauty & personal care",
    validityDays: 30,
    art: "beauty",
  },
  {
    id: "home-100",
    category: "Home & lifestyle",
    title: "₹100 off home & lifestyle",
    description: "Bring a fresh touch to the spaces you love.",
    code: "DMV-HOME100",
    kind: "fixed",
    value: 100,
    maximumDiscount: 100,
    minimumSubtotal: 1499,
    eligibleCategories: ["home"],
    eligibleCategoryLabel: "Home & lifestyle",
    validityDays: 45,
    art: "home",
  },
  {
    id: "electronics-200",
    category: "Electronics",
    title: "₹200 off electronics",
    description: "A little help with your next everyday essential.",
    code: "DMV-TECH200",
    kind: "fixed",
    value: 200,
    maximumDiscount: 200,
    minimumSubtotal: 2499,
    eligibleCategories: ["electronics"],
    eligibleCategoryLabel: "Electronics",
    validityDays: 30,
    art: "electronics",
  },
  {
    id: "general-5",
    category: "Everyday shopping",
    title: "5% off your order",
    description: "A little extra value across eligible shopping.",
    code: "DMV-EVERYDAY5",
    kind: "percent",
    value: 5,
    maximumDiscount: 250,
    minimumSubtotal: 599,
    eligibleCategories: [],
    eligibleCategoryLabel: "All eligible products",
    validityDays: 30,
    art: "general",
  },
]);

function requireCustomerId(customerId) {
  const id = String(customerId ?? "").trim();
  if (!id) throw new Error("Sign in with a customer account to use Rewards.");
  return id;
}

function hashValue(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase();
}

async function hashEmail(email) {
  if (!globalThis.crypto?.subtle) throw new Error("Secure referral deduplication is unavailable in this browser.");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(email));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function emptyCustomerRecord() {
  return { vouchers: [], giftCards: [], referral: { referrals: [], rewards: [] } };
}

function parseStore(value) {
  const store = JSON.parse(value);
  if (!store || typeof store !== "object" || Array.isArray(store)) {
    throw new Error("Saved Rewards Hub data is invalid.");
  }
  for (const record of Object.values(store)) {
    if (!record || typeof record !== "object" || !Array.isArray(record.vouchers)
      || !Array.isArray(record.giftCards) || !record.referral
      || !Array.isArray(record.referral.referrals) || !Array.isArray(record.referral.rewards)) {
      throw new Error("Saved Rewards Hub data is invalid.");
    }
  }
  return store;
}

function readStore() {
  if (typeof localStorage === "undefined") throw new Error("Local storage is unavailable in this browser.");
  const saved = localStorage.getItem(REWARDS_HUB_STORAGE_KEY);
  return saved ? parseStore(saved) : {};
}

function writeStore(store) {
  if (typeof localStorage === "undefined") throw new Error("Local storage is unavailable in this browser.");
  localStorage.setItem(REWARDS_HUB_STORAGE_KEY, JSON.stringify(store));
}

function customerRecord(store, customerId) {
  return store[customerId] || emptyCustomerRecord();
}

function withCustomerRecord(customerId, update) {
  const key = requireCustomerId(customerId);
  const store = readStore();
  const current = customerRecord(store, key);
  const next = update(current);
  writeStore({ ...store, [key]: next });
  return next;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function voucherStatus(voucher, now = new Date()) {
  if (voucher.usedAt) return "used";
  if (voucher.expiresAt && new Date(voucher.expiresAt).getTime() <= now.getTime()) return "expired";
  return "claimed";
}

export function getCustomerDemoVouchers(customerId, now = new Date()) {
  const key = requireCustomerId(customerId);
  const record = customerRecord(readStore(), key);
  const claimed = new Map(record.vouchers.map((voucher) => [voucher.id, voucher]));
  return DEMO_VOUCHERS.map((template) => {
    const saved = claimed.get(template.id);
    return saved ? { ...template, ...saved, status: voucherStatus(saved, now) } : { ...template, status: "available" };
  });
}

export function getCustomerVoucherByCode(customerId, code, now = new Date()) {
  const normalizedCode = String(code ?? "").trim().toUpperCase();
  if (!normalizedCode) return null;
  return getCustomerDemoVouchers(customerId, now).find((voucher) => voucher.code === normalizedCode && voucher.claimedAt)
    || null;
}

export function isDemoVoucherCode(code) {
  return /^DMV-[A-Z0-9-]+$/i.test(String(code ?? "").trim());
}

export function claimDemoVoucher(customerId, voucherId, now = new Date()) {
  const template = DEMO_VOUCHERS.find((voucher) => voucher.id === voucherId);
  if (!template) throw new Error("This demo voucher is not available.");
  const key = requireCustomerId(customerId);
  const store = readStore();
  const current = customerRecord(store, key);
  const existing = current.vouchers.find((voucher) => voucher.id === voucherId);
  if (existing) return { voucher: { ...template, ...existing, status: voucherStatus(existing, now) }, claimed: false };
  const voucher = {
    ...template,
    claimedAt: now.toISOString(),
    expiresAt: template.validityDays ? addDays(now, template.validityDays).toISOString() : "",
    usedAt: "",
    orderId: "",
  };
  writeStore({ ...store, [key]: { ...current, vouchers: [...current.vouchers, voucher] } });
  return { voucher: { ...voucher, status: "claimed" }, claimed: true };
}

export function markCustomerDemoVoucherUsed(customerId, code, orderId, now = new Date()) {
  const normalizedCode = String(code ?? "").trim().toUpperCase();
  let updated;
  withCustomerRecord(customerId, (record) => {
    const index = record.vouchers.findIndex((voucher) => voucher.code === normalizedCode);
    if (index < 0) throw new Error("This demo voucher has not been claimed on this customer account.");
    const voucher = record.vouchers[index];
    if (voucherStatus(voucher, now) !== "claimed") throw new Error("This demo voucher has already been used or has expired.");
    updated = { ...voucher, usedAt: now.toISOString(), orderId: String(orderId || "") };
    return { ...record, vouchers: record.vouchers.map((entry, entryIndex) => entryIndex === index ? updated : entry) };
  });
  return updated;
}

export function getCustomerReferralSummary(customerId) {
  const key = requireCustomerId(customerId);
  const referral = customerRecord(readStore(), key).referral;
  const referralCode = `DMRT-${hashValue(key).slice(0, 7)}`;
  const referrals = [...referral.referrals].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const rewards = [...referral.rewards].sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
  return {
    code: referralCode,
    link: `/register/customer?ref=${encodeURIComponent(referralCode)}`,
    referrals,
    rewards,
    totalReferrals: referrals.length,
    pendingReferrals: referrals.filter((item) => item.status === "pending").length,
    successfulReferrals: referrals.filter((item) => item.status === "successful").length,
    rewardsEarned: rewards.reduce((sum, reward) => sum + reward.coins, 0),
  };
}

export async function addDemoReferral(customerId, customerEmail, friendEmail, now = new Date()) {
  const email = String(friendEmail ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid friend email address.");
  if (email === String(customerEmail ?? "").trim().toLowerCase()) throw new Error("You cannot refer yourself.");
  const emailHash = await hashEmail(email);
  let created;
  withCustomerRecord(customerId, (record) => {
    if (record.referral.referrals.some((referral) => referral.friendHash === emailHash)) {
      throw new Error("This friend has already been added to your demo referrals.");
    }
    created = {
      id: `ref-${hashValue(`${customerId}:${emailHash}:${now.toISOString()}`)}`,
      friendLabel: `Friend ${record.referral.referrals.length + 1}`,
      friendHash: emailHash,
      status: "pending",
      createdAt: now.toISOString(),
      completedAt: "",
      awardedCoins: 0,
    };
    return { ...record, referral: { ...record.referral, referrals: [...record.referral.referrals, created] } };
  });
  return created;
}

export function completeDemoReferral(customerId, referralId, now = new Date()) {
  let completed;
  withCustomerRecord(customerId, (record) => {
    const referral = record.referral.referrals.find((item) => item.id === referralId);
    if (!referral) throw new Error("This referral is not saved to your account.");
    if (referral.status !== "pending") throw new Error("This demo referral has already been completed.");
    completed = { ...referral, status: "successful", completedAt: now.toISOString(), awardedCoins: DEMO_REFERRAL_REWARD_COINS };
    return {
      ...record,
      referral: {
        referrals: record.referral.referrals.map((item) => item.id === referralId ? completed : item),
        rewards: [...record.referral.rewards, {
          id: `reward-${referral.id}`,
          referralId,
          title: "Demo referral reward",
          coins: DEMO_REFERRAL_REWARD_COINS,
          earnedAt: now.toISOString(),
        }],
      },
    };
  });
  return completed;
}

export function getCustomerReferralCoinBalance(customerId) {
  return getCustomerReferralSummary(customerId).rewardsEarned;
}

export function recordDemoGiftCardPreview(customerId, occasion, amount, now = new Date()) {
  const denomination = Number(amount);
  if (![250, 500, 1000, 2000, 5000].includes(denomination)) throw new Error("Choose a supported demo denomination.");
  const preview = {
    id: `gift-preview-${hashValue(`${customerId}:${now.toISOString()}:${Math.random()}`)}`,
    occasion: String(occasion || "General"),
    amount: denomination,
    status: "preview-only",
    createdAt: now.toISOString(),
  };
  withCustomerRecord(customerId, (record) => ({ ...record, giftCards: [...record.giftCards, preview] }));
  return preview;
}

export function redeemDemoGiftCard(customerId, code, now = new Date()) {
  const normalizedCode = String(code ?? "").trim().toUpperCase();
  const amount = DEMO_GIFT_CARD_CODES[normalizedCode];
  if (!amount) throw new Error("That is not a valid DailyMrt demo gift card code.");
  let receivedCard;
  withCustomerRecord(customerId, (record) => {
    if (record.giftCards.some((card) => card.redeemedCode === normalizedCode)) {
      throw new Error("This demo gift card has already been redeemed on this account.");
    }
    receivedCard = {
      id: `received-${hashValue(`${customerId}:${normalizedCode}`)}`,
      code: normalizedCode,
      amount,
      remainingBalance: amount,
      occasion: "Demo gift card",
      redeemedCode: normalizedCode,
      status: "demo-balance",
      createdAt: now.toISOString(),
    };
    return { ...record, giftCards: [...record.giftCards, receivedCard] };
  });
  return receivedCard;
}

export function getCustomerGiftCardSummary(customerId) {
  const key = requireCustomerId(customerId);
  const giftCards = [...customerRecord(readStore(), key).giftCards].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const received = giftCards.filter((card) => card.status === "demo-balance");
  const sent = giftCards.filter((card) => card.status === "preview-only");
  return {
    received,
    sent,
    history: giftCards,
    availableDemoBalance: received.reduce((sum, card) => sum + Number(card.remainingBalance || 0), 0),
  };
}

export function getCustomerRewardsHubSummary(customerId) {
  const scratch = getCustomerScratchRewardSummary(customerId);
  const referral = getCustomerReferralSummary(customerId);
  const vouchers = getCustomerDemoVouchers(customerId).filter((voucher) => voucher.claimedAt);
  const giftCards = getCustomerGiftCardSummary(customerId).history;
  const scratchHistory = scratch.earnedRewards.map((reward) => ({
    id: `scratch-${reward.day}-${reward.rewardType}`,
    title: reward.title,
    kind: reward.rewardType,
    coins: Number(reward.coins || 0),
    createdAt: reward.earnedAt || reward.revealedAt,
    source: "Scratch & Win",
    status: reward.rewardType === "coupon" ? getScratchRewardStatus(reward) : "earned",
    code: reward.code || "",
  }));
  const referralHistory = referral.rewards.map((reward) => ({
    id: reward.id,
    title: reward.title,
    kind: "coins",
    coins: reward.coins,
    createdAt: reward.earnedAt,
    source: "Refer & Earn",
    status: "earned",
  }));
  const voucherHistory = vouchers.flatMap((voucher) => {
    const entries = [{
      id: `voucher-claim-${voucher.id}`,
      title: voucher.title,
      kind: "voucher",
      createdAt: voucher.claimedAt,
      source: "Vouchers",
      status: "claimed",
      code: voucher.code,
    }];
    if (voucher.usedAt) {
      entries.push({
        id: `voucher-used-${voucher.id}`,
        title: `${voucher.title} · redeemed`,
        kind: "voucher",
        createdAt: voucher.usedAt,
        source: "Vouchers",
        status: "used",
        code: voucher.code,
      });
    } else if (voucher.status === "expired") {
      entries.push({
        id: `voucher-expired-${voucher.id}`,
        title: `${voucher.title} · expired`,
        kind: "voucher",
        createdAt: voucher.expiresAt,
        source: "Vouchers",
        status: "expired",
        code: voucher.code,
      });
    }
    return entries;
  });
  const giftHistory = giftCards.map((card) => ({
    id: card.id,
    title: card.status === "demo-balance" ? "Demo gift card redeemed" : `${card.occasion} gift card preview`,
    kind: "gift",
    createdAt: card.createdAt,
    source: "Gift Cards",
    status: card.status === "demo-balance" ? "demo balance" : "preview only",
    amount: card.amount || card.remainingBalance,
    code: card.code || "",
  }));
  return {
    coinBalance: scratch.coinBalance + referral.rewardsEarned,
    availableCoins: scratch.availableCoins + referral.rewardsEarned,
    scratch,
    referral,
    history: [...scratchHistory, ...referralHistory, ...voucherHistory, ...giftHistory]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export function getCustomerScratchVoucherRecords(customerId, now = new Date()) {
  return getCustomerScratchRewards(customerId)
    .filter((reward) => reward.rewardType === "coupon" && reward.revealedAt)
    .map((reward) => ({ ...reward, status: getScratchRewardStatus(reward, now), source: "Scratch & Win" }));
}
