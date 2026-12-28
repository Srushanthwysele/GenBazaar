import assert from "node:assert/strict";
import test from "node:test";
import {
  CATEGORY_GROUPS,
  CATEGORY_NAVIGATION,
  DESKTOP_CATEGORY_NAVIGATION,
  REQUESTED_CATEGORY_GROUPS,
  buildCategoryBrowseUrl,
  expandProductTypeFilters,
  getCategoryGroup,
  getCategorySubcategory,
  getCanonicalCategoryIds,
  getProductTypesForSubcategory,
  matchesCategoryGroupProduct,
  matchesCategorySubcategoryProduct,
} from "./categoryNavigation.js";
import { CATEGORY_LANDING_ROUTE_BY_NAV_LABEL } from "./categoryLandingPages.js";

test("all requested navigation groups and subcategories are configured", () => {
  assert.equal(REQUESTED_CATEGORY_GROUPS.length, 14);
  assert.deepEqual(REQUESTED_CATEGORY_GROUPS.map((item) => item.name), [
    "Electronics",
    "TVs & Home Appliances",
    "Men's Fashion",
    "Women's Fashion",
    "Kids, Baby & Toys",
    "Home, Kitchen & Furniture",
    "Sports, Fitness & Outdoors",
    "Grocery, Food & Nutrition",
    "Books, Stationery & Learning",
    "Automotive",
    "Industrial, Scientific & Safety",
    "Health & Wellness",
    "Music, Movies & Entertainment",
    "Gaming & Virtual Reality",
  ]);
  assert.deepEqual(REQUESTED_CATEGORY_GROUPS[0].subcategories.map((item) => item.name), [
    "Mobiles", "Accessories", "Computers", "Tablets", "TVs", "Audio", "Cameras", "Networking", "Gaming",
  ]);
});

test("navigation labels preserve the requested mappings and all canonical categories remain mapped", () => {
  assert.deepEqual(CATEGORY_NAVIGATION.map((item) => item.label), [
    "MEN", "WOMEN", "KIDS", "HOME", "BEAUTY", "GROCERY", "ELECTRONICS", "FOOTWEAR", "HEALTH & WELLNESS",
    "MOBILES", "KITCHEN", "SPORTS", "BOOKS", "TOYS", "AUTOMOTIVE", "JEWELLERY", "LOCAL & HANDMADE", "HANDMADE", "MORE",
  ]);
  assert.deepEqual(DESKTOP_CATEGORY_NAVIGATION.map((item) => item.label), [
    "MEN", "WOMEN", "KIDS", "HOME", "BEAUTY", "GROCERY", "ELECTRONICS", "HEALTH & WELLNESS", "MORE",
  ]);
  assert.ok(CATEGORY_NAVIGATION.some((item) => item.label === "FOOTWEAR"));
  for (const groupId of CATEGORY_NAVIGATION.flatMap((item) => item.groupIds)) {
    assert.ok(CATEGORY_GROUPS.some((item) => item.id === groupId), `Missing category group: ${groupId}`);
  }
  assert.ok(!CATEGORY_NAVIGATION.find((item) => item.label === "MORE").groupIds.includes("medical-personal-care-supplies"));
  assert.ok(!CATEGORY_NAVIGATION.find((item) => item.label === "MORE").groupIds.includes("footwear"));
  assert.ok(CATEGORY_NAVIGATION.find((item) => item.label === "MORE").groupIds.includes("sports-fitness-outdoors"));
  assert.equal(CATEGORY_NAVIGATION.find((item) => item.label === "HEALTH & WELLNESS").route, "/health-wellness");
  assert.equal(CATEGORY_LANDING_ROUTE_BY_NAV_LABEL.HANDMADE, "/handmade-products");
  for (const categoryId of [
    "mobiles", "electronics", "fashion-men", "fashion-women", "kids-baby", "home-furniture", "kitchen",
    "beauty-personal-care", "grocery-essentials", "footwear", "sports-fitness", "books-stationery",
    "toys-games", "automotive", "jewellery-accessories", "local-handmade-products",
  ]) {
    assert.ok(
      CATEGORY_NAVIGATION.some((item) => item.categoryId === categoryId)
      || CATEGORY_NAVIGATION.some((item) => item.groupIds.some((groupId) => getCategoryGroup(groupId)?.categoryIds.includes(categoryId))),
      `Missing navbar route for demo category: ${categoryId}`,
    );
  }
  assert.deepEqual(getCanonicalCategoryIds().sort(), [
    "automotive", "beauty-personal-care", "books-stationery", "electronics", "fashion-men",
    "fashion-women", "footwear", "grocery-essentials", "home-furniture", "jewellery-accessories",
    "kids-baby", "kitchen", "local-handmade-products", "mobiles", "sports-fitness", "toys-games",
  ]);
});

