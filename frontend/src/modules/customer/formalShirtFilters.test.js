import assert from "node:assert/strict";
import test from "node:test";

import {
  FORMAL_SHIRT_FILTER_SECTIONS,
  MEN_FASHION_CATEGORY_PATHS,
  MEN_FASHION_FILTER_KEYS,
  TOPWEAR_FILTER_KEYS,
  getAvailableFormalShirtPrices,
  getMenCategoryBreadcrumbs,
  getMenFashionFilterSections,
  getMenFashionPricePresets,
  getMenFashionProducts,
  getFormalShirtFilterValues,
  getFormalShirtPricePresets,
  getFormalShirtProducts,
  getMenShirtFilterSections,
  getTopwearFilterSections,
  getTopwearPricePresets,
  getTopwearProducts,
  isMenTopwearPath,
  getProductsForMenCategoryPath,
} from "./formalShirtFilters.js";

const products = [
  {
    id: "cotton-formal",
    categoryId: "fashion-men",
    name: "Formal Shirt",
    price: 1200,
    originalPrice: 2000,
    inStock: true,
    stock: 5,
    rating: 4.4,
    brand: "Ravi Menswear",
    specifications: { material: "Cotton-blend fabric", color: "Blue" },
    variants: [{ name: "Size", value: "M" }, { name: "Size", value: "L" }],
  },
  {
    id: "linen-formal",
    categoryId: "fashion-men",
    name: "Formal Shirt",
    price: 1500,
    originalPrice: 1800,
    inStock: false,
    stock: 0,
    rating: 3.5,
    brand: "Ravi Menswear",
    specifications: { fabric: "Pure Linen", color: "White" },
    variants: [{ name: "Size", value: "XL" }],
  },
  {
    id: "casual",
    categoryId: "fashion-men",
    name: "Cotton Casual Shirt",
    price: 900,
    inStock: true,
  },
  {
    id: "t-shirt",
    categoryId: "fashion-men",
    name: "Men's T-shirt",
    price: 700,
    inStock: true,
  },
  {
    id: "women",
    categoryId: "fashion-women",
    name: "Formal Shirt",
    price: 1000,
    inStock: true,
  },
];
const formalProducts = products.filter((product) => product.categoryId === "fashion-men" && /formal shirt/i.test(product.name));
const topwearProducts = [
  {
    id: "printed-tee",
    categoryId: "fashion-men",
    name: "Printed T-Shirt",
    price: 650,
    originalPrice: 900,
    inStock: true,
    stock: 5,
    rating: 4.4,
    brand: "Snitch",
    occasion: "Casual",
    specifications: { material: "Cotton-blend fabric", color: "Blue", pattern: "Printed" },
    variants: [{ name: "Size", value: "M" }],
  },
  {
    id: "casual-shirt",
    categoryId: "fashion-men",
    name: "Cotton Casual Shirt",
    price: 1200,
    originalPrice: 1600,
    inStock: true,
    stock: 4,
    rating: 3.8,
    brand: "U.S. POLO ASSN.",
    gender: "Men",
    packOf: 3,
    sleeves: "Full Sleeves",
    collar: "Spread",
    specifications: { fabric: "Polyester", color: "Olive", pattern: "Checked" },
    variants: [{ name: "Size", value: "XXL" }],
  },
  {
    id: "out-of-stock-jacket",
    categoryId: "fashion-men",
    name: "Sleeveless Jacket",
    price: 1700,
    originalPrice: 2000,
    inStock: false,
    stock: 0,
    rating: 4.2,
    brand: "VAN HEUSEN",
    specifications: { material: "Denim", color: "Black" },
  },
];
const menFashionProducts = [
  {
    id: "checked-shirt",
    categoryId: "fashion-men",
    name: "Slim Fit Checked Casual Shirt",
    price: 750,
    originalPrice: 1500,
    inStock: true,
    stock: 5,
    rating: 4.5,
    brand: "Puma",
    specifications: { material: "Cotton-blend fabric", color: "Blue" },
    variants: [{ name: "Size", value: "M" }],
  },
  {
    id: "slim-jeans",
    categoryId: "fashion-men",
    name: "Slim Fit Jeans",
    price: 1200,
    originalPrice: 2000,
    inStock: false,
    stock: 0,
    rating: 3.2,
    brand: "Nike",
    specifications: { material: "Denim", color: "Blue" },
    variants: [{ name: "Size", value: "L" }],
  },
  {
    id: "printed-tee",
    categoryId: "fashion-men",
    name: "Printed T-Shirt",
    price: 900,
    originalPrice: 1000,
    inStock: true,
    stock: 3,
    rating: 4.2,
    specifications: { material: "Cotton Blend", color: "Red" },
    variants: [{ name: "Size", value: "M" }],
  },
  {
    id: "sleeveless-jacket",
    categoryId: "fashion-men",
    name: "Sleeveless Jacket",
    price: 1700,
    originalPrice: 2000,
    inStock: true,
    stock: 2,
    rating: 4.1,
  },
];

