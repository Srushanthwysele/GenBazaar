import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { clearCheckoutRequestId, getCheckoutRequestId } from "./checkoutRequest.js";

const originalStorage = globalThis.sessionStorage;

function installSessionStorage() {
  const entries = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: (key) => entries.delete(key),
  };
}

afterEach(() => {
  if (originalStorage === undefined) delete globalThis.sessionStorage;
  else globalThis.sessionStorage = originalStorage;
});

test("reuses a checkout idempotency key for retries and scopes it to the cart", () => {
  installSessionStorage();

  const first = getCheckoutRequestId("customer|address|product-a");
  assert.equal(getCheckoutRequestId("customer|address|product-a"), first);
  const differentCart = getCheckoutRequestId("customer|address|product-b");
  assert.notEqual(differentCart, first);

  clearCheckoutRequestId("customer|address|product-a");
  assert.notEqual(getCheckoutRequestId("customer|address|product-a"), first);
});
