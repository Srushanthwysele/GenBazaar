import test from "node:test";
import assert from "node:assert/strict";
import { isDatabaseProductId, mapDatabaseProduct } from "./catalogueMapper.js";

test("marks database catalogue products and preserves their UUID", () => {
  const product = mapDatabaseProduct({
    id: "00000000-0000-4000-8000-000000000010",
    name: "Synthetic database product",
  });

  assert.equal(product.id, "00000000-0000-4000-8000-000000000010");
  assert.equal(product.isDatabaseProduct, true);
  assert.equal(product.hoverImage, null);
});

test("resolves saved product image paths to the API host", () => {
  const product = mapDatabaseProduct({
    image: "/media/products/00000000-0000-4000-8000-000000000001/test.jpg",
    images: [
      {
        url: "/media/products/00000000-0000-4000-8000-000000000001/test.jpg",
      },
    ],
  });

  assert.equal(
    product.image,
    "http://localhost:3000/api/v1/media/products/00000000-0000-4000-8000-000000000001/test.jpg",
  );
  assert.equal(product.images[0].url, product.image);
});

test("rejects demo product IDs from database wishlist operations", () => {
  assert.equal(isDatabaseProductId("101"), false);
  assert.equal(isDatabaseProductId("demo-product"), false);
  assert.equal(isDatabaseProductId("00000000-0000-4000-8000-000000000010"), true);
});
