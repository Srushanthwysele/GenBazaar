import { requiredDocs, SELLER_AGREEMENT_VERSION } from "../modules/seller/verificationConfig.js";

let submissions = [];
const listeners = new Set();
const DRAFT_KEY = "genbazaar:seller-registration-draft";
const EMAIL_OTP_TTL_MS = 5 * 60 * 1000;
const EMAIL_OTP_MAX_ATTEMPTS = 5;
const emailOtpChallenges = new Map();
const verifiedEmails = new Set();

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function assertAgreementAcceptance(agreementAcceptance) {
  if (
    agreementAcceptance?.version !== SELLER_AGREEMENT_VERSION
    || !agreementAcceptance.acceptedAt
    || !Number.isFinite(Date.parse(agreementAcceptance.acceptedAt))
  ) {
    throw new Error("Accept the current Seller Agreement / Marketplace Terms before submitting.");
  }
}

function readDraft() {
  try {
    const stored = localStorage.getItem(DRAFT_KEY);
    if (!stored) return null;
    const draft = JSON.parse(stored);
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
      throw new Error("The saved draft has an invalid format.");
    }
    return draft;
  } catch (error) {
    throw new Error(`Could not read the seller draft: ${error.message}`);
  }
}

function saveDraft(draft) {
  const savedDraft = {
    sellerType: draft.sellerType || "",
    selectedProductTypes: [...(draft.selectedProductTypes || [])],
    conditionalIds: [...(draft.conditionalIds || [])],
    sellerChecklistAcknowledged: Boolean(draft.sellerChecklistAcknowledged),
    sellerDeclarationAccepted: Boolean(draft.sellerDeclarationAccepted),
    agreementAcceptance: draft.agreementAcceptance
      ? { version: draft.agreementAcceptance.version, acceptedAt: draft.agreementAcceptance.acceptedAt }
      : null,
    account: {
      name: draft.account?.name || "",
      email: draft.account?.email || "",
    },
    savedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(savedDraft));
    return savedDraft;
  } catch (error) {
    throw new Error(`Could not save the seller draft: ${error.message}`);
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    throw new Error(`Could not clear the seller draft: ${error.message}`);
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function getFilesByDocumentId(uploadedFiles, documentId) {
  const files = uploadedFiles[documentId];
  return Array.isArray(files) ? files : files ? [files] : [];
}

function describeFiles(files) {
  return files.map((file) => ({
    name: file.name,
    type: file.type,
    size: file.size,
  }));
}

const mockSellerVerificationAdapter = {
  label: "Mock adapter — email OTPs are not sent; files are not uploaded or stored",

  async requestDemoEmailOtp(email) {
    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail)) throw new Error("Enter a valid email address.");
    const [randomValue] = crypto.getRandomValues(new Uint32Array(1));
    const code = String(randomValue % 1000000).padStart(6, "0");
    emailOtpChallenges.set(normalizedEmail, {
      code,
      expiresAt: Date.now() + EMAIL_OTP_TTL_MS,
      attempts: 0,
    });
    verifiedEmails.delete(normalizedEmail);
    return { email: normalizedEmail, code };
  },

  async verifyDemoEmailOtp(email, code) {
    const normalizedEmail = normalizeEmail(email);
    const challenge = emailOtpChallenges.get(normalizedEmail);
    if (!challenge) throw new Error("Request a new demo OTP for this email address.");
    if (Date.now() > challenge.expiresAt) {
      emailOtpChallenges.delete(normalizedEmail);
      throw new Error("This OTP has expired. Request a new one.");
    }
    if (challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
      emailOtpChallenges.delete(normalizedEmail);
      throw new Error("Too many incorrect attempts. Request a new OTP.");
    }
    challenge.attempts += 1;
    if (code !== challenge.code) {
      if (challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS) emailOtpChallenges.delete(normalizedEmail);
      throw new Error("The OTP is incorrect. Check the code and try again.");
    }
    emailOtpChallenges.delete(normalizedEmail);
    verifiedEmails.add(normalizedEmail);
    return { email: normalizedEmail, verifiedAt: new Date().toISOString() };
  },

  isDemoEmailVerified(email) {
    return verifiedEmails.has(normalizeEmail(email));
  },

  async submitVerification(input) {
    assertAgreementAcceptance(input.agreementAcceptance);
    const email = normalizeEmail(input.email);
    if (!isValidEmail(email)) throw new Error("Enter a valid account email address.");
    const previous = submissions.find((submission) => submission.sellerId === input.sellerId);
    const previousEmailVerified = previous?.emailVerified && normalizeEmail(previous.email) === email;
    if (!verifiedEmails.has(email) && !previousEmailVerified) {
      throw new Error("Verify your account email with an OTP before submitting.");
    }
    const required = requiredDocs(input.sellerType, input.conditionalIds, input.selectedProductTypes);
    const previousDocuments = new Map((previous?.documents || []).map((document) => [document.id, document]));
    const optional = (input.optionalDocuments || []).filter((document) => (
      getFilesByDocumentId(input.uploadedFiles, document.id).length > 0
      || previousDocuments.get(document.id)?.status === "approved"
    ));
    const allDocumentDefinitions = [...required, ...optional];

    const documents = allDocumentDefinitions.map((definition) => {
      const newFiles = getFilesByDocumentId(input.uploadedFiles, definition.id);
      const previousDocument = previousDocuments.get(definition.id);
      if (newFiles.length > 0) {
        return { ...definition, files: describeFiles(newFiles), status: "pending" };
      }
      if (previousDocument?.status === "approved") return previousDocument;
      return { ...definition, files: [], status: "pending" };
    });
    const activeDocumentIds = new Set(allDocumentDefinitions.map((document) => document.id));
    previousDocuments.forEach((document) => {
      if (document.status === "approved" && !activeDocumentIds.has(document.id)) documents.push(document);
    });

    const missingDocuments = required.filter((document) => {
      const submitted = documents.find((item) => item.id === document.id);
      return !submitted?.files.length && submitted?.status !== "approved";
    });
    if (missingDocuments.length > 0) {
      throw new Error(`Upload every required document before submitting: ${missingDocuments.map((document) => document.label).join(", ")}.`);
    }

    const submission = {
      id: previous?.id || crypto.randomUUID(),
      sellerId: input.sellerId,
      sellerName: input.sellerName,
      email,
      emailVerified: true,
      sellerType: input.sellerType,
      selectedProductTypes: [...input.selectedProductTypes],
      conditionalIds: [...input.conditionalIds],
      agreementAcceptance: { ...input.agreementAcceptance },
      documents,
      status: "pending",
      reviewReason: "",
      updatedAt: new Date().toISOString(),
    };
    submissions = previous
      ? submissions.map((item) => item.id === previous.id ? submission : item)
      : [...submissions, submission];
    notify();
    return submission;
  },

  async reviewSubmission(submissionId, action, reason = "") {
    const supportedActions = new Set(["approved", "rejected", "changes_requested"]);
    if (!supportedActions.has(action)) throw new Error("Choose a valid verification decision.");
    if (action !== "approved" && !reason.trim()) throw new Error("A reason is required for this decision.");

    const submission = submissions.find((item) => item.id === submissionId);
    if (!submission) throw new Error("This demo submission is no longer available.");

    const updated = {
      ...submission,
      status: action,
      reviewReason: action === "approved" ? "" : reason.trim(),
      updatedAt: new Date().toISOString(),
      documents: action === "approved"
        ? submission.documents.map((document) => ({ ...document, status: "approved" }))
        : submission.documents,
    };
    submissions = submissions.map((item) => item.id === submissionId ? updated : item);
    notify();
    return updated;
  },
};

export const sellerService = {
  adapterLabel: mockSellerVerificationAdapter.label,
  getDraft: readDraft,
  saveDraft,
  clearDraft,
  requestDemoEmailOtp: (email) => mockSellerVerificationAdapter.requestDemoEmailOtp(email),
  verifyDemoEmailOtp: (email, code) => mockSellerVerificationAdapter.verifyDemoEmailOtp(email, code),
  isDemoEmailVerified: (email) => mockSellerVerificationAdapter.isDemoEmailVerified(email),
  submitVerification: (input) => mockSellerVerificationAdapter.submitVerification(input),
  reviewSubmission: (submissionId, action, reason) => mockSellerVerificationAdapter.reviewSubmission(submissionId, action, reason),
  getSubmissions: () => submissions,
  getSubmissionBySellerId: (sellerId) => submissions.find((item) => item.sellerId === sellerId) || null,
  hasApprovedDocument: (sellerId, documentId) => {
    const submission = submissions.find((item) => item.sellerId === sellerId);
    return Boolean(submission?.documents.some((document) => document.id === documentId && document.status === "approved"));
  },
  subscribe: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
