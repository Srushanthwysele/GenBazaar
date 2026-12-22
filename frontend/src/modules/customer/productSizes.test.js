import test from "node:test";
import assert from "node:assert/strict";
import { changeVariant, itemStock, productSizes, validSize } from "./productSizes.js";
import { createFashionMetadata } from "./fashionCatalogueMetadata.js";

const shirt = {
  id: 1, name: "Shirt", stock: 6,
  options: { label: "Size", values: ["S", "M", "L"], defaultValue: "M" },
  variants: [{ name: "Size", value: "S", stock: 0 }, { name: "Size", value: "M", stock: 2 }],
};

test("a default is not a selection and unavailable sizes cannot be purchased", () => {
  const sizes = productSizes(shirt);
  for (const choice of [undefined, "", "S", "XL"]) assert.equal(validSize(sizes, choice), false);
  assert.equal(validSize(sizes, "M"), true);
  assert.equal(itemStock({ ...shirt, selectedOption: "M" }), 2);
  assert.equal(itemStock({ ...shirt, selectedOption: "L" }), 6);
});

test("cart changes merge identical variants without exceeding size stock", () => {
  const m = { ...shirt, selectedOption: "M", quantity: 1 };
  const l = { ...shirt, selectedOption: "L", quantity: 2 };
  const rows = [m, l];
  assert.equal(changeVariant(rows, l, "S"), rows);
  assert.deepEqual(changeVariant(rows, l, "M"), [{ ...m, quantity: 2, selected: true }]);
});

test("sarees, ordinary products and colour-only options are exempt", () => {
  assert.equal(productSizes({ ...shirt, name: "Unstitched saree" }), null);
  assert.equal(productSizes({ name: "Lamp", options: { label: "Colour", values: ["Blue"] } }), null);
  assert.equal(validSize(productSizes({name: "Pen"}), ""), true);
});

test("numeric, kids, seller and variant-only sizes use catalogue values", () => {
  const shoes = productSizes({ categoryId: "footwear", sizes: [6, 7], stockBySize: { 6: 0 } });
  assert.deepEqual(shoes.values, ["6","7"]);
  assert.equal(validSize(shoes, "6"), false);
  const kids = productSizes({name: "Kids Jeans", ...createFashionMetadata("kids-baby", "Kids Jeans")});
  assert.deepEqual(kids.values, ["2-3Y", "4-5Y", "6-7Y", "8Y"]);
  assert.equal(kids.label, "Age group");
  assert.deepEqual(productSizes({fashionAttributes: {fashionSizes: "XS, S, M"}}).values, ["XS","S","M"]);
  const jeans = productSizes({name: "Jeans", variants: [{name: "Waist size",value:32,inStock:false}]});
  assert.equal(jeans.label, "Waist size");
  assert.equal(validSize(jeans, "32"), false);
});
