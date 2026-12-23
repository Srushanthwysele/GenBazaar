import assert from "node:assert/strict";
import test from "node:test";

const storage = new Map();
globalThis.localStorage = {
  getItem(key) { return storage.get(key) ?? null; },
  setItem(key, value) { storage.set(key, String(value)); },
};
globalThis.StorageEvent = class StorageEvent {
  constructor(type, properties) { this.type = type; Object.assign(this, properties); }
};
globalThis.window = {
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {},
};

const { orderTrackingService } = await import("./orderTrackingService.js");
const storageKey = "genbazaar:customer-orders";

function saveOrders(orders) {
  storage.set(storageKey, JSON.stringify(orders));
}

test("status updates reject orders that are not marked as demo", () => {
  saveOrders([{ id: "live-order", status: "PLACED", demoOrder: false }]);
  assert.throws(
    () => orderTrackingService.updateOrderStatus("live-order", "cancelled", "Changed mind"),
    /clearly marked demo order/,
  );
});

test("demo cancellations record their reason without claiming a refund", () => {
  const customer = { id: "customer-1", role: "customer" };
  saveOrders([{ id: "demo-order", customerId: customer.id, status: "Confirmed", demoOrder: true, paymentStatus: "Pending" }]);
  const updated = orderTrackingService.updateOrderStatus("demo-order", "cancelled", "Ordered by mistake", customer);
  assert.equal(updated.status, "Cancelled");
  assert.equal(updated.cancellationReason, "Ordered by mistake");
  assert.equal(updated.paymentStatus, "Pending");
});

test("demo return requests require delivery and never create refund status", () => {
  const customer = { id: "customer-1", role: "customer" };
  saveOrders([{ id: "demo-order", customerId: customer.id, status: "Confirmed", demoOrder: true }]);
  assert.throws(
    () => orderTrackingService.requestDemoReturn("demo-order", "return", "Damaged", "", customer),
    /only be requested for a delivered order/,
  );

  saveOrders([{ id: "demo-order", customerId: customer.id, status: "Delivered", demoOrder: true }]);
  const updated = orderTrackingService.requestDemoReturn("demo-order", "return", "Damaged", "", customer);
  assert.equal(updated.returnStatus, "Demo request recorded");
  assert.equal(updated.refundStatus, undefined);
});

test("demo order mutations require the customer owner or an explicit matching seller ID", () => {
  const order = {
    id: "demo-order",
    customerId: "customer-1",
    status: "Placed",
    demoOrder: true,
    items: [{ seller: "Local Shop" }],
  };
  saveOrders([order]);
  assert.throws(
    () => orderTrackingService.updateOrderStatus("demo-order", "cancelled", "Changed mind", { id: "customer-2", role: "customer" }),
    /not authorized/,
  );
  assert.throws(
    () => orderTrackingService.updateOrderStatus("demo-order", "confirmed", "", { id: "seller-2", role: "seller", businessName: "Another Shop" }),
    /not authorized/,
  );
  assert.throws(
    () => orderTrackingService.updateOrderStatus("demo-order", "confirmed", "", { id: "seller-1", role: "seller", businessName: "Local Shop" }),
    /not authorized/,
  );
  saveOrders([{ ...order, items: [{ seller: "Different display name", sellerUserId: "seller-1" }] }]);
  const updated = orderTrackingService.updateOrderStatus(
    "demo-order",
    "confirmed",
    "",
    { id: "seller-1", role: "seller", businessName: "Local Shop" },
  );
  assert.equal(updated.status, "Order Confirmed");
});

test("the owning demo seller can reject an unfulfilled order with a reason", () => {
  const seller = { id: "seller-1", role: "seller", businessName: "Local Shop" };
  saveOrders([{
    id: "demo-order",
    customerId: "customer-1",
    status: "Placed",
    demoOrder: true,
    items: [{ seller: "Local Shop", sellerUserId: "seller-1" }],
  }]);
  const updated = orderTrackingService.updateOrderStatus("demo-order", "cancelled", "Item unavailable", seller);
  assert.equal(updated.status, "Cancelled");
  assert.equal(updated.cancellationReason, "Item unavailable");
});
