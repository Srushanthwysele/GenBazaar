import { normalizeSellerType, SELLER_AGREEMENT_VERSION, SELLER_TYPES, VERIFICATION_STATUSES } from "../modules/seller/verificationConfig";
import { adminService } from "../modules/admin/adminService";
import { isEmailVerified } from "./authService";
import { apiRequest, clearApiTokens, getRefreshToken, hasApiSession, saveApiSession, updateApiSessionUser } from "./api";
import { repairMojibakeData } from "../utils/textEncoding";
import { getPasswordStrengthError } from "./passwordValidation";

const USERS_KEY = "genbazaar:demo-users";
const SESSION_KEY = "genbazaar:demo-session";
const HASH_ITERATIONS = 100000;
const ROLES = new Set(["customer", "seller", "admin"]);
const SELLER_PROFILE_TYPES = new Set(Object.keys(SELLER_TYPES));

function readUsers() {
  const stored = localStorage.getItem(USERS_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    const users = repairMojibakeData(parsed);
    if (!Array.isArray(users)) throw new Error("Stored accounts are invalid.");
    if (JSON.stringify(users) !== JSON.stringify(parsed)) {
      writeStorage(USERS_KEY, JSON.stringify(users));
    }
    return users;
  } catch (error) {
    throw new Error(`Could not read demo accounts: ${error.message}`);
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    throw new Error(`Could not save demo account data: ${error.message}`);
  }
}

function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const result = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: HASH_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return toHex(new Uint8Array(result));
}

