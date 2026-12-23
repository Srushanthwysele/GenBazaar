import assert from "node:assert/strict";
import test from "node:test";
import {
  clearRecentlyViewed,
  getRecentlyViewedIds,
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

test("recently viewed IDs move to the front and stay capped", () => {
  const values = installStorage();
  const userId = "customer-1";
  values.set(recentlyViewedStorageKey(userId), JSON.stringify(Array.from({ length: 24 }, (_, index) => String(index))));

  const saved = recordRecentlyViewed("7", userId);

  assert.equal(saved[0], "7");
  assert.equal(saved.length, 24);
  assert.equal(saved.filter((id) => id === "7").length, 1);
});

test("recently viewed history can be cleared for one user", () => {
  installStorage();
  recordRecentlyViewed(109, "customer-1");

  assert.equal(clearRecentlyViewed("customer-1"), true);
  assert.deepEqual(getRecentlyViewedIds("customer-1"), []);
});
