import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { createBusinessCatalog, createMarketplaceBusinesses, FEATURED_SELLER_DETAILS, getNearestHyderabadLocality } from "./businessCatalog.js";
import { ANNAPURNA_STEEL_HOUSE_PRICES, DEMO_PRODUCT_CATALOG, getKitchenProductImagePath, getMobileProductImagePath, getElectronicsProductImagePath, getFashionMenProductImagePath, getFashionWomenProductImagePath, getKidsBabyProductImagePath, getHomeFurnitureProductImagePath, getBeautyPersonalCareProductImagePath, getFootwearProductImagePath, getSportsFitnessProductImagePath, getBooksStationeryProductImagePath, getToysGamesProductImagePath, getAutomotiveProductImagePath, getJewelleryAccessoriesProductImagePath, getLocalHandmadeProductImagePath } from "./demoProductCatalog.js";
import { HEALTHCARE_CATEGORY_ID, HEALTHCARE_CATEGORY_NAME, HEALTHCARE_DEMO_PRODUCTS, HEALTHCARE_SUBCATEGORIES } from "./healthcareCatalog.js";

const categories = Object.entries(DEMO_PRODUCT_CATALOG).map(([id, catalog]) => ({
  id,
  name: catalog.category,
}));
const publicDirectory = fileURLToPath(new URL("../../../public/", import.meta.url));

test("demo business profile photos reference existing local images", () => {
  const businesses = createMarketplaceBusinesses(categories);
  for (const business of businesses) {
    assert.ok(
      existsSync(path.join(publicDirectory, business.image.slice(1))),
      `Missing business photo: ${business.image}`
    );
  }
});

function createFeaturedProductFixtures() {
  return categories.flatMap((category, categoryIndex) => {
    const seller = FEATURED_SELLER_DETAILS.find((item) => item.categoryId === category.id);
    return DEMO_PRODUCT_CATALOG[category.id].products.slice(0, 4).map((name, productIndex) => ({
      id: 101 + categoryIndex * 4 + productIndex,
      name,
      price: 999,
      originalPrice: 1199,
      seller: seller.name,
      category: category.name,
      image: `/images/products/${category.id}-${productIndex}.jpg`,
    }));
  });
}

function createExistingProductFixtures() {
  return [
    { id: 1, name: "Hand-thrown ceramic cup", price: 890, seller: "Telugu Handicrafts" },
    { id: 2, name: "Woven market tote", price: 1250, seller: "Telugu Handicrafts" },
    { id: 3, name: "Small-batch granola", price: 640, seller: "Ramu Kirana" },
    { id: 4, name: "Botanical soy candle", price: 980, seller: "Telugu Handicrafts" },
  ];
}

test("every demo storefront receives at least 20 unique seller-owned products", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const productIds = new Set(products.map((product) => product.id));
  const pendingImages = products.filter((product) => product.imagePending);
  const pendingImagePaths = new Set(pendingImages.map((product) => product.photoPath));

  assert.equal(Object.keys(DEMO_PRODUCT_CATALOG).length, 17);
  assert.equal(businesses.length, 164);
  assert.equal(products.length, 164 * 20);
  assert.equal(productIds.size, products.length);
  assert.ok(products.every((product) => product.image || product.imagePending));
  assert.equal(pendingImagePaths.size, pendingImages.length);
  assert.ok(pendingImages.every((product) => product.image === null && product.photoPath.startsWith("/images/products/catalog/")));
  assert.ok([1, 2, 3, 4].every((id) => productIds.has(id)), "existing demo products should be retained");

  for (const business of businesses) {
    const sellerProducts = products.filter((product) => product.sellerId === business.id);
    assert.ok(sellerProducts.length >= 20, `${business.name} should have at least 20 products`);
    assert.equal(new Set(sellerProducts.map((product) => product.name.toLocaleLowerCase())).size, sellerProducts.length);
    assert.ok(sellerProducts.every((product) => product.businessId === business.id));
    assert.ok(sellerProducts.every((product) => product.categoryId === business.categoryId));
    assert.ok(sellerProducts.every((product) => product.price > 0 && product.description && product.productUrl));
    assert.ok(sellerProducts.every((product) => Object.keys(product.specifications).length > 0 && Number.isFinite(product.rating)));
  }

  for (const [categoryId, catalog] of Object.entries(DEMO_PRODUCT_CATALOG)) {
    const categoryProducts = products.filter((product) => product.categoryId === categoryId);
    assert.equal(categoryProducts.length, businesses.filter((business) => business.categoryId === categoryId).length * 20);
    for (const name of catalog.products.slice(0, 20)) {
      assert.ok(categoryProducts.some((product) => product.name === name), `${name} should appear in its category`);
    }
  }
});

