// The API state remains separate so a failed request never becomes a successful empty response.
export function resolveCatalogueDisplay(state, demoProducts = [], preferDemo = false) {
  if (preferDemo) {
    return { products: demoProducts, isDemoFallback: demoProducts.length > 0 };
  }
  if (state.status === "loading") return { products: [], isDemoFallback: false };
  const items = Array.isArray(state.items) ? state.items : [];
  if (items.length) return { products: items, isDemoFallback: false };
  const useDemo = demoProducts.length > 0 && state.status === "error";
  return { products: useDemo ? demoProducts : [], isDemoFallback: useDemo };
}

export function categoryCounts(products) {
  const counts = new Map();
  for (const product of products) {
    counts.set(product.categoryId, (counts.get(product.categoryId) || 0) + 1);
  }
  return counts;
}
