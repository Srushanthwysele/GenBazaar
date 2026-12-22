import assert from "node:assert/strict";
import test from "node:test";
import {
  areSellerDeclarationsComplete,
  isValidSellerSignatureCapture,
  isValidSellerAgreementAcceptance,
} from "./agreementValidation.js";

const acceptedAgreement = { version: "demo-v1", acceptedAt: "2026-12-22T10:00:00.000Z" };
const acceptedDeclarations = {
  sellerChecklistAcknowledged: true,
  sellerDeclarationAccepted: true,
  sellerAuthorised: true,
  eSignConsent: true,
  agreementAccepted: true,
  healthcareSelected: false,
};

test("agreement acceptance requires the expected version and a valid timestamp", () => {
  assert.equal(isValidSellerAgreementAcceptance(acceptedAgreement, "demo-v1"), true);
  assert.equal(isValidSellerAgreementAcceptance({ ...acceptedAgreement, version: "old" }, "demo-v1"), false);
  assert.equal(isValidSellerAgreementAcceptance({ ...acceptedAgreement, acceptedAt: "invalid" }, "demo-v1"), false);
});

test("agreement continuation requires each declaration and applicable healthcare statements", () => {
  assert.equal(areSellerDeclarationsComplete(acceptedDeclarations), true);
  assert.equal(areSellerDeclarationsComplete({ ...acceptedDeclarations, eSignConsent: false }), false);
  assert.equal(areSellerDeclarationsComplete({ ...acceptedDeclarations, agreementAccepted: false }), false);
  assert.equal(areSellerDeclarationsComplete({
    ...acceptedDeclarations,
    healthcareSelected: true,
    healthLegalDeclaration: true,
    restrictedDrugDeclaration: false,
  }), false);
});

test("seller signature submission requires a PNG capture, reference and timestamp", () => {
  const capture = {
    signatureData: "data:image/png;base64,iVBORw0KGgo=",
    signatureReference: "DM-TEST",
    signatureCapturedAt: "2026-12-22T10:00:00.000Z",
  };
  assert.equal(isValidSellerSignatureCapture(capture), true);
  assert.equal(isValidSellerSignatureCapture({ ...capture, signatureReference: "" }), false);
  assert.equal(isValidSellerSignatureCapture({ ...capture, signatureData: "data:image/png;base64,not base64" }), false);
  assert.equal(isValidSellerSignatureCapture({ ...capture, signatureCapturedAt: null }), false);
});
