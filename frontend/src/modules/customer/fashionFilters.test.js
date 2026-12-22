import test from "node:test";
import assert from "node:assert/strict";
import { fashionFilters, fashionRow } from "./fashionFilters.js";
import { parsePriceSearchQuery } from "./smartSearch.js";

const items = [
  { name: "Cotton shirt", categoryId: "fashion-men", price: 499, fabric: "Cotton", color: "Black", collar: "Spread", sizes: ["S","M"], inStock: true },
  { name: "Formal Shirt", categoryId: "fashion-men", price: 500, fabric: "Cotton", color: "Blue", sizes: ["S"], stock: 0 },
  { name: "T-Shirt", categoryId: "fashion-men", price: 399, fabric: "Cotton", neck: "Crew" },
  { name: "Slim Fit Jeans", categoryId: "fashion-men", price: 899, colour: "Black", specifications: { "Waist rise": "Mid" } },
  { name: "Saree", categoryId: "fashion-women", price: 1250, fabric: "Silk", sizes: ["S"], collar: "Spread", border: "Zari" },
  { name: "Baby Romper", categoryId: "kids-baby", price: 450, ageGroup: "6 months" },
  { name: "Baby Toy", categoryId: "kids-baby", price: 80 },
  { name: "Sports shoes", categoryId: "footwear", price: 790, sizes: ["9"], closureType: "Lace" },
];
function search(q, parameters = new URLSearchParams({ q })) {
  return fashionFilters(items, parameters, parsePriceSearchQuery(q), false);
}
test("typed price constraints, department and metadata narrow the right category", () => {
  assert.deepEqual(search("cotton shirts under 500").results, [items[0]]);
  assert.deepEqual(search("black jeans for men").results, [items[3]]);
  assert.deepEqual(search("silk sarees under 1500").results, [items[4]]);
  assert.deepEqual(search("kids' wear").results, [items[5]]);
  assert.deepEqual(search("T-shirts").results, [items[2]]);
  assert.equal(search("pressure cooker"), null);
});
test("facets use OR within a group and AND between groups with disjunctive counts", () => {
  const base = search("shirts");
  const p = base.parameters({ ...base.selected, colour: ["Blue","Black"], size: ["M"] });
  const filtered = search("shirts",new URLSearchParams(p.toString()));
  assert.deepEqual(filtered.results,[items[0]]);
  assert.deepEqual(filtered.groups.find(g => g.key === "size").options, [{value:"S",count:2},{value:"M",count:1}]);
  assert.equal(filtered.groups.find(g => g.key === "colour").options.find(v => v.value === "Blue").count,0);
  assert.equal(search("shirts",base.parameters({ ...base.selected, stock:["Out of stock"] })).results[0],items[1]);
});
test("price chip removal overrides search inference and survives a new URL", () => {
  const q = "cotton shirts under 100";
  const model = search(q);
  assert.equal(model.results.length,0);
  assert.equal(search(q, model.parameters(model.selected,{})).results.length,2);
});
test("unsupported attributes are absent and shoe and garment sizes stay separate", () => {
  const keys = search("sarees").groups.map(g => g.key);
  assert.ok(keys.includes("border"));
  for (const key of ["size","collar","stock","rating","discount","delivery"]) assert.ok(!keys.includes(key));
  const shoe = fashionRow(items[7]).attrs;
  assert.deepEqual(shoe.shoe,["9"]);
  assert.deepEqual(shoe.closure,["Lace"]);
  assert.equal(shoe.size,undefined);
});

test("shirt filters use offered sizes, explicit product details and supported delivery methods", () => {
  const shirt = {
    ...items[0],
    fashionSizeChart: { headers: ["Size", "Chest (in)"], rows: [["S",38],["M",40],["XL",44]] },
    specifications: { "Pocket type": "Flap", "Country of origin": "India", "Shirt style": "Oxford" },
    specialFeatures: ["Soft touch", "Easy iron"],
    deliveryOptions: { pickup: true, shipping: false },
    deliveryDays: 1,
  };
  const { attrs } = fashionRow(shirt);
  assert.deepEqual(attrs.chest, ["38","40"]);
  assert.deepEqual(attrs.delivery, ["Store pickup","Delivery in 1 day"]);
  assert.deepEqual(attrs.features, ["Soft touch","Easy iron"]);
  const params = new URLSearchParams("f.pocket=Flap&f.style=Oxford&f.origin=India&f.chest=40");
  const result = fashionFilters([...items,shirt], params, parsePriceSearchQuery("shirts"), false);
  assert.deepEqual(result.results,[shirt]);
  assert.equal(fashionRow(items[4]).attrs.pocket, undefined);
});

test("brand and fit refinements round-trip independently of typed search", () => {
  const catalogue = ["A", "A", "B", "C"].map((brand, i) => ({
    ...items[0], brand, occasion: i === 3 ? "Casual" : "Formal", fit: i === 0 ? "Slim" : "Regular",
  }));
  const intent = parsePriceSearchQuery("shirts");
  const load = params => fashionFilters(catalogue, new URLSearchParams(params), intent, false);
  const shirts = load("q=shirts");
  const formal = load(shirts.parameters({...shirts.selected, occasion:["Formal"]}));
  const brand = load(formal.parameters({...formal.selected, brand:["A"]}));
  const slim = load(brand.parameters({...brand.selected, fit:["Slim"]}));
  assert.deepEqual([shirts,formal,brand,slim].map(m => m.results.length),[4,3,2,1]);
  assert.deepEqual(load(brand.parameters()).results, catalogue.slice(0,2));
  assert.deepEqual(slim.results, [catalogue[0]]);
});

test("sizes, fit, types and price phrases become individual filters", () => {
  assert.deepEqual(search("shirts size S").results, items.slice(0,2));
  assert.deepEqual(search("slim fit jeans").results, [items[3]]);
  assert.deepEqual(search("shoes size 9").results, [items[7]]);
  assert.deepEqual(search("silk sarees under 1,500").results, [items[4]]);
  assert.deepEqual(search("cotton shirts for men").results, items.slice(0,2));
});
