import assert from "node:assert/strict";
import test from "node:test";
import {
  brandSlug,
  createDemoCollectionProducts,
  getCatalogueBrands,
  getProductCollectionTier,
} from "./catalogueCollections.js";

test("brand directory groups live catalogue listings and excludes demo data", () => {
  const brands = getCatalogueBrands([
    { brand: "  Maison   A ", isDemoListing: false, id: "1", image: "/products/coat.jpg" },
    { brand: "maison a", isDemoListing: false, id: "2", brandLogo: "/brands/maison-a.svg" },
    { brand: "Demo Brand", isDemoListing: true, id: "3" },
    { brand: "", isDemoListing: false, id: "4" },
  ]);
  assert.equal(brands.length, 1);
  assert.equal(brands[0].name, "Maison A");
  assert.equal(brands[0].logo, "/brands/maison-a.svg");
  assert.deepEqual(brands[0].products.map((product) => product.id), ["1", "2"]);
  assert.equal(brandSlug("Maison A"), "maison-a");
});

test("public collection badges accept only explicitly assigned premium tiers", () => {
  assert.equal(getProductCollectionTier({ collectionTier: "PREMIUM" }), "PREMIUM");
  assert.equal(getProductCollectionTier({ collectionTier: "LUXURY" }), "LUXURY");
  assert.equal(getProductCollectionTier({ collectionTier: "FAKE" }), "STANDARD");
  assert.equal(getProductCollectionTier({}), "STANDARD");
});

test("demo collection samples cover supported categories and stay fictional and demo-only", () => {
  const products = [
    ["men", "fashion-men", "Cotton Shirt"],
    ["men-2", "fashion-men", "Linen Shirt"],
    ["men-3", "fashion-men", "Casual Polo Shirt"],
    ["women", "fashion-women", "Silk Saree"],
    ["kids", "kids-baby", "Kids Cotton Shirt"],
    ["shoes", "footwear", "Sports Shoes"],
    ["watch", "electronics", "Smartwatch"],
    ["bag", "mens-bags", "Handmade Jute Handbag"],
    ["jewellery", "jewellery-accessories", "Traditional Earrings"],
    ["beauty", "beauty-personal-care", "Herbal Shampoo"],
    ["fragrance", "beauty-personal-care", "Natural Perfume"],
    ["electronics", "electronics", "Bluetooth Speaker"],
    ["home", "home-furniture", "Table Lamp"],
    ["sports", "sports-fitness", "Yoga Mat"],
    ["travel", "sports-fitness", "Travel Bag"],
    ["wellness", "health-wellness", "Fitness Resistance Band"],
  ].map(([id, categoryId, name]) => ({
    id,
    categoryId,
    name,
    price: 500,
    image: `/assets/${id}.jpg`,
    isDemoListing: true,
    inStock: true,
    stock: 5,
  }));
  const samples = createDemoCollectionProducts(products);
  const categories = new Set(samples.map((product) => product.category));

  assert.deepEqual([...categories].sort(), [
    "Beauty",
    "Electronics",
    "Footwear",
    "Fragrances",
    "Handbags",
    "Home & Lifestyle",
    "Jewellery",
    "Kids' Fashion",
    "Men's Fashion",
    "Health & Wellness",
    "Sports & Fitness",
    "Travel & Luggage",
    "Watches",
    "Women's Fashion",
  ].sort());
  assert.equal(samples.length, 16);
  assert.equal(new Set(samples.map((product) => product.id)).size, samples.length);
  assert.ok(samples.every((product) => product.isDemoListing && product.isDemoCollectionListing));
  assert.ok(samples.every((product) => product.brand.startsWith("DailyMrt Demo ")));
  assert.ok(samples.some((product) => product.collectionTier === "PREMIUM"));
  assert.ok(samples.some((product) => product.collectionTier === "LUXURY"));
});

test("demo collection generation excludes live, branded, unavailable, and restricted products", () => {
  const products = [
    { id: "live", name: "Live Shirt", categoryId: "fashion-men", inStock: true },
    { id: "branded", name: "Branded Shirt", categoryId: "fashion-men", isDemoListing: true, brand: "Unrelated Trademark", inStock: true },
    { id: "empty", name: "Empty Shirt", categoryId: "fashion-men", isDemoListing: true, stock: 0 },
    { id: "restricted", name: "Restricted Shirt", categoryId: "fashion-men", isDemoListing: true, isPurchaseRestricted: true },
  ];

  assert.deepEqual(createDemoCollectionProducts(products), []);
});
