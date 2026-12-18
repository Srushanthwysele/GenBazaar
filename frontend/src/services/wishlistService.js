import { apiRequest } from "./api.js";
export { wishlistEntryFromApi } from "./wishlistEntryMapper.js";

export function getCustomerWishlist() {
  return apiRequest("/customers/me/wishlist", { authenticated: true });
}

export function addCustomerWishlistItem(productId) {
  return apiRequest(`/customers/me/wishlist/${encodeURIComponent(productId)}`, {
    method: "POST",
    authenticated: true,
  });
}

export function removeCustomerWishlistItem(productId) {
  return apiRequest(`/customers/me/wishlist/${encodeURIComponent(productId)}`, {
    method: "DELETE",
    authenticated: true,
  });
}
