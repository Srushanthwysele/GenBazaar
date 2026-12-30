import assert from "node:assert/strict";
import test from "node:test";
import { DEMO_PRODUCT_CATALOG } from "./demoProductCatalog.js";
import { HEALTHCARE_DEMO_PRODUCTS, HEALTHCARE_CATEGORY_ID, HEALTHCARE_CATEGORY_NAME } from "./healthcareCatalog.js";
import {
  matchesSearchQuery,
  parsePriceSearchQuery,
  getRelatedSearchCategories,
  searchPartnerStores,
  searchCatalogue,
  searchCatalogueBrands,
  searchCatalogueCollections,
  searchPriceSuggestions,
  searchProducts,
} from "./smartSearch.js";

test("parses price-only, upper-bound, combined, range, and affordability searches", () => {
  assert.deepEqual(
    (({ productQuery, minPrice, maxPrice, maxPriceExclusive }) => ({
      productQuery, minPrice, maxPrice, maxPriceExclusive,
    }))(parsePriceSearchQuery("99")),
    { productQuery: "", minPrice: null, maxPrice: 99, maxPriceExclusive: false },
  );
  assert.deepEqual(
    (({ productQuery, minPrice, maxPrice, maxPriceExclusive }) => ({
      productQuery, minPrice, maxPrice, maxPriceExclusive,
    }))(parsePriceSearchQuery("Products under ₹1,000")),
    { productQuery: "", minPrice: null, maxPrice: 1000, maxPriceExclusive: true },
  );
  assert.equal(parsePriceSearchQuery("Shirts under 500").productQuery, "shirts");
  assert.equal(parsePriceSearchQuery("Sarees below 1500").productQuery, "sarees");
  assert.equal(parsePriceSearchQuery("Groceries under 300").productQuery, "groceries");
  assert.equal(parsePriceSearchQuery("Cotton shirts below").productQuery, "cotton shirts");
  assert.equal(parsePriceSearchQuery("Cotton shirts below").hasIncompletePriceConstraint, true);
  assert.equal(parsePriceSearchQuery("Women's kurtis between 500 and").productQuery, "women s kurtis");
  assert.equal(parsePriceSearchQuery("Women's kurtis between 500 and").minPrice, 500);
  assert.equal(parsePriceSearchQuery("Shoes under ₹").hasIncompletePriceConstraint, true);
  assert.equal(parsePriceSearchQuery("Above 500").minPriceExclusive, true);
  assert.equal(parsePriceSearchQuery("From 500").minPriceExclusive, false);
  assert.deepEqual(
    (({ productQuery, minPrice, maxPrice }) => ({ productQuery, minPrice, maxPrice }))(
      parsePriceSearchQuery("500 to 1000"),
    ),
    { productQuery: "", minPrice: 500, maxPrice: 1000 },
  );
  assert.equal(parsePriceSearchQuery("Above 500").minPrice, 500);
  assert.equal(parsePriceSearchQuery("Up to ₹1,000").maxPriceExclusive, false);
  assert.equal(parsePriceSearchQuery("Groceries under 300", {
    categories: [{ name: "Grocery & Essentials", id: "grocery-essentials" }],
  }).categoryQuery, "Grocery & Essentials");
  assert.equal(parsePriceSearchQuery("Sarees below 1500", {
    products: [{ id: "saree-1", name: "Silk Saree", category: "Fashion - Women", price: 1200 }],
  }).categoryQuery, "Fashion - Women");
  assert.deepEqual(
    (({ productQuery, minPrice, maxPrice }) => ({ productQuery, minPrice, maxPrice }))(
      parsePriceSearchQuery("Between 1,000 and 500"),
    ),
    { productQuery: "", minPrice: 500, maxPrice: 1000 },
  );
  assert.equal(parsePriceSearchQuery("Affordable fashion").productQuery, "fashion");
  assert.equal(parsePriceSearchQuery("Affordable fashion").sortByPrice, true);
  assert.equal(parsePriceSearchQuery("Cheapest products").productQuery, "");
  assert.equal(parsePriceSearchQuery("Cheapest products").sortByPrice, true);
});

