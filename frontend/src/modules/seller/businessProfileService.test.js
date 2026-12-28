import assert from "node:assert/strict";
import test from "node:test";

import {
  buildSellerBusinessProfilePayload,
  mapSellerBusinessProfile,
} from "./businessProfileService.js";

test("maps an empty profile while the user is not yet available", () => {
  const profile = mapSellerBusinessProfile(null, null);

  assert.equal(profile.shopName, "");
  assert.equal(profile.ownerName, "");
  assert.equal(profile.email, "");
  assert.deepEqual(profile.completion.missingRequiredFields, []);
});

test("maps persisted business fields and server-owned completion into the form", () => {
  const profile = mapSellerBusinessProfile({
    id: "business-id",
    shopName: "Saved shop",
    businessType: "shopOwner",
    businessStatus: "inactive",
    activationStatus: "approved",
    categoryIds: ["category-id"],
    categories: [{ id: "category-id", name: "Electronics", active: true }],
    openingHours: { monday: { closed: true, open: "", close: "" } },
    photos: { logo: "/media/products/seller-id/logo.jpg" },
    completion: {
      percent: 75,
      completed: 6,
      total: 8,
      isComplete: false,
      missingRequiredFields: ["Address", "Email"],
    },
  });

  assert.equal(profile.businessType, "shop_owner");
  assert.equal(profile.businessStatus, "inactive");
  assert.equal(profile.activationStatus, "approved");
  assert.deepEqual(profile.categoryIds, ["category-id"]);
  assert.equal(profile.hours.monday.closed, true);
  assert.equal(profile.photos.logo, "/media/products/seller-id/logo.jpg");
  assert.equal(profile.completion.percent, 75);
});

test("section updates are partial and do not mutate their section definition", () => {
  const profile = mapSellerBusinessProfile({
    id: "business-id",
    shopName: "Saved shop",
    categoryIds: ["active-category", "inactive-category"],
    categories: [
      { id: "active-category", active: true },
      { id: "inactive-category", active: false },
    ],
    addressLine: "Old address",
  });
  const activeCategoryIds = ["active-category"];
  const first = buildSellerBusinessProfilePayload(profile, "address", {
    activeCategoryIds,
  });
  const second = buildSellerBusinessProfilePayload(profile, "address", {
    activeCategoryIds,
  });

  assert.deepEqual(first, {
    addressLine: "Old address",
    area: null,
    city: null,
    district: null,
    state: null,
    postalCode: null,
    pickupAddress: null,
    landmark: null,
  });
  assert.deepEqual(second, first);
  assert.equal("categoryIds" in first, false);
});

test("category edits persist only active backend category IDs", () => {
  const profile = mapSellerBusinessProfile({
    id: "business-id",
    shopName: "Saved shop",
    categoryIds: ["active-category", "inactive-category"],
  });
  const payload = buildSellerBusinessProfilePayload(profile, "details", {
    categoriesChanged: true,
    activeCategoryIds: ["active-category"],
  });

  assert.deepEqual(payload.categoryIds, ["active-category"]);
});
