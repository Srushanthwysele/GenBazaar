// Render the storefront with the actual local API result and both responsive code paths.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import { getCatalogue, getProductCategories } from "../src/services/productService.js";
import { CATEGORY_LANDING_PAGES } from "../src/modules/customer/categoryLandingPages.js";
import { SHOP_BY_BUDGET_LIMITS, getShopByBudgetUrl } from "../src/modules/customer/shopByBudget.js";
import { categoryCounts } from "../src/services/catalogueDisplay.js";

const [items, records] = await Promise.all([getCatalogue(), getProductCategories()]);
console.log("Local API", items.length, "products,", records.length, "categories");
globalThis.localStorage = globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = {
  location: { pathname: "/", search: "" }, localStorage, sessionStorage, addEventListener() {},
  matchMedia: () => ({ matches: window.innerWidth <= 900 }),
};
const vite = await createServer({
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
  plugins: [{
    name: "storefront-render-check",
    enforce: "pre",
    transform(source, id) {
      // SSR has no portal container, effects or media-query subscription.
      if (id.endsWith("/ImageSearch.jsx")) return source.replace('import { createPortal } from "react-dom"', "const createPortal = children => children").replaceAll("document.body", "null");
      if (id.endsWith("/MobileFashionDiscovery.jsx")) return source.replace("() => false);", "() => window.innerWidth <= 900);");
      if (id.endsWith("/App.jsx")) return source
        .replace('useState({ status: "loading", items: [], error: "" })', "useState(window.catalogue)")
        .replace('setActiveNavigation] = useState("")', "setActiveNavigation] = useState(window.menu)")
        .replace("useState(readDeliveryLocation)", "useState(window.delivery)")
        + "\nexport { allProducts, categories, businesses };";
    },
  }],
});
try {
  const { default: App, allProducts, categories, businesses } = await vite.ssrLoadModule("/src/App.jsx");
  const counts = categoryCounts(allProducts);
  assert.equal(counts.size, 17);
  assert.equal(new Set(allProducts.map(p => p.id)).size, 3260);
  for (const seller of businesses) {
    const listings = allProducts.filter(p => p.businessId === seller.id);
    assert.equal(listings.length, 20, seller.slug);
    assert.ok(listings.every(p => p.sellerSlug === seller.slug && p.description && p.price > 0 && p.isDemoListing));
  }
  for (const p of allProducts) {
    if (p.image?.startsWith("/")) assert.ok(existsSync("public" + p.image), p.image);
    else assert.ok(p.image || p.imagePending);
  }
  console.log("Original listings", allProducts.length, "sellers", businesses.length, "with photos", allProducts.filter(p => p.image).length);
  window.delivery = { location: { city: "Hyderabad", pinCode: businesses[0].pincode } };
  function page(route, menu = "") {
    window.menu = menu;
    const html = renderToStaticMarkup(h(MemoryRouter, { initialEntries: [route] }, h(App)));
    assert.doesNotMatch(html, /Cannot reach the GenBazaar API|is-coming-soon|category-coming-soon/);
    return html;
  }
  for (const width of [1440, 390]) {
    window.innerWidth = width;
    window.catalogue = { status: "success", items, error: "" };
    const home = page("/");
    if (items.length) assert.doesNotMatch(home, /Showing the DailyMrt demo catalogue/);
    else assert.match(home, /Showing the DailyMrt demo catalogue/);
    window.catalogue = { status: "error", items: [], error: "offline" };
    const fallback = page("/");
    assert.match(fallback, /Live products are temporarily unavailable/);
    assert.match(fallback, /featured-product-card/);
    assert.match(fallback, /seller-spotlight-card/);
    assert.match(fallback, /20 sample products/);
    if (!items.length) window.catalogue = { status: "success", items, error: "" };
    const cards = /class="featured-product-card"/;
    for (const path of ["/", "/shop", "/shop?q=shirt", "/health-wellness", ...CATEGORY_LANDING_PAGES.map(p => p.route)]) {
      assert.match(page(path), cards, path);
    }
    for (const category of categories) {
      assert.match(page("/shop?categoryId=" + category.id), cards, category.name);
    }
    for (const limit of SHOP_BY_BUDGET_LIMITS) {
      const html = page(getShopByBudgetUrl(limit));
      assert.match(html, allProducts.some(p => p.price <= limit) ? cards : /Browse up to/, String(limit));
    }
    const directory = page("/shop");
    for (const category of categories) {
      assert.ok(directory.includes("</span><small>" + counts.get(category.id) + "</small>"), category.id);
    }
    for (const label of ["MEN", "WOMEN", "KIDS", "HOME", "BEAUTY", "GROCERY", "ELECTRONICS", "FOOTWEAR", "HEALTH & WELLNESS"]) {
      const menu = page("/", label);
      assert.ok(menu.includes("mega-menu-subcategory-heading"), label);
      assert.doesNotMatch(menu, /browseGroup=more-/);
    }
    const more = page("/", "MORE");
    for (const label of ["Mobiles", "Kitchen", "Toys &amp; Games", "Bags &amp; Luggage", "Pet Supplies"]) assert.ok(more.includes(label), label);
    assert.match(more, /browseSubcategory=mobiles/);
    assert.doesNotMatch(more, /browseGroup=more-/);
    assert.match(page("/business/" + businesses[0].slug), /store-product-grid/);
    assert.match(page("/product/109"), /class="recommendation-card"/);
    assert.match(page("/virtual-try-on/109"), /vton-outfits/);
    console.log(width, "px storefront component checks passed");
  }
} finally {
  await vite.close();
}
