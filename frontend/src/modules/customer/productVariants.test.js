import assert from "node:assert/strict";
import test from "node:test";
import {
  initialProductColor,
  productColors,
  productImageViews,
  productVariantKey,
  selectedProductVariant,
} from "./productVariants.js";

test("uses only catalogue colour variants and selects a single catalogue colour", () => {
  const product = {
    id: "shirt-1",
    colorVariants: [
      { id: "blue-id", color: "Blue", stock: 3, image: "/blue-front.jpg" },
      { id: "red-id", color: "Red", stock: 0 },
    ],
  };
  assert.deepEqual(productColors(product).map(({ value, unavailable }) => [value, unavailable]), [
    ["Blue", false],
    ["Red", true],
  ]);
  assert.equal(initialProductColor({ ...product, colorVariants: [product.colorVariants[0]] }), "Blue");
  assert.equal(initialProductColor(product), "");
});

test("supports API variants with named colour and size attributes", () => {
  const product = {
    id: "database-product",
    variants: [
      { id: "variant-blue-m", name: "Size: M, Colour: Blue", stock: 2 },
      { id: "variant-blue-l", name: "Size: L, Colour: Blue", stock: 0 },
    ],
  };
  assert.deepEqual(productColors(product).map(({ value }) => value), ["Blue"]);
  assert.deepEqual(selectedProductVariant(product, "M", "Blue"), { variantId: "variant-blue-m", stock: 2 });
  assert.equal(selectedProductVariant(product, "L", "Blue").stock, 0);
});

test("uses the selected colour image before product gallery images and deduplicates URLs", () => {
  const images = productImageViews({
    id: "shirt-1",
    name: "Cotton Shirt",
    image: "/blue-front.jpg",
    images: [{ url: "/blue-back.jpg", altText: "Blue back view" }, { url: "/blue-front.jpg" }],
    additionalImages: ["/blue-detail.jpg"],
  }, { value: "Blue", image: "/blue-front.jpg", images: ["/blue-detail.jpg"] });
  assert.deepEqual(images.map(({ src }) => src), [
    "/blue-front.jpg",
    "/blue-detail.jpg",
    "/blue-back.jpg",
  ]);
});

test("cart keys distinguish product, size, colour, and real variant IDs", () => {
  const base = { id: "shirt-1", selectedOption: "M", selectedColor: "Blue", variantId: "v1" };
  assert.notEqual(productVariantKey(base), productVariantKey({ ...base, selectedOption: "L" }));
  assert.notEqual(productVariantKey(base), productVariantKey({ ...base, selectedColor: "Red" }));
  assert.notEqual(productVariantKey(base), productVariantKey({ ...base, variantId: "v2" }));
});
