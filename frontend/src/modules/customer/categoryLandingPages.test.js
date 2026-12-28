import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  CATEGORY_LANDING_PAGES,
  CATEGORY_LANDING_ROUTE_BY_NAV_LABEL,
  HANDMADE_PRODUCTS,
  HANDMADE_SUBCATEGORY_ROUTE,
  buildHandmadeSubcategoryUrl,
} from "./categoryLandingPages.js";
import { DEMO_PRODUCT_CATALOG } from "./demoProductCatalog.js";
import {
  buildCategoryBrowseUrl,
  getCategorySubcategory,
  matchesCategorySubcategoryProduct,
} from "./categoryNavigation.js";

const publicDirectory = fileURLToPath(new URL("../../../public/", import.meta.url));
const catalogProducts = Object.entries(DEMO_PRODUCT_CATALOG).flatMap(([categoryId, catalog]) =>
  catalog.products.map((productType) => ({ categoryId, productType }))
);

test("category landing pages define unique routes and navigation links", () => {
  const routes = CATEGORY_LANDING_PAGES.map((page) => page.route);
  assert.equal(new Set(routes).size, routes.length);
  assert.deepEqual(routes, ["/men", "/handmade-products", "/women", "/kids", "/home-living", "/beauty", "/grocery", "/electronics", "/footwear", "/sports"]);

  for (const page of CATEGORY_LANDING_PAGES) {
    assert.equal(CATEGORY_LANDING_ROUTE_BY_NAV_LABEL[page.navLabel], page.route);
    assert.ok(page.viewAllHref.startsWith("/shop?"));
    for (const groupId of page.productGroupIds) {
      assert.ok(new URLSearchParams(page.viewAllHref.split("?")[1]).getAll("browseGroup").includes(groupId));
    }
  }
  assert.equal(CATEGORY_LANDING_ROUTE_BY_NAV_LABEL["HEALTH & WELLNESS"], "/health-wellness");
  assert.equal(CATEGORY_LANDING_ROUTE_BY_NAV_LABEL.FOOTWEAR, "/footwear");
  assert.equal(CATEGORY_LANDING_ROUTE_BY_NAV_LABEL.SPORTS, "/sports");
});

test("category landing pages reference existing local images", () => {
  for (const page of CATEGORY_LANDING_PAGES) {
    const images = [
      ...page.hero.images.map((image) => image.src),
      ...page.sections.flatMap((section) => section.items.map((item) => item.image).filter(Boolean)),
    ];
    for (const imagePath of images) {
      assert.ok(existsSync(path.join(publicDirectory, imagePath.slice(1))), `Missing landing image: ${imagePath}`);
    }
  }
});

test("every category card routes to its subcategory and filters existing or newly listed products", () => {
  for (const page of CATEGORY_LANDING_PAGES) {
    for (const section of page.sections) {
      for (const item of section.items) {
        assert.ok(!item.comingSoon);
        if (item.static) continue;
        const groupId = item.groupId || section.groupId || page.groupId;
        const subcategoryId = item.subcategoryId || section.subcategoryId || section.id;
        const subcategory = getCategorySubcategory(groupId, subcategoryId);
        const productTypes = Array.isArray(item.filter) ? item.filter : item.filter ? [item.filter] : [];
        assert.ok(subcategory, `Missing subcategory for ${page.route}: ${item.name}`);
        const url = new URL(buildCategoryBrowseUrl(groupId, subcategoryId, productTypes), "https://example.test");
        assert.equal(url.pathname, "/shop");
        assert.equal(url.searchParams.get("browseGroup"), groupId);
        assert.equal(url.searchParams.get("browseSubcategory"), subcategoryId);
        assert.deepEqual(url.searchParams.getAll("productType"), productTypes);
        const matches = product => matchesCategorySubcategoryProduct(subcategory, product, productTypes);
        const existing = catalogProducts.some(matches);
        const listed = subcategory.categoryIds.some(categoryId => productTypes.some(name =>
          matches({ categoryId, name, isDatabaseProduct: true })));
        assert.ok(existing || listed, `No matching product for ${page.route}: ${item.name}`);
        assert.equal(matches({ categoryId: "unrelated", name: item.name }), false);
      }
    }
  }
});

