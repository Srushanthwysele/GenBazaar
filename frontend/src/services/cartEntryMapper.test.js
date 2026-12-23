import test from "node:test";
import assert from "node:assert/strict";
import { cartEntryFromApi, cartFromApi } from "./cartEntryMapper.js";

test("maps server-owned product price, reserved-aware stock, and cart item id", () => {
  const entry = cartEntryFromApi({
    id: "cart-item-id",
    productId: "00000000-0000-4000-8000-000000000010",
    name: "Synthetic product",
    price: 42.5,
    originalPrice: 42.5,
    stock: 3,
    inStock: true,
    availability: "in_stock",
    quantity: 2,
    canFulfill: true,
  });

  assert.equal(entry.id, "00000000-0000-4000-8000-000000000010");
  assert.equal(entry.cartItemId, "cart-item-id");
  assert.equal(entry.price, 42.5);
  assert.equal(entry.stock, 3);
  assert.equal(entry.isDatabaseProduct, true);
});

test("maps server cart totals and safely handles an empty response", () => {
  assert.deepEqual(cartFromApi({
    updatedAt: "2026-12-21T10:00:00.000Z",
    items: [],
    subtotal: "0.00",
    total: "0.00",
  }), {
    updatedAt: "2026-12-21T10:00:00.000Z",
    items: [],
    subtotal: 0,
    discount: 0,
    total: 0,
  });
  assert.deepEqual(cartFromApi(null), {
    updatedAt: null,
    items: [],
    subtotal: 0,
    discount: 0,
    total: 0,
  });
});