function isLocalDevelopmentHost() {
  return typeof window !== "undefined" && ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

export function isDevelopmentAdminLoginAvailable() {
  return import.meta.env.DEV && isLocalDevelopmentHost();
}

async function signInDevelopmentAdmin(credentials) {
  const users = readUsers();
  const index = users.findIndex((account) => account.email === credentials.email && account.role === "admin");
  const existing = index >= 0 ? users[index] : null;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const user = {
    ...existing,
    id: existing?.id || crypto.randomUUID(),
    name: "DailyMrt Development Super Admin",
    email: credentials.email,
    role: "admin",
    adminRole: "super_admin",
    status: "active",
    salt: toHex(salt),
    passwordHash: await hashPassword(credentials.password, salt),
  };
  if (index >= 0) users[index] = user;
  else users.push(user);
  writeStorage(USERS_KEY, JSON.stringify(users));
  return saveSession(user);
}

export async function signInDevelopmentSuperAdmin({ email, password }) {
  if (!import.meta.env.DEV || !isLocalDevelopmentHost()) return null;
  const { DEVELOPMENT_ADMIN_CREDENTIALS } = await import("./developmentAdminCredentials.js");
  if (email.trim().toLowerCase() !== DEVELOPMENT_ADMIN_CREDENTIALS.email) return null;
  if (password !== DEVELOPMENT_ADMIN_CREDENTIALS.password) {
    throw new Error("Email or password is incorrect.");
  }
  return signInDevelopmentAdmin(DEVELOPMENT_ADMIN_CREDENTIALS);
}

function asPublicUser(user) {
  const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  if (user.role === "admin") {
    publicUser.adminRole = user.adminRole;
    publicUser.status = user.status || "active";
  }
  if (user.role === "customer") {
    publicUser.phoneNumber = user.phoneNumber || "";
    publicUser.dateOfBirth = user.dateOfBirth || "";
    publicUser.emailVerified = Boolean(user.emailVerified);
    publicUser.profilePhoto = user.profilePhoto || "";
    publicUser.addresses = Array.isArray(user.addresses) ? user.addresses : [];
  }
  if (user.role === "seller") {
    publicUser.sellerType = normalizeSellerType(user.sellerType) || null;
    publicUser.businessName = user.businessName || user.name;
    publicUser.phoneNumber = user.phoneNumber || "";
    publicUser.verificationStatus = VERIFICATION_STATUSES[user.verificationStatus] ? user.verificationStatus : "not_submitted";
    publicUser.selectedProductTypes = Array.isArray(user.selectedProductTypes) ? user.selectedProductTypes : [];
    publicUser.selectedSubcategories = user.selectedSubcategories || {};
    publicUser.signatureStatus = user.signatureStatus || "NOT_STARTED";
    publicUser.agreementVersion = user.agreementVersion || user.sellerAgreementAcceptance?.version || null;
    publicUser.verificationReason = user.verificationReason || "";
    publicUser.sellerAgreementAcceptance = user.sellerAgreementAcceptance || null;
  }
  return publicUser;
}

function saveSession(user) {
  writeStorage(SESSION_KEY, JSON.stringify({ id: user.id, role: user.role }));
  return asPublicUser(user);
}

export async function registerDemoUser({
  name,
  email,
  password,
  confirmPassword,
  role,
  phoneNumber,
  dateOfBirth,
  businessName,
  emailVerified = false,
  policyAccepted = false,
  sellerType,
  selectedProductTypes = [],
  selectedSubcategories = {},
  selectedHealthTypes = [],
  conditionalIds = [],
  gstStatus,
  gstNumber,
  gstEligibilityConfirmed = false,
  healthBusinessType,
  healthLegalDeclaration = false,
  restrictedDrugDeclaration = false,
  sellerChecklistAcknowledged,
  sellerDeclarationAccepted,
  sellerAuthorised = false,
  eSignConsent = false,
  agreementAcceptance,
  signatureReference,
  signatureData,
  invitationToken,
}) {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanName || !cleanEmail || !password) throw new Error("Complete all required fields.");
  if (!ROLES.has(role)) throw new Error("Choose a valid account type.");
  if (role !== "admin" && policyAccepted !== true) {
    throw new Error("Agree to the Terms and Conditions and Privacy Policy before creating an account.");
  }
  if (role !== "admin") {
    const passwordError = getPasswordStrengthError(password);
    if (passwordError) throw new Error(passwordError);
    if (password !== confirmPassword) throw new Error("Passwords do not match.");
  }
  if (role === "customer") {
    if (!/^\+91[6-9]\d{9}$/.test(phoneNumber || "")) {
      throw new Error("Enter a valid 10-digit Indian mobile number.");
    }
    if (!emailVerified || !isEmailVerified(cleanEmail)) {
      throw new Error("Verify your email address with an OTP before creating a customer account.");
    }
  }
  if (role === "seller") {
    sellerType = normalizeSellerType(sellerType);
    if (!SELLER_PROFILE_TYPES.has(sellerType)) throw new Error("Choose a seller profile type.");
    if (!businessName?.trim()) throw new Error("Enter your business or shop name.");
    if (!/^\+91[6-9]\d{9}$/.test(phoneNumber || "")) {
      throw new Error("Enter a valid 10-digit Indian mobile number.");
    }
    if (!sellerChecklistAcknowledged || !sellerDeclarationAccepted || !sellerAuthorised || !eSignConsent) {
      throw new Error("Review the verification checklist and accept the seller declarations.");
    }
    if (
      agreementAcceptance?.version !== SELLER_AGREEMENT_VERSION
      || !agreementAcceptance.acceptedAt
      || !Number.isFinite(Date.parse(agreementAcceptance.acceptedAt))
    ) {
      throw new Error("Accept the current Seller Agreement / Marketplace Terms before continuing.");
    }
  }
  if (role === "admin" && !invitationToken) {
    throw new Error("Admin accounts can only be created from a valid Super Admin invitation.");
  }

  if (role !== "admin") {
    const result = await apiRequest("/auth/register", {
      method: "POST",
      body: {
        name: cleanName,
        email: cleanEmail,
        password,
        confirmPassword,
        role,
        policyAccepted,
        phoneNumber,
        ...(role === "customer" && dateOfBirth ? { dateOfBirth } : {}),
        ...(role === "seller" ? {
          businessName: businessName.trim(),
          sellerType,
          selectedProductTypes,
          selectedSubcategories,
          selectedHealthTypes,
          conditionalIds,
          gstStatus,
          ...(gstNumber ? { gstNumber } : {}),
          gstEligibilityConfirmed,
          ...(healthBusinessType ? { healthBusinessType } : {}),
          healthLegalDeclaration,
          restrictedDrugDeclaration,
          sellerChecklistAcknowledged,
          sellerDeclarationAccepted,
          sellerAuthorised,
          eSignConsent,
          agreementAcceptance,
          ...(signatureReference && signatureData ? { signatureReference, signatureData } : {}),
        } : {}),
      },
    });
    return saveApiSession(result);
  }

  const users = readUsers();
  if (users.some((user) => user.email === cleanEmail)) {
    throw new Error("An account with this email already exists. Sign in instead.");
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt);
  const id = crypto.randomUUID();
  const adminRole = role === "admin" ? adminService.completeInvitation(invitationToken, cleanEmail, cleanName, id).role : undefined;
  const user = {
    id,
    name: cleanName,
    email: cleanEmail,
    role,
    ...(role === "customer" ? {
      phoneNumber,
      dateOfBirth: dateOfBirth || "",
      emailVerified: true,
      profilePhoto: "",
      addresses: [],
    } : {}),
    salt: toHex(salt),
    passwordHash,
    ...(role === "seller" ? {
      businessName: businessName.trim(),
      phoneNumber,
      sellerType,
      selectedProductTypes,
      selectedSubcategories,
      verificationStatus: "not_submitted",
      sellerAgreementAcceptance: { ...agreementAcceptance },
    } : {}),
    ...(role === "admin" ? { adminRole, status: "active" } : {}),
  };
  writeStorage(USERS_KEY, JSON.stringify([...users, user]));
  return saveSession(user);
}

