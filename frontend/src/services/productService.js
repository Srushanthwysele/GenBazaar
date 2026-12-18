import { apiRequest } from "./api.js";

export function getProductById(id) {
  return apiRequest(`/products/${encodeURIComponent(id)}`);
}

export function getProductRecommendations(id) {
  return apiRequest(`/products/${encodeURIComponent(id)}/recommendations`);
}
