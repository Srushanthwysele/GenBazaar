import { apiRequest } from "./api";

const verifiedEmails = new Set();

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function validateEmail(email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }
}

export async function requestEmailOtp(email) {
  const normalizedEmail = normalizeEmail(email);
  validateEmail(normalizedEmail);
  verifiedEmails.delete(normalizedEmail);
  const challenge = await apiRequest("/auth/email-verifications/request", {
    method: "POST",
    body: { email: normalizedEmail },
  });
  return {
    ...challenge,
    expiresAt: Date.parse(challenge.expiresAt),
    resendAt: Date.parse(challenge.resendAt),
  };
}

export async function verifyEmailOtp(email, code) {
  const normalizedEmail = normalizeEmail(email);
  validateEmail(normalizedEmail);
  if (!/^\d{6}$/.test(code)) throw new Error("Enter the six-digit email OTP.");

  const result = await apiRequest("/auth/email-verifications/verify", {
    method: "POST",
    body: { email: normalizedEmail, code },
  });
  verifiedEmails.add(normalizedEmail);
  return result;
}

export async function getEmailVerificationStatus(email) {
  const normalizedEmail = normalizeEmail(email);
  validateEmail(normalizedEmail);
  const status = await apiRequest("/auth/email-verifications/status", {
    method: "POST",
    body: { email: normalizedEmail },
  });
  if (status.verified) verifiedEmails.add(normalizedEmail);
  else verifiedEmails.delete(normalizedEmail);
  return status;
}

export async function resetPassword({ email, password, confirmPassword }) {
  const normalizedEmail = normalizeEmail(email);
  validateEmail(normalizedEmail);
  return apiRequest("/auth/password-reset", {
    method: "POST",
    body: { email: normalizedEmail, password, confirmPassword },
  });
}

export function isEmailVerified(email) {
  return verifiedEmails.has(normalizeEmail(email));
}

export const authService = {
  requestEmailOtp,
  verifyEmailOtp,
  getEmailVerificationStatus,
  resetPassword,
  isEmailVerified,
};