export function updateDemoCustomerProfile(userId, updates) {
  const users = readUsers();
  const index = users.findIndex((user) => user.id === userId && user.role === "customer");
  if (index < 0) throw new Error("The customer demo account could not be found.");

  const currentUser = users[index];
  const nextName = typeof updates.name === "string" ? updates.name.trim() : currentUser.name;
  const nextEmail = typeof updates.email === "string" ? updates.email.trim().toLowerCase() : currentUser.email;
  const nextPhone = typeof updates.phoneNumber === "string" ? updates.phoneNumber : currentUser.phoneNumber;
  const nextDateOfBirth = typeof updates.dateOfBirth === "string" ? updates.dateOfBirth : currentUser.dateOfBirth || "";
  if (!nextName) throw new Error("Full name is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) throw new Error("Enter a valid email address.");
  if (!/^\+91[6-9]\d{9}$/.test(nextPhone || "")) throw new Error("Enter a valid 10-digit Indian mobile number.");
  if (nextEmail !== currentUser.email && !isEmailVerified(nextEmail)) {
    throw new Error("Verify the new email address with an OTP before saving it.");
  }
  if (users.some((user, userIndex) => userIndex !== index && user.email === nextEmail)) {
    throw new Error("An account with this email already exists.");
  }
  if (updates.profilePhoto !== undefined && typeof updates.profilePhoto !== "string") {
    throw new Error("Choose a valid profile photo.");
  }
  if (updates.addresses !== undefined && !Array.isArray(updates.addresses)) {
    throw new Error("Delivery addresses must be a list.");
  }
  if (updates.addresses?.some((address) => (
    !address
    || typeof address.id !== "string"
    || typeof address.house !== "string"
    || !address.house.trim()
    || typeof address.street !== "string"
    || !address.street.trim()
    || typeof address.city !== "string"
    || !address.city.trim()
    || typeof address.state !== "string"
    || !address.state.trim()
    || !/^\d{6}$/.test(address.pinCode || "")
  ))) {
    throw new Error("Enter a complete delivery address with a six-digit PIN code.");
  }

  const updatedUser = {
    ...currentUser,
    name: nextName,
    email: nextEmail,
    phoneNumber: nextPhone,
    dateOfBirth: nextDateOfBirth,
    emailVerified: true,
    profilePhoto: updates.profilePhoto === undefined ? (currentUser.profilePhoto || "") : updates.profilePhoto,
    addresses: updates.addresses === undefined ? (currentUser.addresses || []) : updates.addresses,
  };
  users[index] = updatedUser;
  writeStorage(USERS_KEY, JSON.stringify(users));
  return asPublicUser(updatedUser);
}

export async function signInDemoUser({ email, password, role }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!ROLES.has(role)) throw new Error("Choose a valid account type.");

  if (role === "admin") {
    const developmentUser = await signInDevelopmentSuperAdmin({ email: cleanEmail, password });
    if (developmentUser) return developmentUser;
  }

  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: { email: cleanEmail, password, role },
  });
  return saveApiSession(result);
}

export function updateDemoSellerVerificationStatus(userId, verificationStatus, verificationReason = "", profileUpdates = {}) {
  if (!VERIFICATION_STATUSES[verificationStatus]) throw new Error("Choose a valid seller verification status.");
  const users = readUsers();
  const index = users.findIndex((user) => user.id === userId && user.role === "seller");
  if (index < 0) throw new Error("The seller demo account could not be found.");
  const updatedUser = { ...users[index], ...profileUpdates, verificationStatus, verificationReason };
  users[index] = updatedUser;
  writeStorage(USERS_KEY, JSON.stringify(users));
  return asPublicUser(updatedUser);
}

export function getDemoSession() {
  const stored = localStorage.getItem(SESSION_KEY);
  if (!stored) return null;

  try {
    const session = repairMojibakeData(JSON.parse(stored));
    if (session.mode === "api") {
      return hasApiSession() ? session.user : null;
    }
    const user = readUsers().find((account) => account.id === session.id && account.role === session.role);
    return user ? asPublicUser(user) : null;
  } catch (error) {
    throw new Error(`Could not restore the demo session: ${error.message}`);
  }
}

export async function restoreDemoSession() {
  const user = getDemoSession();
  if (!user || !hasApiSession()) return user;
  const currentUser = await apiRequest("/auth/me", { authenticated: true });
  updateApiSessionUser(currentUser);
  return currentUser;
}

export async function clearDemoSession() {
  const refreshToken = getRefreshToken();
  let logoutError;
  try {
    if (refreshToken) {
      await apiRequest("/auth/logout", {
        method: "POST",
        body: { refreshToken },
      });
    }
  } catch (error) {
    logoutError = error;
  }

  try {
    localStorage.removeItem(SESSION_KEY);
    clearApiTokens();
  } catch (error) {
    throw new Error(`Could not sign out: ${error.message}`);
  }

  if (logoutError) {
    throw new Error(`Signed out locally, but the backend session could not be revoked: ${logoutError.message}`);
  }
}
