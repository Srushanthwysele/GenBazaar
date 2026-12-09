import { normalizeSellerType, SELLER_AGREEMENT_VERSION, SELLER_TYPES, VERIFICATION_STATUSES } from "../modules/seller/verificationConfig";

const USERS_KEY = "genbazaar:demo-users";
const SESSION_KEY = "genbazaar:demo-session";
const HASH_ITERATIONS = 100000;
const ROLES = new Set(["customer", "seller", "admin"]);
const SELLER_PROFILE_TYPES = new Set(Object.keys(SELLER_TYPES));

function readUsers() {
  const stored = localStorage.getItem(USERS_KEY);
  if (!stored) return [];

  try {
    const users = JSON.parse(stored);
    if (!Array.isArray(users)) throw new Error("Stored accounts are invalid.");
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

function asPublicUser(user) {
  const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  if (user.role === "seller") {
    publicUser.sellerType = normalizeSellerType(user.sellerType) || null;
    publicUser.verificationStatus = VERIFICATION_STATUSES[user.verificationStatus] ? user.verificationStatus : "not_submitted";
    publicUser.selectedProductTypes = Array.isArray(user.selectedProductTypes) ? user.selectedProductTypes : [];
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
  role,
  sellerType,
  selectedProductTypes = [],
  sellerChecklistAcknowledged,
  sellerDeclarationAccepted,
  agreementAcceptance,
}) {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanName || !cleanEmail || !password) throw new Error("Complete all required fields.");
  if (!ROLES.has(role)) throw new Error("Choose a valid account type.");
  if (role === "seller") {
    sellerType = normalizeSellerType(sellerType);
    if (!SELLER_PROFILE_TYPES.has(sellerType)) throw new Error("Choose a seller profile type.");
    if (!sellerChecklistAcknowledged || !sellerDeclarationAccepted) {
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

  const users = readUsers();
  if (users.some((user) => user.email === cleanEmail)) {
    throw new Error("An account with this email already exists. Sign in instead.");
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const user = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    role,
    salt: toHex(salt),
    passwordHash: await hashPassword(password, salt),
    ...(role === "seller" ? {
      sellerType,
      selectedProductTypes,
      verificationStatus: "not_submitted",
      sellerAgreementAcceptance: { ...agreementAcceptance },
    } : {}),
  };
  writeStorage(USERS_KEY, JSON.stringify([...users, user]));
  return saveSession(user);
}

export async function signInDemoUser({ email, password, role }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!ROLES.has(role)) throw new Error("Choose a valid account type.");

  const user = readUsers().find((account) => account.email === cleanEmail && account.role === role);
  if (!user) throw new Error(`No ${role} account exists for this email. Create an account first.`);

  const actualHash = await hashPassword(password, Uint8Array.from(
    user.salt.match(/.{2}/g).map((byte) => Number.parseInt(byte, 16))
  ));
  if (actualHash !== user.passwordHash) throw new Error("The password is incorrect.");
  return saveSession(user);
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
    const session = JSON.parse(stored);
    const user = readUsers().find((account) => account.id === session.id && account.role === session.role);
    return user ? asPublicUser(user) : null;
  } catch (error) {
    throw new Error(`Could not restore the demo session: ${error.message}`);
  }
}

export function clearDemoSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    throw new Error(`Could not sign out: ${error.message}`);
  }
}