test("price recommendations use selling prices, match product terms, and exclude unavailable items", () => {
  const products = [
    { id: "shirt-99", name: "Cotton shirt", category: "Fashion - Men", price: 99 },
    { id: "shirt-99-copy", name: "Cotton shirt", category: "Fashion - Men", seller: "Another seller", price: 99 },
    { id: "shirt-300", name: "Linen shirt", category: "Fashion - Men", price: 300 },
    { id: "shirt-500", name: "Formal shirt", category: "Fashion - Men", price: 500 },
    { id: "saree-1200", name: "Silk saree", category: "Fashion - Women", price: 1200 },
    { id: "grocery-250", name: "Grocery spice pack", category: "Grocery & Essentials", price: 250 },
    { id: "kitchen-249", name: "Kitchen Strainer", category: "Kitchen", seller: "Annapurna Steel House", price: 249 },
    { id: "tea-250", name: "Organic Green Tea", category: "Grocery & Essentials", productType: "Beverages", seller: "Ramu Kirana", price: 250 },
    { id: "out-of-stock", name: "Budget shirt", category: "Fashion - Men", price: 50, stock: 0 },
    { id: "unavailable", name: "Unavailable shirt", category: "Fashion - Men", price: 75, available: false },
    { id: "out-of-stock-flag", name: "Unavailable cotton shirt", category: "Fashion - Men", price: 80, inStock: false },
  ];

  assert.deepEqual(searchProducts("99", { products }).map((product) => product.id), ["shirt-99"]);
  assert.deepEqual(searchProducts("Shirts under 500", { products }).map((product) => product.id), ["shirt-99", "shirt-300"]);
  assert.deepEqual(searchProducts("Sarees below 1500", { products }).map((product) => product.id), ["saree-1200"]);
  assert.deepEqual(searchProducts("Groceries under 300", { products }).map((product) => product.id), ["grocery-250", "tea-250"]);
  assert.deepEqual(searchProducts("Between 200 and 300", { products }).map((product) => product.id), ["kitchen-249", "grocery-250", "tea-250", "shirt-300"]);
  assert.deepEqual(searchProducts("Affordable fashion", { products }).map((product) => product.id), ["shirt-99", "shirt-300", "shirt-500", "saree-1200"]);
  assert.deepEqual(searchProducts("Shirts under 50", { products }), []);
  assert.equal(matchesSearchQuery("Shirts under 500", products.find((product) => product.id === "tea-250")), false);
  assert.equal(matchesSearchQuery(parsePriceSearchQuery("Shirts under 500"), products[0]), true);
  assert.equal(matchesSearchQuery("Sarees below 1500", products[4]), true);
  assert.equal(matchesSearchQuery("Sarees below 1500", products[1]), false);
  assert.equal(matchesSearchQuery("Above 500", products.find((product) => product.id === "shirt-500")), false);
});

