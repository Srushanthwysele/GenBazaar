import { GST_CONDITION_IDS, HEALTH_TYPES, SELLER_AGREEMENT_VERSION, isFutureLicenceDate, sellerDocumentRequirements } from "../modules/seller/verificationConfig.js";
import { repairMojibakeData } from "../utils/textEncoding";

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
    const parsed = JSON.parse(stored);
    const draft = repairMojibakeData(parsed);
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
      throw new Error("The saved draft has an invalid format.");
    }
    if (JSON.stringify(draft) !== JSON.stringify(parsed)) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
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
    selectedHealthTypes: [...(draft.selectedHealthTypes || [])],
    conditionalIds: [...(draft.conditionalIds || [])],
    healthFields: { ...(draft.healthFields || {}) },
    healthLegalDeclaration: Boolean(draft.healthLegalDeclaration),
    restrictedDrugDeclaration: Boolean(draft.restrictedDrugDeclaration),
    sellerChecklistAcknowledged: Boolean(draft.sellerChecklistAcknowledged),
    sellerDeclarationAccepted: Boolean(draft.sellerDeclarationAccepted),
    agreementAcceptance: draft.agreementAcceptance
      ? { version: draft.agreementAcceptance.version, acceptedAt: draft.agreementAcceptance.acceptedAt }
      : null,
    account: {
      name: draft.account?.name || "",
      email: draft.account?.email || "",
      businessName: draft.account?.businessName || "",
      phoneNumber: draft.account?.phoneNumber || "",
    },
    savedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(repairMojibakeData(savedDraft)));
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
  const files = uploadedFiles?.[documentId];
  return Array.isArray(files) ? files : files ? [files] : [];
}

function describeFiles(files) {
  const uploadedAt = new Date().toISOString();
  return files.map((file) => ({
    name: file.name,
    type: file.type,
    size: file.size,
    uploadedAt,
    fileReference: null,
  }));
}

function calculateOverallStatus(submission) {
  if (submission.selectedProductTypes?.includes("healthcare") && submission.healthcareReview?.status !== "approved") {
    return submission.healthcareReview?.status || "pending";
  }
  const required = submission.documents.filter((document) => document.required);
  if (required.some((document) => document.status === "rejected")) return "rejected";
  if (submission.gstEligibilityStatus === "rejected") return "rejected";
  if (required.some((document) => document.status === "changes_requested")) return "changes_requested";
  if (required.some((document) => document.status !== "approved")) return "pending";
  if (submission.gstEligibilityStatus === "pending") return "pending";
  return "approved";
}

function getLatestReviewReason(documents) {
  const document = documents.find((item) => (
    (item.required && ["changes_requested", "rejected"].includes(item.status))
    || (item.additional && item.status === "not_uploaded" && item.requestReason)
  ));
  return document?.adminRemarks || document?.requestReason || "";
}

function createSampleSubmission({ sellerId, sellerName, businessName, email, phoneNumber, status, submittedAt, businessAddress, description, statusReason = null, actionHistory = [] }) {
  const documentStatus = status === "suspended" ? "approved" : status;
  const documents = sellerDocumentRequirements("individual", [], ["general"]).map((definition) => {
    const reviewDate = documentStatus === "pending" ? null : submittedAt;
    const reviewReason = documentStatus === "rejected" ? statusReason?.reason || "Invalid documents" : "";
    return {
      id: definition.id,
      documentId: definition.id,
      sellerId,
      documentType: definition.id,
      documentName: definition.label,
      label: definition.label,
      fileName: `Demo sample: ${definition.label}`,
      files: [{ name: `Demo sample: ${definition.label}`, type: "application/pdf", size: 0, uploadedAt: submittedAt, fileReference: null }],
      fileReference: null,
      uploadedAt: submittedAt,
      required: definition.required,
      optional: !definition.required,
      additional: false,
      status: documentStatus,
      adminRemarks: reviewReason,
      reviewedBy: reviewDate ? "Verification Admin" : null,
      reviewDate,
      reviewHistory: reviewDate ? [{ decision: documentStatus, reason: reviewReason, reviewedBy: "Verification Admin", reviewDate }] : [],
    };
  });
  return {
    id: `SUB-${sellerId}`,
    sellerId,
    sellerName,
    businessName,
    email,
    phoneNumber,
    sellerType: "individual",
    selectedProductTypes: ["general"],
    conditionalIds: [],
    gstEligibilityStatus: "not_required",
    sellerChecklistAcknowledged: true,
    sellerDeclarationAccepted: true,
    agreementAcceptance: { version: SELLER_AGREEMENT_VERSION, acceptedAt: submittedAt },
    documents,
    status: status === "suspended" ? "approved" : status,
    adminStatus: status === "suspended" ? "suspended" : null,
    statusReason,
    actionHistory,
    businessAddress,
    description,
    reviewReason: statusReason?.reason || "",
    submittedAt,
    updatedAt: submittedAt,
  };
}

