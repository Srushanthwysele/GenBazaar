export function isValidSellerAgreementAcceptance(acceptance, expectedVersion) {
  return acceptance?.version === expectedVersion
    && typeof acceptance.acceptedAt === "string"
    && Number.isFinite(Date.parse(acceptance.acceptedAt));
}

export function areSellerDeclarationsComplete({
  sellerChecklistAcknowledged,
  sellerDeclarationAccepted,
  sellerAuthorised,
  eSignConsent,
  agreementAccepted,
  healthcareSelected,
  healthLegalDeclaration,
  restrictedDrugDeclaration,
}) {
  return Boolean(
    sellerChecklistAcknowledged
    && sellerDeclarationAccepted
    && sellerAuthorised
    && eSignConsent
    && agreementAccepted
    && (!healthcareSelected || (healthLegalDeclaration && restrictedDrugDeclaration))
  );
}

export function isValidSellerSignatureCapture({ signatureData, signatureReference, signatureCapturedAt }) {
  return typeof signatureData === "string"
    && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(signatureData)
    && typeof signatureReference === "string"
    && signatureReference.trim().length > 0
    && typeof signatureCapturedAt === "string"
    && Number.isFinite(Date.parse(signatureCapturedAt));
}
