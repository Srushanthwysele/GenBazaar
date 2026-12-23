import test from "node:test";
import assert from "node:assert/strict";
import { fetchAndMergeGuestCart } from "./guestCartSync.js";

test("synchronizes guest quantities and acknowledges merged products only after success", async () => {
  const guestItems = [
    { productId: "product-a", quantity: 1 },
    { productId: "product-a", quantity: 2 },
  ];
  const mergedResponse = { items: [{ productId: "product-a", quantity: 5 }] };
  const synchronize = async (items) => {
    assert.deepEqual(items, guestItems);
    return mergedResponse;
  };

  const result = await fetchAndMergeGuestCart(guestItems, {
    getCart: async () => ({ items: [] }),
    synchronize,
  });

  assert.equal(result.cart, mergedResponse);
  assert.deepEqual(result.mergedProductIds, ["product-a"]);
});

test("does not mark guest items as merged when synchronization fails", async () => {
  const guestItems = [{ productId: "product-a", quantity: 2 }];

  await assert.rejects(
    fetchAndMergeGuestCart(guestItems, {
      getCart: async () => ({ items: [] }),
      synchronize: async () => {
        throw new Error("Insufficient stock.");
      },
    }),
    /Insufficient stock/,
  );
  assert.deepEqual(guestItems, [{ productId: "product-a", quantity: 2 }]);
});

test("does not call guest synchronization when there are no guest items", async () => {
  const currentCart = { items: [] };
  let synchronizeCalls = 0;
  const result = await fetchAndMergeGuestCart([], {
    getCart: async () => currentCart,
    synchronize: async () => {
      synchronizeCalls += 1;
    },
  });

  assert.equal(result.cart, currentCart);
  assert.equal(synchronizeCalls, 0);
});
