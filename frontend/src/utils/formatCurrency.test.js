import assert from "node:assert/strict";
import test from "node:test";
import { formatCurrency } from "./formatCurrency.js";

test("formats rupee amounts with Indian grouping", () => {
  assert.equal(formatCurrency(699), "₹699");
  assert.equal(formatCurrency(1234567), "₹12,34,567");
});
