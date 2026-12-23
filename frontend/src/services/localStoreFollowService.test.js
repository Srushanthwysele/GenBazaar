import test from "node:test";
import assert from "node:assert/strict";
import { followedStoresStorageKey, readFollowedStores, saveFollowedStores } from "./localStoreFollowService.js";

function createStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("followed stores persist uniquely under the customer account", () => {
  const storage = createStorage();
  assert.deepEqual(saveFollowedStores("customer-1", ["store-a", "store-a", "store-b"], storage), ["store-a", "store-b"]);
  assert.deepEqual(readFollowedStores("customer-1", storage), ["store-a", "store-b"]);
  assert.equal(followedStoresStorageKey("customer-1"), "genbazaar:followed-stores:customer-1");
});

test("malformed followed-store data is surfaced instead of silently discarded", () => {
  const storage = createStorage();
  storage.setItem(followedStoresStorageKey("customer-1"), "{");
  assert.throws(() => readFollowedStores("customer-1", storage), /could not be read/i);
});
