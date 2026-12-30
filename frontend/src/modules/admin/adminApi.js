import { apiRequest } from "../../services/api";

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

export function updateAdminEliteMembership(customerId, status) {
  return apiRequest(`/admin/customers/${encodeURIComponent(customerId)}/elite-membership`, {
    method: "PATCH",
    body: { status },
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

export function listAdminBusinessActivationRequests() {
  return apiRequest("/admin/business-activation-requests", {
    authenticated: true,
  });
}

export function reviewAdminBusinessActivation(businessId, decision, reason) {
  return apiRequest(`/admin/businesses/${encodeURIComponent(businessId)}/activation`, {
    method: "PATCH",
    body: { decision, ...(reason ? { reason } : {}) },
    authenticated: true,
  });
}

export function getAdminDashboard() {
  return apiRequest("/admin/dashboard", { authenticated: true });
}

export function listAdminProducts() {
  return apiRequest("/admin/products", { authenticated: true });
}

export function updateAdminProductStatus(productId, status, reason, expectedUpdatedAt) {
  return apiRequest(`/admin/products/${productId}/status`, {
    method: "PATCH",
    body: {
      status,
      expectedUpdatedAt,
      ...(reason ? { reason } : {}),
    },
    authenticated: true,
  });
}

export function updateAdminProductCollectionTier(productId, collectionTier, expectedUpdatedAt) {
  return apiRequest(`/admin/products/${productId}/collection-tier`, {
    method: "PATCH",
    body: { collectionTier, expectedUpdatedAt },
    authenticated: true,
  });
}

export function listAdminCategories() {
  return apiRequest("/admin/categories", { authenticated: true });
}

export function createAdminCategory(category) {
  return apiRequest("/admin/categories", {
    method: "POST",
    body: category,
    authenticated: true,
  });
}

export function updateAdminCategory(categoryId, category) {
  return apiRequest(`/admin/categories/${encodeURIComponent(categoryId)}`, {
    method: "PATCH",
    body: category,
    authenticated: true,
  });
}

export function updateAdminCategoryStatus(categoryId, active) {
  return apiRequest(`/admin/categories/${encodeURIComponent(categoryId)}/status`, {
    method: "PATCH",
    body: { active },
    authenticated: true,
  });
}

export function reorderAdminCategories(parentId, categoryIds) {
  return apiRequest("/admin/categories/reorder", {
    method: "PATCH",
    body: { parentId, categoryIds },
    authenticated: true,
  });
}

export function listAdminOrders() {
  return apiRequest("/admin/orders", { authenticated: true });
}

export function getAdminReports() {
  return apiRequest("/admin/reports", { authenticated: true });
}

export function listAdminAuditLogs() {
  return apiRequest("/admin/audit", { authenticated: true });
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
