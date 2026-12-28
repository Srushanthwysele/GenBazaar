import test from "node:test";
import assert from "node:assert/strict";
import { discovery, mobileQuery } from "./mobileDiscovery.js";
import { fashionFilters } from "./fashionFilters.js";
import { parsePriceSearchQuery } from "./smartSearch.js";

const products = [
  { name: "Formal Shirt", occasion: "Formal", brand: "A", fit: "Slim", fabric: "Cotton" },
  { name: "Formal Shirt", occasion: "Formal", brand: "A", fit: "Regular", fabric: "Linen" },
  { name: "Formal Shirt", occasion: "Formal", seller: "Local", fit: "Slim" },
  { name: "Casual Shirt", occasion: "Casual", seller: "Other" },
  { name: "Polo T-shirt", neck: "Polo", price: 900 },
  { name: "Printed T-shirt", print: "Printed", image: null },
].map((product, id) => ({id, categoryId:"fashion-men", image:id + ".jpg", price:450, ...product}));

function load(params = new URLSearchParams("q=shirts")) {
  const query = params.get("q");
  const model = fashionFilters(products, params, parsePriceSearchQuery(query), false);
  const { cards } = discovery(model, products);
  return { cards, model, labels:cards.map(item => item.label), query:mobileQuery(params,query) };
}

function click(view, label) {
  const card = view.cards.find(item => item.label === label);
  return load(card.params || view.model.parameters({...view.model.selected, [card.key]:[card.value]}));
}

test("the URL restores a single category, store or refinement row", () => {
  const shirts = load();
  assert.deepEqual(shirts.labels, ["Formal", "Casual", "Polo", "Cotton", "Linen"]);
  const formal = click(shirts, "Formal");
  assert.equal(formal.query, "Formal shirts");
  assert.deepEqual(formal.labels, ["A", "Local"]);
  const brand = click(formal, "A");
  assert.equal(brand.query, "A Formal shirts");
  assert.deepEqual(brand.labels, ["Cotton", "Linen", "Slim Fit", "Regular Fit"]);
  const slim = click(brand, "Slim Fit");
  assert.deepEqual(slim.model.results, [products[0]]);
  assert.deepEqual(load(new URLSearchParams(formal.model.parameters())).labels, formal.labels);
  assert.deepEqual(click(formal, "Local").labels, ["Slim Fit"]);
});

test("sibling cards have matching photographs and respect budget constraints", () => {
  const shirts = load();
  assert.deepEqual(click(shirts, "Polo").model.results, [products[4]]);
  assert.equal(shirts.labels.includes("Printed"), false);
  assert.equal(load(new URLSearchParams("q=shirts&maxPrice=500")).labels.includes("Polo"), false);
});

test("catalogue attributes drive non-fashion filters, image navigation and URL queries", () => {
  const catalogue = [
    { id: "audio-a", name: "Wireless Headphones", productType: "Wireless Headphones", category: "Electronics",
      categoryId: "electronics", brand: "SoundCo", price: 90, image: "headphones.jpg",
      specifications: { Connectivity: "Bluetooth", "Water Resistance": "IPX4" } },
    { id: "audio-b", name: "Bluetooth Speaker", productType: "Bluetooth Speaker", category: "Electronics",
      categoryId: "electronics", brand: "SoundCo", price: 60, image: "speaker.jpg",
      specifications: { Connectivity: "Bluetooth", "Water Resistance": "IPX5" } },
    { id: "saree-a", name: "Kanchipuram Silk Saree", productType: "Sarees", category: "Fashion - Women",
      categoryId: "fashion-women", brand: "Handloom Co", price: 250, image: "saree.jpg",
      specifications: { Fabric: "Silk", Weave: "Kanchipuram" } },
  ];
  const params = new URLSearchParams();
  const model = fashionFilters(catalogue, params, { productQuery: "" }, true, true);
  const { cards } = discovery(model, catalogue, true);
  assert.deepEqual(cards.map(({label}) => label), ["Electronics", "Sarees"]);
  assert.equal(cards[0].photo, "headphones.jpg");
  assert.ok(model.groups.some(group => group.key === "connectivity"));
  assert.ok(model.groups.some(group => group.key === "weave"));

  const selected = model.parameters({ ...model.selected, connectivity: ["Bluetooth"] });
  const refined = fashionFilters(catalogue, selected, { productQuery: "" }, true, true);
  assert.deepEqual(refined.results, catalogue.slice(0, 2));
  assert.equal(mobileQuery(selected, "electronics"), "electronics Bluetooth");
  assert.ok(discovery(refined, catalogue, true).cards.some(card =>
    card.label === "IPX4" && card.photo === "headphones.jpg"));
});
