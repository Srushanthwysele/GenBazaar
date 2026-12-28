const STORAGE_PREFIX = "genbazaar:recently-viewed:";
export const RECENTLY_VIEWED_EVENT = "genbazaar:recently-viewed-change";
const MAX_RECENTLY_VIEWED = 24;

export function recentlyViewedStorageKey(userId = "guest") {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

export function getRecentlyViewedIds(userId = "guest") {
  try {
    const saved = JSON.parse(localStorage.getItem(recentlyViewedStorageKey(userId)) || "[]");
    return Array.isArray(saved) ? saved.map(String).slice(0, MAX_RECENTLY_VIEWED) : [];
  } catch {
    return [];
  }
}

function notifyRecentlyViewedChange(userId) {
  if (typeof window !== "undefined" && typeof CustomEvent !== "undefined") {
    window.dispatchEvent(new CustomEvent(RECENTLY_VIEWED_EVENT, { detail: { userId: String(userId || "guest") } }));
  }
}

export function recordRecentlyViewed(productId, userId = "guest") {
  if (productId === undefined || productId === null) return getRecentlyViewedIds(userId);
  const key = recentlyViewedStorageKey(userId);
  const next = [String(productId), ...getRecentlyViewedIds(userId).filter((id) => id !== String(productId))]
    .slice(0, MAX_RECENTLY_VIEWED);
  try {
    localStorage.setItem(key, JSON.stringify(next));
    notifyRecentlyViewedChange(userId);
  } catch {
    return getRecentlyViewedIds(userId);
  }
  return next;
}

export function clearRecentlyViewed(userId = "guest") {
  try {
    localStorage.removeItem(recentlyViewedStorageKey(userId));
    notifyRecentlyViewedChange(userId);
  } catch {
    return false;
  }
  return true;
}
