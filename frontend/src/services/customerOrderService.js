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

export function getCustomerOrders(filters) {
  return apiRequest(`/customers/me/orders${queryString(filters)}`, {
    authenticated: true,
  });
}

export function getCustomerOrder(orderId) {
  return apiRequest(`/customers/me/orders/${encodeURIComponent(orderId)}`, {
    authenticated: true,
  });
}

export function cancelCustomerOrder(orderId, reason) {
  return apiRequest(
    `/customers/me/orders/${encodeURIComponent(orderId)}/cancel`,
    {
      method: "POST",
      body: reason ? { reason } : {},
      authenticated: true,
    },
  );
}
