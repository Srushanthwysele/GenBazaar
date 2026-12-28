import { apiRequest } from "./api.js";

function queryString(filters = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim()) {
      query.set(key, String(value).trim());
    }
  }
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

export function getSellerOrders(filters) {
  return apiRequest(`/seller/orders${queryString(filters)}`, {
    authenticated: true,
  });
}

export function getSellerOrder(sellerOrderId) {
  return apiRequest(`/seller/orders/${encodeURIComponent(sellerOrderId)}`, {
    authenticated: true,
  });
}

export function rejectSellerOrder(sellerOrderId, reason) {
  return apiRequest(
    `/seller/orders/${encodeURIComponent(sellerOrderId)}/reject`,
    {
      method: "POST",
      body: { reason },
      authenticated: true,
    },
  );
}
