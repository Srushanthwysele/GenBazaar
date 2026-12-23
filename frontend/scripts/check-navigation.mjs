// Render the actual card and dropdown components without a browser or a database.
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import { CATEGORY_LANDING_PAGES } from "../src/modules/customer/categoryLandingPages.js";
import { CATEGORY_GROUPS, getCategoryGroup, getCategorySubcategory } from "../src/modules/customer/categoryNavigation.js";
import { DEMO_PRODUCT_CATALOG } from "../src/modules/customer/demoProductCatalog.js";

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
      if (id.endsWith("/src/App.jsx")) return source + "\nexport { Shop, MarketplaceDemoContext, Categories, HealthcareLandingPage };";
    },
  }],
  server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom" });
const products = Object.entries(DEMO_PRODUCT_CATALOG).flatMap(([categoryId, catalog]) =>
  catalog.products.map(productType => ({ categoryId, productType })));
let count = 0;
function check(component, props, expected) {
  const html = renderToStaticMarkup(h(MemoryRouter, null, h(component, props)));
  assert.doesNotMatch(html, /coming soon|is-coming-soon|Cannot reach/i);
  const links = [...html.matchAll(/href="([^"]+)"/g)];
  if (expected !== undefined) assert.equal(links.length, expected);
  assert.ok(links.length);
  for (const [, link] of links) {
    const url = new URL(link.replaceAll("&amp;", "&"), "https://example.test");
    assert.equal(url.pathname, "/shop");
    const group = url.searchParams.get("browseGroup");
    const sub = url.searchParams.get("browseSubcategory");
    assert.ok(getCategoryGroup(group), link);
    if (sub) assert.ok(getCategorySubcategory(group, sub), link);
    routes.add(url.pathname + url.search);
    count++;
  }
}
try {
  const load = async name => (await vite.ssrLoadModule("/src/modules/customer/components/" + name + ".jsx")).default;
  const Grid = await load("ShopByCategoryGrid");
  const Menu = await load("MegaMenu");
  for (const page of CATEGORY_LANDING_PAGES) {
    for (const section of page.sections) {
      check(Grid, { section, groupId: page.groupId, products: [] }, section.items.length);
    }
  }
  for (const group of CATEGORY_GROUPS.filter(group => group.listingsEnabled)) {
    check(Menu, { groups: [group], heading: group.name, products });
  }
  const { Shop, MarketplaceDemoContext, Categories, HealthcareLandingPage } = await vite.ssrLoadModule("/src/App.jsx");
  const { HEALTHCARE_SUBCATEGORIES, HEALTHCARE_DEMO_PRODUCTS } = await import("../src/modules/customer/healthcareCatalog.js");
  const storefrontCategories = [...new Set([...Object.keys(DEMO_PRODUCT_CATALOG), "health-wellness"])]
    .map(id => ({ id, name: id === "health-wellness" ? "Health & Wellness" : id }));
  function render(path, component, props = {}) {
    return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [path] },
      h(MarketplaceDemoContext.Provider, { value: { storefrontCategories } },
        h(component, { catalogueProducts: [], wishlist: [], ...props }))));
  }
  for (const [path, component, expected] of [
    ["/categories", Categories, storefrontCategories.length],
    ["/health-wellness", HealthcareLandingPage, HEALTHCARE_SUBCATEGORIES.length],
  ]) {
    const html = render(path, component);
    const links = [...html.matchAll(/href="(\/shop\?[^"]+)"/g)].map(m => m[1].replaceAll("&amp;", "&"));
    const filtered = links.filter(link => path === "/categories" || link.includes("subcategory="));
    assert.equal(filtered.length, expected);
    for (const link of filtered) routes.add(link);
  }
  for (const route of routes) assert.match(render(route, Shop), /No products available/, route);
  const listing = { id: "fixture", name: "Brand Cotton Casual Shirt", categoryId: "fashion-men",
    seller: "Sample", stock: 2, price: 899, image: "/sample.jpg", isDatabaseProduct: true };
  assert.match(render("/shop?browseGroup=mens-fashion&browseSubcategory=mens-clothing&productType=Men%27s+cotton+shirt", Shop,
    { catalogueProducts: [{ ...listing, name: "Blue Cotton Shirt" }] }), /Blue Cotton Shirt/);
  const shirt = "/shop?browseGroup=mens-fashion&browseSubcategory=mens-clothing&productType=Cotton+Casual+Shirt";
  assert.match(render(shirt, Shop, { catalogueProducts: [listing] }), /Brand Cotton Casual Shirt/);
  assert.doesNotMatch(render(shirt, Shop, { catalogueProducts: [{ ...listing, categoryId: "fashion-women" }] }), /Brand Cotton Casual Shirt/);
  assert.match(render(shirt, Shop, { catalogueStatus: "error" }), /temporarily unavailable/);
  for (const item of HEALTHCARE_DEMO_PRODUCTS) {
    const route = "/shop?" + new URLSearchParams({ category: "Health & Wellness", subcategory: item.subcategory });
    const product = { ...listing, ...item, categoryId: "health-wellness" };
    assert.doesNotMatch(render(route, Shop, { catalogueProducts: [product] }), /No products available/);
  }
  console.log(count, "grid and dropdown links checked,", routes.size, "distinct listing routes rendered");
} finally {
  await vite.close();
}
