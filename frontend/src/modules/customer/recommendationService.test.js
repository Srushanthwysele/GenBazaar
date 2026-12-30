import assert from "node:assert/strict";
import test from "node:test";
import { getPersonalizedProducts, getSimilarProducts } from "./recommendationService.js";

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

test("personalized ranking uses category, brand, shopping mode, and saved price intent", () => {
  const products = [
    { id: "premium-saree", categoryId: "fashion-women", brand: "Local Loom", collectionTier: "PREMIUM", price: 2500, stock: 5, image: "/saree.jpg" },
    { id: "premium-shoes", categoryId: "footwear", brand: "Local Loom", collectionTier: "PREMIUM", price: 2600, stock: 5, image: "/shoes.jpg" },
    { id: "luxury-saree", categoryId: "fashion-women", brand: "Local Loom", collectionTier: "LUXURY", price: 2900, stock: 5, image: "/luxury-saree.jpg" },
    { id: "out-of-range", categoryId: "fashion-women", brand: "Local Loom", collectionTier: "PREMIUM", price: 8000, stock: 5, image: "/other.jpg" },
  ];
  const signals = [{ categoryId: "fashion-women", brand: "Local Loom" }];

  assert.deepEqual(
    getPersonalizedProducts(products, signals, {
      categories: ["fashion-women"],
      minPrice: 2000,
      maxPrice: 3000,
      shoppingMode: "EVERYDAY",
    }).map((product) => product.id),
    ["premium-saree"],
  );
  assert.deepEqual(
    getPersonalizedProducts(products, signals, {
      categories: ["fashion-women"],
      minPrice: 2000,
      maxPrice: 3000,
      brands: ["local loom"],
      shoppingMode: "LUXURY",
      allowLuxury: true,
    }).map((product) => product.id),
    ["luxury-saree", "premium-saree"],
  );
});
