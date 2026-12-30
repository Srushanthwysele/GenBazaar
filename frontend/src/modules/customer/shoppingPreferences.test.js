import test from "node:test";
import assert from "node:assert/strict";
import {
  canAccessLuxury,
  DEFAULT_SHOPPING_MODE,
  filterProductsForAccess,
  prioritizeProductsForMode,
  readShoppingMode,
  saveShoppingMode,
  SHOPPING_MODES,
} from "./shoppingPreferences.js";

test("shopping preferences default to Everyday and persist per customer or guest", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };

  assert.equal(readShoppingMode(storage, ""), DEFAULT_SHOPPING_MODE);
  saveShoppingMode(storage, "customer-1", SHOPPING_MODES.PREMIUM);
  assert.equal(readShoppingMode(storage, "customer-1"), SHOPPING_MODES.PREMIUM);
  assert.equal(readShoppingMode(storage, "customer-2"), DEFAULT_SHOPPING_MODE);
});

test("restricted access hides Luxury until membership is active", () => {
  const products = [
    { id: "standard", collectionTier: "STANDARD" },
    { id: "luxury", collectionTier: "LUXURY" },
  ];

  assert.equal(canAccessLuxury("OPEN", "NOT_ENROLLED"), true);
  assert.equal(canAccessLuxury("RESTRICTED", "PENDING_APPROVAL"), false);
  assert.deepEqual(filterProductsForAccess(products, false), [products[0]]);
  assert.equal(canAccessLuxury("RESTRICTED", "ACTIVE"), true);
});

test("shopping mode prioritizes matching collections without dropping everyday products", () => {
  const products = [
    { id: "standard", collectionTier: "STANDARD" },
    { id: "premium", collectionTier: "PREMIUM" },
  ];

  assert.deepEqual(
    prioritizeProductsForMode(products, SHOPPING_MODES.PREMIUM).map((product) => product.id),
    ["premium", "standard"],
  );
});
