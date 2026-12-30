import {
  CATEGORY_GROUPS,
  getCategoryGroup,
  getCategorySubcategory,
  matchesCategoryGroupProduct,
  matchesCategorySubcategoryProduct,
} from "./categoryNavigation.js";
import {
  brandSlug,
  COLLECTION_TIERS,
  getCatalogueBrands,
  getProductCollectionTier,
} from "./catalogueCollections.js";

const RECENT_SEARCHES_KEY = "genbazaar:recent-searches";
const MAX_RECENT_SEARCHES = 8;
const MAX_SUGGESTIONS = 5;
const MAX_PRODUCT_RECOMMENDATIONS = 4;
const BLOCKED_TERMS = /\b(medicines?|medication|pharma(?:ceutical)?s?|pharmacies|prescription(?:-only)?|drugs?|antibiotics?|medicinal)\b/i;
const PARTNER_CONTEXT_TERMS = new Set(["men", "women", "woman", "fashion", "clothes", "clothing", "apparel", "wear", "products", "product", "items", "item", "store", "stores", "s"]);
const PRICE_AMOUNT = "(\\d[\\d,]*(?:\\.\\d+)?)";
const productTaxonomyCache = new WeakMap();
const SEARCH_SYNONYMS = new Map([
  ["mobile", ["mobiles", "smartphone", "smartphones", "phone", "phones"]],
  ["mobiles", ["mobile", "smartphone", "smartphones", "phone", "phones"]],
  ["smartphone", ["smartphones", "mobile", "mobiles", "phone", "phones"]],
  ["shirt", ["shirts", "tee", "t-shirt", "tshirts"]],
  ["shirts", ["shirt", "tee", "t-shirt", "tshirts"]],
  ["shoe", ["shoes", "sneakers"]],
  ["shoes", ["shoe", "sneakers"]],
  ["sandal", ["sandals"]],
  ["sandals", ["sandal"]],
  ["wallet", ["wallets", "purse"]],
  ["wallets", ["wallet", "purse"]],
  ["watch", ["watches", "timepiece"]],
  ["watches", ["watch", "timepiece"]],
  ["moisturizer", ["moisturiser", "lotion", "skin cream"]],
  ["moisturiser", ["moisturizer", "lotion", "skin cream"]],
  ["saree", ["sarees", "sari", "saris"]],
  ["sarees", ["saree", "sari", "saris"]],
  ["grocery", ["groceries", "pantry", "food"]],
  ["groceries", ["grocery", "pantry", "food"]],
  ["pants", ["trousers", "slacks"]],
  ["trousers", ["pants", "slacks"]],
  ["clothes", ["clothing", "apparel", "garments"]],
  ["clothing", ["clothes", "apparel", "garments"]],
  ["living", ["furniture", "home"]],
  ["fridge", ["refrigerator"]],
  ["refrigerator", ["fridge"]],
  ["sneakers", ["shoes", "trainers"]],
  ["trainers", ["sneakers", "shoes"]],
  ["medium", ["m"]],
  ["small", ["s"]],
  ["large", ["l"]],
  ["xsmall", ["xs", "extra small"]],
  ["xlarge", ["xl", "extra large"]],
  ["xxlarge", ["xxl", "extra extra large"]],
  ["dining", ["dinnerware", "kitchenware", "kitchen"]],
  ["dinnerware", ["dining", "kitchenware"]],
  ["cookware", ["kitchenware", "pots", "pans"]],
  ["denim", ["jeans"]],
  ["jeans", ["denim"]],
  ["cosmetics", ["beauty", "makeup"]],
  ["beauty", ["cosmetics", "personal care"]],
]);
const SEARCH_PARTNERS = [
  {
    id: "saree-crafts",
    name: "Saree Crafts",
    description: "Designer Sarees & Ethnic Wear",
    url: "https://sareecrafts.com/",
    logo: "/images/sales/sareecrafts-logo.png",
    keywords: ["Saree Crafts", "sarees", "silk sarees", "lehengas", "ethnic wear", "designer wear"],
  },
  {
    id: "wysele-kisan",
    name: "Wysele Kisan",
    description: "Farmers & Agricultural Marketplace",
    url: "https://wysele-kisan.vercel.app/",
    logo: "/images/sales/wysele-kisan-logo.png",
    keywords: ["Kisan", "Wysele Kisan", "farmers", "farming", "agriculture", "fresh produce", "vegetables", "seeds", "farm equipment"],
  },
];
const BUILT_IN_CATEGORY_OPTIONS = CATEGORY_GROUPS.flatMap((group) => [
  { name: group.name, id: group.id },
]);

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function levenshtein(left, right) {
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= right.length; column += 1) {
      current[column] = Math.min(current[column - 1] + 1, previous[column] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[right.length];
}

function stem(token) {
  if (token.length > 5 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
  if (token.length > 5 && /(?:ches|shes|sses|xes|zes)$/.test(token)) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}

function fuzzyDistance(left, right) {
  const distance = levenshtein(left, right);
  if (distance <= 1 || Math.abs(left.length - right.length) > 1) return distance;
  for (let index = 0; index < Math.min(left.length, right.length) - 1; index += 1) {
    if (left[index] !== right[index]
      && left.slice(0, index) === right.slice(0, index)
      && left[index] === right[index + 1]
      && left[index + 1] === right[index]
      && left.slice(index + 2) === right.slice(index + 2)) return 1;
  }
  return distance;
}

function tokenScore(queryToken, text) {
  const normalizedText = normalize(text);
  const words = normalizedText.split(" ").filter(Boolean);
  if (!words.length) return 0;
  const variants = [queryToken, ...(SEARCH_SYNONYMS.get(queryToken) || [])];
  let best = 0;
  for (const variant of variants) {
    const normalizedVariant = normalize(variant);
    const variantWords = normalizedVariant.split(" ").filter(Boolean);
    if (variantWords.length > 1) {
      if (` ${normalizedText} `.includes(` ${normalizedVariant} `)) best = Math.max(best, 100);
      continue;
    }
    const singularVariant = stem(normalizedVariant);
    if (words.some((word) => word === normalizedVariant || stem(word) === singularVariant)) best = Math.max(best, 100);
    else if (normalizedVariant.length >= 2 && words.some((word) => word.length >= 2
      && (word.startsWith(normalizedVariant) || normalizedVariant.startsWith(word)))) best = Math.max(best, 86);
    else if (normalizedVariant.length >= 4 && words.some((word) => word.includes(normalizedVariant))) best = Math.max(best, 70);
    else if (normalizedVariant.length >= 4) {
      const threshold = normalizedVariant.length >= 7 ? 2 : 1;
      const distance = Math.min(...words.filter((word) => Math.abs(word.length - normalizedVariant.length) <= threshold)
        .map((word) => fuzzyDistance(normalizedVariant, word)), Infinity);
      if (distance <= threshold) best = Math.max(best, 52 - distance * 8);
    }
  }
  return best;
}

function relevance(query, fields) {
  const tokens = normalize(query).split(" ").filter(Boolean);
  if (!tokens.length) return 0;
  const text = fields.filter(Boolean).join(" ");
  const scores = tokens.map((token) => tokenScore(token, text));
  return scores.every((score) => score > 0) ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
}

function startsWithSearchQuery(value, query) {
  const queryTokens = normalize(query).split(" ").filter(Boolean);
  const valueTokens = normalize(value).split(" ").filter(Boolean);
  return queryTokens.length > 0
    && queryTokens.length <= valueTokens.length
    && queryTokens.every((token, index) => {
      const valueToken = stem(valueTokens[index]);
      const queryToken = stem(token);
      return valueToken.startsWith(queryToken) || queryToken.startsWith(valueToken);
    });
}

function flattenSearchData(value, depth = 0) {
  if (depth > 4 || value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map((item) => flattenSearchData(item, depth + 1)).filter(Boolean).join(" ");
  if (typeof value !== "object") return "";
  const excludedKeys = new Set(["id", "image", "price", "sku", "stock", "url"]);
  return Object.entries(value)
    .filter(([key]) => !excludedKeys.has(key.toLocaleLowerCase()))
    .map(([key, item]) => `${key} ${flattenSearchData(item, depth + 1)}`)
    .join(" ");
}

function productTaxonomyText(product) {
  if (!product || typeof product !== "object") return "";
  if (productTaxonomyCache.has(product)) return productTaxonomyCache.get(product);
  const terms = [];
  for (const group of CATEGORY_GROUPS) {
    if (!group.categoryIds.includes(product.categoryId)) continue;
    for (const subcategory of group.subcategories) {
      if (matchesCategorySubcategoryProduct(subcategory, product)) terms.push(group.name, subcategory.name);
    }
  }
  if (product.categoryId === "health-wellness" && product.subcategory) terms.push(product.subcategory);
  const text = terms.join(" ");
  productTaxonomyCache.set(product, text);
  return text;
}

function priceSearchProductText(product) {
  const attributes = [
    product?.gender, product?.intendedUser, product?.color, product?.colour, product?.size,
    product?.sizes, product?.material, product?.fabric, product?.pattern, product?.fit,
    product?.occasion, product?.style, product?.keywords, product?.tags, product?.attributes,
    product?.collectionSearchTerms,
    product?.specifications, product?.variants, product?.options, product?.sizeChart,
    product?.fashionSizeChart,
  ].map((value) => flattenSearchData(value)).filter(Boolean);
  return [
    product?.name, product?.productType, product?.category, product?.categoryId, product?.brand,
    product?.collectionTier === "PREMIUM" ? "premium collection" : "",
    product?.collectionTier === "LUXURY" ? "luxe luxury collection" : "",
    ...attributes, productTaxonomyText(product),
  ].filter(Boolean).join(" ");
}

function productSearchText(product) {
  return priceSearchProductText(product);
}

function isExcludedProduct(product) {
  const searchable = `${productSearchText(product)} ${product?.description || ""} ${product?.categoryId || ""}`;
  return product?.isMedicine === true
    || product?.isPrescriptionRequired === true
    || product?.prescriptionRequired === true
    || product?.isPurchaseRestricted === true
    || BLOCKED_TERMS.test(searchable);
}

function isAvailable(product) {
  return product?.available !== false && product?.isAvailable !== false
    && product?.inStock !== false && Number(product?.stock) !== 0;
}

function amountValue(value) {
  const amount = Number(String(value).replaceAll(",", ""));
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

export function parsePriceSearchQuery(query, { categories = [], products = [] } = {}) {
  let remaining = String(query ?? "").trim();
  let minPrice = null;
  let minPriceExclusive = false;
  let maxPrice = null;
  let maxPriceExclusive = false;
  let hasPriceConstraint = false;
  let hasIncompletePriceConstraint = false;
  let incompletePriceOperator = "";

  const rangePattern = new RegExp(`\\b(?:(?:between|from)\\s*)?₹?\\s*${PRICE_AMOUNT}\\s*(?:and|to|-)\\s*₹?\\s*${PRICE_AMOUNT}`, "i");
  const rangeCandidate = remaining.match(rangePattern);
  const containsAttributeRange = /\b(?:size|length|width|height|dimension|dimensions|capacity|volume|weight|pack|pieces?)\b/i.test(remaining);
  const rangeMatch = rangeCandidate && (!containsAttributeRange || /₹|\b(?:between|from)\b/i.test(remaining))
    ? rangeCandidate
    : null;
  if (rangeMatch) {
    minPrice = amountValue(rangeMatch[1]);
    maxPrice = amountValue(rangeMatch[2]);
    if (minPrice !== null && maxPrice !== null) {
      if (minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
      hasPriceConstraint = true;
      remaining = remaining.replace(rangeMatch[0], " ");
    }
  } else {
    const upperPattern = new RegExp(`\\b(under|below|less\\s+than|up\\s+to|upto|at\\s+most|at\\s+or\\s+below|not\\s+more\\s+than|within|max(?:imum)?(?:\\s+price)?)\\s*₹?\\s*${PRICE_AMOUNT}`, "i");
    const upperMatch = remaining.match(upperPattern);
    if (upperMatch) {
      maxPrice = amountValue(upperMatch[2]);
      if (maxPrice !== null) {
        maxPriceExclusive = /^(under|below|less\s+than)$/i.test(upperMatch[1]);
        hasPriceConstraint = true;
        remaining = remaining.replace(upperMatch[0], " ");
      }
    } else {
      const lowerPattern = new RegExp(`\\b(above|over|more\\s+than|at\\s+least|starting\\s+at|minimum|from)\\s*₹?\\s*${PRICE_AMOUNT}`, "i");
      const lowerMatch = remaining.match(lowerPattern);
      if (lowerMatch) {
        minPrice = amountValue(lowerMatch[2]);
        if (minPrice !== null) {
          minPriceExclusive = /^(above|over|more\s+than)$/i.test(lowerMatch[1]);
          hasPriceConstraint = true;
          remaining = remaining.replace(lowerMatch[0], " ");
        }
      } else {
        const currencyMatch = remaining.match(new RegExp(`₹\\s*${PRICE_AMOUNT}`, "i"));
        if (currencyMatch) {
          maxPrice = amountValue(currencyMatch[1]);
          if (maxPrice !== null) {
            hasPriceConstraint = true;
            remaining = remaining.replace(currencyMatch[0], " ");
          }
        } else if (/^\s*₹?\s*\d[\d,]*(?:\.\d+)?\s*$/.test(remaining)) {
          maxPrice = amountValue(remaining.replace(/[₹\s]/g, ""));
          if (maxPrice !== null) {
            hasPriceConstraint = true;
            remaining = " ";
          }
        } else {
          const betweenMatch = remaining.match(new RegExp(`\\bbetween(?:\\s*₹?\\s*${PRICE_AMOUNT})?(?:\\s*(?:and|to))?\\s*$`, "i"));
          const bareRangeMatch = remaining.match(new RegExp(`${PRICE_AMOUNT}\\s*(?:to|and)\\s*$`, "i"));
          const incompleteUpperMatch = remaining.match(/\b(under|below|less\s+than|up\s+to|upto|at\s+most|within|max(?:imum)?(?:\s+price)?)\s*(?:₹\s*)?$/i);
          const incompleteLowerMatch = remaining.match(/\b(above|over|more\s+than|at\s+least|starting\s+at|minimum|from)\s*(?:₹\s*)?$/i);
          if (betweenMatch || bareRangeMatch) {
            hasIncompletePriceConstraint = true;
            incompletePriceOperator = "range";
            minPrice = amountValue(betweenMatch?.[1] || bareRangeMatch?.[1]);
            remaining = remaining.replace((betweenMatch || bareRangeMatch)[0], " ");
          } else if (incompleteUpperMatch) {
            hasIncompletePriceConstraint = true;
            incompletePriceOperator = "upper";
            remaining = remaining.replace(incompleteUpperMatch[0], " ");
          } else if (incompleteLowerMatch) {
            hasIncompletePriceConstraint = true;
            incompletePriceOperator = "lower";
            remaining = remaining.replace(incompleteLowerMatch[0], " ");
          }
        }
      }
    }
  }

  const affordablePattern = /\b(cheapest|cheaper|cheap|affordable|budget|lowest\s+(?:price|priced)|low[- ]priced)\b/i;
  const sortByPrice = affordablePattern.test(remaining);
  remaining = remaining.replace(affordablePattern, " ");
  const isPriceSearch = hasPriceConstraint || hasIncompletePriceConstraint || sortByPrice;
  if (isPriceSearch) {
    remaining = remaining
      .replace(/\b(?:products?|items?|goods|prices?|priced|costs?|under|below|above|over|less|than|up|to|at|most|minimum|maximum|between|and|from|starting|within)\b/gi, " ");
  }
  const productQuery = normalize(remaining);
  const categoryOptions = [
    ...categories.map((category) => ({ name: category.name, id: category.id })),
    ...products.map((product) => ({ name: product?.category, id: product?.categoryId })),
    ...BUILT_IN_CATEGORY_OPTIONS,
  ];
  const categoryScores = new Map(categoryOptions.map((category) => [
    category.name,
    relevance(productQuery, [category.name, category.id, category.group]),
  ]));
  if (productQuery) {
    const priceIntent = { minPrice, minPriceExclusive, maxPrice, maxPriceExclusive, hasPriceConstraint };
    for (const product of products) {
      if (!isAvailable(product) || isExcludedProduct(product) || !matchesPriceSearch(priceIntent, product)) continue;
      const score = relevance(productQuery, [priceSearchProductText(product)]);
      if (!score || !product.category) continue;
      categoryScores.set(product.category, (categoryScores.get(product.category) || 0) + score);
    }
  }
  const categoryQuery = [...categoryScores]
    .filter(([name, score]) => name && score > 0)
    .sort(([leftName, leftScore], [rightName, rightScore]) => rightScore - leftScore || leftName.localeCompare(rightName))[0]?.[0] || "";
  return {
    productQuery,
    productNameQuery: productQuery,
    categoryQuery,
    minPrice,
    minPriceExclusive,
    maxPrice,
    maxPriceExclusive,
    hasPriceConstraint,
    hasIncompletePriceConstraint,
    incompletePriceOperator,
    isPriceSearch,
    sortByPrice,
  };
}

export function getPriceSearchLabel(intent) {
  const formatAmount = (amount) => new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(amount);
  const productLabel = intent.productQuery
    ? `${intent.productQuery.charAt(0).toLocaleUpperCase()}${intent.productQuery.slice(1)}`
    : "Products";
  if (intent.minPrice !== null && intent.maxPrice !== null) {
    return `${productLabel} between ₹${formatAmount(intent.minPrice)} and ₹${formatAmount(intent.maxPrice)}`;
  }
  if (intent.maxPrice !== null) {
    const label = intent.maxPriceExclusive ? "under" : "up to";
    return `${productLabel} ${label} ₹${formatAmount(intent.maxPrice)}`;
  }
  if (intent.minPrice !== null) {
    return `${productLabel} ${intent.minPriceExclusive ? "above" : "from"} ₹${formatAmount(intent.minPrice)}`;
  }
  if (intent.sortByPrice && intent.productQuery) return `Affordable ${intent.productQuery}`;
  return "Cheapest products";
}

export function getSearchProductScore(query, product) {
  const intent = typeof query === "string" ? parsePriceSearchQuery(query) : query;
  return intent.productQuery
    ? relevance(intent.productQuery, [intent.isPriceSearch ? priceSearchProductText(product) : productSearchText(product), product?.categoryId])
    : 1;
}

export function matchesPriceSearch(query, product) {
  const intent = typeof query === "string" ? parsePriceSearchQuery(query) : query;
  if (!intent.hasPriceConstraint) return true;
  if (product?.price == null || String(product.price).trim() === "") return false;
  const price = Number(product.price);
  if (!Number.isFinite(price)) return false;
  if (intent.minPrice !== null && (price < intent.minPrice || (intent.minPriceExclusive && price === intent.minPrice))) return false;
  return intent.maxPrice === null
    || (intent.maxPriceExclusive ? price < intent.maxPrice : price <= intent.maxPrice);
}

export function searchProducts(query, { products = [], limit = MAX_PRODUCT_RECOMMENDATIONS } = {}) {
  const intent = parsePriceSearchQuery(query);
  const results = [];
  const seen = new Set();
  for (const product of products) {
    if (product?.id == null || product?.price == null || String(product.price).trim() === "") continue;
    const price = Number(product?.price);
    if (!isAvailable(product) || isExcludedProduct(product) || !Number.isFinite(price)) continue;
    if (!matchesPriceSearch(intent, product)) continue;
    const score = intent.productQuery
      ? relevance(intent.productQuery, [intent.isPriceSearch ? priceSearchProductText(product) : productSearchText(product), product?.categoryId])
      : 1;
    if (intent.productQuery && score <= 0) continue;
    const key = `${normalize(product.name || product.id)}|${normalize(product.category)}|${normalize(product.brand)}|${price}|${normalize(priceSearchProductText(product))}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ product, score, price });
  }
  results.sort((left, right) => {
    if (intent.sortByPrice || !intent.productQuery) return left.price - right.price || right.score - left.score;
    return right.score - left.score || left.price - right.price;
  });
  return results.slice(0, Math.max(0, limit)).map(({ product }) => product);
}

export function matchesSearchQuery(query, product, { includeUnavailable = false } = {}) {
  const intent = typeof query === "string" ? parsePriceSearchQuery(query) : query;
  return (includeUnavailable || isAvailable(product)) && !isExcludedProduct(product)
    && matchesPriceSearch(intent, product)
    && (!intent.productQuery || relevance(intent.productQuery, [intent.isPriceSearch ? priceSearchProductText(product) : productSearchText(product), product?.categoryId]) > 0);
}

function addCandidate(candidates, candidate) {
  if (!candidate.label || candidate.score <= 0) return;
  const key = `${normalize(candidate.label)}|${normalize(candidate.parentCategory)}`;
  const existing = candidates.get(key);
  const priority = { category: 0, subcategory: 1, productType: 2 };
  if (!existing
    || priority[candidate.kind] < priority[existing.kind]
    || (candidate.kind === existing.kind && candidate.score > existing.score)) candidates.set(key, candidate);
}

function typeLabel(productType, group, subcategory) {
  const value = String(productType || "").trim();
  if (!value) return "";
  if (["mens-clothing", "mens-footwear"].includes(subcategory.id) && group.id === "mens-fashion" && !/\bmen'?s\b/i.test(value)) return `Men's ${value}`;
  if (["western-wear", "ethnic-wear", "womens-footwear"].includes(subcategory.id) && group.id === "womens-fashion" && !/\bwomen'?s\b/i.test(value)) return `Women's ${value}`;
  return value;
}

function autocompleteProductText(product) {
  return [
    product?.name,
    product?.productType,
    product?.category,
    product?.subcategory,
    product?.brand,
  ].filter(Boolean).join(" ");
}

function autocompleteTypeLabel(productType, product, group, subcategory, query) {
  if (query.length > 2) return typeLabel(productType, group, subcategory);
  if (group.id === "kids-baby-toys" && subcategory.id === "kids-clothing") return "Kids Fashion";
  if (group.id === "home-kitchen-furniture" && subcategory.id === "kitchenware") return "Kitchen Essentials";
  if (product.categoryId === "mobiles" && /\b(accessories?|case|power bank|charging|cable|adapter)\b/i.test(`${productType} ${product.name || ""}`)) {
    return "Mobile Accessories";
  }
  const value = typeLabel(productType, group, subcategory).replace(/^(?:men'?s|women'?s)\s+/i, "");
  if (/\bshirt\b/i.test(value)) return "Shirts";
  if (/\bshorts\b/i.test(value)) return "Shorts";
  if (/\bshoes?\b/i.test(value)) return "Shoes";
  if (/\bsaree\b/i.test(value)) return "Sarees";
  if (/\bsandals?\b/i.test(value)) return "Sandals";
  return value;
}

/**
 * Builds category and product-type destinations from the currently available catalogue.
 * Results intentionally never include a product or store destination.
 */
export function searchCatalogue(query, { products = [], categories = [] } = {}) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];

  const availableProducts = products.filter((product) => isAvailable(product) && !isExcludedProduct(product));
  const candidates = new Map();
  const categoryOptions = new Map();
  [...categories, ...availableProducts.map((product) => ({
    id: product.categoryId,
    name: product.category,
  }))].forEach((category) => {
    if (category?.name) categoryOptions.set(`${category.id || ""}|${normalize(category.name)}`, category);
  });

  for (const category of categoryOptions.values()) {
    const matchedProducts = availableProducts.filter((product) => product.categoryId === category.id
      || product.category === category.name);
    if (!matchedProducts.length) continue;
    const score = relevance(normalizedQuery, [category.name, category.id]);
    const categoryParams = new URLSearchParams();
    if (category.id) categoryParams.set("categoryId", category.id);
    else categoryParams.set("category", category.name);
    if (score > 0) addCandidate(candidates, {
      type: "category", kind: "category", label: category.name, parentCategory: "Shop category",
      href: `/shop?${categoryParams.toString()}`,
      score: score + (startsWithSearchQuery(category.name, normalizedQuery) ? 22 : 0),
    });
  }

  for (const group of CATEGORY_GROUPS) {
    if (!group.listingsEnabled) continue;
    for (const subcategory of group.subcategories) {
      if (!subcategory.categoryIds.length) continue;
      const matchingProducts = availableProducts.filter((product) => matchesCategorySubcategoryProduct(subcategory, product));
      if (!matchingProducts.length) continue;
      const seenTypes = new Set();
      const typeCounts = new Map();
      matchingProducts.forEach((product) => {
        const productType = String(product.productType || product.name || "").trim();
        const key = normalize(productType);
        if (productType && !seenTypes.has(key)) {
          seenTypes.add(key);
          typeCounts.set(key, productType);
        }
      });

      const subcategoryScore = relevance(normalizedQuery, [subcategory.name, group.name]);
      if (subcategoryScore > 0) addCandidate(candidates, {
        type: "category", kind: "subcategory", label: subcategory.name, parentCategory: group.name,
        href: `/shop?browseGroup=${encodeURIComponent(group.id)}&browseSubcategory=${encodeURIComponent(subcategory.id)}`,
          score: subcategoryScore + (startsWithSearchQuery(subcategory.name, normalizedQuery) ? 20 : 0),
      });

      for (const [typeKey, productType] of typeCounts) {
        const matchingTypeProducts = matchingProducts.filter((product) => normalize(product.productType || product.name) === typeKey);
        const label = autocompleteTypeLabel(productType, matchingTypeProducts[0], group, subcategory, normalizedQuery);
        const score = relevance(normalizedQuery, [label, productType, subcategory.name, group.name,
          ...matchingTypeProducts.map(autocompleteProductText)]);
        if (score <= 0) continue;
        const parentCategory = label === "Mobile Accessories" ? "Mobiles" : group.name;
        const isShortPrefix = normalizedQuery.length <= 2;
        const canonicalLabel = typeLabel(productType, group, subcategory);
        const href = isShortPrefix && label === "Mobile Accessories"
          ? "/shop?categoryId=mobiles"
          : isShortPrefix
          ? `/shop?browseGroup=${encodeURIComponent(group.id)}&browseSubcategory=${encodeURIComponent(subcategory.id)}`
          : `/shop?browseGroup=${encodeURIComponent(group.id)}&browseSubcategory=${encodeURIComponent(subcategory.id)}&${matchingTypeProducts
            .map((product) => `productType=${encodeURIComponent(product.productType || product.name)}`).filter((value, index, all) => all.indexOf(value) === index).join("&")}`;
        const startsWithQuery = [label, productType].some((value) => startsWithSearchQuery(value, normalizedQuery));
        addCandidate(candidates, {
          type: "category", kind: isShortPrefix && label !== canonicalLabel ? "subcategory" : "productType", label, parentCategory, href,
          score: score + (startsWithQuery ? 26 : 0),
        });
      }
    }
  }

  const catalogueTypes = new Map();
  availableProducts.forEach((product) => {
    const productType = String(product.productType || product.name || "").trim();
    if (!productType) return;
    const key = `${product.categoryId || normalize(product.category)}|${normalize(productType)}`;
    if (!catalogueTypes.has(key)) catalogueTypes.set(key, { productType, products: [] });
    catalogueTypes.get(key).products.push(product);
  });
  for (const { productType, products: matchingProducts } of catalogueTypes.values()) {
    const product = matchingProducts[0];
    const score = Math.max(...matchingProducts.map((item) => relevance(normalizedQuery, [productType, autocompleteProductText(item)])));
    if (!score) continue;
    const categoryParams = new URLSearchParams();
    if (product.categoryId) categoryParams.set("categoryId", product.categoryId);
    else if (product.category) categoryParams.set("category", product.category);
    categoryParams.set("productType", productType);
    addCandidate(candidates, {
      type: "category",
      kind: "productType",
      label: productType,
      parentCategory: product.category || "Products",
      href: `/shop?${categoryParams.toString()}`,
      score,
    });
  }

  const scopedLabels = new Set([...candidates.values()]
    .filter((candidate) => candidate.kind === "subcategory")
    .map((candidate) => normalize(candidate.label)));
  return [...candidates.values()]
    .filter((candidate) => candidate.kind !== "category" || !scopedLabels.has(normalize(candidate.label)))
    .sort((left, right) => {
      const priority = { category: 0, subcategory: 1, productType: 2 };
      return priority[left.kind] - priority[right.kind]
        || right.score - left.score
        || left.label.localeCompare(right.label);
    })
    .slice(0, MAX_SUGGESTIONS);
}

export function searchCatalogueBrands(query, { products = [], limit = 3 } = {}) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];
  return getCatalogueBrands(products, { includeDemoCollectionListings: true })
    .map((brand) => ({
      type: "brand",
      label: brand.name,
      parentCategory: "Listed brand",
      href: `/brand/${encodeURIComponent(brandSlug(brand.name))}`,
      score: relevance(normalizedQuery, [brand.name]),
    }))
    .filter((brand) => brand.score > 0)
    .sort((left, right) => right.score - left.score || left.label.localeCompare(right.label))
    .slice(0, Math.max(0, limit))
    .map(({ score, ...brand }) => brand);
}

export function searchCatalogueCollections(query, { products = [], limit = 2 } = {}) {
  const text = String(query ?? "").trim();
  const normalizedQuery = normalize(text);
  if (!normalizedQuery) return [];
  const tier = /\b(?:luxe|luxury)\b/i.test(text)
    ? COLLECTION_TIERS.LUXURY
    : /\bpremium\b/i.test(text) ? COLLECTION_TIERS.PREMIUM : "";
  const productQuery = text
    .replace(/\b(?:premium|luxe|luxury|designer)\b/gi, " ")
    .replace(/\b(?:products?|items?)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const isDesignerHandbagSearch = /\bdesigner\b/i.test(text)
    && /\b(?:handbags?|purses?|clutches?)\b/i.test(text);
  if (!tier && !isDesignerHandbagSearch) return [];
  const intent = parsePriceSearchQuery(productQuery, { products });
  const baseProducts = products.filter((product) => {
    const productTier = getProductCollectionTier(product);
    return (productTier === COLLECTION_TIERS.PREMIUM || productTier === COLLECTION_TIERS.LUXURY)
      && (!tier || productTier === tier)
      && (!product?.isDemoListing || product?.isDemoCollectionListing);
  });
  const tierGroups = isDesignerHandbagSearch
    ? []
    : tier
    ? [[tier, baseProducts]]
    : [
      [COLLECTION_TIERS.PREMIUM, baseProducts.filter((product) => getProductCollectionTier(product) === COLLECTION_TIERS.PREMIUM)],
      [COLLECTION_TIERS.LUXURY, baseProducts.filter((product) => getProductCollectionTier(product) === COLLECTION_TIERS.LUXURY)],
    ];
  const suggestions = [];

  for (const [collectionTier, collectionProducts] of tierGroups) {
    if (!collectionProducts.length) continue;
    const matchingProducts = intent.productQuery
      ? collectionProducts.filter((product) => matchesSearchQuery(intent, product))
      : collectionProducts;
    if (!matchingProducts.length) continue;
    const params = new URLSearchParams();
    if (productQuery) params.set("q", productQuery);
    if (intent.minPrice !== null) params.set("sf.minPrice", String(intent.minPrice));
    if (intent.maxPrice !== null) params.set("sf.maxPrice", String(intent.maxPrice));
    if (intent.sortByPrice) params.set("sort", "price-low");
    const baseLabel = collectionTier === COLLECTION_TIERS.LUXURY ? "Luxe collection" : "Premium collection";
    const label = intent.productQuery ? `${baseLabel}: ${intent.productQuery}` : baseLabel;
    const path = collectionTier === COLLECTION_TIERS.LUXURY ? "/luxe" : "/premium";
    const isDemo = matchingProducts.every((product) => product?.isDemoCollectionListing);
    const collectionTerm = collectionTier === COLLECTION_TIERS.LUXURY
      ? (/\bluxe\b/i.test(text) ? "luxe" : "luxury")
      : "premium";
    const collectionAliases = collectionTier === COLLECTION_TIERS.LUXURY ? "luxe luxury" : "premium";
    suggestions.push({
      type: "collection",
      label,
      parentCategory: `${matchingProducts.length} ${isDemo ? "demo " : ""}${matchingProducts.length === 1 ? "product" : "products"}`,
      href: `${path}${params.size ? `?${params.toString()}` : ""}`,
      score: relevance(`${collectionTerm} ${intent.productQuery}`.trim(), [baseLabel, collectionAliases, intent.productQuery]),
    });
  }

  if (!tier && /\bdesigner\b/i.test(text) && /\b(?:handbags?|purses?|clutches?)\b/i.test(text)) {
    const handbagProducts = products.filter((product) => product?.isDemoCollectionListing
      && product?.categoryId === "handbags");
    const matchingHandbags = intent.productQuery
      ? handbagProducts.filter((product) => matchesSearchQuery(intent, product))
      : handbagProducts;
    if (matchingHandbags.length) {
      const params = new URLSearchParams({ q: intent.productQuery || "handbags", "sf.category": "handbags" });
      if (intent.minPrice !== null) params.set("sf.minPrice", String(intent.minPrice));
      if (intent.maxPrice !== null) params.set("sf.maxPrice", String(intent.maxPrice));
      if (intent.sortByPrice) params.set("sort", "price-low");
      suggestions.push({
        type: "collection",
        label: "Handbags",
        parentCategory: `${matchingHandbags.length} matching demo ${matchingHandbags.length === 1 ? "product" : "products"}`,
        href: `/premium?${params.toString()}`,
        score: relevance(normalizedQuery, ["designer handbags"]),
      });
    }
  }

  return suggestions
    .filter((suggestion) => suggestion.score > 0)
    .sort((left, right) => right.score - left.score || left.label.localeCompare(right.label))
    .slice(0, Math.max(0, limit))
    .map(({ score, ...suggestion }) => suggestion);
}

export function getRelatedSearchCategories(query, { products = [], categories = [], limit = 4 } = {}) {
  const intent = parsePriceSearchQuery(query, { products, categories });
  if (!intent.productQuery) return [];
  const matchingProducts = products.filter((product) => matchesSearchQuery(intent, product));
  if (!matchingProducts.length) return [];

  return searchCatalogue(intent.productQuery, { products, categories })
    .filter((suggestion) => {
      const params = new URLSearchParams(suggestion.href.split("?")[1] || "");
      const categoryId = params.get("categoryId");
      const category = params.get("category");
      const productTypes = params.getAll("productType");
      const groupIds = params.getAll("browseGroup");
      const subcategoryId = params.get("browseSubcategory");
      return matchingProducts.some((product) => {
        if (categoryId && product.categoryId !== categoryId) return false;
        if (category && product.category !== category) return false;
        if (productTypes.length && !productTypes.includes(product.productType || product.name)) return false;
        if (groupIds.length && !groupIds.some((id) => {
          const group = getCategoryGroup(id);
          return group && matchesCategoryGroupProduct(group, product, productTypes);
        })) return false;
        if (subcategoryId) {
          const subcategory = getCategorySubcategory(groupIds[0], subcategoryId);
          if (!subcategory || !matchesCategorySubcategoryProduct(subcategory, product, productTypes)) return false;
        }
        return true;
      });
    })
    .slice(0, Math.max(0, limit))
    .map((suggestion) => {
      const params = new URLSearchParams(suggestion.href.split("?")[1] || "");
      params.set("q", query);
      return { ...suggestion, href: `/shop?${params.toString()}` };
    });
}

function getPriceQualifier(intent) {
  const formatAmount = (amount) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount);
  if (intent.minPrice !== null && intent.maxPrice !== null) {
    return `between ₹${formatAmount(intent.minPrice)} and ₹${formatAmount(intent.maxPrice)}`;
  }
  if (intent.maxPrice !== null) {
    return `${intent.maxPriceExclusive ? "under" : "up to"} ₹${formatAmount(intent.maxPrice)}`;
  }
  if (intent.minPrice !== null) return `${intent.minPriceExclusive ? "above" : "from"} ₹${formatAmount(intent.minPrice)}`;
  return "";
}

function formatAmount(amount) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount);
}

function samplePrices(products, limit) {
  const prices = [...new Set(products
    .map((product) => Number(product.price))
    .filter((price) => Number.isFinite(price) && price >= 0))]
    .sort((left, right) => left - right);
  const count = Math.max(0, Math.floor(limit));
  if (prices.length <= count) return prices;
  if (count === 1) return [prices[prices.length - 1]];
  return Array.from({ length: count }, (_, index) => prices[Math.round(index * (prices.length - 1) / (count - 1))]);
}

function buildIncompleteBudgetQueries(intent, matchingProducts, limit) {
  if (intent.incompletePriceOperator === "range") {
    if (intent.minPrice !== null) {
      return samplePrices(matchingProducts.filter((product) => Number(product.price) >= intent.minPrice), limit)
        .map((maxPrice) => `${intent.productQuery} between ${formatAmount(intent.minPrice)} and ${formatAmount(maxPrice)}`.trim());
    }
    const prices = [...new Set(matchingProducts
      .map((product) => Number(product.price))
      .filter((price) => Number.isFinite(price) && price >= 0))]
      .sort((left, right) => left - right);
    if (prices.length < 2) return prices.map((price) => `${intent.productQuery} between ${formatAmount(price)} and ${formatAmount(price)}`.trim());
    const count = Math.max(1, Math.min(Math.floor(limit), prices.length - 1));
    const ranges = [];
    for (let index = 0; index < count; index += 1) {
      const lowerIndex = Math.floor(index * (prices.length - 1) / count);
      const upperIndex = Math.max(lowerIndex + 1, Math.floor((index + 1) * (prices.length - 1) / count));
      const minPrice = prices[lowerIndex];
      const maxPrice = prices[Math.min(upperIndex, prices.length - 1)];
      ranges.push(`${intent.productQuery} between ${formatAmount(minPrice)} and ${formatAmount(maxPrice)}`.trim());
    }
    return [...new Set(ranges)];
  }

  const prices = samplePrices(matchingProducts, limit);
  if (intent.incompletePriceOperator === "lower") {
    return prices.map((minPrice) => `${intent.productQuery} from ${formatAmount(minPrice)}`.trim());
  }
  return prices.map((maxPrice) => `${intent.productQuery} up to ${formatAmount(maxPrice)}`.trim());
}

export function searchPriceSuggestions(query, { products = [], categories = [], limit = 5 } = {}) {
  const intent = parsePriceSearchQuery(query, { categories, products });
  if ((!intent.hasPriceConstraint && !intent.hasIncompletePriceConstraint) || !intent.isPriceSearch) return [];

  const matchingProducts = products.filter((product) => isAvailable(product)
    && !isExcludedProduct(product)
    && (!intent.hasPriceConstraint || matchesPriceSearch(intent, product))
    && product?.price != null && String(product.price).trim() !== "" && Number.isFinite(Number(product.price))
    && (!intent.productQuery || relevance(intent.productQuery, [priceSearchProductText(product)]) > 0));
  if (!matchingProducts.length) return [];

  if (intent.hasIncompletePriceConstraint) {
    return buildIncompleteBudgetQueries(intent, matchingProducts, limit)
      .map((generatedQuery) => {
        const generatedIntent = parsePriceSearchQuery(generatedQuery, { categories, products: matchingProducts });
        const boundedProducts = matchingProducts.filter((product) => matchesPriceSearch(generatedIntent, product));
        if (!boundedProducts.length) return null;
        return {
          type: "search",
          label: getPriceSearchLabel(generatedIntent),
          parentCategory: generatedIntent.categoryQuery || "Suggested search",
          query: generatedQuery,
        };
      })
      .filter(Boolean)
      .slice(0, Math.max(0, limit));
  }

  const suggestions = [{
    type: "search",
    label: getPriceSearchLabel(intent),
    parentCategory: intent.categoryQuery || "Suggested search",
    query,
  }];
  const qualifier = getPriceQualifier(intent);
  if (intent.productQuery && qualifier && suggestions.length < limit) {
    const categorySuggestions = searchCatalogue(intent.productQuery, {
      products: matchingProducts,
      categories,
    });
    const seenLabels = new Set([normalize(suggestions[0].label)]);
    for (const suggestion of categorySuggestions) {
      const label = `${suggestion.label} ${qualifier}`;
      const key = normalize(label);
      if (seenLabels.has(key)) continue;
      seenLabels.add(key);
      suggestions.push({ ...suggestion, label, query });
      if (suggestions.length >= limit) break;
    }
  }
  return suggestions.slice(0, Math.max(0, limit));
}

export function searchPartnerStores(query = "") {
  const searchText = String(query ?? "").trim();
  if (!searchText) return SEARCH_PARTNERS;
  const queryTokens = normalize(parsePriceSearchQuery(searchText).productQuery)
    .split(" ")
    .filter((token) => token && !PARTNER_CONTEXT_TERMS.has(token));
  if (!queryTokens.length) return [];
  return SEARCH_PARTNERS.filter((partner) => {
    const partnerTokens = partner.keywords.flatMap((keyword) => normalize(keyword).split(" "));
    return queryTokens.some((queryToken) => {
      const variants = [queryToken, ...(SEARCH_SYNONYMS.get(queryToken) || [])];
      return variants.some((variant) => partnerTokens.some((partnerToken) => partnerToken === variant
        || partnerToken.startsWith(variant)));
    });
  });
}

export function readRecentSearches() {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || "[]");
    return Array.isArray(value) ? value.filter((item) => typeof item === "string").slice(0, MAX_RECENT_SEARCHES) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearches(searches) {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches.slice(0, MAX_RECENT_SEARCHES)));
  } catch {
    // Search remains usable when browser storage is unavailable.
  }
}

export function getRecentSearchStorageKey() {
  return RECENT_SEARCHES_KEY;
}