submissions = [
  createSampleSubmission({
    sellerId: "SEL-2101",
    sellerName: "Sanjana Rao",
    businessName: "Sunday Pantry",
    email: "sanjana.rao@example.test",
    phoneNumber: "+919876541001",
    status: "pending",
    submittedAt: "2026-10-12T09:00:00.000Z",
    businessAddress: "Indiranagar, Bengaluru",
    description: "Small-batch pantry goods made with local ingredients.",
  }),
  createSampleSubmission({
    sellerId: "SEL-2098",
    sellerName: "Aanya Iyer",
    businessName: "Earth & Form",
    email: "aanya.iyer@example.test",
    phoneNumber: "+919876541002",
    status: "approved",
    submittedAt: "2026-10-10T09:00:00.000Z",
    businessAddress: "Jubilee Hills, Hyderabad",
    description: "A neighborhood ceramics and homewares studio.",
    actionHistory: [{ action: "Approved", admin: "Verification Admin", date: "2026-10-12T11:30:00.000Z", reason: "Seller verification completed." }],
  }),
  createSampleSubmission({
    sellerId: "SEL-2092",
    sellerName: "Devika Sen",
    businessName: "The Woven Room",
    email: "devika.sen@example.test",
    phoneNumber: "+919876541003",
    status: "rejected",
    submittedAt: "2026-10-09T09:00:00.000Z",
    businessAddress: "Park Street, Kolkata",
    description: "Independent textiles and woven accessories.",
    statusReason: { reason: "Invalid documents", notes: "The submitted ownership documents could not be verified.", admin: "Verification Admin", date: "2026-10-11T13:15:00.000Z" },
    actionHistory: [{ action: "Rejected", admin: "Verification Admin", date: "2026-10-11T13:15:00.000Z", reason: "Invalid documents", notes: "The submitted ownership documents could not be verified." }],
  }),
  createSampleSubmission({
    sellerId: "SEL-2087",
    sellerName: "Ira Menon",
    businessName: "Quiet Leaf",
    email: "ira.menon@example.test",
    phoneNumber: "+919876541004",
    status: "suspended",
    submittedAt: "2026-10-08T09:00:00.000Z",
    businessAddress: "Panampilly Nagar, Kochi",
    description: "Botanical candles and calm home essentials.",
    statusReason: { reason: "Customer complaints", notes: "Repeated complaints about product condition.", admin: "Operations Admin", date: "2026-10-13T10:20:00.000Z" },
    actionHistory: [
      { action: "Approved", admin: "Verification Admin", date: "2026-10-10T11:30:00.000Z", reason: "Seller verification completed." },
      { action: "Suspended", admin: "Operations Admin", date: "2026-10-13T10:20:00.000Z", reason: "Customer complaints", notes: "Repeated complaints about product condition." },
    ],
  }),
];

