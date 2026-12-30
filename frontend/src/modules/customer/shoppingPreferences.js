export const SHOPPING_MODES = Object.freeze({
  EVERYDAY: "EVERYDAY",
  PREMIUM: "PREMIUM",
  LUXURY: "LUXURY",
  ALL: "ALL",
});

export const DEFAULT_SHOPPING_MODE = SHOPPING_MODES.EVERYDAY;
const STORAGE_PREFIX = "dailymrt:shopping-mode:";

export function isShoppingMode(value) {
  return Object.values(SHOPPING_MODES).includes(value);
}

export function shoppingModeStorageKey(userId) {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

export function readShoppingMode(storage, userId) {
  const saved = storage.getItem(shoppingModeStorageKey(userId));
  return isShoppingMode(saved) ? saved : DEFAULT_SHOPPING_MODE;
}

export function saveShoppingMode(storage, userId, mode) {
  if (!isShoppingMode(mode)) {
    throw new Error("Choose a valid shopping preference.");
  }
  storage.setItem(shoppingModeStorageKey(userId), mode);
}

export function canAccessLuxury(accessMode, membershipStatus) {
  return accessMode !== "RESTRICTED" || membershipStatus === "ACTIVE";
}

export function filterProductsForAccess(products, canAccess) {
  if (canAccess) return products;
  return products.filter((product) => product?.collectionTier !== "LUXURY");
}

export function prioritizeProductsForMode(products, mode) {
  const priorities = {
    EVERYDAY: { STANDARD: 0, PREMIUM: 1, LUXURY: 2 },
    PREMIUM: { PREMIUM: 0, STANDARD: 1, LUXURY: 2 },
    LUXURY: { LUXURY: 0, PREMIUM: 1, STANDARD: 2 },
    ALL: { STANDARD: 0, PREMIUM: 1, LUXURY: 2 },
  };
  const priority = priorities[mode] || priorities.EVERYDAY;
  return [...products].sort((left, right) =>
    (priority[left.collectionTier] ?? 3) - (priority[right.collectionTier] ?? 3),
  );
}
