import { apiRequest } from "./api";

export function getCustomerProfile() {
  return apiRequest("/customers/me", { authenticated: true });
}

export function updateCustomerProfile(profile) {
  return apiRequest("/customers/me", {
    method: "PATCH",
    body: profile,
    authenticated: true,
  });
}

export function getCustomerShoppingPreferences() {
  return apiRequest("/customers/me/shopping-preferences", { authenticated: true });
}

export function updateCustomerShoppingPreferences(shoppingMode) {
  return apiRequest("/customers/me/shopping-preferences", {
    method: "PATCH",
    body: { shoppingMode },
    authenticated: true,
  });
}

export function activateCustomerEliteMembership() {
  return apiRequest("/customers/me/elite-membership", {
    method: "POST",
    authenticated: true,
  });
}

export function getCustomerAddresses() {
  return apiRequest("/customers/me/addresses", { authenticated: true });
}

export function saveCustomerAddress(address) {
  const isUpdate = Boolean(address.id);
  return apiRequest(
    isUpdate
      ? `/customers/me/addresses/${address.id}`
      : "/customers/me/addresses",
    {
      method: isUpdate ? "PATCH" : "POST",
      body: {
        house: address.house,
        street: address.street,
        landmark: address.landmark || "",
        city: address.city,
        state: address.state,
        pinCode: address.pinCode,
        label: address.label || "Other",
        isDefault: Boolean(address.isDefault),
      },
      authenticated: true,
    },
  );
}

export function deleteCustomerAddress(addressId) {
  return apiRequest(`/customers/me/addresses/${addressId}`, {
    method: "DELETE",
    authenticated: true,
  });
}

export function changeCustomerPassword(passwords) {
  return apiRequest("/customers/me/password", {
    method: "PATCH",
    body: passwords,
    authenticated: true,
  });
}

export function deactivateCustomerAccount(currentPassword) {
  return apiRequest("/customers/me/deactivate", {
    method: "POST",
    body: { currentPassword },
    authenticated: true,
  });
}

export function deleteCustomerAccount(currentPassword, confirmation) {
  return apiRequest("/customers/me/account", {
    method: "DELETE",
    body: { currentPassword, confirmation },
    authenticated: true,
  });
}
