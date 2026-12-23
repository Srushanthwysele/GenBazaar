import assert from "node:assert/strict";
import test from "node:test";
import { HEALTH_TYPES, PRODUCT_TYPES, requiredDocs, SELLER_TYPES } from "./verificationConfig.js";

const ids = (documents) => documents.map((document) => document.id);

test("electronics evidence is requested only for applicable certification or resale activity", () => {
  const documents = requiredDocs("shop_owner", [], ["electronics"]);
  assert.ok(!ids(documents).includes("bis_certificate"));
  assert.ok(!ids(documents).includes("brand_authorisation"));
  const applicable = requiredDocs("shop_owner", ["electronics_bis", "electronics_brand_authorisation"], ["electronics"]);
  assert.ok(ids(applicable).includes("bis_certificate"));
  assert.ok(ids(applicable).includes("brand_authorisation"));
});

test("food product and food seller condition share one FSSAI upload", () => {
  const documents = requiredDocs("individual", ["food_fssai"], ["food"]);
  assert.equal(ids(documents).filter((id) => id === "fssai").length, 1);
  assert.ok(!ids(requiredDocs("individual", [], ["food"])).includes("fssai"));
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
  assert.ok(Object.values(PRODUCT_TYPES).some((type) => type.label === "Health & Wellness"));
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

test("Health & Wellness subcategories do not create duplicate upload requirements", () => {
  const documents = requiredDocs("shop_owner", [], ["healthcare"], ["monitoring"]);
  assert.deepEqual(ids(documents), ids(SELLER_TYPES.shop_owner.required));
});

test("general wellness types add no medicine or pharmacy documents", () => {
  const documents = requiredDocs("shop_owner", [], ["healthcare"], ["first_aid", "hygiene", "fitness", "orthopaedic", "elderly", "oral", "baby", "daily"]);
  assert.deepEqual(ids(documents), ids(SELLER_TYPES.shop_owner.required));
});

test("health sellers receive only product-specific requirements and GST choices are independent", () => {
  const general = requiredDocs("shop_owner", [], ["healthcare"], ["monitoring"], { gstStatus: "gst_enrolment", healthBusinessType: "general_store" });
  const medical = requiredDocs("shop_owner", [], ["healthcare"], ["monitoring"], { gstStatus: "gst_registered", healthBusinessType: "medical_shop" });
  assert.ok(!ids(general).includes("retail_drug_licence"));
  assert.ok(ids(general).includes("gst_enrolment"));
  assert.ok(!ids(medical).includes("retail_drug_licence"));
  assert.ok(!ids(medical).includes("registered_pharmacist_certificate"));
  assert.ok(ids(medical).includes("gst_registration"));
  assert.deepEqual(Object.keys(HEALTH_TYPES), ["monitoring", "first_aid", "hygiene", "fitness", "orthopaedic", "elderly", "oral", "baby", "daily"]);
});