const mockSellerVerificationAdapter = {
  label: "Mock adapter — email OTPs are not sent; files are not uploaded or stored",

  async requestDemoEmailOtp(email) {
    if (!import.meta.env.DEV) {
      throw new Error("Seller email verification is not configured. No email was sent.");
    }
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
    const conditionalIds = input.conditionalIds || [];
    if (GST_CONDITION_IDS.every((id) => conditionalIds.includes(id))) {
      throw new Error("Choose only one GST registration route.");
    }
    const previous = submissions.find((submission) => submission.sellerId === input.sellerId);
    const previousEmailVerified = previous?.emailVerified && normalizeEmail(previous.email) === email;
    if (!verifiedEmails.has(email) && !previousEmailVerified) {
      throw new Error("Verify your account email with an OTP before submitting.");
    }
    const previousDocuments = new Map((previous?.documents || []).map((document) => [document.id, document]));
    const selectedHealthTypes = input.selectedHealthTypes || [];
    const healthFields = input.healthFields || {};
    const healthcareSelected = (input.selectedProductTypes || []).includes("healthcare");
    if (healthcareSelected && (!selectedHealthTypes.length || !input.healthLegalDeclaration || !input.restrictedDrugDeclaration)) {
      throw new Error("Choose a healthcare product type and accept both healthcare declarations.");
    }
    if (healthcareSelected && selectedHealthTypes.includes("medicines")) {
      const missingField = HEALTH_TYPES.medicines.fields.find((field) => !String(healthFields[field.id] || "").trim());
      if (missingField) throw new Error(`Complete the required field: ${missingField.label}.`);
      if (!isFutureLicenceDate(healthFields.licenceValidityDate)) throw new Error("Drug licence validity date must be in the future.");
    }
    const configuredDocuments = sellerDocumentRequirements(input.sellerType, conditionalIds, input.selectedProductTypes, selectedHealthTypes);
    const optionalWithSubmission = configuredDocuments.filter((document) => !document.required && (
      getFilesByDocumentId(input.uploadedFiles, document.id).length > 0
      || previousDocuments.get(document.id)?.files?.length > 0
    ));
    const requestedAdditionalDocuments = [...previousDocuments.values()].filter((document) => document.additional);
    const documentDefinitions = [
      ...configuredDocuments.filter((document) => document.required),
      ...optionalWithSubmission,
      ...requestedAdditionalDocuments,
    ];
    const documentIds = new Set(documentDefinitions.map((document) => document.id));
    const documents = documentDefinitions.map((definition) => {
      const newFiles = getFilesByDocumentId(input.uploadedFiles, definition.id);
      const previousDocument = previousDocuments.get(definition.id);
      if (newFiles.length > 0) {
        const files = describeFiles(newFiles);
        return {
          ...previousDocument,
          id: previousDocument?.id || definition.id,
          documentId: previousDocument?.documentId || previousDocument?.id || definition.id,
          sellerId: input.sellerId,
          documentType: definition.documentType || definition.id,
          documentName: definition.documentName || definition.label,
          label: definition.label || definition.documentName,
          required: Boolean(definition.required),
          optional: !definition.required,
          additional: Boolean(definition.additional),
          files,
          fileName: files.map((file) => file.name).join(", "),
          fileReference: null,
          uploadedAt: files[files.length - 1].uploadedAt,
          status: "pending",
          adminRemarks: "",
          reviewedBy: null,
          reviewDate: null,
          reviewHistory: previousDocument?.reviewHistory || previousDocument?.history || [],
        };
      }
      if (previousDocument) {
        return {
          ...previousDocument,
          sellerId: input.sellerId,
          documentType: previousDocument.documentType || definition.id,
          documentName: previousDocument.documentName || definition.label,
          required: Boolean(definition.required),
          optional: !definition.required,
        };
      }
      return {
        id: definition.id,
        documentId: definition.id,
        sellerId: input.sellerId,
        documentType: definition.documentType || definition.id,
        documentName: definition.documentName || definition.label,
        label: definition.label,
        fileName: "",
        files: [],
        fileReference: null,
        uploadedAt: null,
        required: Boolean(definition.required),
        optional: !definition.required,
        additional: Boolean(definition.additional),
        status: "not_uploaded",
        adminRemarks: definition.requestReason || "",
        reviewedBy: definition.requestedBy || null,
        reviewDate: definition.requestedAt || null,
        reviewHistory: definition.reviewHistory || [],
      };
    });
    previousDocuments.forEach((document) => {
      if (!documentIds.has(document.id)) {
        documents.push({ ...document, required: false, optional: true });
      }
    });

    const required = documentDefinitions.filter((document) => document.required);
    const missingDocuments = required.filter((document) => {
      const submitted = documents.find((item) => item.id === document.id);
      return !submitted?.files.length && submitted?.status !== "approved";
    });
    if (missingDocuments.length > 0) {
      throw new Error(`Upload every required document before submitting: ${missingDocuments.map((document) => document.label).join(", ")}.`);
    }

    const usesGstEnrolment = conditionalIds.includes("gst_enrolment");
    const gstEligibilityStatus = usesGstEnrolment
      ? previous?.conditionalIds?.includes("gst_enrolment") ? previous.gstEligibilityStatus || "pending" : "pending"
      : "not_required";
    const submission = {
      id: previous?.id || crypto.randomUUID(),
      sellerId: input.sellerId,
      sellerName: input.sellerName,
      businessName: input.businessName?.trim() || input.sellerName,
      phoneNumber: input.phoneNumber || "",
      email,
      emailVerified: true,
      sellerType: input.sellerType,
      selectedProductTypes: [...(input.selectedProductTypes || [])],
      selectedHealthTypes: [...selectedHealthTypes],
      healthFields: healthcareSelected && selectedHealthTypes.includes("medicines") ? { ...healthFields } : {},
      healthLegalDeclaration: healthcareSelected && Boolean(input.healthLegalDeclaration),
      restrictedDrugDeclaration: healthcareSelected && Boolean(input.restrictedDrugDeclaration),
      conditionalIds: [...conditionalIds],
      gstEligibilityStatus,
      sellerChecklistAcknowledged: Boolean(input.sellerChecklistAcknowledged),
      sellerDeclarationAccepted: Boolean(input.sellerDeclarationAccepted),
      agreementAcceptance: { ...input.agreementAcceptance },
      documents,
      status: "pending",
      reviewReason: getLatestReviewReason(documents),
      submittedAt: previous?.submittedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    submission.status = calculateOverallStatus(submission);
    submissions = previous
      ? submissions.map((item) => item.id === previous.id ? submission : item)
      : [...submissions, submission];
    notify();
    return submission;
  },

  reviewDocument(sellerId, documentId, decision, reason = "", reviewedBy = "Admin") {
    const supportedActions = new Set(["approved", "rejected", "changes_requested"]);
    if (!supportedActions.has(decision)) throw new Error("Choose a valid document decision.");
    if (decision !== "approved" && !reason.trim()) throw new Error("A reason is required for this decision.");
    const submission = submissions.find((item) => item.sellerId === sellerId);
    if (!submission) throw new Error("Seller verification submission not found.");
    const document = submission.documents.find((item) => item.id === documentId);
    if (!document) throw new Error("Submitted document not found.");
    if (!document.files.length && decision === "approved") throw new Error("A document cannot be approved before the seller uploads it.");
    const reviewDate = new Date().toISOString();
    const review = { decision, reason: reason.trim(), reviewedBy, reviewDate };
    const documents = submission.documents.map((item) => item.id === documentId ? {
      ...item,
      status: decision,
      adminRemarks: reason.trim(),
      reviewedBy,
      reviewDate,
      reviewHistory: [...(item.reviewHistory || []), review],
    } : item);
    const updated = {
      ...submission,
      documents,
      reviewReason: getLatestReviewReason(documents),
      updatedAt: reviewDate,
    };
    updated.status = calculateOverallStatus(updated);
    submissions = submissions.map((item) => item.id === submission.id ? updated : item);
    notify();
    return updated;
  },

  requestAdditionalDocument(sellerId, documentName, reason, requestedBy = "Admin") {
    if (!documentName.trim()) throw new Error("Enter the additional document name.");
    if (!reason.trim()) throw new Error("A request reason is required.");
    const submission = submissions.find((item) => item.sellerId === sellerId);
    if (!submission) throw new Error("Seller verification submission not found.");
    if (submission.documents.some((item) => item.additional && item.documentName.toLowerCase() === documentName.trim().toLowerCase() && item.status !== "approved")) {
      throw new Error("An active request for this document already exists.");
    }
    const now = new Date().toISOString();
    const id = `additional-${crypto.randomUUID()}`;
    const document = {
      id,
      documentId: id,
      sellerId,
      documentType: "additional",
      documentName: documentName.trim(),
      label: documentName.trim(),
      fileName: "",
      files: [],
      fileReference: null,
      uploadedAt: null,
      status: "not_uploaded",
      required: true,
      optional: false,
      additional: true,
      requestReason: reason.trim(),
      adminRemarks: reason.trim(),
      reviewedBy: requestedBy,
      reviewDate: now,
      requestedAt: now,
      requestedBy,
      reviewHistory: [{ decision: "requested", reason: reason.trim(), reviewedBy: requestedBy, reviewDate: now }],
    };
    const updated = {
      ...submission,
      documents: [...submission.documents, document],
      status: "changes_requested",
      reviewReason: reason.trim(),
      updatedAt: now,
    };
    submissions = submissions.map((item) => item.id === submission.id ? updated : item);
    notify();
    return document;
  },

  reviewGstEligibility(sellerId, approved, reason = "", reviewedBy = "Admin") {
    if (!approved && !reason.trim()) throw new Error("A reason is required when GST enrolment eligibility is not approved.");
    const submission = submissions.find((item) => item.sellerId === sellerId);
    if (!submission || !submission.conditionalIds.includes("gst_enrolment")) {
      throw new Error("This seller has not selected the GST enrolment route.");
    }
    const reviewedAt = new Date().toISOString();
    const updated = {
      ...submission,
      gstEligibilityStatus: approved ? "approved" : "rejected",
      gstEligibilityReview: { status: approved ? "approved" : "rejected", reason: reason.trim(), reviewedBy, reviewedAt },
      reviewReason: approved ? getLatestReviewReason(submission.documents) : reason.trim(),
      updatedAt: reviewedAt,
    };
    updated.status = calculateOverallStatus(updated);
    submissions = submissions.map((item) => item.id === submission.id ? updated : item);
    notify();
    return updated;
  },

  async reviewSubmission(submissionId, action, reason = "") {
    const supportedActions = new Set(["approved", "rejected", "changes_requested"]);
    if (!supportedActions.has(action)) throw new Error("Choose a valid verification decision.");
    if (action !== "approved" && !reason.trim()) throw new Error("A reason is required for this decision.");

    const submission = submissions.find((item) => item.id === submissionId);
    if (!submission) throw new Error("This demo submission is no longer available.");
    const reviewDate = new Date().toISOString();
    const documents = submission.documents.map((document) => {
      if (!document.required || !document.files.length) return document;
      const review = { decision: action, reason: reason.trim(), reviewedBy: "Admin", reviewDate };
      return {
        ...document,
        status: action,
        adminRemarks: reason.trim(),
        reviewedBy: "Admin",
        reviewDate,
        reviewHistory: [...(document.reviewHistory || []), review],
      };
    });
    const updated = {
      ...submission,
      documents,
      reviewReason: getLatestReviewReason(documents),
      updatedAt: reviewDate,
    };
    updated.status = calculateOverallStatus(updated);
    submissions = submissions.map((item) => item.id === submissionId ? updated : item);
    notify();
    return updated;
  },

  reviewHealthcareVerification(sellerId, action, reason = "", checklist = {}) {
    if (!["approved", "rejected", "changes_requested"].includes(action)) throw new Error("Choose a valid healthcare verification decision.");
    if (action !== "approved" && !reason.trim()) throw new Error("A reason is required for rejection or requested changes.");
    const submission = submissions.find((item) => item.sellerId === sellerId);
    if (!submission || !submission.selectedProductTypes?.includes("healthcare")) throw new Error("Healthcare seller submission not found.");
    if (action === "approved") {
      if (!Object.values(checklist).every(Boolean)) throw new Error("Complete all three healthcare verification checks before approving.");
      if (submission.selectedHealthTypes?.includes("medicines") && !isFutureLicenceDate(submission.healthFields?.licenceValidityDate)) throw new Error("The drug licence is expired or has no valid future date.");
      if (submission.documents.some((document) => document.required && document.status !== "approved")) throw new Error("Approve every required document before approving healthcare verification.");
    }
    const now = new Date().toISOString();
    const updated = { ...submission, status: action, reviewReason: reason.trim(), healthcareReview: { status: action, reason: reason.trim(), checklist: { ...checklist }, reviewedAt: now }, updatedAt: now };
    submissions = submissions.map((item) => item.sellerId === sellerId ? updated : item);
    notify();
    return updated;
  },

  updateAdminStatus(sellerId, action, details = {}, adminName = "Admin") {
    const submission = submissions.find((item) => item.sellerId === sellerId);
    if (!submission) throw new Error("Seller record not found.");
    const currentStatus = submission.adminStatus || submission.status;
    const normalizedStatus = currentStatus === "changes_requested" ? "pending" : currentStatus;
    const transitions = {
      pending: ["approve", "reject"],
      approved: ["suspend"],
      suspended: ["reactivate"],
    };
    if (!transitions[normalizedStatus]?.includes(action)) throw new Error("This seller action is not available for the current status.");
    if (["reject", "suspend"].includes(action)) {
      if (!details.reason) throw new Error("Choose a reason for this seller action.");
      if (details.reason === "Other" && !String(details.notes || "").trim()) throw new Error("Add notes when the reason is Other.");
    }

    const date = new Date().toISOString();
    const notes = String(details.notes || "").trim();
    const actionLabels = { approve: "Approved", reject: "Rejected", suspend: "Suspended", reactivate: "Reactivated" };
    const updated = {
      ...submission,
      actionHistory: [...(submission.actionHistory || []), {
        action: actionLabels[action],
        admin: adminName,
        date,
        reason: details.reason || "",
        notes,
      }],
      updatedAt: date,
    };
    if (action === "suspend") {
      updated.adminStatus = "suspended";
      updated.statusReason = { reason: details.reason, notes, admin: adminName, date };
    } else {
      updated.adminStatus = null;
      updated.status = action === "reject" ? "rejected" : "approved";
      updated.statusReason = action === "reject" ? { reason: details.reason, notes, admin: adminName, date } : null;
    }
    submissions = submissions.map((item) => item.sellerId === sellerId ? updated : item);
    notify();
    return {
      ...updated,
      status: updated.adminStatus || updated.status,
      actionHistory: [...updated.actionHistory],
      statusReason: updated.statusReason ? { ...updated.statusReason } : null,
    };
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
  reviewHealthcareVerification: (sellerId, action, reason, checklist) => mockSellerVerificationAdapter.reviewHealthcareVerification(sellerId, action, reason, checklist),
  reviewDocument: (sellerId, documentId, decision, reason, reviewedBy) => mockSellerVerificationAdapter.reviewDocument(sellerId, documentId, decision, reason, reviewedBy),
  requestAdditionalDocument: (sellerId, documentName, reason, requestedBy) => mockSellerVerificationAdapter.requestAdditionalDocument(sellerId, documentName, reason, requestedBy),
  reviewGstEligibility: (sellerId, approved, reason, reviewedBy) => mockSellerVerificationAdapter.reviewGstEligibility(sellerId, approved, reason, reviewedBy),
  updateAdminStatus: (sellerId, action, details, adminName) => mockSellerVerificationAdapter.updateAdminStatus(sellerId, action, details, adminName),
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
