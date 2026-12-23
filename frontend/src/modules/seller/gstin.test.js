import assert from "node:assert/strict";
import test from "node:test";
import { getGstinError, normalizeGstin, TEST_GSTIN } from "./gstin.js";

test("GSTIN validation accepts a correctly formatted value with a valid checksum", () => {
  assert.equal(getGstinError(TEST_GSTIN), "");
  assert.equal(getGstinError("27AAPFU0939F1ZV"), "");
});

test("GSTIN validation reports missing, malformed, and incorrect-checksum values", () => {
  assert.equal(getGstinError(""), "Enter a GSTIN for a GST-registered seller.");
  assert.equal(getGstinError("29ABCDE1234F1Z3X"), "Enter a valid 15-character GSTIN.");
  assert.equal(getGstinError("29AAAAA0000A1Z4"), "GSTIN checksum is invalid. Check the final character.");
});

test("GSTIN input is uppercased and whitespace is removed", () => {
  assert.equal(normalizeGstin("29aapfu0939f1zv"), "29AAPFU0939F1ZV");
  assert.equal(normalizeGstin("29 aapfu 0939f1zv"), "29AAPFU0939F1ZV");
});