test("incomplete budgets derive valid thresholds from every available catalogue category", () => {
  const catalogueProducts = Object.entries(DEMO_PRODUCT_CATALOG).map(([categoryId, catalogue], index) => {
    const name = catalogue.products[0];
    return {
      id: `catalogue-${categoryId}`,
      name,
      productType: name,
      category: catalogue.category,
      categoryId,
      price: 99 + index * 75,
      stock: 5,
    };
  });
  const healthProducts = HEALTHCARE_DEMO_PRODUCTS.map((product, index) => ({
    ...product,
    id: `health-${index}`,
    category: HEALTHCARE_CATEGORY_NAME,
    categoryId: HEALTHCARE_CATEGORY_ID,
    productType: product.name,
    stock: product.stock,
  }));
  const products = [...catalogueProducts, ...healthProducts];

  for (const product of products) {
    const suggestions = searchPriceSuggestions(`${product.category} under`, { products });
    assert.ok(suggestions.length > 0, `expected a generated budget for ${product.category}`);
    for (const suggestion of suggestions) {
      assert.ok(searchProducts(suggestion.query, { products, limit: 50 }).length > 0, suggestion.query);
    }
  }

  const thresholds = searchPriceSuggestions("Electronics under", { products });
  assert.ok(thresholds.length <= 5);
  assert.ok(thresholds.every((suggestion) => /up to ₹/.test(suggestion.label)));
  assert.ok(thresholds.some((suggestion) => suggestion.parentCategory === "Electronics"));
  assert.ok(searchPriceSuggestions("Kitchen & Dining under", { products }).length > 0);
  assert.deepEqual(searchPriceSuggestions("Sarees under", { products }), []);

  const futureProduct = {
    id: "future-product",
    name: "Model Paint Set",
    productType: "Model Paint Set",
    category: "Hobby Supplies",
    categoryId: "future-hobby-supplies",
    price: 349,
    stock: 2,
  };
  const futureSuggestions = searchPriceSuggestions("Model paint under", { products: [futureProduct] });
  assert.equal(futureSuggestions.length, 1);
  assert.equal(searchProducts(futureSuggestions[0].query, { products: [futureProduct] })[0].id, futureProduct.id);
  assert.ok(searchCatalogue("model paint", { products: [futureProduct] }).some((suggestion) => suggestion.label === "Model Paint Set"));
});

test("short autocomplete prefixes prioritize clean category labels and accurate parent categories", () => {
  const products = [
    { id: "shirt", name: "Men's Oxford Shirt", productType: "Men's Oxford Shirt", category: "Fashion - Men", categoryId: "fashion-men", stock: 5 },
    { id: "shoe", name: "Men's Sports Shoes", productType: "Men's Sports Shoes", category: "Footwear", categoryId: "footwear", stock: 5 },
    { id: "shorts", name: "Women's Shorts", productType: "Women's Shorts", category: "Fashion - Women", categoryId: "fashion-women", stock: 5 },
    { id: "saree", name: "Silk Saree", productType: "Saree", category: "Fashion - Women", categoryId: "fashion-women", stock: 5 },
    { id: "sandals", name: "Women's Sandals", productType: "Women's Sandals", category: "Footwear", categoryId: "footwear", stock: 5 },
    { id: "mobile", name: "Mobile Phone", productType: "Smartphone", category: "Mobiles", categoryId: "mobiles", stock: 5 },
    { id: "mobile-case", name: "Mobile Phone Case", productType: "Phone Case", category: "Mobiles", categoryId: "mobiles", stock: 5 },
    { id: "kids", name: "Kids Winter Jacket", productType: "Kids Jacket", category: "Kids & Baby", categoryId: "kids-baby", stock: 5 },
    { id: "kitchen", name: "Kitchen Strainer", productType: "Kitchen Strainer", category: "Kitchen", categoryId: "kitchen", stock: 5 },
    { id: "unrelated-description", name: "Anarkali Kurti", productType: "Anarkali Kurti", description: "Modern festive outfit", category: "Fashion - Women", categoryId: "fashion-women", stock: 5 },
    { id: "shampoo", name: "Herbal Shampoo", productType: "Shampoo", category: "Beauty & Personal Care", categoryId: "beauty-personal-care", stock: 5 },
  ];
  const suggest = (query) => searchCatalogue(query, { products });
  const shirts = suggest("sh");
  const sandals = suggest("sa");
  const mobiles = suggest("mo");
  const kitchenAndKids = suggest("ki");

  assert.ok(shirts.some((item) => item.label === "Shirts" && item.parentCategory === "Men's Fashion"));
  assert.ok(shirts.some((item) => item.label === "Shoes" && item.parentCategory === "Men's Fashion"));
  assert.ok(shirts.some((item) => item.label === "Shorts" && item.parentCategory === "Women's Fashion"));
  assert.ok(sandals.some((item) => item.label === "Sarees" && item.parentCategory === "Women's Fashion"));
  assert.ok(sandals.some((item) => item.label === "Sandals" && item.parentCategory === "Women's Fashion"));
  assert.ok(mobiles.some((item) => item.label === "Mobiles" && item.parentCategory === "Electronics"));
  assert.ok(mobiles.some((item) => item.label === "Mobile Accessories" && item.parentCategory === "Mobiles"));
  assert.ok(kitchenAndKids.some((item) => item.label === "Kids Fashion"));
  assert.ok(kitchenAndKids.some((item) => item.label === "Kitchen Essentials"));
  assert.ok(!mobiles.some((item) => item.label === "Anarkali Kurti"));
  assert.equal(new Set(mobiles.map((item) => `${item.label}|${item.parentCategory}`)).size, mobiles.length);
  assert.ok(!suggest("shampoo").some((item) => ["Men's Fashion", "Women's Fashion"].includes(item.parentCategory)));
});

