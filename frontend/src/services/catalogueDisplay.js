// The API state remains separate so a failed request never becomes a successful empty response.
export function resolveCatalogueDisplay(state, demoProducts = [], allowEmptyFallback = false) {
  if (state.status === "loading") return { products: [], isDemoFallback: false };
  const items = Array.isArray(state.items) ? state.items : [];
  if (items.length) return { products: items, isDemoFallback: false };
  const useDemo = demoProducts.length > 0 && (state.status === "error" || allowEmptyFallback);
  return { products: useDemo ? demoProducts : [], isDemoFallback: useDemo };
}

export function categoryCounts(products) {
  const counts = new Map();
  for (const product of products) {
    counts.set(product.categoryId, (counts.get(product.categoryId) || 0) + 1);
  }
  return counts;
}
