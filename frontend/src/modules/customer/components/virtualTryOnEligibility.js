const SUPPORTED_CATEGORIES = new Set(["fashion-men", "fashion-women"]);
const UNSUPPORTED_GARMENTS = /\b(?:lingerie|intimates?|bras?|panties|underwear|swimwear|nightwear|sleepwear|shapewear)\b/i;
const SUPPORTED_GARMENTS = /\b(?:shirts?|t[-\s]?shirts?|tees?|kurtas?|kurtis?|dress(?:es)?|gowns?|trousers?|pants|jeans|sarees?|saris?|lehengas?|salwar(?:\s+suits?)?|suits?|blouses?|sherwanis?|jackets?|tops?|tunics?|ethnic\s+wear|traditional\s+outfits?|outfits?)\b/i;

export function isVirtualTryOnEligible(product) {
  if (!product || !product.image || product.isHealthcareDemo) return false;
  if (!SUPPORTED_CATEGORIES.has(product.categoryId)) return false;

  const name = String(product.name || "");
  return !UNSUPPORTED_GARMENTS.test(name) && SUPPORTED_GARMENTS.test(name);
}
