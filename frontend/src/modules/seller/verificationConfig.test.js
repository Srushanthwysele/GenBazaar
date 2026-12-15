import assert from "node:assert/strict";
import test from "node:test";
import { HEALTH_TYPES, PRODUCT_TYPES, requiredDocs, SELLER_TYPES, isFutureLicenceDate, validatePharmacyDetails } from "./verificationConfig.js";

const ids = (documents) => documents.map((document) => document.id);

test("shop owner selecting electronics receives BIS and brand evidence documents", () => {
  const documents = requiredDocs("shop_owner", [], ["electronics"]);
  assert.ok(ids(documents).includes("bis_certificate"));
  assert.ok(ids(documents).includes("brand_authorisation"));
});

test("food product and food seller condition share one FSSAI upload", () => {
  const documents = requiredDocs("individual", ["food_seller"], ["food"]);
  assert.equal(ids(documents).filter((id) => id === "fssai").length, 1);
});

test("manufacturer with only general products receives core documents only", () => {
  assert.deepEqual(ids(requiredDocs("manufacturer_wholesaler", [], ["general"])), ids(SELLER_TYPES.manufacturer_wholesaler.required));
});

test("deselection removes conditional and product-specific document requirements", () => {
  const before = requiredDocs("shop_owner", ["shop_permission", "electronics_bis"], ["electronics"]);
  const afterUntick = requiredDocs("shop_owner", ["electronics_bis"], ["electronics"]);
  const afterDeselect = requiredDocs("shop_owner", [], []);
  assert.ok(ids(before).includes("shop_permission"));
  assert.ok(!ids(afterUntick).includes("shop_permission"));
  assert.ok(ids(afterUntick).includes("bis_certificate"));
  assert.ok(!ids(afterDeselect).includes("bis_certificate"));
  assert.ok(!ids(afterDeselect).includes("brand_authorisation"));
});

test("every product type and conditional has documented upload definitions", () => {
  assert.ok(Object.values(PRODUCT_TYPES).some((type) => type.label === "Healthcare & wellness"));
  for (const productType of Object.values(PRODUCT_TYPES)) {
    assert.ok(Array.isArray(productType.docs));
    for (const document of productType.docs) {
      assert.equal(typeof document.id, "string");
      assert.equal(typeof document.label, "string");
      assert.equal(typeof document.multiple, "boolean");
    }
    for (const condition of productType.conditional || []) {
      assert.ok(Array.isArray(condition.docs) && condition.docs.length > 0);
      assert.ok(condition.docs.every((document) => document.id && document.label && typeof document.multiple === "boolean"));
    }
  }
  for (const sellerType of Object.values(SELLER_TYPES)) {
    assert.ok(sellerType.conditional.every((condition) => condition.docs.length > 0));
    assert.ok(sellerType.conditional.flatMap((condition) => condition.docs).every((document) => document.id && document.label && typeof document.multiple === "boolean"));
  }
});

test("pharmacy selection includes five required healthcare documents and declared text fields", () => {
  const documents = requiredDocs("shop_owner", [], ["healthcare"], ["medicines"]);
  for (const id of ["drug_licence", "pharmacist_certificate", "pharmacist_registration", "pharmacy_premises_proof", "pharmacy_shop_photo"]) {
    assert.ok(ids(documents).includes(id), `missing ${id}`);
  }
  assert.equal(HEALTH_TYPES.medicines.fields.length, 5);
});

test("supplements and food selection share one FSSAI upload", () => {
  const documents = requiredDocs("individual", [], ["food", "healthcare"], ["supplements"]);
  assert.equal(ids(documents).filter((id) => id === "fssai").length, 1);
});

test("other health items alone add no healthcare documents", () => {
  assert.deepEqual(ids(requiredDocs("manufacturer_wholesaler", [], ["healthcare"], ["other"])), ids(SELLER_TYPES.manufacturer_wholesaler.required));
});

test("deselecting Healthcare removes its documents and health fields", () => {
  const selected = requiredDocs("shop_owner", [], ["healthcare"], ["medicines"]);
  const deselected = requiredDocs("shop_owner", [], [], []);
  assert.ok(ids(selected).includes("drug_licence"));
  assert.ok(!ids(deselected).includes("drug_licence"));
  assert.deepEqual(HEALTH_TYPES.medicines.fields.map((field) => field.id), ["drugLicenceNumber", "licenceValidityDate", "pharmacistFullName", "pharmacistRegistrationNumber", "shopAddress"]);
});

test("expired drug licence dates are invalid", () => {
  assert.equal(isFutureLicenceDate("2020-01-01", new Date("2026-12-14T12:00:00")), false);
  assert.equal(isFutureLicenceDate("2027-01-01", new Date("2026-12-14T12:00:00")), true);
});

test("empty pharmacy details report five text errors, five upload errors and first focus target", () => {
  const result = validatePharmacyDetails({}, {}, new Date("2026-12-14T12:00:00"));
  assert.equal(Object.keys(result.fieldErrors).length, 5);
  assert.equal(Object.keys(result.uploadErrors).length, 5);
  assert.equal(result.firstInvalidField, "drugLicenceNumber");
});

test("pharmacy validation reports exact future-date error and accepts a valid future date", () => {
  const fields = {
    drugLicenceNumber: "RX123",
    licenceValidityDate: "2026-12-13",
    pharmacistFullName: "Demo Pharmacist",
    pharmacistRegistrationNumber: "REG123",
    shopAddress: "12 Demo Road",
  };
  assert.equal(validatePharmacyDetails(fields, {}, new Date("2026-12-14T12:00:00")).fieldErrors.licenceValidityDate, "Enter a future date");
  fields.licenceValidityDate = "2027-01-01";
  assert.equal(validatePharmacyDetails(fields, {}, new Date("2026-12-14T12:00:00")).fieldErrors.licenceValidityDate, undefined);
});
