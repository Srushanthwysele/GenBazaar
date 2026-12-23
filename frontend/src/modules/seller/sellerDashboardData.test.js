import assert from "node:assert/strict";
import test from "node:test";
import { getOrdersForSeller, isOrderOwnedBySeller } from "./sellerDashboardData.js";

test("seller order visibility requires a stable matching owner ID", () => {
  const seller = { id: "seller-1", role: "seller", businessName: "Local Shop" };
  const nameOnlyOrder = { demoOrder: true, items: [{ seller: "Local Shop" }] };
  const ownedOrder = { demoOrder: true, items: [{ seller: "Different display name", sellerUserId: "seller-1" }] };
  const otherSellerOrder = { demoOrder: true, items: [{ seller: "Local Shop", sellerUserId: "seller-2" }] };

  assert.equal(isOrderOwnedBySeller(nameOnlyOrder, seller), false);
  assert.deepEqual(getOrdersForSeller([nameOnlyOrder, ownedOrder, otherSellerOrder], seller), [ownedOrder]);
});

test("seller ownership rejects mixed-owner and non-demo orders", () => {
  const seller = { id: "seller-1", role: "seller" };
  const mixedOrder = {
    demoOrder: true,
    items: [{ sellerUserId: "seller-1" }, { sellerUserId: "seller-2" }],
  };
  const liveOrder = { items: [{ sellerUserId: "seller-1" }] };

  assert.equal(isOrderOwnedBySeller(mixedOrder, seller), false);
  assert.deepEqual(getOrdersForSeller([mixedOrder, liveOrder], seller), []);
  assert.deepEqual(getOrdersForSeller([mixedOrder], { ...seller, role: "customer" }), []);
});
