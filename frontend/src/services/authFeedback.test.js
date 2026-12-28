import test from "node:test";
import assert from "node:assert/strict";
import { getAuthErrorMessage } from "./authFeedback.js";

test("auth errors hide backend connectivity details", () => {
  assert.equal(
    getAuthErrorMessage(new Error("Cannot reach the GenBazaar API at http://localhost:3000/api/v1.")),
    "We are unable to connect right now. Please try again shortly.",
  );
});

test("auth errors give clear credential and delivery feedback", () => {
  assert.equal(
    getAuthErrorMessage(new Error("Email or password is incorrect.")),
    "The email address or password is incorrect.",
  );
  assert.equal(
    getAuthErrorMessage(new Error("Email verification delivery is not configured.")),
    "Email verification is temporarily unavailable. Please try again later.",
  );
});
