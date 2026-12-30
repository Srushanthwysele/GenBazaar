import { apiRequest, resolveApiAssetUrl } from "./api.js";

const groupPath = (groupId) => `/shopping-groups/${encodeURIComponent(groupId)}`;

function mapGroupCart(cart) {
  return {
    ...cart,
    items: (cart.items ?? []).map((item) => ({
      ...item,
      image: resolveApiAssetUrl(item.image),
    })),
  };
}

export function getShoppingGroups() {
  return apiRequest("/shopping-groups", { authenticated: true });
}

export function createShoppingGroup(input) {
  return apiRequest("/shopping-groups", {
    method: "POST",
    body: input,
    authenticated: true,
  });
}

export function getShoppingGroup(groupId) {
  return apiRequest(groupPath(groupId), { authenticated: true });
}

export function discoverShoppingGroups(areaCode) {
  return apiRequest(`/shopping-groups/discover?areaCode=${encodeURIComponent(areaCode)}`, {
    authenticated: true,
  });
}

export function joinShoppingGroup(invitationCode) {
  return apiRequest("/shopping-groups/join", {
    method: "POST",
    body: { invitationCode },
    authenticated: true,
  });
}

export function joinPublicShoppingGroup(groupId, areaCode) {
  return apiRequest(`${groupPath(groupId)}/join`, {
    method: "POST",
    body: { areaCode },
    authenticated: true,
  });
}

export function createGroupInvitation(groupId, options = {}) {
  return apiRequest(`${groupPath(groupId)}/invitations`, {
    method: "POST",
    body: options,
    authenticated: true,
  });
}

export function leaveShoppingGroup(groupId) {
  return apiRequest(`${groupPath(groupId)}/membership`, {
    method: "DELETE",
    authenticated: true,
  });
}

export function archiveShoppingGroup(groupId) {
  return apiRequest(`${groupPath(groupId)}/archive`, {
    method: "POST",
    authenticated: true,
  });
}

export function getGroupCart(groupId) {
  return apiRequest(`${groupPath(groupId)}/cart`, { authenticated: true }).then(mapGroupCart);
}

export function addGroupCartItem(groupId, productId, quantity = 1, variantId) {
  return apiRequest(`${groupPath(groupId)}/cart/items`, {
    method: "POST",
    body: { productId, quantity, ...(variantId ? { variantId } : {}) },
    authenticated: true,
  }).then(mapGroupCart);
}

export function updateGroupCartItem(groupId, itemId, quantity) {
  return apiRequest(`${groupPath(groupId)}/cart/items/${encodeURIComponent(itemId)}`, {
    method: "PATCH",
    body: { quantity },
    authenticated: true,
  }).then(mapGroupCart);
}

export function removeGroupCartItem(groupId, itemId) {
  return apiRequest(`${groupPath(groupId)}/cart/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    authenticated: true,
  }).then(mapGroupCart);
}

export function getGroupPolls(groupId) {
  return apiRequest(`${groupPath(groupId)}/polls`, { authenticated: true });
}

export function createGroupPoll(groupId, question, options) {
  return apiRequest(`${groupPath(groupId)}/polls`, {
    method: "POST",
    body: { question, options },
    authenticated: true,
  });
}

export function voteOnGroupPoll(groupId, pollId, optionId) {
  return apiRequest(`${groupPath(groupId)}/polls/${encodeURIComponent(pollId)}/votes`, {
    method: "POST",
    body: { optionId },
    authenticated: true,
  });
}

export function closeGroupPoll(groupId, pollId) {
  return apiRequest(`${groupPath(groupId)}/polls/${encodeURIComponent(pollId)}/close`, {
    method: "POST",
    authenticated: true,
  });
}

export function getGroupRecommendations(groupId) {
  return apiRequest(`${groupPath(groupId)}/recommendations`, {
    authenticated: true,
  }).then((result) => ({
    ...result,
    items: (result.items ?? []).map((item) => ({
      ...item,
      image: resolveApiAssetUrl(item.image),
    })),
  }));
}

export function checkoutShoppingGroup(groupId, input) {
  return apiRequest(`${groupPath(groupId)}/checkout`, {
    method: "POST",
    body: input,
    authenticated: true,
  });
}

export function quoteShoppingGroupCheckout(groupId, addressId) {
  return apiRequest(`${groupPath(groupId)}/checkout/quote`, {
    method: "POST",
    body: { addressId },
    authenticated: true,
  });
}

export function getGroupOrders(groupId) {
  const query = groupId ? `?groupId=${encodeURIComponent(groupId)}` : "";
  return apiRequest(`/shopping-groups/orders${query}`, { authenticated: true });
}

export function getGroupSavings() {
  return apiRequest("/shopping-groups/savings", { authenticated: true });
}
