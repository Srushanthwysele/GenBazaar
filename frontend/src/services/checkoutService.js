import { apiRequest } from "./api.js";
export { getCheckoutRequestId, clearCheckoutRequestId } from "./checkoutRequest.js";

export function getCheckoutOptions(pinCode = "") {
  const query = pinCode ? `?pinCode=${encodeURIComponent(pinCode)}` : "";
  return apiRequest(`/checkout/options${query}`, { authenticated: true });
}

function serializeCart(items) {
  return items.map((item) => ({
    productId: String(item.id),
    ...(item.variantId ? { variantId: String(item.variantId) } : {}),
    quantity: Number(item.quantity),
  }));
}

export function getCheckoutQuote({ addressId, items, couponCode = "" }) {
  return apiRequest("/checkout/quote", {
    method: "POST",
    body: {
      addressId,
      items: serializeCart(items),
      ...(couponCode ? { couponCode } : {}),
    },
    authenticated: true,
  });
}

export function createCheckoutOrder({
  requestId,
  addressId,
  items,
  recipientName,
  recipientPhone,
  paymentMethod,
}) {
  return apiRequest("/checkout/orders", {
    method: "POST",
    body: {
      requestId,
      addressId,
      items: serializeCart(items),
      recipientName,
      recipientPhone,
      paymentMethod,
    },
    authenticated: true,
  });
}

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
