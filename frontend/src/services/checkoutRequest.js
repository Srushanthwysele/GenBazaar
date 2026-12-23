const CHECKOUT_REQUEST_PREFIX = "genbazaar:checkout-request:";

function requestStorageKey(scope) {
  return `${CHECKOUT_REQUEST_PREFIX}${encodeURIComponent(scope)}`;
}

export function getCheckoutRequestId(scope) {
  const key = requestStorageKey(scope);
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const requestId = globalThis.crypto?.randomUUID?.();
  if (!requestId) throw new Error("Secure checkout is unavailable in this browser.");
  sessionStorage.setItem(key, requestId);
  return requestId;
}

export function clearCheckoutRequestId(scope) {
  sessionStorage.removeItem(requestStorageKey(scope));
}
