export function followedStoresStorageKey(userId) {
  if (userId == null || String(userId).trim() === "") {
    throw new Error("A customer account is required to save followed stores.");
  }
  return `genbazaar:followed-stores:${userId}`;
}

export function readFollowedStores(userId, storage = globalThis.localStorage) {
  const key = followedStoresStorageKey(userId);
  const raw = storage.getItem(key);
  if (raw == null) return [];

  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("Your followed stores could not be read. Clear the corrupted browser data and try again.");
  }
  if (!Array.isArray(value) || value.some((id) => typeof id !== "string")) {
    throw new Error("Your followed stores data is invalid. Clear the corrupted browser data and try again.");
  }
  return [...new Set(value)];
}

export function saveFollowedStores(userId, storeIds, storage = globalThis.localStorage) {
  if (!Array.isArray(storeIds) || storeIds.some((id) => typeof id !== "string")) {
    throw new Error("Followed store IDs must be a list of strings.");
  }
  const uniqueIds = [...new Set(storeIds)];
  storage.setItem(followedStoresStorageKey(userId), JSON.stringify(uniqueIds));
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent !== "undefined") {
    window.dispatchEvent(new CustomEvent("daily-mrt-followed-stores-change", {
      detail: { userId: String(userId), storeIds: uniqueIds },
    }));
  }
  return uniqueIds;
}
