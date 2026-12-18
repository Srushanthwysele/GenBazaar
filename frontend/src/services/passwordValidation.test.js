import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validatePasswordChange } from "./passwordValidation.js";

test("password form validation requires the current password", () => {
  assert.equal(
    validatePasswordChange({
      currentPassword: "",
      newPassword: "NewPassword123!",
      confirmPassword: "NewPassword123!",
    }),
    "Enter your current password.",
  );
});

test("password form validation rejects mismatched confirmation", () => {
  assert.equal(
    validatePasswordChange({
      currentPassword: "OldPassword123!",
      newPassword: "NewPassword123!",
      confirmPassword: "DifferentPassword123!",
    }),
    "New password and confirmation do not match.",
  );
});

test("password form validation rejects weak passwords", () => {
  assert.equal(
    validatePasswordChange({
      currentPassword: "OldPassword123!",
      newPassword: "weak",
      confirmPassword: "weak",
    }),
    "Please choose a stronger password.",
  );
});

test("password form validation accepts a strong password", () => {
  assert.equal(
    validatePasswordChange({
      currentPassword: "OldPassword123!",
      newPassword: "NewPassword123!",
      confirmPassword: "NewPassword123!",
    }),
    "",
  );
});

test("account security source preserves password form fields and API submission", () => {
  const source = readFileSync(new URL("../App.jsx", import.meta.url), "utf8");
  assert.match(source, /customer-current-password/);
  assert.match(source, /customer-new-password/);
  assert.match(source, /customer-confirm-password/);
  assert.match(source, /changeCustomerPassword/);
  assert.match(source, /Changing password/);
  assert.match(source, /Your password has been changed successfully/);
});
