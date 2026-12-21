export const SCRATCH_REWARDS_STORAGE_KEY = "genbazaar:scratch-rewards:v2";
const LEGACY_SCRATCH_REWARDS_STORAGE_KEY = "genbazaar:scratch-rewards:v1";
const DEMO_COUPON_VALIDITY_DAYS = 7;

const REWARD_SEQUENCE = [
  { id: "coins-five", rewardType: "coins", coins: 5, title: "5 DailyMrt Coins", rewardLabel: "5 COINS" },
  { id: "coins-ten", rewardType: "coins", coins: 10, title: "10 DailyMrt Coins", rewardLabel: "10 COINS" },
  {
    id: "coupon-five-percent",
    rewardType: "coupon",
    title: "5% off",
    rewardLabel: "5% OFF",
    kind: "percent",
    value: 5,
    minimumSubtotal: 0,
    eligibleCategories: [],
    eligibleCategoryLabel: "All eligible products",
    demoRuleDescription: "Demo rule: 5% off eligible products, no minimum order, valid for 7 days after reveal.",
  },
];

function getLocalDay(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseRewardStore(saved, storageKey) {
  const parsed = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Saved reward data in ${storageKey} is invalid.`);
  }
  for (const rewards of Object.values(parsed)) {
    if (!Array.isArray(rewards)) throw new Error(`Saved reward data in ${storageKey} is invalid.`);
  }
  return parsed;
}

function writeRewardStore(store) {
  if (typeof localStorage === "undefined") throw new Error("Local storage is unavailable in this browser.");
  localStorage.setItem(SCRATCH_REWARDS_STORAGE_KEY, JSON.stringify(store));
}

function readRewardStore() {
  if (typeof localStorage === "undefined") throw new Error("Local storage is unavailable in this browser.");
  const saved = localStorage.getItem(SCRATCH_REWARDS_STORAGE_KEY);
  if (saved) return parseRewardStore(saved, SCRATCH_REWARDS_STORAGE_KEY);

  const legacySaved = localStorage.getItem(LEGACY_SCRATCH_REWARDS_STORAGE_KEY);
  if (!legacySaved) return {};
  const legacyStore = parseRewardStore(legacySaved, LEGACY_SCRATCH_REWARDS_STORAGE_KEY);
  const migratedStore = {};
  for (const [customerId, rewards] of Object.entries(legacyStore)) {
    const earnedCoupons = rewards
      .filter((reward) => reward?.revealedAt)
      .map((reward, index) => ({
        ...reward,
        rewardType: "coupon",
        sequenceIndex: index,
        earnedAt: reward.earnedAt || reward.revealedAt,
        demoRuleDescription: "Previously earned demo coupon.",
      }));
    if (earnedCoupons.length) migratedStore[customerId] = earnedCoupons;
  }
  if (Object.keys(migratedStore).length) writeRewardStore(migratedStore);
  return migratedStore;
}

function requireCustomerId(customerId) {
  const normalizedId = String(customerId ?? "").trim();
  if (!normalizedId) throw new Error("Sign in with a customer account to use Scratch & Win.");
  return normalizedId;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function createCouponCode(customerRewards, store, day, random) {
  const randomValue = Math.max(0, Math.min(0.999999, Number(random()) || 0));
  let suffix = 1000 + Math.floor(randomValue * 9000);
  const datePart = day.slice(2).replaceAll("-", "");
  const allCodes = new Set(Object.values(store).flat().map((reward) => reward.code).filter(Boolean));
  let code = `GB-${datePart}-${suffix}`;
  while (allCodes.has(code) || customerRewards.some((reward) => reward.code === code)) {
    suffix = suffix >= 9999 ? 1000 : suffix + 1;
    code = `GB-${datePart}-${suffix}`;
  }
  return code;
}

export function getScratchRewardStatus(reward, now = new Date()) {
  if (reward?.usedAt) return "used";
  const expiryTime = new Date(reward?.expiresAt || "").getTime();
  if (Number.isFinite(expiryTime) && expiryTime <= now.getTime()) return "expired";
  return reward?.revealedAt ? "available" : "unrevealed";
}

export function ensureTodayScratchReward(customerId, now = new Date(), random = Math.random) {
  const key = requireCustomerId(customerId);
  const store = readRewardStore();
  const rewards = Array.isArray(store[key]) ? store[key] : [];
  const today = getLocalDay(now);
  const existing = rewards.find((reward) => reward.day === today);
  if (existing) return { reward: existing, created: false };

  const claimedRewards = rewards.filter((reward) => reward.revealedAt);
  const sequenceIndex = claimedRewards.length;
  const template = REWARD_SEQUENCE[sequenceIndex % REWARD_SEQUENCE.length];
  const reward = {
    ...template,
    day: today,
    sequenceIndex,
    code: template.rewardType === "coupon" ? createCouponCode(rewards, store, today, random) : "",
    issuedAt: now.toISOString(),
    revealedAt: "",
    earnedAt: "",
    expiresAt: "",
    usedAt: "",
    orderId: "",
  };
  writeRewardStore({ ...store, [key]: [...rewards, reward] });
  return { reward, created: true };
}

export function getCustomerScratchRewards(customerId) {
  const key = requireCustomerId(customerId);
  const store = readRewardStore();
  return Array.isArray(store[key]) ? store[key] : [];
}

export function getCustomerScratchRewardSummary(customerId) {
  const rewards = getCustomerScratchRewards(customerId);
  const earnedRewards = rewards.filter((reward) => reward.revealedAt);
  const coinHistory = earnedRewards.filter((reward) => reward.rewardType === "coins");
  const coupons = earnedRewards.filter((reward) => reward.rewardType === "coupon");
  const coinBalance = coinHistory.reduce((total, reward) => total + Number(reward.coins || 0), 0);
  return {
    coinBalance,
    totalEarnedCoins: coinBalance,
    availableCoins: coinBalance,
    coinHistory,
    coupons,
    earnedRewards,
  };
}

export function getCustomerScratchRewardByCode(customerId, code) {
  const normalizedCode = String(code ?? "").trim().toUpperCase();
  if (!customerId || !normalizedCode) return null;
  return getCustomerScratchRewards(customerId).find((reward) => reward.code === normalizedCode) || null;
}

export function isScratchRewardCode(code) {
  return /^GB-\d{6}-\d{4}$/i.test(String(code ?? "").trim());
}

export function isRewardProductEligible(product, reward) {
  if (product?.isDemoGiftCard) return false;
  if (!reward?.eligibleCategories?.length) return true;
  const details = [
    product?.category,
    product?.categoryId,
    product?.subcategory,
    product?.productType,
  ].filter(Boolean).join(" ").toLocaleLowerCase();
  return reward.eligibleCategories.some((category) => {
    if (category === "fashion") return /fashion|apparel|clothing|saree|ethnic wear/.test(details);
    if (category === "grocery") return /grocery|groceries|essential|food|kirana/.test(details);
    if (category === "beauty") return /beauty|personal care|cosmetic|skin care|skincare|makeup/.test(details);
    if (category === "home") return /home|lifestyle|furnish|decor|kitchen|bedding/.test(details);
    if (category === "electronics") return /electronic|mobile|phone|laptop|computer|audio|appliance|tech/.test(details);
    return details.includes(category.toLocaleLowerCase());
  });
}

function updateCustomerReward(customerId, rewardIdentifier, updater) {
  const key = requireCustomerId(customerId);
  const normalizedIdentifier = String(rewardIdentifier ?? "").trim().toUpperCase();
  if (!normalizedIdentifier) throw new Error("A scratch card identifier is required.");
  const store = readRewardStore();
  const rewards = Array.isArray(store[key]) ? store[key] : [];
  const index = rewards.findIndex((reward) =>
    reward.code?.toUpperCase() === normalizedIdentifier || reward.day === rewardIdentifier
  );
  if (index < 0) throw new Error("This scratch card is not saved to your account.");
  const updatedReward = updater(rewards[index]);
  const nextRewards = rewards.map((reward, rewardIndex) => rewardIndex === index ? updatedReward : reward);
  writeRewardStore({ ...store, [key]: nextRewards });
  return updatedReward;
}

export function revealCustomerScratchReward(customerId, rewardIdentifier, now = new Date()) {
  return updateCustomerReward(customerId, rewardIdentifier, (reward) => {
    if (reward.revealedAt) return reward;
    if (getScratchRewardStatus(reward, now) !== "unrevealed") {
      throw new Error("This reward is no longer available to reveal.");
    }
    const isCoupon = reward.rewardType === "coupon";
    return {
      ...reward,
      revealedAt: now.toISOString(),
      earnedAt: now.toISOString(),
      expiresAt: isCoupon ? addDays(now, DEMO_COUPON_VALIDITY_DAYS).toISOString() : "",
    };
  });
}

export function markCustomerScratchRewardUsed(customerId, couponCode, orderId, now = new Date()) {
  return updateCustomerReward(customerId, couponCode, (reward) => {
    if (reward.rewardType !== "coupon" || getScratchRewardStatus(reward, now) !== "available") {
      throw new Error("This reward has already been used or has expired.");
    }
    return { ...reward, usedAt: now.toISOString(), orderId: String(orderId || "") };
  });
}
