import { apiRequest } from "../../services/api.js";

export function getSellerVerification() {
  return apiRequest("/verification/me", { authenticated: true });
}

export function getSellerVerificationRequirements() {
  return apiRequest("/verification/me/requirements", { authenticated: true });
}

export function uploadSellerVerificationDocument(type, file) {
  const body = new FormData();
  body.append("documentType", type);
  body.append("file", file, file.name);
  return apiRequest("/sellers/me/documents", {
    method: "POST",
    body,
    authenticated: true,
  });
}

export function replaceSellerVerificationDocument(documentId, file) {
  const body = new FormData();
  body.append("file", file, file.name);
  return apiRequest(
    `/verification/me/documents/${encodeURIComponent(documentId)}/replace`,
    {
      method: "POST",
      body,
      authenticated: true,
    },
  );
}

export function submitSellerVerification() {
  return apiRequest("/verification/me/submit", {
    method: "POST",
    authenticated: true,
  });
}

export function listAdminVerificationSubmissions() {
  return apiRequest("/admin/verification", { authenticated: true });
}

export function reviewAdminVerificationDocument(
  documentId,
  status,
  reason = "",
) {
  return apiRequest(
    `/admin/verification/documents/${encodeURIComponent(documentId)}/review`,
    {
      method: "PATCH",
      body: { status, reason },
      authenticated: true,
    },
  );
}

export function reviewAdminVerificationSubmission(
  submissionId,
  status,
  reason = "",
) {
  return apiRequest(
    `/admin/verification/${encodeURIComponent(submissionId)}/review`,
    {
      method: "PATCH",
      body: { status, reason },
      authenticated: true,
    },
  );
}

export function getAdminVerificationDocument(sellerId, documentId) {
  return apiRequest(
    `/admin/sellers/${encodeURIComponent(sellerId)}/documents/${encodeURIComponent(documentId)}`,
    {
      authenticated: true,
      responseType: "blob",
    },
  );
}

export function getSellerVerificationDocument(documentId) {
  return apiRequest(
    `/verification/me/documents/${encodeURIComponent(documentId)}/content`,
    {
      authenticated: true,
      responseType: "blob",
    },
  );
}