test("healthcare catalog stays demo-only and keeps regulated medicines unavailable", () => {
  const healthcareCategory = DEMO_PRODUCT_CATALOG[HEALTHCARE_CATEGORY_ID];
  const businesses = createMarketplaceBusinesses(categories).filter((business) => business.categoryId === HEALTHCARE_CATEGORY_ID);
  const products = createBusinessCatalog(businesses, [], createFeaturedProductFixtures()).filter((product) => product.categoryId === HEALTHCARE_CATEGORY_ID);

  assert.equal(healthcareCategory.category, HEALTHCARE_CATEGORY_NAME);
  assert.deepEqual(HEALTHCARE_SUBCATEGORIES.map(({ name }) => name), [
    "Prescription Medicines", "Non-Prescription Medicines", "Vitamins & Supplements", "Medical Devices & Equipment",
    "Ayurvedic & Herbal Care", "First Aid Supplies", "Diabetes Care", "Mother & Baby Healthcare", "Elderly Care",
    "Orthopaedic Care", "Personal Hygiene", "Health & Wellness",
  ]);
  assert.ok(HEALTHCARE_DEMO_PRODUCTS.every((product) => product.name.startsWith("Demo") && product.image));
  const rxSamples = HEALTHCARE_DEMO_PRODUCTS.filter((product) => product.prescriptionRequired);
  assert.equal(rxSamples.length, 1);
  assert.deepEqual({ name: rxSamples[0].name, subcategory: rxSamples[0].subcategory, price: rxSamples[0].price }, { name: "Demo-Rx Medicine", subcategory: "Prescription Medicines", price: 150 });
  assert.equal(HEALTHCARE_DEMO_PRODUCTS.find((product) => product.name === "Demo non-prescription medicine sample (fictional)").prescriptionRequired, false);
  assert.equal(businesses.length, 3);
  assert.ok(businesses.every((business) => !business.isVerified && business.isDemo));
  assert.equal(products.length, 60);
  assert.ok(products.every((product) => product.isHealthcareDemo && product.image && product.sellerVerificationStatus === "unverified_demo" && product.demoOnly));
  const rxProducts = products.filter((product) => product.prescriptionRequired);
  assert.equal(rxProducts.length, 1);
  assert.equal(rxProducts[0].name, "Demo-Rx Medicine");
  assert.equal(rxProducts[0].seller, "Demo Local Pharmacy");
  assert.equal(rxProducts[0].price, 150);
  assert.equal(rxProducts[0].subcategory, "Prescription Medicines");
});

