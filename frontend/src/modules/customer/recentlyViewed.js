const STORAGE_PREFIX = "genbazaar:recently-viewed:";
export const RECENTLY_VIEWED_EVENT = "genbazaar:recently-viewed-change";
const MAX_RECENTLY_VIEWED = 20;

export function recentlyViewedStorageKey(userId = "guest") {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

function normalizeViewedAt(value) {
  const timestamp = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : null;
}

export function getRecentlyViewedEntries(userId = "guest") {
  try {
    const saved = JSON.parse(localStorage.getItem(recentlyViewedStorageKey(userId)) || "[]");
    if (!Array.isArray(saved)) return [];
    const seen = new Set();
    return saved.flatMap((entry) => {
      const productId = entry && typeof entry === "object"
        ? String(entry.productId ?? "")
        : String(entry ?? "");
      if (!productId || seen.has(productId)) return [];
      seen.add(productId);
      return [{
        productId,
        viewedAt: entry && typeof entry === "object" ? normalizeViewedAt(entry.viewedAt) : null,
      }];
    }).slice(0, MAX_RECENTLY_VIEWED);
  } catch {
    return [];
  }
}

export function getRecentlyViewedIds(userId = "guest") {
  return getRecentlyViewedEntries(userId).map((entry) => entry.productId);
}

function notifyRecentlyViewedChange(userId) {
  if (typeof window !== "undefined" && typeof CustomEvent !== "undefined") {
    window.dispatchEvent(new CustomEvent(RECENTLY_VIEWED_EVENT, { detail: { userId: String(userId || "guest") } }));
  }
}

export function recordRecentlyViewed(productId, userId = "guest", viewedAt = Date.now()) {
  if (productId === undefined || productId === null || String(productId) === "") return getRecentlyViewedIds(userId);
  const key = recentlyViewedStorageKey(userId);
  const id = String(productId);
  const timestamp = normalizeViewedAt(viewedAt) || Date.now();
  const next = [{ productId: id, viewedAt: timestamp }, ...getRecentlyViewedEntries(userId).filter((entry) => entry.productId !== id)]
    .slice(0, MAX_RECENTLY_VIEWED);
  try {
    localStorage.setItem(key, JSON.stringify(next));
    notifyRecentlyViewedChange(userId);
  } catch {
    return getRecentlyViewedIds(userId);
  }
  return next.map((entry) => entry.productId);
}

export function removeRecentlyViewed(productId, userId = "guest") {
  const next = getRecentlyViewedEntries(userId).filter((entry) => entry.productId !== String(productId));
  try {
    const key = recentlyViewedStorageKey(userId);
    if (next.length) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
    notifyRecentlyViewedChange(userId);
  } catch {
    return false;
  }
  return true;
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

export function formatRecentlyViewedTime(viewedAt, now = Date.now()) {
  const timestamp = normalizeViewedAt(viewedAt);
  if (timestamp === null) return "Viewed previously";

  const elapsed = Math.max(0, now - timestamp);
  if (elapsed < 60_000) return "Viewed just now";

  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;

  const hours = Math.floor(elapsed / 3_600_000);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = Math.floor(elapsed / 86_400_000);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(timestamp);
}