test("formal shirt filters combine groups, allow multiple values, and exclude out-of-stock by default", () => {
  const selected = getFormalShirtProducts(formalProducts, {
    size: ["M", "L"],
    fabric: ["Cotton Blend"],
  });
  assert.deepEqual(selected.map((product) => product.id), ["cotton-formal"]);

  const withOutOfStock = getFormalShirtProducts(formalProducts, {
    availability: ["include-out-of-stock"],
  });
  assert.deepEqual(withOutOfStock.map((product) => product.id), ["cotton-formal", "linen-formal"]);
  assert.deepEqual(getFormalShirtProducts(formalProducts, {
    availability: ["out-of-stock"],
  }).map((product) => product.id), ["linen-formal"]);
  assert.deepEqual(getFormalShirtProducts(formalProducts, {
    availability: ["in-stock"],
  }).map((product) => product.id), ["cotton-formal"]);
});

test("rating, discount, brand, and price filters use product fields", () => {
  const selected = getFormalShirtProducts(formalProducts, {
    rating: ["4"],
    discount: ["30"],
    brand: ["Ravi Menswear"],
    minPrice: "1000",
    maxPrice: "1300",
  });
  assert.deepEqual(selected.map((product) => product.id), ["cotton-formal"]);
});

test("delivery, fit, pattern, sleeves, collar, pack, offers, and listing dates use stored attributes", () => {
  const enrichedProduct = {
    ...formalProducts[0],
    deliveryDays: 1,
    createdAt: new Date().toISOString(),
    fit: "Slim Fit",
    pattern: "Striped",
    sleeves: "Full Sleeves",
    collar: "Spread",
    packOf: 2,
    offers: ["Buy More, Save More"],
  };
  const selected = getFormalShirtProducts([enrichedProduct], {
    delivery: ["one-day"],
    newArrival: ["new-arrivals"],
    fit: ["Slim Fit"],
    pattern: ["Striped"],
    sleeves: ["Full Sleeves"],
    collar: ["Spread"],
    pack: ["2"],
    offer: ["buy-more-save-more"],
  });
  assert.deepEqual(selected.map((product) => product.id), ["cotton-formal"]);
});

test("formal shirt sidebar sections and sleeve options retain the requested order", () => {
  assert.deepEqual(FORMAL_SHIRT_FILTER_SECTIONS.map((section) => section.key), [
    "occasion", "fabric", "size", "color", "fit", "pattern", "sleeves", "rating",
    "discount", "delivery", "collar", "pack", "newArrival", "offer", "availability",
  ]);
  assert.deepEqual(
    FORMAL_SHIRT_FILTER_SECTIONS.find((section) => section.key === "sleeves").options.map((option) => option.label),
    ["Full Sleeves", "Half Sleeves"],
  );
});

test("Men's Shirts uses Casual and the requested fabric options while Formal Shirts retains Formal", () => {
  const shirtSections = getMenShirtFilterSections("shirts");
  const fabricOptions = [
    "Cotton Blend", "Pure Cotton", "Polycotton", "Lycra Blend", "Polyester", "Cotton Linen",
    "Satin", "Linen Blend", "Denim", "Cotton Lycra", "Viscose Rayon", "Corduroy", "Cotton Silk",
    "Wool Blend", "Pure Linen", "Poly Viscose", "Organic Cotton", "Lyocell", "Crepe", "Nylon",
    "Poly Silk", "Modal", "Net/Lace", "Silk Blend", "Chiffon", "Georgette", "Elastane", "Liva",
    "Hemp", "Pure Silk",
  ];
  assert.deepEqual(shirtSections[0].options.map((option) => option.label), ["Casual"]);
  assert.deepEqual(shirtSections[1].options.map((option) => option.label), fabricOptions);
  assert.deepEqual(getMenShirtFilterSections("formal-shirts")[0].options.map((option) => option.label), ["Formal"]);

  const shirts = getProductsForMenCategoryPath(products, "shirts");
  assert.deepEqual(getFormalShirtFilterValues(shirts, "occasion", shirtSections[0].options), ["Casual"]);
  assert.deepEqual(
    getFormalShirtProducts(shirts, { occasion: ["Casual"] }, shirtSections).map((product) => product.id),
    ["casual"],
  );
});

