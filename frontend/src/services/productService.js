import { apiRequest } from "./api.js";
import { mapDatabaseProduct } from "./catalogueMapper.js";

export function getProducts(params = {}, { authenticated = false } = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return apiRequest(`/products${query ? `?${query}` : ""}`, { authenticated });
}

export async function getCatalogue(load = getProducts) {
  const items = [];
  for (let page = 1; ; page++) {
    const result = await load({ page, limit: 100 });
    if (!Array.isArray(result?.items) || !Number.isInteger(result.totalPages)
        || result.page !== page || result.totalPages < 0) {
      throw new Error("Products could not be loaded. Please try again.");
    }
    items.push(...result.items);
    if (page >= result.totalPages) return items.map(mapDatabaseProduct);
  }
}

export function getProductCategories() {
  return apiRequest("/products/categories");
}

export function getFeaturedProducts() {
  return apiRequest("/products/featured");
}

export function getProductById(id) {
  return apiRequest(`/products/${encodeURIComponent(id)}`).then(mapDatabaseProduct);
}

export function getProductRecommendations(id) {
  return apiRequest(`/products/${encodeURIComponent(id)}/recommendations`).then(
    (products) => products.map(mapDatabaseProduct),
  );
}