test("handmade page contains all 42 requested products in their subcategories", () => {
  const handmadePage = CATEGORY_LANDING_PAGES.find((page) => page.route === "/handmade-products");
  const items = handmadePage.sections[0].items;
  const expected = {
    "handmade-paintings-artwork": ["Madhubani Paintings", "Warli Paintings", "Gond Paintings", "Canvas Paintings", "Mandala Art", "Hand-Painted Artwork"],
    "handmade-pottery-vases": ["Terracotta Vases", "Ceramic Vases", "Clay Pots", "Decorative Flower Pots", "Handmade Clay Bowls", "Hand-Painted Decorative Vases"],
    "wooden-handicrafts": ["Wooden Photo Frames", "Wooden Jewellery Boxes", "Wooden Wall Art", "Wooden Nameplates", "Wooden Trays", "Wooden Showpieces"],
    "handmade-bags-accessories": ["Jute Handbags", "Crochet Bags", "Macrame Bags", "Potli Bags", "Banjara Embroidery Bags", "Fabric Tote Bags"],
    "handmade-jewellery": ["Terracotta Jewellery", "Beaded Necklaces", "Handmade Earrings", "Oxidised Jewellery", "Silk Thread Jewellery", "Resin Jewellery"],
    "handmade-home-decor-crafts": ["Macrame Wall Hangings", "Bamboo & Cane Crafts", "Handmade Wall Clocks", "Decorative Mirrors", "Handmade Wind Chimes", "Handmade Lanterns"],
    "handmade-gifts-lifestyle-products": ["Handmade Greeting Cards", "Handmade Gift Hampers", "Personalized Photo Frames", "Handmade Candles", "Handmade Soaps", "Handmade Paper Crafts"],
  };

  assert.equal(HANDMADE_PRODUCTS.length, 42);
  assert.equal(items.length, 7);
  assert.equal(HANDMADE_SUBCATEGORY_ROUTE, "/handmade-products/:subcategory");
  assert.equal(new Set(items.map((item) => item.subcategoryId)).size, items.length);
  for (const item of items) {
    const routeUrl = new URL(buildHandmadeSubcategoryUrl(item.subcategoryId), "https://example.test");
    assert.equal(routeUrl.pathname, `/handmade-products/${item.subcategoryId}`);
    assert.deepEqual(item.products.map((product) => product.name), expected[item.subcategoryId]);
    assert.ok(item.products.every((product) => product.categoryId === "handmade-products"));
    assert.ok(item.products.every((product) => product.subcategory === item.subcategoryId));
  }
});

test("every active category card filters to an existing product type", () => {
  for (const page of CATEGORY_LANDING_PAGES) {
    for (const section of page.sections) {
      for (const item of section.items) {
        if (item.comingSoon || item.static) continue;
        const groupId = item.groupId || section.groupId || page.groupId;
        const subcategoryId = item.subcategoryId || section.subcategoryId || section.id;
        const subcategory = getCategorySubcategory(groupId, subcategoryId);
        const productTypes = Array.isArray(item.filter) ? item.filter : item.filter ? [item.filter] : [];
        assert.ok(subcategory, `Missing subcategory for ${page.route}: ${item.name}`);
        const url = new URL(buildCategoryBrowseUrl(groupId, subcategoryId, productTypes), "https://example.test");
        assert.equal(url.pathname, "/shop");
        assert.equal(url.searchParams.get("browseGroup"), groupId);
        assert.equal(url.searchParams.get("browseSubcategory"), subcategoryId);
        assert.deepEqual(url.searchParams.getAll("productType"), productTypes);
        const matches = product => matchesCategorySubcategoryProduct(subcategory, product, productTypes);
        const existing = catalogProducts.some(matches);
        const listed = subcategory.categoryIds.some(categoryId => productTypes.some(name =>
          matches({ categoryId, name, isDatabaseProduct: true })));
        assert.ok(existing || listed, `No matching product for ${page.route}: ${item.name}`);
        assert.equal(matches({ categoryId: "unrelated", name: item.name }), false);
      }
    }
  }
});
