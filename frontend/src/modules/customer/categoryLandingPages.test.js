import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  CATEGORY_LANDING_PAGES,
  CATEGORY_LANDING_ROUTE_BY_NAV_LABEL,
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
  assert.deepEqual(routes, ["/men", "/women", "/kids", "/home-living", "/beauty", "/grocery", "/electronics", "/footwear", "/sports"]);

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
        assert.equal(item.comingSoon, undefined, `${page.route}: ${item.name} must not be marked coming soon`);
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
