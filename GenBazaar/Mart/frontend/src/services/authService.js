const EMAIL_OTP_TTL_MS = 5 * 60 * 1000;
const EMAIL_OTP_RESEND_MS = 60 * 1000;
const EMAIL_OTP_MAX_ATTEMPTS = 5;
const challenges = new Map();
const verifiedEmails = new Set();
const resendAvailableAt = new Map();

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
  if (!import.meta.env.DEV) {
    throw new Error("Email verification is not configured. No email was sent. Contact support or try again later.");
  }
  if (Date.now() < (resendAvailableAt.get(normalizedEmail) || 0)) {
    throw new Error("Please wait before requesting another email OTP.");
  }

  const [randomValue] = crypto.getRandomValues(new Uint32Array(1));
  const now = Date.now();
  const challenge = {
    code: String(randomValue % 1000000).padStart(6, "0"),
    expiresAt: now + EMAIL_OTP_TTL_MS,
    resendAt: now + EMAIL_OTP_RESEND_MS,
    attempts: 0,
  };
  challenges.set(normalizedEmail, challenge);
  resendAvailableAt.set(normalizedEmail, challenge.resendAt);
  verifiedEmails.delete(normalizedEmail);

  return {
    email: normalizedEmail,
    expiresAt: challenge.expiresAt,
    resendAt: challenge.resendAt,
    testCode: challenge.code,
    delivery: "mock",
  };
}

export async function verifyEmailOtp(email, code) {
  const normalizedEmail = normalizeEmail(email);
  validateEmail(normalizedEmail);
  if (!/^\d{6}$/.test(code)) throw new Error("Enter the six-digit email OTP.");

  const challenge = challenges.get(normalizedEmail);
  if (!challenge) throw new Error("Request an email OTP for this address first.");
  if (Date.now() >= challenge.expiresAt) {
    challenges.delete(normalizedEmail);
    throw new Error("This OTP has expired. Request a new one.");
  }
  if (challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
    challenges.delete(normalizedEmail);
    throw new Error("Too many incorrect attempts. Request a new OTP.");
  }

  challenge.attempts += 1;
  if (code !== challenge.code) {
    if (challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS) challenges.delete(normalizedEmail);
    throw new Error(
      challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS
        ? "Too many incorrect attempts. Request a new OTP."
        : `The OTP is incorrect. ${EMAIL_OTP_MAX_ATTEMPTS - challenge.attempts} attempts remaining.`
    );
  }

  challenges.delete(normalizedEmail);
  verifiedEmails.add(normalizedEmail);
  return { email: normalizedEmail, verifiedAt: new Date().toISOString() };
}

export function isEmailVerified(email) {
  return verifiedEmails.has(normalizeEmail(email));
}

export const authService = {
  requestEmailOtp,
  verifyEmailOtp,
  isEmailVerified,
};