test("regulated listing groups remain disabled without canonical listings", () => {
  for (const groupId of ["industrial-scientific-safety", "medical-personal-care-supplies"]) {
    const categoryGroup = getCategoryGroup(groupId);
    assert.equal(categoryGroup.listingsEnabled, false);
    assert.deepEqual(categoryGroup.categoryIds, []);
    assert.ok(categoryGroup.disabledReason);
  }
});

test("product types come from existing products and are deduplicated by type", () => {
  const mobiles = getCategoryGroup("electronics").subcategories.find((item) => item.id === "mobiles");
  assert.deepEqual(getProductTypesForSubcategory(mobiles, [
    { categoryId: "mobiles", name: "Samsung Galaxy Smartphone", productType: "Samsung Galaxy Smartphone" },
    { categoryId: "mobiles", name: "Samsung Galaxy Smartphone duplicate", productType: "Samsung Galaxy Smartphone" },
    { categoryId: "electronics", name: "Wireless Headphones", productType: "Wireless Headphones" },
  ]), ["Samsung Galaxy Smartphone"]);
});

test("product browse links encode group, subcategory and product type filters", () => {
  assert.equal(
    buildCategoryBrowseUrl("electronics", "mobiles", "Samsung Galaxy Smartphone"),
    "/shop?browseGroup=electronics&browseSubcategory=mobiles&productType=Samsung+Galaxy+Smartphone"
  );
  assert.equal(
    buildCategoryBrowseUrl(["electronics", "tv-home-appliances"]),
    "/shop?browseGroup=electronics&browseGroup=tv-home-appliances"
  );
});

test("women's fashion menu exposes the requested hierarchy through shared browse categories", () => {
  const women = getCategoryGroup("womens-fashion");
  const visibleCategories = women.subcategories.filter((item) => !item.menuHidden);
  assert.deepEqual(visibleCategories.map((item) => item.name), [
    "Clothing",
    "Ethnic Wear",
    "Footwear",
    "Watches",
    "Personal Care Appliances",
    "Beauty & Grooming",
    "Jewellery",
    "Accessories",
  ]);

  const labels = new Set();
  function collectLabels(items) {
    for (const item of items) {
      labels.add(item.name);
      collectLabels(item.children || []);
    }
  }
  visibleCategories.forEach((item) => collectLabels(item.menuItems || []));

  for (const label of [
    "Women Western & Maternity Wear", "Topwear", "Dresses", "Jeans", "Shorts", "Skirts",
    "Jeggings & Tights", "Trousers & Capris", "Lingerie & Sleepwear", "Bras", "Panties",
    "Lingerie Sets", "Night Dresses & Nighties", "Shapewear", "Camisoles & Slips",
    "Swim & Beachwear", "Party Dresses", "Sports Wear", "Winter Wear", "Sarees",
    "Kurtas & Kurtis", "Dress Material", "Lehenga Choli", "Blouse", "Kurta Sets & Salwar Suits",
    "Gowns", "Dupattas", "Ethnic Bottoms", "Leggings & Churidars", "Palazzos", "Shararas",
    "Salwars & Patiala", "Dhoti Pants", "Ethnic Trousers", "Saree Shapewear & Petticoats",
    "Sandals", "Flats", "Heels", "Wedges", "Shoes", "Sports Shoes", "Casual Shoes", "Boots",
    "Ballerinas", "Slippers & Flip-Flops", "Smart Watches", "Hair Straighteners", "Hair Dryers",
    "Epilators", "Make Up", "Skin Care", "Hair Care", "Bath & Spa", "Deodorants & Perfumes",
    "Artificial Jewellery", "Silver Jewellery", "Precious Jewellery", "Coins and Bars",
    "Handbags", "Shoulder Bags", "Totes", "Sling Bags", "Clutches", "Wallets & Belts",
    "Luggage & Travel", "Sunglasses", "Frames",
  ]) {
    assert.ok(labels.has(label), `Missing women's menu category: ${label}`);
  }

  assert.ok(getCategorySubcategory("womens-fashion", "lingerie"));
});

test("women's menu aliases resolve to existing product types where available", () => {
  const women = getCategoryGroup("womens-fashion");
  const clothing = women.subcategories.find((item) => item.id === "western-wear");
  const footwear = women.subcategories.find((item) => item.id === "womens-footwear");

  assert.deepEqual(expandProductTypeFilters(["Dresses"]), [
    "Long Gown", "Maxi Dress", "Party Wear Gown", "Printed Maxi Dress",
  ]);
  assert.equal(matchesCategorySubcategoryProduct(clothing, {
    categoryId: "fashion-women",
    productType: "Maxi Dress",
  }, ["Dresses"]), true);
  assert.equal(matchesCategorySubcategoryProduct(footwear, {
    categoryId: "footwear",
    productType: "Women's Casual Sneakers",
  }, ["Casual Shoes"]), true);
});

