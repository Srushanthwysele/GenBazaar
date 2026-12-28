import { apiRequest } from "./api.js";

function queryString(filters = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim()) {
      query.set(key, String(value).trim());
    }
  }
  return query.toString();
}

function dashboardRequest(path, filters, signal) {
  const query = queryString(filters);
  return apiRequest(`${path}${query ? `?${query}` : ""}`, {
    authenticated: true,
    signal,
  });
}

export function getSellerDashboardSummary(filters, signal) {
  return dashboardRequest("/seller/dashboard/summary", filters, signal);
}

export function getSellerDashboardOrders(filters, signal) {
  return dashboardRequest("/seller/dashboard/recent-orders", filters, signal);
}
