import { apiRequest } from "../../services/api";

export function getAdminDashboard() {
  return apiRequest("/admin/dashboard", { authenticated: true });
}

export function listAdminAuditLogs() {
  return apiRequest("/admin/audit", { authenticated: true });
}

export function listAdminCustomers() {
  return apiRequest("/admin/customers", { authenticated: true });
}

export function updateAdminCustomerStatus(customerId, status, details = {}) {
  return apiRequest(`/admin/customers/${customerId}/status`, {
    method: "PATCH",
    body: { status, ...details },
    authenticated: true,
  });
}

export function listAdminSellers() {
  return apiRequest("/admin/sellers", { authenticated: true });
}

export function updateAdminSellerStatus(sellerId, action, details = {}) {
  return apiRequest(`/admin/sellers/${sellerId}/status`, {
    method: "PATCH",
    body: { action, ...details },
    authenticated: true,
  });
}

export function downloadAdminSellerDocument(sellerId, documentId) {
  return apiRequest(`/admin/sellers/${sellerId}/documents/${documentId}`, { authenticated: true });
}

export function reviewAdminSellerDocument(sellerId, documentId, status, reason = "") {
  return apiRequest(`/admin/sellers/${sellerId}/documents/${documentId}`, {
    method: "PATCH",
    body: { status, reason },
    authenticated: true,
  });
}