test("the supplied kitchen photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const kitchenProducts = products.filter((product) => product.categoryId === "kitchen");

  for (const name of DEMO_PRODUCT_CATALOG.kitchen.products.slice(0, 20)) {
    const image = getKitchenProductImagePath("kitchen", name);
    const matchingProducts = kitchenProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in kitchen stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("the supplied mobile photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const mobileProducts = products.filter((product) => product.categoryId === "mobiles");

  for (const name of DEMO_PRODUCT_CATALOG.mobiles.products.slice(0, 20)) {
    const image = getMobileProductImagePath("mobiles", name);
    const matchingProducts = mobileProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in mobile stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("existing featured mobile products use their available photos", () => {
  const featuredPhotos = new Map([
    ["Smartphone", "/images/products/smartphone.jpg"],
    ["Mobile power bank", "/images/products/mobile-power-bank.jpg"],
    ["Mobile charger", "/images/products/mobile-charger.jpg"],
    ["Phone case", "/images/products/phone-case.jpg"],
  ]);

  for (const [name, image] of featuredPhotos) {
    assert.equal(getMobileProductImagePath("mobiles", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied electronics photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const electronicsProducts = products.filter((product) => product.categoryId === "electronics");

  for (const name of DEMO_PRODUCT_CATALOG.electronics.products.slice(0, 20)) {
    const image = getElectronicsProductImagePath("electronics", name);
    const matchingProducts = electronicsProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in electronics stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("the supplied men's fashion photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const fashionProducts = products.filter((product) => product.categoryId === "fashion-men");

  for (const name of DEMO_PRODUCT_CATALOG["fashion-men"].products.slice(0, 20)) {
    const image = getFashionMenProductImagePath("fashion-men", name);
    const matchingProducts = fashionProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in men's fashion stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("existing featured men's fashion products use their available photos", () => {
  const featuredPhotos = new Map([
    ["Men's cotton shirt", "/images/products/mens-cotton-shirt.jpg"],
    ["Men's jeans", "/images/products/mens-jeans.jpg"],
    ["Men's T-shirt", "/images/products/mens-t-shirt.jpg"],
    ["Men's kurta", "/images/products/fashion-men/mens-kurta.webp"],
  ]);

  for (const [name, image] of featuredPhotos) {
    assert.equal(getFashionMenProductImagePath("fashion-men", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied women's fashion photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const fashionProducts = products.filter((product) => product.categoryId === "fashion-women");

  for (const name of DEMO_PRODUCT_CATALOG["fashion-women"].products.slice(0, 20)) {
    const image = getFashionWomenProductImagePath("fashion-women", name);
    const matchingProducts = fashionProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in women's fashion stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("existing featured women's fashion products use their available photos", () => {
  const featuredPhotos = new Map([
    ["Silk saree", "/images/products/fashion-women/silk-saree.webp"],
    ["Women's kurti", "/images/products/womens-kurti.jpg"],
    ["Women's salwar suit", "/images/products/womens-salwar-suit.jpg"],
    ["Women's dress", "/images/products/womens-dress.jpg"],
  ]);

  for (const [name, image] of featuredPhotos) {
    assert.equal(getFashionWomenProductImagePath("fashion-women", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Kids & Baby photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const kidsBabyProducts = products.filter((product) => product.categoryId === "kids-baby");

  for (const name of DEMO_PRODUCT_CATALOG["kids-baby"].products.slice(0, 20)) {
    const image = getKidsBabyProductImagePath("kids-baby", name);
    const matchingProducts = kidsBabyProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Kids & Baby stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("existing featured Kids & Baby products use their available photos", () => {
  const featuredPhotos = new Map([
    ["Baby clothing set", "/images/products/baby-clothing-set.jpg"],
    ["Kids school bag", "/images/products/kids-school-bag.jpg"],
    ["Baby care kit", "/images/products/baby-care-kit.jpg"],
    ["Kidswear set", "/images/products/kidswear-set.jpg"],
  ]);

  for (const [name, image] of featuredPhotos) {
    assert.equal(getKidsBabyProductImagePath("kids-baby", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Home & Furniture photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const homeFurnitureProducts = products.filter((product) => product.categoryId === "home-furniture");

  for (const name of DEMO_PRODUCT_CATALOG["home-furniture"].products.slice(0, 20)) {
    const image = getHomeFurnitureProductImagePath("home-furniture", name);
    const matchingProducts = homeFurnitureProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Home & Furniture stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("existing featured Home & Furniture products use their available photos", () => {
  const featuredPhotos = new Map([
    ["Wooden chair", "/images/products/wooden-chair.jpg"],
    ["Table lamp", "/images/products/table-lamp.jpg"],
    ["Cushion set", "/images/products/cushion-set.jpg"],
    ["Wall clock", "/images/products/wall-clock.jpg"],
  ]);

  for (const [name, image] of featuredPhotos) {
    assert.equal(getHomeFurnitureProductImagePath("home-furniture", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Beauty & Personal Care photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const beautyProducts = products.filter((product) => product.categoryId === "beauty-personal-care");

  for (const name of DEMO_PRODUCT_CATALOG["beauty-personal-care"].products.slice(0, 20)) {
    const image = getBeautyPersonalCareProductImagePath("beauty-personal-care", name);
    const matchingProducts = beautyProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Beauty & Personal Care stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("existing featured Beauty & Personal Care products use their available photos", () => {
  const featuredPhotos = new Map([
    ["Gentle face wash", "/images/products/gentle-face-wash.jpg"],
    ["Skincare kit", "/images/products/skincare-kit.jpg"],
    ["Herbal shampoo", "/images/products/beauty-personal-care/herbal-shampoo.webp"],
    ["Makeup kit", "/images/products/makeup-kit.jpg"],
  ]);

  for (const [name, image] of featuredPhotos) {
    assert.equal(getBeautyPersonalCareProductImagePath("beauty-personal-care", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied footwear photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const footwearProducts = products.filter((product) => product.categoryId === "footwear");

  for (const name of DEMO_PRODUCT_CATALOG.footwear.products) {
    const image = getFootwearProductImagePath("footwear", name);
    const matchingProducts = footwearProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a closest-match supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in footwear stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("existing featured footwear products use the supplied collage photos", () => {
  for (const [name, photoSlug] of [
    ["Sports shoes", "mens-sports-shoes"],
    ["Sandals", "womens-heel-sandals"],
    ["Slippers", "mens-slippers"],
    ["Casual shoes", "mens-casual-sneakers"],
  ]) {
    const image = `/images/products/footwear/${photoSlug}.webp`;
    assert.equal(getFootwearProductImagePath("footwear", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Sports & Fitness photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const sportsFitnessProducts = products.filter((product) => product.categoryId === "sports-fitness");

  for (const name of DEMO_PRODUCT_CATALOG["sports-fitness"].products) {
    const image = getSportsFitnessProductImagePath("sports-fitness", name);
    const matchingProducts = sportsFitnessProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Sports & Fitness stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("featured Sports & Fitness products use their matching collage photos", () => {
  for (const [name, photoSlug] of [
    ["Cricket Bat", "cricket-kit"],
    ["Cricket Tennis Ball", "cricket-kit"],
    ["Cricket Kit Bag", "gym-bag"],
    ["Football", "football"],
  ]) {
    const image = `/images/products/sports-fitness/${photoSlug}.webp`;
    assert.equal(getSportsFitnessProductImagePath("sports-fitness", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Books & Stationery photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const booksStationeryProducts = products.filter((product) => product.categoryId === "books-stationery");

  for (const name of DEMO_PRODUCT_CATALOG["books-stationery"].products) {
    const image = getBooksStationeryProductImagePath("books-stationery", name);
    const matchingProducts = booksStationeryProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a closest-match supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Books & Stationery stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("featured Books & Stationery products use their matching collage photos", () => {
  for (const [name, photoSlug] of [
    ["English Grammar Book", "academic-books"],
    ["General Knowledge Book", "academic-books"],
    ["Mathematics Practice Book", "academic-books"],
    ["Children's Storybook", "childrens-story-books"],
  ]) {
    const image = `/images/products/books-stationery/${photoSlug}.webp`;
    assert.equal(getBooksStationeryProductImagePath("books-stationery", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Toys & Games photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const toysGamesProducts = products.filter((product) => product.categoryId === "toys-games");

  for (const name of DEMO_PRODUCT_CATALOG["toys-games"].products) {
    const image = getToysGamesProductImagePath("toys-games", name);
    const matchingProducts = toysGamesProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a closest-match supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Toys & Games stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("featured Toys & Games products use their matching collage photos", () => {
  for (const [name, photoSlug] of [
    ["Remote Control Car", "remote-control-car"],
    ["Teddy Bear", "soft-toys"],
    ["Building Blocks Set", "building-blocks"],
    ["Wooden Puzzle", "jigsaw-puzzle"],
  ]) {
    const image = `/images/products/toys-games/${photoSlug}.webp`;
    assert.equal(getToysGamesProductImagePath("toys-games", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Automotive photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const automotiveProducts = products.filter((product) => product.categoryId === "automotive");

  for (const name of DEMO_PRODUCT_CATALOG.automotive.products) {
    const image = getAutomotiveProductImagePath("automotive", name);
    const matchingProducts = automotiveProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a closest-match supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Automotive stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("featured Automotive products use their matching collage photos", () => {
  for (const [name, photoSlug] of [
    ["Car Mobile Holder", "car-phone-holder"],
    ["Car USB Charger", "car-charger"],
    ["Car Seat Cover", "car-seat-covers"],
    ["Car Floor Mat Set", "car-floor-mats"],
  ]) {
    const image = `/images/products/automotive/${photoSlug}.webp`;
    assert.equal(getAutomotiveProductImagePath("automotive", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Jewellery & Accessories photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const jewelleryProducts = products.filter((product) => product.categoryId === "jewellery-accessories");

  for (const name of DEMO_PRODUCT_CATALOG["jewellery-accessories"].products) {
    const image = getJewelleryAccessoriesProductImagePath("jewellery-accessories", name);
    const matchingProducts = jewelleryProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a closest-match supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Jewellery & Accessories stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("featured Jewellery & Accessories products use their matching collage photos", () => {
  for (const [name, photoSlug] of [
    ["Gold-Plated Necklace", "necklace-set"],
    ["Pearl Necklace", "necklace-set"],
    ["Oxidised Necklace", "mens-accessories"],
    ["Jhumka Earrings", "jhumka-earrings"],
  ]) {
    const image = `/images/products/jewellery-accessories/${photoSlug}.webp`;
    assert.equal(getJewelleryAccessoriesProductImagePath("jewellery-accessories", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("the supplied Local & Handmade photos load for matching products across seller profiles", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, createExistingProductFixtures(), createFeaturedProductFixtures());
  const handmadeProducts = products.filter((product) => product.categoryId === "local-handmade-products");

  for (const name of DEMO_PRODUCT_CATALOG["local-handmade-products"].products) {
    const image = getLocalHandmadeProductImagePath("local-handmade-products", name);
    const matchingProducts = handmadeProducts.filter((product) => product.name === name);

    assert.ok(image, `${name} should have a closest-match supplied photo`);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
    assert.ok(matchingProducts.length > 0, `${name} should appear in Local & Handmade stores`);
    assert.ok(matchingProducts.every((product) => product.image === image && !product.imagePending), `${name} should use its photo in every store`);
  }
});

test("featured Local & Handmade products use their matching collage photos", () => {
  for (const [name, photoSlug] of [
    ["Homemade Scented Candles", "handmade-candles"],
    ["Handmade Herbal Soap", "handmade-soaps"],
    ["Wooden Photo Frame", "wooden-handicraft"],
    ["Macrame Wall Hanging", "kalamkari-fabric"],
  ]) {
    const image = `/images/products/local-handmade-products/${photoSlug}.webp`;
    assert.equal(getLocalHandmadeProductImagePath("local-handmade-products", name), image);
    assert.ok(existsSync(new URL(`../../../public${image}`, import.meta.url)), `${name} photo should exist`);
  }
});

test("Annapurna Steel House gets its specified kitchen catalogue and prices", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const products = createBusinessCatalog(businesses, [], createFeaturedProductFixtures());
  const sellerProducts = products.filter((product) => product.seller === "Annapurna Steel House");

  assert.equal(sellerProducts.length, 20);
  for (const [name, price] of Object.entries(ANNAPURNA_STEEL_HOUSE_PRICES)) {
    const product = sellerProducts.find((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase());
    assert.ok(product, `${name} should be listed`);
    assert.equal(product.price, price);
  }
});

test("catalogues vary between stores while retaining supplied listings", () => {
  const businesses = createMarketplaceBusinesses(categories);
  const business = businesses.find((item) => item.categoryId === "mobiles");
  const existing = {
    id: 42,
    name: "Local Service Phone Bundle",
    seller: business.name,
    price: 7999,
  };
  const products = createBusinessCatalog(businesses, [existing], createFeaturedProductFixtures());
  const firstStore = products.filter((product) => product.sellerId === business.id);
  const secondStore = products.filter((product) => product.categoryId === "mobiles" && product.sellerId !== business.id)[0];

  assert.ok(firstStore.some((product) => product.id === existing.id));
  assert.notDeepEqual(
    firstStore.map((product) => product.name),
    products.filter((product) => product.categoryId === "mobiles" && product.sellerId === secondStore.sellerId).map((product) => product.name)
  );
});

test("GPS coordinates resolve to the nearest supported Hyderabad locality", () => {
  assert.deepEqual(getNearestHyderabadLocality(17.440, 78.349), {
    city: "Gachibowli",
    pinCode: "500032",
    distanceKm: 0,
  });
});

test("GPS coordinates outside the mapped service area do not select a delivery PIN", () => {
  assert.equal(getNearestHyderabadLocality(0, 0), null);
  assert.equal(getNearestHyderabadLocality(Number.NaN, 78.4), null);
});
