import { apiRequest } from "./api.js";
import { mapDatabaseProduct } from "./catalogueMapper.js";

export function getProducts(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return apiRequest(`/products${query ? `?${query}` : ""}`);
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
