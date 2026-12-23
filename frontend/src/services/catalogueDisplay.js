export function resolveCatalogueDisplay(state, demoProducts) {
  if (state.status === "loading") {
    return { products: [], isDemoFallback: false };
  }
  if (state.status === "error") {
    return { products: demoProducts, isDemoFallback: true };
  }
  if (Array.isArray(state.items) && state.items.length === 0) {
    return { products: demoProducts, isDemoFallback: true };
  }
  return {
    products: Array.isArray(state.items) ? state.items : [],
    isDemoFallback: false,
  };
}