test("Topwear exposes unique ordered filter sections and category-relevant facets", () => {
  const sections = getTopwearFilterSections(topwearProducts, "topwear");
  assert.deepEqual(sections.map((section) => section.key), [
    "category", "brand", "color", "size", "fabric", "type", "pattern", "fit", "occasion", "collar",
    "gender", "pack", "price", "sleeves", "rating", "delivery", "discount", "offer",
    "newArrival", "availability",
  ]);
  assert.equal(sections.filter((section) => section.key === "size").length, 1);
  assert.deepEqual(TOPWEAR_FILTER_KEYS, [
    "brand", "color", "size", "fabric", "type", "pattern", "fit", "occasion", "collar",
    "gender", "pack", "sleeves", "rating", "delivery", "discount", "offer", "newArrival", "availability",
  ]);
  assert.deepEqual(sections.find((section) => section.key === "type").options.map((option) => option.label), [
    "T-Shirts", "Casual Shirts", "Jackets",
  ]);
  assert.equal(sections.find((section) => section.key === "brand").options.some((option) => option.value === "Snitch"), true);
  assert.equal(sections.find((section) => section.key === "color").options.some((option) => option.value === "Olive"), true);
  assert.equal(sections.find((section) => section.key === "size").options.some((option) => option.value === "XXL"), true);
  assert.equal(getTopwearFilterSections(topwearProducts, "t-shirts").some((section) => section.key === "collar"), false);
});

test("Topwear combines real attributes, price presets, and stock state", () => {
  const sections = getTopwearFilterSections(topwearProducts, "topwear");
  const selected = getTopwearProducts(topwearProducts, {
    brand: ["Snitch"],
    color: ["Blue"],
    size: ["M"],
    fabric: ["Cotton Blend"],
    type: ["T-Shirts"],
    pattern: ["Printed"],
    occasion: ["Casual"],
    gender: ["Men"],
  }, sections);
  assert.deepEqual(selected.map((product) => product.id), ["printed-tee"]);
  assert.deepEqual(getTopwearProducts(topwearProducts, {}, sections).map((product) => product.id), [
    "printed-tee", "casual-shirt",
  ]);
  assert.deepEqual(getTopwearProducts(topwearProducts, {
    availability: ["include-out-of-stock"],
  }, sections).map((product) => product.id), [
    "printed-tee", "casual-shirt", "out-of-stock-jacket",
  ]);
  assert.deepEqual(getTopwearProducts(topwearProducts, {
    category: ["Jackets & Hoodies"],
    availability: ["out-of-stock"],
  }, sections).map((product) => product.id), ["out-of-stock-jacket"]);
  assert.deepEqual(getTopwearProducts(topwearProducts, { pricePreset: "under-700" }, sections).map((product) => product.id), [
    "printed-tee",
  ]);
  assert.equal(getTopwearPricePresets(topwearProducts).find((preset) => preset.value === "under-700").available, true);
});

test("Topwear subcategory paths map to their products and breadcrumbs", () => {
  const hoodedSweatshirt = {
    id: "hooded-sweatshirt",
    categoryId: "fashion-men",
    name: "Hooded Sweatshirt",
  };
  assert.equal(isMenTopwearPath("topwear"), true);
  assert.equal(isMenTopwearPath("polo-t-shirts"), true);
  assert.deepEqual(getProductsForMenCategoryPath(topwearProducts, "t-shirts").map((product) => product.id), ["printed-tee"]);
  assert.deepEqual(getProductsForMenCategoryPath(topwearProducts, "casual-shirts").map((product) => product.id), ["casual-shirt"]);
  assert.deepEqual(getProductsForMenCategoryPath([hoodedSweatshirt], "hoodies").map((product) => product.id), [
    "hooded-sweatshirt",
  ]);
  assert.deepEqual(getMenCategoryBreadcrumbs("casual-shirts").map((item) => item.value), [
    "fashion", "men", "clothing-accessories", "topwear", "casual-shirts",
  ]);
});