test("related category links retain the query budget and exclude categories with no matching items", () => {
  const products = [
    { id: "shoe-250", name: "Men's Sports Shoes", productType: "Men's Sports Shoes", category: "Footwear", categoryId: "footwear", price: 250, stock: 5 },
    { id: "shoe-400", name: "Men's Formal Shoes", productType: "Men's Formal Shoes", category: "Footwear", categoryId: "footwear", price: 400, stock: 5 },
    { id: "shirt-250", name: "Cotton Shirt", productType: "Shirt", category: "Fashion - Men", categoryId: "fashion-men", price: 250, stock: 5 },
  ];
  const related = getRelatedSearchCategories("Shoes under 300", { products });
  assert.ok(related.length > 0);
  assert.ok(related.every((item) => new URLSearchParams(item.href.split("?")[1]).get("q") === "Shoes under 300"));
  assert.ok(related.some((item) => item.parentCategory === "Men's Fashion"));
  assert.deepEqual(getRelatedSearchCategories("Shoes under 200", { products }), []);
});

test("budget matching includes supported product attributes without seller-description noise", () => {
  const products = [
    {
      id: "black-cotton-jeans",
      name: "Slim Fit Denim Pants",
      productType: "Jeans",
      category: "Fashion - Men",
      categoryId: "fashion-men",
      gender: "Men",
      price: 450,
      stock: 4,
      specifications: { color: "Black", material: "Cotton Denim" },
      variants: [{ name: "Size", value: "M" }],
    },
    {
      id: "blue-jeans",
      name: "Slim Fit Denim Pants",
      productType: "Jeans",
      category: "Fashion - Men",
      categoryId: "fashion-men",
      gender: "Men",
      price: 450,
      stock: 4,
      specifications: { color: "Blue", material: "Cotton Denim" },
      variants: [{ name: "Size", value: "M" }],
    },
    {
      id: "seller-noise",
      name: "Notebook",
      productType: "Notebook",
      category: "Books & Stationery",
      categoryId: "books-stationery",
      seller: "Black Jeans Store",
      description: "Black denim apparel",
      price: 100,
      stock: 4,
    },
  ];

  assert.deepEqual(searchProducts("Black jeans under 500", { products }).map((product) => product.id), ["black-cotton-jeans"]);
  assert.deepEqual(searchProducts("Blak jeens under 500", { products }).map((product) => product.id), ["black-cotton-jeans"]);
  assert.deepEqual(searchProducts("Men's size medium cotton jeans under 500", { products }).map((product) => product.id), ["black-cotton-jeans", "blue-jeans"]);
  assert.equal(matchesSearchQuery("Black jeans under 500", products[2]), false);
  assert.deepEqual(searchProducts("500 to 1000", { products }), []);

  const sareeAndStationery = [
    { id: "silk-saree", name: "Silk Saree", category: "Fashion - Women", categoryId: "fashion-women", price: 450, stock: 1 },
    { id: "notebook", name: "Spiral Notebook", category: "Books & Stationery", categoryId: "books-stationery", price: 99, stock: 1 },
  ];
  assert.deepEqual(searchProducts("Sarees under 500", { products: sareeAndStationery }).map((product) => product.id), ["silk-saree"]);
});

