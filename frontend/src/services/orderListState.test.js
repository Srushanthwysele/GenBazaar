import assert from "node:assert/strict";
import { test } from "node:test";
import { loadOrderList } from "./orderListState.js";

const pagination = { page: 1, limit: 10, total: 0, pages: 0 };

test("initial successful load returns the current orders", async () => {
  const result = await loadOrderList(
    async () => ({
      items: [{ id: "order-1", status: "placed" }],
      pagination: { ...pagination, total: 1, pages: 1 },
      statusCounts: { placed: 1 },
    }),
    pagination,
    "Could not load orders.",
  );

  assert.deepEqual(result.items, [{ id: "order-1", status: "placed" }]);
  assert.deepEqual(result.statusCounts, { placed: 1 });
  assert.equal(result.error, "");
});

test("a successful refresh replaces orders with updated statuses", async () => {
  const initial = await loadOrderList(
    async () => ({ items: [{ id: "order-1", status: "placed" }] }),
    pagination,
    "Could not load orders.",
  );
  const refreshed = await loadOrderList(
    async () => ({ items: [{ id: "order-1", status: "cancelled" }] }),
    initial.pagination,
    "Could not load orders.",
  );

  assert.deepEqual(refreshed.items, [{ id: "order-1", status: "cancelled" }]);
  assert.equal(refreshed.error, "");
});

test("an empty successful response remains a normal empty state", async () => {
  const result = await loadOrderList(
    async () => ({ items: [], pagination: { ...pagination, total: 0, pages: 0 } }),
    pagination,
    "Could not load orders.",
  );

  assert.deepEqual(result.items, []);
  assert.equal(result.error, "");
});

test("a successful response without pagination does not retain an old total", async () => {
  const result = await loadOrderList(
    async () => ({ items: [{ id: "order-1", status: "placed" }] }),
    { page: 2, limit: 10, total: 21, pages: 3 },
    "Could not load orders.",
  );

  assert.deepEqual(result.pagination, { page: 2, limit: 10, total: 0, pages: 0 });
});

test("a failed refresh clears previously loaded orders and counts", async () => {
  const initial = await loadOrderList(
    async () => ({ items: [{ id: "order-1", status: "placed", paymentStatus: "pending" }] }),
    pagination,
    "Could not load orders.",
  );
  const failed = await loadOrderList(
    async () => { throw new Error("Service unavailable."); },
    initial.pagination,
    "Could not load orders.",
  );

  assert.deepEqual(failed.items, []);
  assert.equal(failed.pagination.total, 0);
  assert.deepEqual(failed.statusCounts, {});
  assert.equal(failed.error, "Service unavailable.");
});

test("a failed refresh leaves no stale order action available", async () => {
  const initial = await loadOrderList(
    async () => ({ items: [{ id: "order-1", status: "placed", paymentStatus: "pending" }] }),
    pagination,
    "Could not load orders.",
  );
  const failed = await loadOrderList(
    async () => { throw new Error("Service unavailable."); },
    initial.pagination,
    "Could not load orders.",
  );

  assert.equal(failed.items.some((order) => order.status === "placed" && order.paymentStatus === "pending"), false);
});

test("retry after a failure loads the latest orders and clears the error", async () => {
  const failed = await loadOrderList(
    async () => { throw new Error("Service unavailable."); },
    pagination,
    "Could not load orders.",
  );
  const retried = await loadOrderList(
    async () => ({ items: [{ id: "order-1", status: "shipped" }] }),
    failed.pagination,
    "Could not load orders.",
  );

  assert.deepEqual(retried.items, [{ id: "order-1", status: "shipped" }]);
  assert.equal(retried.error, "");
});
