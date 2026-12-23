import assert from "node:assert/strict";
import test from "node:test";
import {
  getShopByBudgetLimit,
  getShopByBudgetUrl,
  isProductWithinBudget,
  SHOP_BY_BUDGET_LIMITS,
} from "./shopByBudget.js";

test("Shop by Budget exposes the five configured thresholds", () => {
  assert.deepEqual(SHOP_BY_BUDGET_LIMITS, [99, 299, 599, 799, 999]);
});

test("budget links use the shared inclusive max-price filter and lowest-price sorting", () => {
  const params = new URLSearchParams(getShopByBudgetUrl(299).split("?")[1]);
  assert.equal(params.get("maxPrice"), "299");
  assert.equal(params.get("budget"), "299");
  assert.equal(params.get("sort"), "price-low");
  assert.equal(params.has("maxExclusive"), false);
  assert.equal(getShopByBudgetLimit(params), 299);
  assert.throws(() => getShopByBudgetUrl(100), RangeError);
});

test("budget matching uses actual selling price and includes the exact threshold", () => {
  assert.equal(isProductWithinBudget({ price: 249, originalPrice: 899 }, 299), true);
  assert.equal(isProductWithinBudget({ price: 299 }, 299), true);
  assert.equal(isProductWithinBudget({ price: 300 }, 299), false);
  assert.equal(isProductWithinBudget({ originalPrice: 100 }, 99), false);
  assert.equal(isProductWithinBudget({ price: "99" }, 99), true);
});

test("budget listing marker must match its inclusive max-price query", () => {
  assert.equal(getShopByBudgetLimit(new URLSearchParams("budget=299&maxPrice=599")), null);
  assert.equal(getShopByBudgetLimit(new URLSearchParams("budget=299&maxPrice=299&maxExclusive=1")), null);
});
