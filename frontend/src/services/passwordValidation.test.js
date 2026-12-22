import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getPasswordMatchMessage, getPasswordStrengthError, isStrongPassword, validatePasswordChange } from "./passwordValidation.js";

test("registration password strength requires all character classes and a supported length", () => {
  assert.equal(isStrongPassword("StrongPassword123!"), true);
  assert.equal(isStrongPassword("weak"), false);
  assert.equal(isStrongPassword("alllowercase123!"), false);
  assert.equal(isStrongPassword("ALLUPPERCASE123!"), false);
  assert.equal(isStrongPassword("StrongPassword!"), false);
  assert.equal(isStrongPassword(`A1!${"a".repeat(126)}`), false);
  assert.match(getPasswordStrengthError("weak"), /uppercase letter, a lowercase letter, a number, and a symbol/);
  assert.equal(getPasswordStrengthError("StrongPassword123!"), "");
});

test("registration password matching reports empty, matching, and mismatched confirmations", () => {
  assert.equal(getPasswordMatchMessage("StrongPassword123!", ""), "");
  assert.equal(getPasswordMatchMessage("StrongPassword123!", "StrongPassword123!"), "Passwords match");
  assert.equal(getPasswordMatchMessage("StrongPassword123!", "DifferentPassword123!"), "Passwords do not match");
});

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

test("account deactivation confirms with the current password and signs out after success", () => {
  const source = readFileSync(new URL("../App.jsx", import.meta.url), "utf8");
  assert.match(source, /customer-deactivation-password/);
  assert.match(source, /Are you sure\? Enter your current password/);
  assert.match(source, /deactivateCustomerAccount/);
  assert.match(source, /deactivationSubmitting/);
  assert.match(source, /deactivationError/);
  assert.match(source, /error\?\.status === 401/);
  assert.match(source, /Unable to connect to the server\. Please try again\./);
  assert.match(source, /disabled={deactivationSubmitting}/);
  assert.match(source, /Your account has been deactivated/);
  assert.match(source, /await onSignOut\?\.\(\)/);

  const customerService = readFileSync(
    new URL("./customerService.js", import.meta.url),
    "utf8",
  );
  assert.match(customerService, /"\/customers\/me\/deactivate"/);
  assert.match(customerService, /method: "POST"/);
});

test("permanent account deletion requires typed confirmation and clears the session", () => {
  const source = readFileSync(new URL("../App.jsx", import.meta.url), "utf8");
  assert.match(source, /Permanently Delete Account/);
  assert.match(source, /This action cannot be undone/);
  assert.match(source, /customer-deletion-password/);
  assert.match(source, /customer-deletion-confirmation/);
  assert.match(source, /deletionConfirmation !== "DELETE"/);
  assert.match(source, /deletionSubmitting/);
  assert.match(source, /deletionError/);
  assert.match(source, /deletionSuccess/);
  assert.match(source, /disabled={deletionSubmitting}/);
  assert.match(source, /Deleting account…/);
  assert.match(source, /setDeletionPassword\(""\)/);
  assert.match(source, /setDeletionConfirmation\(""\)/);
  assert.match(source, /result\.message \|\| "Your account has been permanently deleted\."/);
  assert.match(source, /await onSignOut\?\.\(\)/);

  const customerService = readFileSync(
    new URL("./customerService.js", import.meta.url),
    "utf8",
  );
  assert.match(customerService, /"\/customers\/me\/account"/);
  assert.match(customerService, /method: "DELETE"/);
  assert.match(customerService, /confirmation/);
});
