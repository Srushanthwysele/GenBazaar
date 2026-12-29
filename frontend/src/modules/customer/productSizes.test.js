import test from "node:test";
import assert from "node:assert/strict";
import { changeVariant, getNextCartQuantity, itemStock, productColors, productSizes, validColor, validSize } from "./productSizes.js";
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

test("checkout quantity changes increment once and never fall below one", () => {
  const product = { ...shirt, selectedOption: "M", quantity: 1 };
  assert.equal(getNextCartQuantity(product, 1), 2);
  assert.equal(getNextCartQuantity({ ...product, quantity: 2 }, 1), 2);
  assert.equal(getNextCartQuantity({ name: "Lamp", stock: 10, quantity: 5 }, -1), 4);
  assert.equal(getNextCartQuantity({ name: "Lamp", stock: 10, quantity: 10 }, 1), 10);
  assert.equal(getNextCartQuantity({ name: "Lamp", stock: 20, quantity: 9 }, 1), 10);
  assert.equal(getNextCartQuantity(product, -1), 1);
});

test("cart changes merge identical variants without exceeding size stock", () => {
  const m = { ...shirt, selectedOption: "M", quantity: 1 };
  const l = { ...shirt, selectedOption: "L", quantity: 2 };
  const rows = [m, l];
  assert.equal(changeVariant(rows, l, "S"), rows);
  assert.deepEqual(changeVariant(rows, l, "M"), [{
    ...m, selectedColor: "", variantId: null, selectedVariantStock: 2, quantity: 2, selected: true,
  }]);
});

test("cart variant changes recalculate price and restore the base price when needed", () => {
  const product = {
    id: "priced-shirt",
    price: 20,
    options: { label: "Size", values: ["M", "L"] },
    variants: [
      { id: "shirt-m", name: "Size", value: "M", price: 25, stock: 3 },
      { id: "shirt-l", name: "Size", value: "L", price: 30, stock: 2 },
    ],
  };
  const initial = { ...product, basePrice: 20, selectedOption: "M", variantId: "shirt-m", price: 25, quantity: 1 };
  const changed = changeVariant([initial], initial, "L")[0];
  assert.equal(changed.variantId, "shirt-l");
  assert.equal(changed.price, 30);
  const restored = changeVariant([changed], changed, "M")[0];
  assert.equal(restored.variantId, "shirt-m");
  assert.equal(restored.price, 25);
});

test("colour variants enforce availability and contribute to cart stock", () => {
  const product = {
    id: "shirt-colours",
    stock: 8,
    colorVariants: [
      { id: "blue", color: "Blue", stock: 3 },
      { id: "red", color: "Red", stock: 0 },
    ],
  };
  const colors = productColors(product);
  assert.equal(validColor(colors, ""), false);
  assert.equal(validColor(colors, "Red"), false);
  assert.equal(itemStock({ ...product, selectedColor: "Blue" }), 3);
  assert.equal(itemStock({ ...product, selectedColor: "Red" }), 0);
});

test("size availability follows the selected colour and changing colour resets unavailable sizes", () => {
  const product = {
    id: "shirt-combinations",
    options: { label: "Size", values: ["S", "M"] },
    variants: [
      { id: "blue-s", name: "Size: S, Colour: Blue", stock: 2 },
      { id: "blue-m", name: "Size: M, Colour: Blue", stock: 0 },
      { id: "red-s", name: "Size: S, Colour: Red", stock: 4 },
    ],
  };
  assert.equal(productSizes({ ...product, selectedColor: "Blue" }).stock.M, 0);
  assert.equal(productSizes({ ...product, selectedColor: "Red" }).stock.S, 4);
  const selectedBlueM = { ...product, selectedOption: "M", selectedColor: "Blue", variantId: "blue-m", quantity: 1 };
  const changedColor = changeVariant([selectedBlueM], selectedBlueM, "M", "Red");
  assert.equal(changedColor[0].selectedOption, "");
  const changedSize = changeVariant(changedColor, changedColor[0], "S", "Red");
  assert.equal(changedSize[0].variantId, "red-s");
  assert.equal(changedSize[0].quantity, 1);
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
