import { apiRequest } from "./api.js";

export function createCheckout(input) {
  return apiRequest("/checkout", {
    method: "POST",
    body: input,
    authenticated: true,
  });
}

export function getCheckout(orderId) {
  return apiRequest(`/checkout/${encodeURIComponent(orderId)}`, {
    authenticated: true,
  });
}

export function cancelCheckout(orderId) {
  return apiRequest(`/checkout/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
    authenticated: true,
  });
}

