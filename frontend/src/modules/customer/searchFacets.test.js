import assert from "node:assert/strict";
import test from "node:test";
import { getActiveSearchFacetChips, getSearchFacetOptions, matchesSearchFacets } from "./searchFacets.js";

const products = [
  {
    id: "local-shirt",
    category: "Fashion - Men",
    categoryId: "fashion-men",
    subcategory: "Shirts",
    brand: "Daily Basics",
    price: 600,
    originalPrice: 1000,
    rating: 4.5,
    stock: 5,
    inStock: true,
    seller: "Local Store",
    deliveryOptions: { localDelivery: true },
    specifications: { color: "Olive", size: "M" },
  },
  {
    id: "out-shirt",
    category: "Fashion - Men",
    categoryId: "fashion-men",
    subcategory: "Shirts",
    brand: "Everyday",
    price: 400,
    originalPrice: 500,
    rating: 3.5,
    stock: 0,
    inStock: false,
    specifications: { color: "Blue", size: "L" },
  },
];

test("search facet options are catalogue-backed and include available variant attributes", () => {
  const options = getSearchFacetOptions(products);
  assert.deepEqual(options.categories, [{ value: "fashion-men", label: "Fashion - Men" }]);
  assert.deepEqual(options.subcategories, ["Shirts"]);
  assert.deepEqual(options.brands, ["Daily Basics", "Everyday"]);
  assert.deepEqual(options.sizes, ["L", "M"]);
  assert.deepEqual(options.colors, ["Blue", "Olive"]);
  assert.equal(options.hasLocalSellers, true);
  assert.equal(options.minimumPrice, 400);
  assert.equal(options.maximumPrice, 600);
});

test("search facets combine category, price, brand, rating, discount and stock constraints", () => {
  const params = new URLSearchParams("sf.category=fashion-men&sf.subcategory=Shirts&sf.brand=Daily+Basics&sf.minPrice=500&sf.maxPrice=700&sf.rating=4&sf.discount=30&sf.availability=in-stock&sf.localSeller=1&sf.size=M&sf.color=Olive");
  assert.equal(matchesSearchFacets(products[0], params), true);
  assert.equal(matchesSearchFacets(products[1], params), false);
  assert.equal(getActiveSearchFacetChips(params, getSearchFacetOptions(products)).length, 11);
});

test("out-of-stock search facet can select unavailable products", () => {
  const params = new URLSearchParams("sf.availability=out-of-stock");
  assert.equal(matchesSearchFacets(products[0], params), false);
  assert.equal(matchesSearchFacets(products[1], params), true);
});

test("repeated facet values use OR within a facet and AND across facets", () => {
  const params = new URLSearchParams("sf.brand=Daily+Basics&sf.brand=Everyday&sf.size=M&sf.size=L");
  assert.equal(matchesSearchFacets(products[0], params), true);
  assert.equal(matchesSearchFacets(products[1], params), true);
  params.append("sf.color", "Blue");
  assert.equal(matchesSearchFacets(products[0], params), false);
  assert.equal(getActiveSearchFacetChips(params, getSearchFacetOptions(products)).length, 5);
});
