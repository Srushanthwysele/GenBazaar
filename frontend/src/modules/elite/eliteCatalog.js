export const ELITE_ELIGIBLE_PRODUCT_IDS = [
  // Add only reviewed, non-demo IDs with seller/product eligibility and brand
  // display permission confirmed. Backend should eventually expose this as a
  // verified boolean rather than relying on a frontend allowlist.
];

export function isEliteEligibleProduct(product) {
  return Boolean(product)
    && product.isDemoListing !== true
    && ELITE_ELIGIBLE_PRODUCT_IDS.includes(String(product.id));
}

export function filterEliteProducts(products = []) {
  const seen = new Set();
  return products.filter((product) => {
    if (!isEliteEligibleProduct(product)) return false;
    const key = String(product.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
