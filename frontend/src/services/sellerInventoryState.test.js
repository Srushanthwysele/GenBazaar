import test from "node:test";
import assert from "node:assert/strict";
import { buildInventoryUpdate, inventoryQuantityError } from "./sellerInventoryState.js";

test("validates inventory quantities before API submission", () => {
  assert.equal(inventoryQuantityError("-1"), "Stock quantity cannot be negative.");
  assert.equal(inventoryQuantityError("1.5"), "Enter a whole stock quantity.");
  assert.equal(inventoryQuantityError(""), "Enter a whole stock quantity.");
  assert.equal(inventoryQuantityError("10"), "");
});

test("builds set, increase and decrease API inputs", () => {
  assert.deepEqual(buildInventoryUpdate("25", "set"), { quantity: 25, operation: "set" });
  assert.deepEqual(buildInventoryUpdate("5", "increase"), { quantity: 5, operation: "increase" });
  assert.deepEqual(buildInventoryUpdate("3", "decrease"), { quantity: 3, operation: "decrease" });
});
