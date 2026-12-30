import test from "node:test";
import assert from "node:assert/strict";
import { ELITE_ELIGIBLE_PRODUCT_IDS, filterEliteProducts, isEliteEligibleProduct } from "./eliteCatalog.js";

test("Elite eligibility requires an explicitly configured, non-demo product ID", () => {
  const allowedId = "elite-reviewed-product";
  ELITE_ELIGIBLE_PRODUCT_IDS.push(allowedId);
  try {
    assert.equal(isEliteEligibleProduct({ id: allowedId, categoryId: "fashion-men" }), true);
    assert.equal(isEliteEligibleProduct({ id: "ordinary-shirt", categoryId: "fashion-men" }), false);
    assert.equal(isEliteEligibleProduct({ id: allowedId, isDemoListing: true }), false);
  } finally {
    ELITE_ELIGIBLE_PRODUCT_IDS.splice(ELITE_ELIGIBLE_PRODUCT_IDS.indexOf(allowedId), 1);
  }
});

test("Elite product filtering removes duplicates and unapproved products", () => {
  const allowedId = "elite-reviewed-product";
  ELITE_ELIGIBLE_PRODUCT_IDS.push(allowedId);
  try {
    const result = filterEliteProducts([
      { id: allowedId },
      { id: "ordinary-product", categoryId: "fashion-men" },
      { id: allowedId },
    ]);
    assert.deepEqual(result.map((product) => product.id), [allowedId]);
  } finally {
    ELITE_ELIGIBLE_PRODUCT_IDS.splice(ELITE_ELIGIBLE_PRODUCT_IDS.indexOf(allowedId), 1);
  }
});
