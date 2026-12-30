import { apiRequest } from "./api";

export function getEliteAccessPolicy() {
  return apiRequest("/elite/policy");
}

export function updateCustomerEliteMembership(customerId, status) {
  return apiRequest(`/admin/customers/${encodeURIComponent(customerId)}/elite-membership`, {
    method: "PATCH",
    body: { status },
    authenticated: true,
  });
}
