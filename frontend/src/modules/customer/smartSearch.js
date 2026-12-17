import { CATEGORY_GROUPS, matchesCategorySubcategoryProduct } from "./categoryNavigation.js";

const RECENT_SEARCHES_KEY = "genbazaar:recent-searches";
const MAX_RECENT_SEARCHES = 8;
const MAX_SUGGESTIONS = 8;
const BLOCKED_TERMS = /\b(medicines?|medication|pharma(?:ceutical)?s?|pharmacies|prescription(?:-only)?|drugs?|antibiotics?|medicinal)\b/i;
const SEARCH_SYNONYMS = new Map([
  ["mobile", ["mobiles", "smartphone", "smartphones", "phone", "phones"]],
  ["mobiles", ["mobile", "smartphone", "smartphones", "phone", "phones"]],
  ["smartphone", ["smartphones", "mobile", "mobiles", "phone", "phones"]],
  ["shirt", ["shirts", "tee", "t-shirt", "tshirts"]],
  ["shirts", ["shirt", "tee", "t-shirt", "tshirts"]],
  ["shoe", ["shoes", "footwear", "sneakers"]],
  ["shoes", ["shoe", "footwear", "sneakers"]],
  ["sandal", ["sandals", "footwear"]],
  ["sandals", ["sandal", "footwear"]],
  ["wallet", ["wallets", "purse"]],
  ["wallets", ["wallet", "purse"]],
  ["watch", ["watches", "timepiece"]],
  ["watches", ["watch", "timepiece"]],
  ["moisturizer", ["moisturiser", "lotion", "skin cream"]],
  ["moisturiser", ["moisturizer", "lotion", "skin cream"]],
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

function fuzzyDistance(left, right) {
  const distance = levenshtein(left, right);
  if (distance <= 1 || Math.abs(left.length - right.length) > 1) return distance;
  for (let index = 0; index < Math.min(left.length, right.length) - 1; index += 1) {
    if (left[index] !== right[index]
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
    if (words.some((word) => word === variant)) best = Math.max(best, 100);
    else if (words.some((word) => word.startsWith(variant))) best = Math.max(best, 86);
    else if (normalizedText.includes(variant)) best = Math.max(best, 70);
    else if (variant.length >= 3) {
      const threshold = variant.length >= 7 ? 2 : 1;
      const distance = Math.min(...words.filter((word) => Math.abs(word.length - variant.length) <= threshold)
        .map((word) => fuzzyDistance(variant, word)), Infinity);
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

function productSearchText(product) {
  return [product?.name, product?.productType, product?.category, product?.subcategory,
    product?.brand, product?.keywords, product?.tags?.join(" "), product?.description].filter(Boolean).join(" ");
}

function isExcludedProduct(product) {
  const searchable = productSearchText(product) + ` ${product?.categoryId || ""}`;
  return product?.isMedicine === true
    || product?.isPrescriptionRequired === true
    || product?.prescriptionRequired === true
    || product?.isPurchaseRestricted === true
    || BLOCKED_TERMS.test(searchable);
}

function isAvailable(product) {
  return product?.available !== false && product?.isAvailable !== false && Number(product?.stock) !== 0;
}

export function matchesSearchQuery(query, product) {
  return Boolean(normalize(query)) && isAvailable(product) && !isExcludedProduct(product)
    && relevance(query, [productSearchText(product), product?.seller, product?.brand, product?.categoryId]) > 0;
}

function addCandidate(candidates, candidate) {
  if (!candidate.label || candidate.score <= 0) return;
  const key = `${normalize(candidate.label)}|${normalize(candidate.parentCategory)}`;
  const existing = candidates.get(key);
  if (!existing || candidate.score > existing.score) candidates.set(key, candidate);
}

function typeLabel(productType, group, subcategory) {
  const value = String(productType || "").trim();
  if (!value) return "";
  if (["mens-clothing", "mens-footwear"].includes(subcategory.id) && group.id === "mens-fashion" && !/\bmen'?s\b/i.test(value)) return `Men's ${value}`;
  if (["western-wear", "ethnic-wear", "womens-footwear"].includes(subcategory.id) && group.id === "womens-fashion" && !/\bwomen'?s\b/i.test(value)) return `Women's ${value}`;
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

  for (const category of categories) {
    const matchedProducts = availableProducts.filter((product) => product.categoryId === category.id
      || product.category === category.name);
    if (!matchedProducts.length) continue;
    const score = relevance(normalizedQuery, [category.name, category.id]);
    if (score > 0) addCandidate(candidates, {
      type: "category", label: category.name, parentCategory: "Shop category",
      href: `/shop?categoryId=${encodeURIComponent(category.id)}`,
      score: score + (normalize(category.name).startsWith(normalizedQuery) ? 22 : 0),
    });
  }

  for (const group of CATEGORY_GROUPS) {
    if (!group.listingsEnabled || /medical|health/i.test(group.id)) continue;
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
        type: "category", label: subcategory.name, parentCategory: group.name,
        href: `/shop?browseGroup=${encodeURIComponent(group.id)}&browseSubcategory=${encodeURIComponent(subcategory.id)}`,
        score: subcategoryScore + (normalize(subcategory.name).startsWith(normalizedQuery) ? 20 : 0),
      });

      for (const [typeKey, productType] of typeCounts) {
        const label = typeLabel(productType, group, subcategory);
        const score = relevance(normalizedQuery, [label, productType, subcategory.name, group.name,
          ...matchingProducts.filter((product) => normalize(product.productType || product.name) === typeKey)
            .map((product) => [productSearchText(product), product.tags?.join(" ") || ""].join(" "))]);
        if (score <= 0) continue;
        const matchingTypeProducts = matchingProducts.filter((product) => normalize(product.productType || product.name) === typeKey);
        const parentCategory = group.name;
        const href = `/shop?browseGroup=${encodeURIComponent(group.id)}&browseSubcategory=${encodeURIComponent(subcategory.id)}&${matchingTypeProducts
          .map((product) => `productType=${encodeURIComponent(product.productType || product.name)}`).filter((value, index, all) => all.indexOf(value) === index).join("&")}`;
        const startsWithQuery = [label, productType].some((value) => normalize(value).split(" ").some((word) => word.startsWith(normalizedQuery)));
        addCandidate(candidates, {
          type: "category", label, parentCategory, href,
          score: score + (startsWithQuery ? 26 : 0),
        });
      }
    }
  }

  return [...candidates.values()]
    .sort((left, right) => right.score - left.score || left.label.localeCompare(right.label))
    .slice(0, MAX_SUGGESTIONS);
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