test("filter option availability and preset prices come from the supplied catalogue", () => {
  assert.deepEqual(getFormalShirtFilterValues(formalProducts, "occasion"), ["Formal"]);
  assert.deepEqual(getFormalShirtFilterValues(formalProducts, "brand"), ["Ravi Menswear"]);
  assert.deepEqual(getAvailableFormalShirtPrices(formalProducts), [1200, 1500]);
  assert.deepEqual(getFormalShirtPricePresets(formalProducts).map((preset) => preset.value), [
    "1000-1499", "1500-plus",
  ]);
  assert.deepEqual(getFormalShirtProducts(formalProducts, {
    pricePreset: "1500-plus",
    availability: ["include-out-of-stock"],
  }).map((product) => product.id), ["linen-formal"]);
});

test("shirt category paths match product titles within men's fashion only", () => {
  assert.deepEqual(getProductsForMenCategoryPath(products, "shirts").map((product) => product.id), [
    "cotton-formal", "linen-formal", "casual",
  ]);
  assert.deepEqual(getProductsForMenCategoryPath(products, "topwear").map((product) => product.id), [
    "cotton-formal", "linen-formal", "casual", "t-shirt",
  ]);
  assert.deepEqual(getProductsForMenCategoryPath(products, "formal-shirts").map((product) => product.id), [
    "cotton-formal", "linen-formal",
  ]);
});

test("the Men's Shirts category reuses product-backed filters and in-stock defaults", () => {
  const shirts = getProductsForMenCategoryPath(products, "shirts");
  const selected = getFormalShirtProducts(shirts, { color: ["Blue"] });
  assert.deepEqual(selected.map((product) => product.id), ["cotton-formal"]);
});

test("men's fashion facets follow the requested order and hide attributes without product data", () => {
  const sections = getMenFashionFilterSections(menFashionProducts);
  assert.deepEqual(sections.map((section) => section.key), [
    "category", "occasion", "brand", "size", "color", "fabric", "fit", "pattern",
    "sleeves", "price", "discount", "rating", "availability",
  ]);
  assert.deepEqual(MEN_FASHION_FILTER_KEYS, [
    "category", "occasion", "brand", "size", "color", "fabric", "fit", "pattern",
    "sleeves", "neck", "discount", "rating", "availability",
  ]);
  assert.equal(sections.some((section) => section.key === "neck"), false);
  assert.equal(sections.find((section) => section.key === "brand").searchPlaceholder, "Search Brand");
  assert.deepEqual(MEN_FASHION_CATEGORY_PATHS.map((item) => item.value), [
    "jeans", "trousers", "shorts", "casual-wear", "formal-wear", "ethnic-wear",
    "jackets-hoodies", "innerwear", "track-pants",
  ]);
});

test("men's fashion filters combine OR within groups and AND across groups using catalog data", () => {
  const sections = getMenFashionFilterSections(menFashionProducts);
  const selected = getMenFashionProducts(menFashionProducts, {
    category: ["Jeans", "T-Shirts"],
    color: ["Blue"],
    size: ["M", "L"],
    discount: ["30"],
    rating: ["3"],
    availability: ["out-of-stock"],
  }, sections);
  assert.deepEqual(selected.map((product) => product.id), ["slim-jeans"]);

  const inStockResults = getMenFashionProducts(menFashionProducts, {
    availability: ["in-stock", "out-of-stock"],
  }, sections);
  assert.deepEqual(inStockResults.map((product) => product.id), [
    "checked-shirt", "slim-jeans", "printed-tee", "sleeveless-jacket",
  ]);
});

test("men's fashion price presets and category paths use actual products", () => {
  const presets = getMenFashionPricePresets(menFashionProducts);
  assert.deepEqual(presets.map(({ value, label }) => [value, label]), [
    ["under-499", "Under ₹499"],
    ["500-999", "₹500 – ₹999"],
    ["1000-1499", "₹1,000 – ₹1,499"],
    ["1500-2499", "₹1,500 – ₹2,499"],
    ["2500-4999", "₹2,500 – ₹4,999"],
    ["5000-plus", "₹5,000 and Above"],
  ]);
  assert.equal(presets.find((preset) => preset.value === "500-999").available, true);
  assert.equal(presets.find((preset) => preset.value === "2500-4999").available, false);
  assert.deepEqual(getMenFashionProducts(menFashionProducts, { pricePreset: "500-999" }).map((product) => product.id), [
    "checked-shirt", "printed-tee",
  ]);
  assert.deepEqual(getProductsForMenCategoryPath(menFashionProducts, "jeans").map((product) => product.id), [
    "slim-jeans",
  ]);
});
