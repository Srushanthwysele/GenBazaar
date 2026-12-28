import { apiRequest } from "../../services/api.js";
import { normalizeSellerType } from "./verificationConfig.js";

const PROFILE_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const PROFILE_PHOTOS = ["logo", "cover", "exterior", "interior"];

function emptyHours() {
  return Object.fromEntries(PROFILE_DAYS.map((day) => [day, {
    closed: false,
    open: "",
    close: "",
  }]));
}

export function mapSellerBusinessProfile(profile, user = {}) {
  const savedHours = profile?.openingHours;
  return {
    id: profile?.id || "",
    businessStatus: profile?.businessStatus || "",
    activationStatus: profile?.activationStatus || profile?.businessStatus || "draft",
    activationReviewReason: profile?.activationReviewReason || "",
    activationRequestedAt: profile?.activationRequestedAt || null,
    activationReviewedAt: profile?.activationReviewedAt || null,
    activationReviewer: profile?.activationReviewer || "",
    verificationStatus: profile?.verificationStatus || user?.verificationStatus || "not_submitted",
    shopName: profile?.shopName || user?.businessName || "",
    ownerName: profile?.ownerName || user?.name || "",
    businessType: normalizeSellerType(profile?.businessType || user?.sellerType || ""),
    subcategory: profile?.subcategory || "",
    yearEstablished: profile?.yearEstablished || "",
    description: profile?.description || "",
    categoryIds: Array.isArray(profile?.categoryIds) ? profile.categoryIds : [],
    categories: Array.isArray(profile?.categories) ? profile.categories : [],
    addressLine: profile?.addressLine || "",
    area: profile?.area || "",
    city: profile?.city || "",
    district: profile?.district || "",
    state: profile?.state || "",
    postalCode: profile?.postalCode || "",
    pickupAddress: profile?.pickupAddress || "",
    landmark: profile?.landmark || "",
    ownerPhone: profile?.ownerPhone || user?.phoneNumber || "",
    businessPhone: profile?.businessPhone || "",
    email: profile?.email || user?.email || "",
    whatsapp: profile?.whatsapp || "",
    hours: { ...emptyHours(), ...(savedHours || {}) },
    photos: Object.fromEntries(PROFILE_PHOTOS.map((key) => [
      key,
      profile?.photos?.[key] || "",
    ])),
    completion: profile?.completion || {
      percent: 0,
      completed: 0,
      total: 0,
      isComplete: false,
      missingRequiredFields: [],
    },
  };
}

export function requestSellerBusinessActivation() {
  return apiRequest("/businesses/me/activation-request", {
    method: "POST",
    authenticated: true,
  });
}

function optionalValue(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function buildSellerBusinessProfilePayload(
  profile,
  section,
  { categoriesChanged = false, create = false, activeCategoryIds = [] } = {},
) {
  const allFields = {
    shopName: profile.shopName.trim(),
    ownerName: optionalValue(profile.ownerName),
    businessType: optionalValue(profile.businessType),
    subcategory: optionalValue(profile.subcategory),
    yearEstablished: profile.yearEstablished ? Number(profile.yearEstablished) : null,
    description: optionalValue(profile.description),
    categoryIds: profile.categoryIds.filter((id) => activeCategoryIds.includes(id)),
    addressLine: optionalValue(profile.addressLine),
    area: optionalValue(profile.area),
    city: optionalValue(profile.city),
    district: optionalValue(profile.district),
    state: optionalValue(profile.state),
    postalCode: optionalValue(profile.postalCode),
    pickupAddress: optionalValue(profile.pickupAddress),
    landmark: optionalValue(profile.landmark),
    ownerPhone: optionalValue(profile.ownerPhone),
    businessPhone: optionalValue(profile.businessPhone),
    email: optionalValue(profile.email),
    whatsapp: optionalValue(profile.whatsapp),
    openingHours: profile.hours,
    photos: Object.fromEntries(PROFILE_PHOTOS.map((key) => [
      key,
      profile.photos[key] || null,
    ])),
  };

  if (create) return allFields;

  const fieldsBySection = {
    details: ["shopName", "ownerName", "businessType", "subcategory", "yearEstablished", "description"],
    address: ["addressLine", "area", "city", "district", "state", "postalCode", "pickupAddress", "landmark"],
    contact: ["ownerPhone", "businessPhone", "email", "whatsapp"],
    hours: ["openingHours"],
    photos: ["photos"],
  };
  const fields = [...(fieldsBySection[section] || [])];
  if (section === "details" && categoriesChanged) fields.push("categoryIds");
  return Object.fromEntries(fields.map((field) => [field, allFields[field]]));
}

export function getSellerBusinessProfile() {
  return apiRequest("/businesses/me/profile", { authenticated: true });
}

export function createSellerBusinessProfile(input) {
  return apiRequest("/businesses/me/profile", {
    method: "POST",
    body: input,
    authenticated: true,
  });
}

export function updateSellerBusinessProfile(input) {
  return apiRequest("/businesses/me/profile", {
    method: "PATCH",
    body: input,
    authenticated: true,
  });
}
