import { repairMojibakeData } from "../utils/textEncoding.js";

const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || "http://localhost:3000/api/v1"
).replace(/\/+$/, "");
const SESSION_KEY = "genbazaar:demo-session";
const ACCESS_TOKEN_KEY = "genbazaar:access-token";
const REFRESH_TOKEN_KEY = "genbazaar:refresh-token";

export function getApiUrl(path) {
  return `${API_BASE_URL}${path}`;
}

export function resolveApiAssetUrl(url) {
  if (typeof url !== "string" || !url.startsWith("/media/")) return url;
  return `${API_BASE_URL}${url}`;
}

function readStoredSession() {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function writeTokens(result) {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
  sessionStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
  const session = readStoredSession();
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    ...(session?.mode === "api" ? session : {}),
    mode: "api",
    id: result.user.id,
    role: result.user.role,
    user: result.user,
  }));
}

function removeApiTokens() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function send(path, { method = "GET", body, accessToken, responseType } = {}) {
  const headers = { Accept: "application/json" };
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const requestUrl = getApiUrl(path);
  const requestBody =
    body === undefined ? undefined : isFormData ? body : JSON.stringify(body);

  let response;
  try {
    response = await fetch(requestUrl, {
      method,
      headers,
      body: requestBody,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Cannot reach the GenBazaar API at ${API_BASE_URL}. Check that the backend is running and its CORS_ORIGINS allows this frontend.`,
      );
    }
    throw error;
  }
  if (response.status === 204) return null;
  if (response.ok && responseType === "blob") return response.blob();

  const contentType = response.headers.get("content-type") || "";
  const parsedPayload = contentType.includes("application/json")
    ? await response.json()
    : contentType.includes("application/pdf") || contentType.startsWith("image/")
      ? await response.blob()
    : await response.text();
  const payload = typeof Blob !== "undefined" && parsedPayload instanceof Blob
    ? parsedPayload
    : repairMojibakeData(parsedPayload);
  if (!response.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(" ")
      : payload?.message || payload?.detail || `Request failed (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function apiRequest(path, {
  method,
  body,
  authenticated = false,
  retry = true,
  responseType,
} = {}) {
  const accessToken = authenticated ? sessionStorage.getItem(ACCESS_TOKEN_KEY) : null;
  try {
    return await send(path, { method, body, accessToken, responseType });
  } catch (error) {
    if (
      !(error instanceof Error)
      || error.status !== 401
      || !authenticated
      || !retry
      || path === "/auth/refresh"
      || path === "/auth/logout"
      || !sessionStorage.getItem(REFRESH_TOKEN_KEY)
    ) {
      throw error;
    }

    try {
      const refreshed = await send("/auth/refresh", {
        method: "POST",
        body: { refreshToken: sessionStorage.getItem(REFRESH_TOKEN_KEY) },
      });
      writeTokens(refreshed);
    } catch (refreshError) {
      removeApiTokens();
      throw refreshError;
    }
    return apiRequest(path, { method, body, authenticated, retry: false, responseType });
  }
}

export function saveApiSession(result) {
  writeTokens(result);
  return result.user;
}

export function hasApiSession() {
  return Boolean(
    readStoredSession()?.mode === "api"
    && sessionStorage.getItem(REFRESH_TOKEN_KEY),
  );
}

export function isBackendSession() {
  return readStoredSession()?.mode === "api";
}

export function updateApiSessionUser(user) {
  const session = readStoredSession();
  if (session?.mode !== "api") return;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, user }));
}

export function clearApiTokens() {
  removeApiTokens();
}

export function getRefreshToken() {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY);
}
