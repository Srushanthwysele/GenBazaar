import test from "node:test";
import assert from "node:assert/strict";
import { wishlistEntryFromApi } from "./wishlistEntryMapper.js";

test("maps a database wishlist response to the existing frontend entry shape", () => {
  const entry = wishlistEntryFromApi({
    id: "wishlist-entry-id",
    productId: "00000000-0000-4000-8000-000000000010",
    name: "Synthetic product",
    description: "Synthetic description",
    images: [{ url: "/synthetic.jpg", altText: "Synthetic" }],
    image: "/synthetic.jpg",
    price: 100,
    availability: "in_stock",
    inStock: true,
    stock: 5,
    status: "APPROVED",
    seller: "Synthetic Seller",
    sellerSlug: "synthetic-seller",
    category: "Synthetic Category",
    categoryId: "synthetic-category",
    createdAt: "2026-12-18T00:00:00Z",
  });

  assert.equal(entry.id, "00000000-0000-4000-8000-000000000010");
  assert.equal(entry.wishlistItemId, "wishlist-entry-id");
  assert.equal(entry.productSnapshot.name, "Synthetic product");
  assert.equal(entry.productSnapshot.inStock, true);
});
