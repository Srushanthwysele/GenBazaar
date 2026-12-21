import { apiRequest } from "./api.js";

export function getCustomerCart() {
  return apiRequest("/cart", { authenticated: true });
}

export function addCustomerCartItem(productId, quantity = 1) {
  return apiRequest("/cart/items", {
    method: "POST",
    body: { productId, quantity },
    authenticated: true,
  });
}

export function synchronizeGuestCart(items) {
  return apiRequest("/cart/sync", {
    method: "POST",
    body: { items },
    authenticated: true,
  });
}

export function updateCustomerCartItem(itemId, quantity, expectedCartUpdatedAt) {
  return apiRequest(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: "PATCH",
    body: { quantity, expectedCartUpdatedAt },
    authenticated: true,
  });
}

export function removeCustomerCartItem(itemId) {
  return apiRequest(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    authenticated: true,
  });
}

export function clearCustomerCart(expectedCartUpdatedAt) {
  return apiRequest("/cart", {
    method: "DELETE",
    body: { expectedCartUpdatedAt },
    authenticated: true,
  });
}
