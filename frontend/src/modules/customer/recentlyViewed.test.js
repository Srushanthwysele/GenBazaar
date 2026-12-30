import assert from "node:assert/strict";
import test from "node:test";
import {
  clearRecentlyViewed,
  formatRecentlyViewedTime,
  getRecentlyViewedEntries,
  getRecentlyViewedIds,
  removeRecentlyViewed,
  recordRecentlyViewed,
  recentlyViewedStorageKey,
} from "./recentlyViewed.js";

function installStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  return values;
}

test("recently viewed entries move to the front, refresh timestamps, and stay capped at 20", () => {
  const values = installStorage();
  const userId = "customer-1";
  values.set(recentlyViewedStorageKey(userId), JSON.stringify(Array.from({ length: 24 }, (_, index) => String(index))));

  const saved = recordRecentlyViewed("7", userId, 1234);
  const entries = getRecentlyViewedEntries(userId);

  assert.equal(saved[0], "7");
  assert.equal(saved.length, 20);
  assert.equal(saved.filter((id) => id === "7").length, 1);
  assert.equal(entries[0].viewedAt, 1234);
  assert.equal(entries.length, 20);
});

test("recently viewed history can be cleared for one user", () => {
  installStorage();
  recordRecentlyViewed(109, "customer-1");
  recordRecentlyViewed(208, "customer-2");

  assert.equal(clearRecentlyViewed("customer-1"), true);
  assert.deepEqual(getRecentlyViewedIds("customer-1"), []);
  assert.deepEqual(getRecentlyViewedIds("customer-2"), ["208"]);
});

test("legacy ID-only history remains available without fabricated viewed times", () => {
  const values = installStorage();
  values.set(recentlyViewedStorageKey("guest"), JSON.stringify(["p-1", "p-2", "p-1"]));

  assert.deepEqual(getRecentlyViewedEntries("guest"), [
    { productId: "p-1", viewedAt: null },
    { productId: "p-2", viewedAt: null },
  ]);
});

test("a recently viewed product can be removed without clearing other history", () => {
  installStorage();
  recordRecentlyViewed("p-1", "customer-1", 1000);
  recordRecentlyViewed("p-2", "customer-1", 2000);

  assert.equal(removeRecentlyViewed("p-1", "customer-1"), true);
  assert.deepEqual(getRecentlyViewedIds("customer-1"), ["p-2"]);
});

test("recently viewed times use relative labels", () => {
  const now = Date.UTC(2026, 11, 29, 12);

  assert.equal(formatRecentlyViewedTime(now - 10_000, now), "Viewed just now");
  assert.equal(formatRecentlyViewedTime(now - 5 * 60_000, now), "5 minutes ago");
  assert.equal(formatRecentlyViewedTime(now - 36 * 3_600_000, now), "Yesterday");
  assert.equal(formatRecentlyViewedTime(now - 2 * 86_400_000, now), "2 days ago");
});
