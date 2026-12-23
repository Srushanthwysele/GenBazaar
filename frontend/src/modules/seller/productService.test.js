import test from "node:test";
import assert from "node:assert/strict";
import {
  getSellerParentCategoryId,
  getSellerProductCategoryId,
  isSellerFashionCategory,
  mapSellerProduct,
  mapSellerProductCategories,
} from "./productService.js";

test("maps persisted stock, status, images, and optional seller details", () => {
  const product = mapSellerProduct({
    id: "product-id",
    sellerId: "seller-id",
    name: "Synthetic shirt",
    price: 399,
    status: "pending",
    images: [{ id: "image-id", url: "/media/products/seller-id/image.jpg" }],
    inventory: { quantity: 8, reserved: 3, availableQuantity: 5 },
    brand: "Synthetic brand",
    productCode: "SKU-1",
  });

  assert.equal(product.sellingPrice, 399);
  assert.equal(product.quantity, 8);
  assert.equal(product.availableQuantity, 5);
  assert.equal(product.status, "pending");
  assert.equal(product.productCode, "SKU-1");
  assert.match(product.photos[0].src, /http:\/\/localhost:3000\/api\/v1\/media/);
});

test("groups backend categories and their children for seller forms", () => {
  const categories = mapSellerProductCategories([
    { id: "parent", name: "Clothing", parentId: null },
    { id: "child", name: "Shirts", parentId: "parent" },
  ]);

  assert.equal(categories.length, 1);
  assert.equal(categories[0].subcategories[0], "Shirts");
  assert.equal(categories[0].childCategories[0].id, "child");

  assert.equal(getSellerProductCategoryId(categories[0], "Shirts"), "child");
  assert.equal(getSellerProductCategoryId(categories[0], ""), "parent");
  assert.equal(getSellerParentCategoryId(categories[0], "Shirts"), "parent");
  assert.equal(getSellerParentCategoryId(categories[0], ""), null);
  assert.equal(isSellerFashionCategory({ slug: "fashion-women" }), true);
  assert.equal(isSellerFashionCategory({ slug: "kids-baby" }), true);
  assert.equal(isSellerFashionCategory({ slug: "electronics" }), false);
  assert.deepEqual(mapSellerProductCategories([]), []);
});
