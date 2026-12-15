import assert from "node:assert/strict";
import test from "node:test";

import {
  SAREE_FILTER_SECTIONS,
  getSareeFilterSections,
  getSareePricePresets,
  getSareeProducts,
} from "./sareeFilters.js";
import { getFormalShirtFilterValues } from "./formalShirtFilters.js";

const sareeProducts = [
  {
    id: "banarasi",
    categoryId: "fashion-women",
    name: "Banarasi Saree",
    price: 800,
    originalPrice: 1200,
    inStock: true,
    stock: 3,
    rating: 4.5,
    sareeType: "Banarasi",
    fabric: "Silk Blend",
    pattern: "Woven",
    sareeStyle: "Regular Sari",
    packOf: 1,
    deliveryDays: 1,
    blouseIncluded: false,
  },
  {
    id: "jamdani",
    categoryId: "fashion-women",
    name: "Printed Georgette Saree",
    price: 450,
    originalPrice: 600,
    inStock: true,
    stock: 2,
    rating: 3.5,
    sareeType: "Jamdani",
    fabric: "Pure Cotton",
    pattern: "Printed",
    sareeStyle: "Ready to Wear",
    packOf: 2,
  },
  {
    id: "out-of-stock",
    categoryId: "fashion-women",
    name: "Kanjivaram Saree",
    price: 1600,
    originalPrice: 1800,
    inStock: false,
    stock: 0,
    rating: 4.2,
    sareeType: "Kanjivaram",
  },
];

test("saree facets match stored product attributes and combine across groups", () => {
  const sections = getSareeFilterSections(sareeProducts);
  const filtered = getSareeProducts(sareeProducts, {
    sareeType: ["Banarasi", "Jamdani"],
    fabric: ["Silk Blend"],
    pattern: ["Woven"],
    rating: ["4"],
    blouseIncluded: ["without-blouse-piece"],
  }, sections);

  assert.deepEqual(filtered.map((product) => product.id), ["banarasi"]);
  assert.deepEqual(
    getFormalShirtFilterValues(sareeProducts, "pattern", sections.find((section) => section.key === "pattern").options),
    ["Woven", "Printed"],
  );
});

test("saree delivery appears only when one-day delivery data exists", () => {
  const withDelivery = getSareeFilterSections(sareeProducts);
  const withoutDelivery = getSareeFilterSections(sareeProducts.map(({ deliveryDays, ...product }) => product));

  assert.equal(withDelivery.some((section) => section.key === "delivery"), true);
  assert.equal(withoutDelivery.some((section) => section.key === "delivery"), false);
  assert.deepEqual(
    getSareeProducts(sareeProducts, { delivery: ["one-day"] }, withDelivery).map((product) => product.id),
    ["banarasi"],
  );
});

test("price ranges, ratings, discounts, and stock use available product data", () => {
  const sections = getSareeFilterSections(sareeProducts);
  const presets = getSareePricePresets(sareeProducts, { minPrice: "500", maxPrice: "699" });

  assert.deepEqual(presets.map((preset) => preset.label), [
    "Under ₹300", "₹300–₹499", "₹500–₹699", "₹700–₹999", "₹1,000–₹1,499", "₹1,500+",
  ]);
  assert.equal(presets.find((preset) => preset.value === "500-699").selected, true);
  assert.deepEqual(
    getSareeProducts(sareeProducts, { rating: ["4"], discount: ["30"] }, sections).map((product) => product.id),
    ["banarasi"],
  );
  assert.deepEqual(
    getSareeProducts(sareeProducts, { availability: ["include-out-of-stock"] }, sections).map((product) => product.id),
    ["banarasi", "jamdani", "out-of-stock"],
  );
  assert.deepEqual(
    getSareeProducts(sareeProducts, { minPrice: "1500", maxPrice: "" }, sections).map((product) => product.id),
    [],
  );
});

test("the sidebar includes the requested saree filter groups and options", () => {
  assert.deepEqual(SAREE_FILTER_SECTIONS.map((section) => section.key), [
    "sareeType", "fabric", "pattern", "sareeStyle", "pack", "price", "rating", "delivery",
    "discount", "newArrival", "blouseIncluded", "offer", "availability",
  ]);
  assert.equal(
    SAREE_FILTER_SECTIONS.find((section) => section.key === "sareeType").options
      .some((option) => option.label === "Jaintia Dhara Toh Hyndai"),
    true,
  );
  assert.equal(
    SAREE_FILTER_SECTIONS.find((section) => section.key === "fabric").options
      .some((option) => option.label === "Jimm"),
    true,
  );
  assert.equal(SAREE_FILTER_SECTIONS.find((section) => section.key === "pattern").expandable, true);
});
