import assert from "node:assert/strict";
import test from "node:test";
import { createDemoOrder } from "./demoCheckout.js";

const orderInput = {
  id: "demo-order-abc",
  reference: "DEMO-ABC123",
  placedAt: "2026-01-01T00:00:00.000Z",
  cart: [{ id: 100001, name: "Demo item", quantity: 2, price: 250, stock: 5, isDemoListing: true }],
  user: { id: "customer-1" },
  summary: { total: 500 },
  customerName: "Demo Customer",
};

test("demo orders are simulated locally and never marked as paid or backend orders", () => {
  const order = createDemoOrder(orderInput);

  assert.equal(order.orderNumber, "DEMO-ABC123");
  assert.equal(order.isDemoOrder, true);
  assert.equal(order.isBackendOrder, false);
  assert.equal(order.supportsCancellation, false);
  assert.equal(order.paymentStatus, "No payment collected (demo only)");
  assert.equal(order.items[0].id, 100001);
});

test("demo checkout rejects database products and restricted previews", () => {
  assert.throws(
    () => createDemoOrder({ ...orderInput, cart: [{ ...orderInput.cart[0], id: "123e4567-e89b-42d3-a456-426614174000" }] }),
    /unrestricted demo products only/,
  );
  assert.throws(
    () => createDemoOrder({ ...orderInput, cart: [{ ...orderInput.cart[0], isDemoGiftCard: true }] }),
    /unrestricted demo products only/,
  );
});
