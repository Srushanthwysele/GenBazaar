// Render the actual card and dropdown components without a browser or a database.
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import { CATEGORY_LANDING_PAGES } from "../src/modules/customer/categoryLandingPages.js";
import { CATEGORY_GROUPS, getCategoryGroup, getCategorySubcategory, matchesCategorySubcategoryProduct } from "../src/modules/customer/categoryNavigation.js";

// Some application modules subscribe to browser events during import.
globalThis.localStorage = globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = {
  location: { pathname: "/shop", search: "" }, localStorage, sessionStorage,
  matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1300,
};
const routes = new Set();
const vite = await createServer({
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: "test-storefront",
    enforce: "pre",
    transform(source, id) {
      if (id.endsWith("/src/App.jsx")) return source + "\nexport { Shop, MarketplaceDemoContext, Categories, HealthcareLandingPage, allProducts, categories };";
    },
  }],
  server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom" });
let count = 0;
function check(component, props, expected, label = "rendered navigation", trackRoutes = true) {
  const html = renderToStaticMarkup(h(MemoryRouter, null, h(component, props)));
  assert.doesNotMatch(html, /coming soon|is-coming-soon|Cannot reach/i);
  const links = [...html.matchAll(/href="([^"]+)"/g)];
  if (expected !== undefined) assert.equal(links.length, expected, label);
  assert.ok(links.length);
  for (const [, link] of links) {
    const url = new URL(link.replaceAll("&amp;", "&"), "https://example.test");
    assert.equal(url.pathname, "/shop");
    const group = url.searchParams.get("browseGroup");
    const sub = url.searchParams.get("browseSubcategory");
    assert.ok(getCategoryGroup(group), link);
    if (sub) assert.ok(getCategorySubcategory(group, sub), link);
    if (trackRoutes) routes.add(url.pathname + url.search);
    count++;
  }
}
try {
  const load = async name => (await vite.ssrLoadModule("/src/modules/customer/components/" + name + ".jsx")).default;
  const Grid = await load("ShopByCategoryGrid");
  const Menu = await load("MegaMenu");
  const { Shop, MarketplaceDemoContext, Categories, HealthcareLandingPage, allProducts, categories } =
    await vite.ssrLoadModule("/src/App.jsx");
  assert.ok(allProducts.every(product => product.isDemoListing));
  for (const page of CATEGORY_LANDING_PAGES) {
    if (page.route === "/handmade-products") continue;
    for (const section of page.sections) {
      const expectedLinks = section.items.filter(item => !item.static).length;
      const unavailable = section.items.filter(item => !item.static && !allProducts.some(product => {
        const groupId = item.groupId || page.groupId;
        const subcategoryId = item.subcategoryId || section.subcategoryId || section.id;
        const subcategory = getCategorySubcategory(groupId, subcategoryId);
        return subcategory && matchesCategorySubcategoryProduct(subcategory, product, [item.filter].flat().filter(Boolean));
      }));
      assert.equal(unavailable.length, 0, `${page.route}: ${section.id} has unavailable cards: ${unavailable.map(item => item.name).join(", ")}`);
      check(Grid, { section, groupId: page.groupId, products: allProducts }, expectedLinks, `${page.route}: ${section.id}`);
    }
  }
  for (const group of CATEGORY_GROUPS.filter(group => group.listingsEnabled)) {
    check(Menu, { groups: [group], heading: group.name, products: allProducts }, undefined, group.name, false);
  }
  const { HEALTHCARE_SUBCATEGORIES, HEALTHCARE_DEMO_PRODUCTS } = await import("../src/modules/customer/healthcareCatalog.js");
  const handmadePage = await load("HandmadeProductsLandingPage");
  const handmadeConfig = CATEGORY_LANDING_PAGES.find(page => page.route === "/handmade-products");
  const handmadeMarkup = renderToStaticMarkup(h(MemoryRouter, { initialEntries: ["/handmade-products"] },
    h(handmadePage, { config: handmadeConfig, businesses: [], wishlist: [], onAdd() {}, onToggleWishlist() {} })));
  const handmadeRoutes = [...handmadeMarkup.matchAll(/href="(\/handmade-products\/[^"]+)"/g)].map(([, route]) => route);
  assert.equal(new Set(handmadeRoutes).size, 7);
  const storefrontCategories = categories;
  function render(path, component, props = {}) {
    return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [path] },
      h(MarketplaceDemoContext.Provider, { value: { storefrontCategories } },
        h(component, { catalogueProducts: allProducts, wishlist: [], ...props }))));
  }
  for (const [path, component, expected] of [
    ["/categories", Categories, storefrontCategories.length],
    ["/health-wellness", HealthcareLandingPage, HEALTHCARE_SUBCATEGORIES.length],
  ]) {
    const html = render(path, component);
    const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1].replaceAll("&amp;", "&"));
    const filtered = links.filter(link => path === "/categories" || link.includes("subcategory="));
    assert.equal(filtered.length, expected);
    for (const link of filtered) {
      const url = new URL(link, "https://example.test");
      if (url.pathname === "/shop") routes.add(url.pathname + url.search);
      else if (path === "/categories") assert.ok(["/health-wellness", "/handmade-products"].includes(url.pathname), link);
    }
  }
  for (const route of routes) assert.doesNotMatch(render(route, Shop), /No products available/, route);
  const offlineShop = render("/shop", Shop, { catalogueStatus: "error" });
  assert.match(offlineShop, /featured-product-card/);
  assert.doesNotMatch(offlineShop, /temporarily unavailable/);
  for (const item of HEALTHCARE_DEMO_PRODUCTS) {
    const route = "/shop?" + new URLSearchParams({ category: "Health & Wellness", subcategory: item.subcategory });
    assert.doesNotMatch(render(route, Shop), /No products available/);
  }
  console.log(count, "grid and dropdown links checked,", routes.size, "distinct listing routes rendered");
} finally {
  await vite.close();
}
