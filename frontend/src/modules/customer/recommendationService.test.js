import assert from "node:assert/strict";
import test from "node:test";
import { getSimilarProducts } from "./recommendationService.js";

const current = {
  id: 1,
  categoryId: "fashion-women",
  subcategory: "Sarees",
  brand: "Local Loom",
  price: 2500,
  specifications: { color: "Olive", material: "Silk" },
};

test("ranks available products by category and similarity without returning the current product", () => {
  const products = [
    { ...current, id: 2, rating: 4.5, ratingCount: 20 },
    { ...current, id: 3, categoryId: "electronics", rating: 5, ratingCount: 100 },
    { ...current, id: 4, inStock: false },
    { ...current, id: 5, status: "INACTIVE" },
    { ...current, id: 6, specifications: { color: "Olive", material: "Silk" } },
    { ...current, id: 7, image: null },
    { ...current, id: 8, imagePending: true },
  ];

  assert.deepEqual(
    getSimilarProducts(products, current).map((product) => product.id),
    [2, 6],
  );
});

test("deduplicates products and respects the recommendation limit", () => {
  const products = Array.from({ length: 5 }, (_, index) => ({
    ...current,
    id: index + 2,
    stock: 5,
  }));
  products.push({ ...products[0] });

  assert.deepEqual(
    getSimilarProducts(products, current, 3).map((product) => product.id),
    [2, 3, 4],
  );
});