test("men's fashion filters exclude women's, kids', sports and unrelated electronics products", () => {
  const mensFashion = getCategoryGroup("mens-fashion");
  const menFootwear = mensFashion.subcategories.find((item) => item.id === "mens-footwear");
  const womensFootwear = getCategoryGroup("womens-fashion").subcategories.find((item) => item.id === "womens-footwear");
  const womensJewellery = getCategoryGroup("womens-fashion").subcategories.find((item) => item.id === "womens-jewellery");
  const womensAccessories = getCategoryGroup("womens-fashion").subcategories.find((item) => item.id === "womens-accessories");
  const menWatches = mensFashion.subcategories.find((item) => item.id === "mens-watches");

  assert.equal(matchesCategoryGroupProduct(mensFashion, { categoryId: "footwear", productType: "Women's Sandals" }), false);
  assert.equal(matchesCategoryGroupProduct(mensFashion, { categoryId: "footwear", productType: "Women's Flats" }), false);
  assert.equal(matchesCategoryGroupProduct(mensFashion, { categoryId: "kids-baby", productType: "Baby Diaper Bag" }), false);
  assert.equal(matchesCategoryGroupProduct(mensFashion, { categoryId: "kids-baby", productType: "Kids' School Backpack" }), false);
  assert.equal(matchesCategoryGroupProduct(mensFashion, { categoryId: "sports-fitness", productType: "Basketball" }), false);
  assert.equal(matchesCategoryGroupProduct(mensFashion, { categoryId: "electronics", productType: "Wireless Headphones" }), false);
  assert.equal(matchesCategorySubcategoryProduct(menFootwear, { categoryId: "footwear", productType: "Men's Sandals" }), true);
  assert.equal(matchesCategorySubcategoryProduct(menFootwear, { categoryId: "footwear", productType: "Women's Wedge Sandals" }), false);
  assert.equal(matchesCategorySubcategoryProduct(womensFootwear, { categoryId: "footwear", productType: "Women's Flats" }), true);
  assert.equal(matchesCategorySubcategoryProduct(womensFootwear, { categoryId: "footwear", productType: "Men's Sandals" }), false);
  assert.equal(matchesCategorySubcategoryProduct(womensJewellery, { categoryId: "jewellery-accessories", productType: "Men's Bracelet" }), false);
  assert.equal(matchesCategorySubcategoryProduct(womensJewellery, { categoryId: "jewellery-accessories", productType: "Pearl Necklace" }), true);
  assert.equal(matchesCategorySubcategoryProduct(womensAccessories, { categoryId: "jewellery-accessories", productType: "Men's Cap" }), false);
  assert.equal(matchesCategorySubcategoryProduct(menWatches, { categoryId: "electronics", productType: "Smartwatch" }), true);
  assert.equal(matchesCategorySubcategoryProduct(menWatches, { categoryId: "electronics", productType: "Wireless Headphones" }), false);
});

test("generic personal-care products stay in beauty categories instead of gendered fashion", () => {
  const genericShampoo = {
    categoryId: "beauty-personal-care",
    productType: "Shampoo",
    name: "Herbal Shampoo",
  };
  const mensGrooming = getCategorySubcategory("mens-fashion", "mens-grooming");
  const womensBeauty = getCategorySubcategory("womens-fashion", "womens-beauty");
  const hairCare = getCategorySubcategory("beauty-personal-care", "hair-care");

  assert.equal(matchesCategorySubcategoryProduct(mensGrooming, genericShampoo), false);
  assert.equal(matchesCategorySubcategoryProduct(womensBeauty, genericShampoo), false);
  assert.equal(matchesCategorySubcategoryProduct(hairCare, genericShampoo), true);
  assert.equal(matchesCategorySubcategoryProduct(mensGrooming, {
    ...genericShampoo,
    productType: "Men's Anti-Dandruff Shampoo",
  }), true);
  assert.equal(matchesCategorySubcategoryProduct(womensBeauty, {
    ...genericShampoo,
    productType: "Women's Herbal Shampoo",
  }), true);
});

test("men's landing aliases select related existing product types without changing canonical products", () => {
  assert.deepEqual(expandProductTypeFilters(["Men's cotton shirt"]), [
    "Cotton Casual Shirt", "Formal Shirt", "Checked Shirt", "Linen Shirt", "Oxford Casual Shirt", "Checked Casual Shirt",
  ]);
  assert.deepEqual(expandProductTypeFilters(["Men's T-shirt"]), ["Polo T-Shirt", "Printed T-Shirt", "Graphic T-Shirt"]);
  assert.deepEqual(expandProductTypeFilters(["Slim Fit Jeans"]), ["Slim Fit Jeans"]);
  assert.deepEqual(expandProductTypeFilters(["Men's Formal Shoes"]), ["Men's Formal Shoes", "Leather Derby Shoes"]);
  assert.deepEqual(expandProductTypeFilters(["Fitness Gym Bag"]), ["Fitness Gym Bag"]);
  assert.equal(
    buildCategoryBrowseUrl("mens-fashion", "mens-clothing", ["Polo T-Shirt", "Printed T-Shirt"]),
    "/shop?browseGroup=mens-fashion&browseSubcategory=mens-clothing&productType=Polo+T-Shirt&productType=Printed+T-Shirt"
  );
});