test("price search suggestions use matching catalogue products and preserve price limits", () => {
  const products = [
    { id: "mens-sports-shoes", name: "Men's running trainers", productType: "Men's Sports Shoes", category: "Footwear", categoryId: "footwear", price: 450 },
    { id: "womens-casual-shoes", name: "Women's everyday pair", productType: "Women's Casual Shoes", category: "Footwear", categoryId: "footwear", price: 499 },
    { id: "sports-shoes-at-limit", name: "Sports shoes", productType: "Sports Shoes", category: "Footwear", categoryId: "footwear", price: 500 },
    { id: "shoes-over-limit", name: "Premium shoes", productType: "Men's Sports Shoes", category: "Footwear", categoryId: "footwear", price: 750 },
    { id: "pen-set-seller-noise", name: "Pen set", productType: "Pen set", category: "Books & Stationery", categoryId: "books-stationery", seller: "Best Shoes and Footwear", description: "A stationery set for school", price: 199 },
    { id: "cotton-shirt", name: "Cotton shirt", productType: "Cotton Shirt", category: "Fashion - Men", categoryId: "fashion-men", price: 450 },
    { id: "casual-top-subcategory-noise", name: "Women's Casual Top", productType: "Women's Casual Top", category: "Fashion - Women", categoryId: "fashion-women", subcategory: "Kurtis", price: 700 },
    { id: "dry-fruits-subcategory-noise", name: "Mixed Dry Fruits", productType: "Mixed Dry Fruits", category: "Grocery & Essentials", categoryId: "grocery-essentials", subcategory: "Kurtis", price: 800 },
    { id: "cotton-kurti-at-minimum", name: "Cotton kurti", productType: "Cotton Kurti", category: "Fashion - Women", categoryId: "fashion-women", price: 500 },
    { id: "cotton-kurti-at-maximum", name: "Printed kurti", productType: "Printed Kurti", category: "Fashion - Women", categoryId: "fashion-women", price: 1000 },
    { id: "cotton-kurti-over-range", name: "Silk kurti", productType: "Silk Kurti", category: "Fashion - Women", categoryId: "fashion-women", price: 1001 },
  ];

  const shoeSuggestions = searchPriceSuggestions("shoes under 500", { products });
  assert.equal(shoeSuggestions[0].label, "Shoes under ₹500");
  assert.ok(shoeSuggestions.length <= 5);
  assert.ok(shoeSuggestions.slice(1).every((suggestion) => suggestion.label.endsWith("under ₹500")));
  assert.ok(shoeSuggestions.some((suggestion) => /sports shoes/i.test(suggestion.label)));
  assert.ok(shoeSuggestions.some((suggestion) => /women'?s casual shoes/i.test(suggestion.label)));
  assert.ok(shoeSuggestions.every((suggestion) => suggestion.type === "search" || suggestion.href.startsWith("/shop?")));
  assert.ok(!searchProducts("shoes under 500", { products }).some((product) => product.id === "pen-set-seller-noise"));

  const singularShirtSuggestions = searchPriceSuggestions("shirt under 500", { products });
  const pluralShirtSuggestions = searchPriceSuggestions("shirts under 500", { products });
  assert.equal(singularShirtSuggestions[0].label, "Shirt under ₹500");
  assert.equal(pluralShirtSuggestions[0].label, "Shirts under ₹500");
  assert.deepEqual(
    singularShirtSuggestions.slice(1).map((suggestion) => suggestion.label),
    pluralShirtSuggestions.slice(1).map((suggestion) => suggestion.label),
  );
  assert.ok(singularShirtSuggestions.every((suggestion) => suggestion.label.endsWith("under ₹500")));

  const kurtiSuggestions = searchPriceSuggestions("kurtis between 500 and 1000", { products });
  assert.equal(kurtiSuggestions[0].label, "Kurtis between ₹500 and ₹1,000");
  assert.ok(kurtiSuggestions.length <= 5);
  assert.ok(kurtiSuggestions.every((suggestion) => suggestion.label.includes("between ₹500 and ₹1,000")));
  assert.ok(!kurtiSuggestions.some((suggestion) => /casual top/i.test(suggestion.label)));
  assert.ok(!kurtiSuggestions.some((suggestion) => /dry fruits/i.test(suggestion.label)));
  assert.ok(!searchProducts("kurtis between 500 and 1000", { products }).some((product) => product.id === "dry-fruits-subcategory-noise"));
  assert.ok(!searchProducts("Cheapest shoes", { products }).some((product) => product.id === "pen-set-seller-noise"));
  assert.deepEqual(searchPriceSuggestions("shoes under 200", { products }), []);
});

test("incomplete price recommendations filter by typed product terms and preserve range bounds", () => {
  const products = [
    { id: "cotton-250", name: "Cotton Casual Shirt", productType: "Cotton Shirt", category: "Fashion - Men", categoryId: "fashion-men", price: 250, stock: 2 },
    { id: "cotton-650", name: "Cotton Formal Shirt", productType: "Cotton Shirt", category: "Fashion - Men", categoryId: "fashion-men", price: 650, stock: 2 },
    { id: "saree-900", name: "Silk Saree", productType: "Saree", category: "Fashion - Women", categoryId: "fashion-women", price: 900, stock: 2 },
    { id: "unrelated-400", name: "Rice Cooker", productType: "Rice Cooker", category: "Kitchen", categoryId: "kitchen", price: 400, stock: 2 },
  ];

  const cottonSuggestions = searchPriceSuggestions("Cotton shirts below", { products });
  assert.ok(cottonSuggestions.length > 0);
  assert.ok(cottonSuggestions.every((suggestion) => /Cotton shirts up to ₹/.test(suggestion.label)));
  assert.ok(cottonSuggestions.every((suggestion) => searchProducts(suggestion.query, { products })
    .every((product) => product.name.includes("Cotton"))));
  assert.deepEqual(searchProducts("500 to 1000", { products }).map((product) => product.id), ["cotton-650", "saree-900"]);

  const rangeProducts = [
    { id: "kurti-500", name: "Cotton Kurti", productType: "Kurti", category: "Fashion - Women", categoryId: "fashion-women", price: 500, stock: 1, gender: "Women" },
    { id: "kurti-900", name: "Printed Kurti", productType: "Kurti", category: "Fashion - Women", categoryId: "fashion-women", price: 900, stock: 1, gender: "Women" },
    { id: "shirt-700", name: "Cotton Shirt", productType: "Shirt", category: "Fashion - Men", categoryId: "fashion-men", price: 700, stock: 1, gender: "Men" },
  ];
  const rangeSuggestions = searchPriceSuggestions("Women's kurtis between 500 and", { products: rangeProducts });
  assert.ok(rangeSuggestions.length > 0);
  assert.ok(rangeSuggestions.every((suggestion) => suggestion.label.includes("between ₹500 and ₹")));
  assert.ok(rangeSuggestions.every((suggestion) => searchProducts(suggestion.query, { products: rangeProducts })
    .every((product) => product.gender === "Women" && product.price >= 500)));
});

test("partner suggestions are keyword-relevant and remain separate from product price claims", () => {
  assert.deepEqual(searchPartnerStores().map((partner) => partner.id), ["saree-crafts", "wysele-kisan"]);
  assert.deepEqual(searchPartnerStores("Silk sarees under ₹1,000").map((partner) => partner.id), ["saree-crafts"]);
  assert.deepEqual(searchPartnerStores("Women's silk sarees under ₹1,000").map((partner) => partner.id), ["saree-crafts"]);
  assert.deepEqual(searchPartnerStores("Kisan fresh vegetables").map((partner) => partner.id), ["wysele-kisan"]);
  assert.deepEqual(searchPartnerStores("shoes under 500"), []);
  assert.deepEqual(searchPartnerStores("99"), []);
});

test("brand suggestions are derived from live catalogue listings and omit demo brands", () => {
  const products = [
    { id: "one", brand: "Listed Studio", isDemoListing: false },
    { id: "two", brand: "Listed Studio", isDemoListing: false },
    { id: "demo", brand: "Sample Brand", isDemoListing: true },
  ];
  assert.deepEqual(searchCatalogueBrands("listed", { products }), [{
    type: "brand",
    label: "Listed Studio",
    parentCategory: "Listed brand",
    href: "/brand/listed-studio",
  }]);
  assert.deepEqual(searchCatalogueBrands("sample", { products }), []);
});

test("collection suggestions require live administrator-assigned collection tiers", () => {
  const products = [
    { id: "premium", collectionTier: "PREMIUM", isDemoListing: false },
    { id: "luxe", collectionTier: "LUXURY", isDemoListing: false },
    { id: "demo", collectionTier: "PREMIUM", isDemoListing: true },
  ];
  assert.deepEqual(searchCatalogueCollections("premium", { products }), [{
    type: "collection",
    label: "Premium collection",
    parentCategory: "1 product",
    href: "/premium",
  }]);
  assert.deepEqual(searchCatalogueCollections("luxury", { products }), [{
    type: "collection",
    label: "Luxe collection",
    parentCategory: "1 product",
    href: "/luxe",
  }]);
  assert.deepEqual(searchCatalogueCollections("premium", { products: products.slice(2) }), []);
});

test("collection suggestions scope combined terms and prices to matching demo products", () => {
  const products = [
    {
      id: "premium-shirt",
      name: "Cotton Shirt",
      productType: "Shirt",
      category: "Men's Fashion",
      categoryId: "mens-fashion",
      price: 2500,
      stock: 5,
      brand: "DailyMrt Demo Atelier",
      collectionTier: "PREMIUM",
      isDemoListing: true,
      isDemoCollectionListing: true,
    },
    {
      id: "luxe-saree",
      name: "Silk Saree",
      productType: "Saree",
      category: "Women's Fashion",
      categoryId: "womens-fashion",
      price: 4500,
      stock: 5,
      brand: "DailyMrt Demo Atelier",
      collectionTier: "LUXURY",
      isDemoListing: true,
      isDemoCollectionListing: true,
    },
    {
      id: "premium-shoes",
      name: "Sports Shoes",
      productType: "Shoes",
      category: "Footwear",
      categoryId: "footwear",
      price: 3500,
      stock: 5,
      brand: "DailyMrt Demo Tread",
      collectionTier: "PREMIUM",
      isDemoListing: true,
      isDemoCollectionListing: true,
    },
    {
      id: "demo-bag",
      name: "Handmade Jute Bag",
      productType: "Handbag",
      category: "Handbags",
      categoryId: "handbags",
      price: 1800,
      stock: 5,
      brand: "DailyMrt Demo Carry",
      collectionTier: "PREMIUM",
      collectionSearchTerms: ["designer handbags"],
      isDemoListing: true,
      isDemoCollectionListing: true,
    },
  ];

  const shirts = searchCatalogueCollections("Premium shirts under 5000", { products });
  assert.equal(shirts[0].label, "Premium collection: shirts");
  assert.equal(shirts[0].href, "/premium?q=shirts+under+5000&sf.maxPrice=5000");
  assert.equal(searchCatalogueCollections("Luxury sarees", { products })[0].href, "/luxe?q=sarees");
  assert.equal(searchCatalogueCollections("Premium electronics", { products })[0], undefined);
  assert.deepEqual(searchCatalogueCollections("Designer handbags", { products }), [{
    type: "collection",
    label: "Handbags",
    parentCategory: "1 matching demo product",
    href: "/premium?q=handbags&sf.category=handbags",
  }]);
  assert.equal(searchCatalogueBrands("demo tread", { products })[0].label, "DailyMrt Demo Tread");
});
