import assert from "node:assert/strict";
import test from "node:test";
import { isVirtualTryOnEligible } from "./virtualTryOnEligibility.js";

test("supports wearable garments in men's and women's fashion categories", () => {
  for (const product of [
    { categoryId: "fashion-men", name: "Men's Cotton Shirt", image: "/shirt.webp" },
    { categoryId: "fashion-men", name: "Printed T-Shirt", image: "/tee.webp" },
    { categoryId: "fashion-men", name: "Formal Trousers", image: "/trousers.webp" },
    { categoryId: "fashion-women", name: "Silk Saree", image: "/saree.webp" },
    { categoryId: "fashion-women", name: "Embroidered Salwar Suit", image: "/suit.webp" },
    { categoryId: "fashion-women", name: "Maxi Dress", image: "/dress.webp" },
    { categoryId: "fashion-women", name: "Women's Ethnic Kurti", image: "/kurti.webp" },
    { categoryId: "sports-fitness", name: "Sports T-Shirt", image: "/sports-tee.webp" },
  ]) {
    assert.equal(isVirtualTryOnEligible(product), true, product.name);
  }
});

test("does not offer try-on for unrelated products or unsupported garments", () => {
  for (const product of [
    { categoryId: "fashion-women", name: "Pearl Necklace", image: "/necklace.webp" },
    { categoryId: "fashion-men", name: "Leather Wallet", image: "/wallet.webp" },
    { categoryId: "fashion-women", name: "Lingerie Set", image: "/lingerie.webp" },
    { categoryId: "footwear", name: "Leather Derby Shoes", image: "/shoes.webp" },
    { categoryId: "fashion-men", name: "Cotton Shirt", image: null },
    { categoryId: "fashion-women", name: "Cotton Kurti", image: "/kurti.webp", isHealthcareDemo: true },
    { categoryId: "kids-baby", name: "Kids Cotton Shirt", image: "/kids-shirt.webp" },
    { categoryId: "sports-fitness", name: "Kids Sports T-Shirt", image: "/kids-sports-tee.webp" },
    { categoryId: "fashion-women", name: "Girls' Party Frock", image: "/girls-frock.webp" },
  ]) {
    assert.equal(isVirtualTryOnEligible(product), false, product.name);
  }
});
