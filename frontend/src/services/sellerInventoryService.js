import { apiRequest } from "./api.js";

export function getSellerInventory() {
  return apiRequest("/seller/inventory", { authenticated: true });
}

export function getSellerInventoryItem(productId) {
  return apiRequest(`/seller/inventory/${encodeURIComponent(productId)}`, {
    authenticated: true,
  });
}

export function updateSellerInventoryItem(productId, input) {
  return apiRequest(`/seller/inventory/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    body: input,
    authenticated: true,
  });
}
