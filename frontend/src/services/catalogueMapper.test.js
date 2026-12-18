import test from "node:test";
import assert from "node:assert/strict";
import { isDatabaseProductId, mapDatabaseProduct } from "./catalogueMapper.js";

test("marks database catalogue products and preserves their UUID", () => {
  const product = mapDatabaseProduct({
    id: "00000000-0000-4000-8000-000000000010",
    name: "Synthetic database product",
  });

  test("rejects demo product IDs from database wishlist operations", () => {
    assert.equal(isDatabaseProductId("101"), false);
    assert.equal(isDatabaseProductId("demo-product"), false);
    assert.equal(isDatabaseProductId("00000000-0000-4000-8000-000000000010"), true);
  });

  assert.equal(product.id, "00000000-0000-4000-8000-000000000010");
  assert.equal(product.isDatabaseProduct, true);
  assert.equal(product.hoverImage, null);
});
