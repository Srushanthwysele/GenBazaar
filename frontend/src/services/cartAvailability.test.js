import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchCartAvailability,
  getCartAvailability,
  getCartAvailabilityLabel,
  getCheckoutAvailabilityRefreshIds,
  isDatabaseCartItem,
  markCartAvailability,
  mergeCartAvailability,
} from "./cartAvailability.js";

const PRODUCT_A = "1677b91a-2401-4c63-af2b-f4529a8f7c3b";
const PRODUCT_B = "c799aecb-23de-41d7-9e03-b63745995cc4";

test("revalidates a database product that was added when stock was 10 and now has no stock", async () => {
  const item = { id: PRODUCT_A, quantity: 1, stock: 10 };
  const current = await fetchCartAvailability([PRODUCT_A], async () => {
    const error = new Error("Product not found.");
    error.status = 404;
    throw error;
  });

  assert.equal(getCartAvailability(item, current).status, "out_of_stock");
  assert.equal(getCartAvailabilityLabel(item, getCartAvailability(item, current)), "Out of stock");
});

test("revisiting availability can reflect stock restored from zero to five", async () => {
  const item = { id: PRODUCT_A, quantity: 1, stock: 0 };
  const noStock = await fetchCartAvailability([PRODUCT_A], async () => {
    const error = new Error("Product not found.");
    error.status = 404;
    throw error;
  });
  const restored = await fetchCartAvailability([PRODUCT_A], async () => ({ stock: 5 }));

  assert.equal(getCartAvailabilityLabel(item, getCartAvailability(item, noStock)), "Out of stock");
  assert.equal(getCartAvailabilityLabel(item, getCartAvailability(item, restored)), "In stock");
});

test("shows insufficient quantity when requested quantity exceeds available stock", async () => {
  const item = { id: PRODUCT_A, quantity: 5, stock: 10 };
  const current = await fetchCartAvailability([PRODUCT_A], async () => ({ stock: 3 }));
  const availability = getCartAvailability(item, current);

  assert.equal(availability.stock, 3);
  assert.match(getCartAvailabilityLabel(item, availability), /insufficient quantity/i);
});

test("uses backend stock as the available quantity, excluding reserved stock", async () => {
  const current = await fetchCartAvailability([PRODUCT_A], async () => ({ stock: 3 }));
  assert.equal(current.get(PRODUCT_A).stock, 3);
});

test("marks missing or unpublished products as unavailable", async () => {
  const current = await fetchCartAvailability([PRODUCT_A], async () => {
    const error = new Error("Product not found.");
    error.status = 404;
    throw error;
  });
  assert.equal(current.get(PRODUCT_A).status, "out_of_stock");
  assert.equal(current.get(PRODUCT_A).stock, 0);
});

test("keeps an inactive backend cart product unavailable even if it has inventory", () => {
  const item = { id: PRODUCT_A, quantity: 1, stock: 5, availability: "unavailable" };
  const availability = getCartAvailability(item, new Map([
    [PRODUCT_A, { status: "available", stock: 5 }],
  ]));

  assert.equal(availability.status, "unavailable");
  assert.equal(getCartAvailabilityLabel(item, availability), "Product unavailable");
});

test("does not claim availability when the API fails or returns invalid stock", async () => {
  const failed = await fetchCartAvailability([PRODUCT_A], async () => {
    throw new Error("Network unavailable.");
  });
  const invalid = await fetchCartAvailability([PRODUCT_A], async () => ({ stock: "5" }));
  const item = { id: PRODUCT_A, quantity: 1, stock: 10 };

  assert.equal(getCartAvailabilityLabel(item, getCartAvailability(item, failed)), "Availability unavailable");
  assert.equal(getCartAvailabilityLabel(item, getCartAvailability(item, invalid)), "Availability unavailable");
});

test("fetches multiple products independently and de-duplicates repeated IDs", async () => {
  const calls = [];
  const current = await fetchCartAvailability([PRODUCT_A, PRODUCT_B, PRODUCT_A], async (id) => {
    calls.push(id);
    return { stock: id === PRODUCT_A ? 0 : 4 };
  });

  assert.deepEqual(calls.sort(), [PRODUCT_A, PRODUCT_B].sort());
  assert.equal(current.get(PRODUCT_A).status, "out_of_stock");
  assert.equal(current.get(PRODUCT_B).stock, 4);
});

test("keeps demo products separate from live inventory requests", async () => {
  let calls = 0;
  const demo = { id: "demo-shirt", quantity: 1 };
  const current = await fetchCartAvailability([demo.id], async () => {
    calls += 1;
    return { stock: 0 };
  });

  assert.equal(calls, 0);
  assert.equal(getCartAvailability(demo, current).stock, 10);
  assert.equal(isDatabaseCartItem({ id: "gift-preview", isDemoGiftCard: true }), false);
});

test("availability updates preserve requested quantities and unrelated cart data", () => {
  const cart = [
    { id: PRODUCT_A, quantity: 5, stock: 10, selected: true },
    { id: PRODUCT_B, quantity: 2, stock: 4, selected: false },
    { id: "demo-shirt", quantity: 1, stock: 10 },
  ];
  const checking = markCartAvailability(cart, [PRODUCT_A]);
  const updated = mergeCartAvailability(checking, new Map([
    [PRODUCT_A, { status: "available", stock: 3 }],
  ]));

  assert.equal(updated[0].quantity, 5);
  assert.equal(updated[0].stock, 3);
  assert.equal(updated[0].availabilityStatus, "available");
  assert.equal(updated[0].selected, true);
  assert.deepEqual(updated[1], cart[1]);
  assert.deepEqual(updated[2], cart[2]);
});

test("refreshes only product IDs named by an insufficient-stock checkout error", () => {
  const cart = [
    { id: PRODUCT_A, quantity: 2 },
    { id: PRODUCT_B, quantity: 1 },
  ];

  assert.deepEqual(
    getCheckoutAvailabilityRefreshIds(
      new Error(`Insufficient stock for product ${PRODUCT_A}.`),
      cart,
    ),
    [PRODUCT_A],
  );
});

test("refreshes all database products when the checkout error has no product ID", () => {
  const cart = [
    { id: PRODUCT_A, quantity: 2 },
    { id: PRODUCT_B, quantity: 1 },
    { id: "demo-shirt", quantity: 1 },
  ];

  assert.deepEqual(
    getCheckoutAvailabilityRefreshIds(new Error("One or more products are unavailable."), cart),
    [PRODUCT_A, PRODUCT_B],
  );
  assert.equal(getCheckoutAvailabilityRefreshIds(new Error("Address is invalid."), cart), null);
});

test("does not use a captured database stock value before current availability is fetched", () => {
  const item = { id: PRODUCT_A, quantity: 1, stock: 10, availabilityStatus: "available" };
  assert.deepEqual(getCartAvailability(item, new Map()), { status: "checking", stock: null });
  assert.equal(getCartAvailabilityLabel(item, getCartAvailability(item, new Map())), "Checking availability…");
});
