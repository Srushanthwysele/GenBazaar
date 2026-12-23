import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, Input, Modal, Select } from "../../components/Ui";
import { Upload, FileText, X, ChevronLeft, ChevronRight, ShoppingBasket, Monitor, Sparkles, Layers, Heart } from "lucide-react";
import { sellerService } from "../../services/sellerService";
import { getEmailVerificationStatus } from "../../services/authService";
import { getAuthErrorMessage } from "../../services/authFeedback";
import { getPasswordStrengthError, isStrongPassword } from "../../services/passwordValidation";
import { GST_CONDITION_IDS, HEALTH_TYPES, PRODUCT_TYPES, requiredDocs, sellerDocumentRequirements, SELLER_AGREEMENT_VERSION, SELLER_TYPES } from "./verificationConfig";
import { getGstinError, normalizeGstin, TEST_GSTIN } from "./gstin";
import { areSellerDeclarationsComplete, isValidSellerAgreementAcceptance, isValidSellerSignatureCapture } from "./agreementValidation";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const ACCEPTED_EXTENSIONS = /\.(pdf|jpe?g|png)$/i;
const PRODUCT_ICONS = { food: ShoppingBasket, electronics: Monitor, beauty: Sparkles, general: Layers, healthcare: Heart };

function isAllowedFile(file) {
  return (ACCEPTED_MIME_TYPES.has(file.type) || ACCEPTED_EXTENSIONS.test(file.name)) && file.size <= MAX_FILE_SIZE;
}

function fileError(files) {
  const invalidType = files.find((file) => !ACCEPTED_MIME_TYPES.has(file.type) && !ACCEPTED_EXTENSIONS.test(file.name));
  if (invalidType) return `${invalidType.name} is not a PDF, JPG or PNG file.`;
  const oversized = files.find((file) => file.size > MAX_FILE_SIZE);
  if (oversized) return `${oversized.name} exceeds the 5 MB limit.`;
  return "";
}

function getTomorrowDateInputValue() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatCountdown(seconds) {
  const safeSeconds = Math.max(0, seconds);
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, "0")}`;
}

function getInitialConditionalIds(initialSubmission, initialDraft) {
  const ids = Array.isArray(initialSubmission?.conditionalIds)
    ? initialSubmission.conditionalIds
    : Array.isArray(initialDraft?.conditionalIds)
      ? initialDraft.conditionalIds
      : [];
  return GST_CONDITION_IDS.every((id) => ids.includes(id))
    ? ids.filter((id) => id !== "gst_enrolment")
    : ids;
}

function DocumentUpload({ document, files, error, existing, approved, required, complete, onChange, onRemove }) {
  const inputRef = useRef(null);
  const statusLabels = {
    not_uploaded: "Not uploaded",
    pending: "Pending review",
    approved: "Approved (demo)",
    changes_requested: "Changes requested",
    rejected: "Rejected",
  };
  setAccountErrors(messages);
  onAccountErrors?.(messages);
  return (
    <div className={`seller-upload-item seller-upload-card${files.length ? " has-files" : ""}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); onChange({ currentTarget: { files: event.dataTransfer.files, value: "" } }); }}>
      <div className="seller-upload-heading">
        <label htmlFor={`seller-document-${document.id}`}>{document.label}</label>
        {required && <Badge tone="required">Required</Badge>}
        {approved && <Badge tone="approved">Approved (demo)</Badge>}
      </div>
      {approved && <p className="seller-approved-note">Already approved in this demo; it will be kept during resubmission. You may attach a replacement.</p>}
      {existing?.status && !approved && <p className="seller-form-hint">Status: {statusLabels[existing.status] || existing.status}</p>}
      {existing?.requestReason && <p className="seller-form-error">Additional document requested: {existing.requestReason}</p>}
      {existing?.files?.length > 0 && <p className="seller-form-hint">Previously submitted: {existing.fileName || existing.files.map((file) => file.name).join(", ")} · {existing.uploadedAt ? new Date(existing.uploadedAt).toLocaleString() : "upload date unavailable"}</p>}
      {existing?.adminRemarks && existing.status !== "approved" && !existing.additional && <p className="seller-form-error">Admin remarks: {existing.adminRemarks}</p>}
      <Input
        id={`seller-document-${document.id}`}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        multiple={Boolean(document.multiple)}
        required={required && !approved && !complete && files.length === 0}
        hint={document.hint || `PDF, JPG or PNG · up to 5 MB per file${document.multiple ? " · multiple files allowed" : ""}`}
        error={error}
        onChange={onChange}
      />
      <div className="seller-upload-prompt"><Upload size={20} aria-hidden="true" /><span>Drag and drop or <label htmlFor={`seller-document-${document.id}`}>browse files</label></span><small>PDF, JPG or PNG · up to 5 MB per file</small></div>
      {files.length > 0 && (
        <div className="seller-selected-files">
          <ul aria-label={`Selected files for ${document.label}`}>
            {files.map((file, index) => <li key={`${file.name}-${file.size}-${index}`}>{file.name}</li>)}
          </ul>
          <Button
            type="button"
            variant="secondary"
            aria-label={`Remove selected files for ${document.label}`}
            onClick={onRemove}
          >
            Remove selected files
          </Button>
        </div>
      )}
    </div>
  );
}

export default function SellerVerificationForm({
  children,
  initialSubmission,
  initialDraft,
  onAccountErrors,
  submitLabel = "Submit for verification",
  onSubmit,
}) {
  const [sellerType, setSellerType] = useState(initialSubmission?.sellerType || initialDraft?.sellerType || "");
  const [currentStep, setCurrentStep] = useState(0);
  const [gstStatus, setGstStatus] = useState(initialSubmission?.gstStatus || initialDraft?.gstStatus || "");
  const [gstNumber, setGstNumber] = useState(() => normalizeGstin(initialSubmission?.gstNumber || initialDraft?.gstNumber || ""));
  const [gstEligibilityConfirmed, setGstEligibilityConfirmed] = useState(Boolean(initialSubmission?.gstEligibilityConfirmed || initialDraft?.gstEligibilityConfirmed));
  const [healthBusinessType, setHealthBusinessType] = useState(initialSubmission?.healthBusinessType || initialDraft?.healthBusinessType || "");
  const [selectedProductTypes, setSelectedProductTypes] = useState(() => (initialSubmission?.selectedProductTypes || initialDraft?.selectedProductTypes || []).filter((id) => Object.hasOwn(PRODUCT_TYPES, id)));
  const [selectedHealthTypes, setSelectedHealthTypes] = useState(() => (initialSubmission?.selectedHealthTypes || initialDraft?.selectedHealthTypes || []).filter((id) => Object.hasOwn(HEALTH_TYPES, id)));
  const [selectedSubcategories, setSelectedSubcategories] = useState(() => initialSubmission?.selectedSubcategories || initialDraft?.selectedSubcategories || {});
  const [conditionalIds, setConditionalIds] = useState(() => getInitialConditionalIds(initialSubmission, initialDraft));
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const formRef = useRef(null);
  const signatureCanvasRef = useRef(null);
  const signatureDrawingRef = useRef(false);
  const [healthLegalDeclaration, setHealthLegalDeclaration] = useState(Boolean(initialSubmission?.healthLegalDeclaration || initialDraft?.healthLegalDeclaration));
  const [restrictedDrugDeclaration, setRestrictedDrugDeclaration] = useState(Boolean(initialSubmission?.restrictedDrugDeclaration || initialDraft?.restrictedDrugDeclaration));
  const [email, setEmail] = useState(initialSubmission?.email || initialDraft?.account?.email || "");
  const [verifiedEmail, setVerifiedEmail] = useState(
    initialSubmission?.emailVerified ? initialSubmission.email.trim().toLowerCase() : ""
  );
  const [otpCode, setOtpCode] = useState("");
  const [otpSentTo, setOtpSentTo] = useState("");
  const [devOtpCode, setDevOtpCode] = useState("");
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [otpResendAt, setOtpResendAt] = useState(0);
  const [otpNow, setOtpNow] = useState(Date.now());
  const [otpError, setOtpError] = useState("");
  const [otpStatus, setOtpStatus] = useState("");
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [checkingEmailStatus, setCheckingEmailStatus] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState({});
  const [fileErrors, setFileErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [draftMessage, setDraftMessage] = useState(
    initialDraft ? "Draft restored. You can continue where you left off." : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const existingAgreementAcceptance = initialSubmission?.agreementAcceptance || initialDraft?.agreementAcceptance;
  const validAgreementAcceptance = isValidSellerAgreementAcceptance(existingAgreementAcceptance, SELLER_AGREEMENT_VERSION)
    ? existingAgreementAcceptance
    : null;
  const [agreementAcceptance, setAgreementAcceptance] = useState(
    validAgreementAcceptance
  );
  const [sellerChecklistAcknowledged, setSellerChecklistAcknowledged] = useState(Boolean(initialSubmission?.sellerChecklistAcknowledged || initialDraft?.sellerChecklistAcknowledged));
  const [sellerDeclarationAccepted, setSellerDeclarationAccepted] = useState(Boolean(initialSubmission?.sellerDeclarationAccepted || initialDraft?.sellerDeclarationAccepted));
  const [sellerAuthorised, setSellerAuthorised] = useState(Boolean(initialSubmission?.sellerAuthorised || initialDraft?.sellerAuthorised));
  const [eSignConsent, setESignConsent] = useState(Boolean(initialSubmission?.eSignConsent || initialDraft?.eSignConsent));
  const [signatureData, setSignatureData] = useState(initialSubmission?.signatureData || initialDraft?.signatureData || "");
  const [signatureCapturedAt, setSignatureCapturedAt] = useState(initialSubmission?.signatureCapturedAt || null);
  const [signatureId] = useState(() => initialSubmission?.signatureId || initialDraft?.signatureId || `DM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
  const [agreementReviewOpen, setAgreementReviewOpen] = useState(false);
  const [accountDetailsComplete, setAccountDetailsComplete] = useState(() => !children);

  const profile = SELLER_TYPES[sellerType];
  const effectiveConditions = [...conditionalIds, ...(gstStatus ? [gstStatus] : [])];
  const documentOptions = { gstStatus, healthBusinessType };
  const configuredDocuments = useMemo(
    () => sellerDocumentRequirements(sellerType, effectiveConditions, selectedProductTypes, selectedHealthTypes, documentOptions),
    [sellerType, conditionalIds, selectedProductTypes, selectedHealthTypes, gstStatus, healthBusinessType]
  );
  const computedRequiredDocuments = useMemo(
    () => requiredDocs(sellerType, effectiveConditions, selectedProductTypes, selectedHealthTypes, documentOptions),
    [sellerType, conditionalIds, selectedProductTypes, selectedHealthTypes, gstStatus, healthBusinessType]
  );
  const previousDocuments = initialSubmission?.documents || [];
  const approvedIds = new Set(previousDocuments.filter((document) => document.status === "approved").map((document) => document.id));
  const additionalDocuments = previousDocuments.filter((document) => document.additional);
  const required = [
    ...computedRequiredDocuments.map((document) => ({ ...document, required: true })),
    ...additionalDocuments.filter((document) => !computedRequiredDocuments.some((requiredDocument) => requiredDocument.id === document.id)).map((document) => ({
      id: document.id,
      label: document.documentName || document.label,
      required: true,
      additional: true,
      multiple: true,
    })),
  ];
  const optional = configuredDocuments.filter((document) => !document.required);
  const requiredIds = new Set(required.map((document) => document.id));
  const coreDocumentIds = new Set([...(profile?.required || []).map((document) => document.id), ...additionalDocuments.map((document) => document.id)]);
  const coreRequiredDocuments = required.filter((document) => coreDocumentIds.has(document.id));
  const healthcareSelected = selectedProductTypes.includes("healthcare");
  function hasSubmittedDocument(document) {
    const existing = previousDocuments.find((item) => item.id === document.id);
    const mustReplace = ["changes_requested", "rejected"].includes(existing?.status);
    return Boolean(
      uploadedFiles[document.id]?.length
      || approvedIds.has(document.id)
      || (existing?.files?.length && !mustReplace)
    );
  }
  const activeUploads = useMemo(() => {
    const activeIds = new Set([...required.map((document) => document.id), ...optional.map((document) => document.id)]);
    return Object.fromEntries(Object.entries(uploadedFiles).filter(([id, files]) => activeIds.has(id) && files.length > 0));
  }, [optional, required, uploadedFiles]);
  const renderedDocumentIds = new Set();
  const documentsComplete = required.every((document) => (
    !fileErrors[document.id] && hasSubmittedDocument(document)
  ));
  const normalizedEmail = email.trim().toLowerCase();
  const emailIsVerified = Boolean(normalizedEmail && verifiedEmail === normalizedEmail);
  const otpExpirySeconds = otpExpiresAt ? Math.max(0, Math.ceil((otpExpiresAt - otpNow) / 1000)) : 0;
  const otpResendSeconds = otpResendAt ? Math.max(0, Math.ceil((otpResendAt - otpNow) / 1000)) : 0;
  const businessErrors = {
    sellerType: sellerType ? "" : "Choose a seller profile.",
    productTypes: selectedProductTypes.length ? "" : "Select at least one product type.",
    subcategories: Object.fromEntries(selectedProductTypes.map((id) => [
      id,
      (PRODUCT_TYPES[id]?.subcategories?.length && !selectedSubcategories[id]?.length)
        ? `Select at least one ${PRODUCT_TYPES[id].label.toLowerCase()} subcategory.`
        : "",
    ])),
    healthTypes: healthcareSelected && !selectedHealthTypes.length ? "Select at least one Health & Wellness product type." : "",
    healthBusinessType: healthcareSelected && !healthBusinessType ? "Choose a Health & Wellness business type." : "",
    gstStatus: gstStatus ? "" : "Select your GST registration status.",
    gstNumber: gstStatus === "gst_registered" ? getGstinError(gstNumber) : "",
    gstEligibility: gstStatus === "gst_enrolment" && !gstEligibilityConfirmed ? "Confirm that you are eligible for GST enrolment." : "",
  };
  const sellerDetailsComplete = Boolean(
    !businessErrors.sellerType
    && !businessErrors.productTypes
    && Object.values(businessErrors.subcategories).every((error) => !error)
    && !businessErrors.healthTypes
    && !businessErrors.healthBusinessType
    && !businessErrors.gstStatus
    && !businessErrors.gstNumber
    && !businessErrors.gstEligibility
  );
  const agreementAccepted = isValidSellerAgreementAcceptance(agreementAcceptance, SELLER_AGREEMENT_VERSION);
  const declarationsComplete = areSellerDeclarationsComplete({
    sellerChecklistAcknowledged,
    sellerDeclarationAccepted,
    sellerAuthorised,
    eSignConsent,
    agreementAccepted,
    healthcareSelected,
    healthLegalDeclaration,
    restrictedDrugDeclaration,
  }) && (!children || policyAccepted);
  const signatureComplete = isValidSellerSignatureCapture({ signatureData, signatureReference: signatureId, signatureCapturedAt });
  const progressIndex = currentStep;
  const progressSteps = ["Account", "Business", "Documents", "Agreement", "Signature", "Review"];

  function clearSignature() {
    setFormError("");
    setSignatureData("");
    setSignatureCapturedAt(null);
    const canvas = signatureCanvasRef.current;
    if (canvas) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }

  function drawSignature(event) {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    if (event.type === "pointerdown") {
      signatureDrawingRef.current = true;
      canvas.setPointerCapture(event.pointerId);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + 0.1, y + 0.1);
      context.strokeStyle = "#273021";
      context.lineWidth = 3;
      context.lineCap = "round";
      context.stroke();
      return;
    } else if (!signatureDrawingRef.current) return;
    context.lineTo(x, y);
    context.stroke();
    if (event.type === "pointerup" || event.type === "pointercancel") {
      signatureDrawingRef.current = false;
      setSignatureCapturedAt((value) => value || new Date().toISOString());
      setSignatureData(canvas.toDataURL("image/png"));
      setFormError("");
    }
  }

  useEffect(() => {
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return undefined;
    let active = true;
    getEmailVerificationStatus(normalizedEmail)
      .then((status) => {
        if (!active || status.email !== normalizedEmail) return;
        setVerifiedEmail(status.verified ? status.email : "");
        setOtpStatus(status.verified ? "Email verified successfully" : "");
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [normalizedEmail]);

  useEffect(() => {
    if (!otpExpiresAt || emailIsVerified) return undefined;
    const timer = window.setInterval(() => setOtpNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [otpExpiresAt, emailIsVerified]);

  useEffect(() => {
    if (currentStep !== 4 || !signatureData || !signatureCanvasRef.current) return;
    const image = new Image();
    image.onload = () => signatureCanvasRef.current?.getContext("2d")?.drawImage(image, 0, 0, signatureCanvasRef.current.width, signatureCanvasRef.current.height);
    image.src = signatureData;
  }, [currentStep, signatureData]);

  function validateAccountStep() {
    const form = formRef.current;
    if (!form) return false;
    const values = new FormData(form);
    const fields = {
      name: form.elements.namedItem("name"),
      email: form.elements.namedItem("email"),
      businessName: form.elements.namedItem("businessName"),
      phoneNumber: form.elements.namedItem("phoneNumber"),
      password: form.elements.namedItem("password"),
      confirmPassword: form.elements.namedItem("confirmPassword"),
    };
    const emailValue = String(values.get("email") || "").trim().toLowerCase();
    const mobile = String(values.get("phoneNumber") || "").replace(/\D/g, "").slice(-10);
    const password = String(values.get("password") || "");
    const confirmPassword = String(values.get("confirmPassword") || "");
    const messages = {
      name: String(values.get("name") || "").trim().length >= 2 ? "" : "Enter your full name.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) ? "" : "Enter a valid email address.",
      businessName: String(values.get("businessName") || "").trim() ? "" : "Enter your business or shop name.",
      phoneNumber: /^[6-9]\d{9}$/.test(mobile) ? "" : "Enter a valid 10-digit Indian mobile number.",
      password: password ? getPasswordStrengthError(password) : "Enter a password.",
      confirmPassword: !confirmPassword ? "Confirm your password." : password === confirmPassword ? "" : "Passwords do not match.",
    };
    onAccountErrors?.(messages);
    for (const [name, field] of Object.entries(fields)) field?.setCustomValidity(messages[name]);
    const complete = Object.values(messages).every((message) => !message);
    setAccountDetailsComplete(complete);
    form.reportValidity();
    if (!complete) {
      setFormError("Review the highlighted account fields to continue.");
      return false;
    }
    setFormError("");
    return true;
  }

  function updateAccountProgress(event) {
    setDraftMessage("");
    if (!children) return;
    const formData = new FormData(event.currentTarget);
    ["name", "email", "businessName", "phoneNumber", "password", "confirmPassword"].forEach((name) => {
      event.currentTarget.elements.namedItem(name)?.setCustomValidity("");
    });
    const nextEmail = String(formData.get("email") || "");
    const nextNormalizedEmail = nextEmail.trim().toLowerCase();
    setEmail(nextEmail);
    if (
      (verifiedEmail && nextNormalizedEmail !== verifiedEmail)
      || (otpSentTo && nextNormalizedEmail !== otpSentTo)
    ) {
      setVerifiedEmail("");
      setOtpCode("");
      setOtpSentTo("");
      setDevOtpCode("");
      setOtpExpiresAt(0);
      setOtpResendAt(0);
      setOtpStatus("");
      setOtpError("");
    }
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    const phoneDigits = String(formData.get("phoneNumber") || "").replace(/\D/g, "").slice(-10);
    const messages = {
      name: String(formData.get("name") || "").trim().length >= 2 ? "" : "Enter your full name.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextNormalizedEmail) ? "" : "Enter a valid email address.",
      businessName: String(formData.get("businessName") || "").trim() ? "" : "Enter your business or shop name.",
      phoneNumber: /^[6-9]\d{9}$/.test(phoneDigits) ? "" : "Enter a valid 10-digit Indian mobile number.",
      password: password ? getPasswordStrengthError(password) : "Enter a password.",
      confirmPassword: !confirmPassword ? "Confirm your password." : password === confirmPassword ? "" : "Passwords do not match.",
    };
    onAccountErrors?.(messages);
    setAccountDetailsComplete(Boolean(
      String(formData.get("name") || "").trim().length >= 2
      && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextNormalizedEmail)
      && password.length >= 8
      && isStrongPassword(password)
      && password === confirmPassword
      && String(formData.get("businessName") || "").trim()
      && /^[6-9]\d{9}$/.test(phoneDigits)
    ));
  }

  async function requestEmailOtp() {
    setOtpError("");
    setOtpStatus("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setOtpError("Enter a valid account email address before requesting an OTP.");
      return;
    }
    setRequestingOtp(true);
    try {
      const challenge = await sellerService.requestDemoEmailOtp(normalizedEmail);
      setOtpSentTo(challenge.email);
      setDevOtpCode(challenge.code);
      setOtpExpiresAt(challenge.expiresAt);
      setOtpResendAt(challenge.resendAt);
      setOtpNow(Date.now());
      setOtpCode("");
      setVerifiedEmail("");
      setOtpStatus("");
    } catch (error) {
      setOtpError(getAuthErrorMessage(error, "We could not send a verification code. Please try again."));
    } finally {
      setRequestingOtp(false);
    }
  }

  async function verifyEmailOtp() {
    if (verifyingOtp) return;
    setOtpError("");
    setOtpStatus("");
    setVerifyingOtp(true);
    try {
      const result = await sellerService.verifyDemoEmailOtp(normalizedEmail, otpCode);
      setDevOtpCode("");
      setVerifiedEmail(result.email);
      setOtpStatus("Email verified successfully");
    } catch (error) {
      setOtpError(getAuthErrorMessage(error, "We could not verify that code. Please try again."));
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function continueRegistration() {
    if (currentStep !== 0) {
      const okay = currentStep === 1 ? sellerDetailsComplete : currentStep === 2 ? documentsComplete : currentStep === 3 ? declarationsComplete : currentStep === 4 ? Boolean(signatureComplete && declarationsComplete) : true;
      if (!okay) {
        if (currentStep === 1) {
          setAttemptedSubmit(true);
          setFormError("");
        } else {
          setFormError(currentStep === 2
            ? "Upload all required documents before continuing."
            : currentStep === 3
              ? "Complete each required declaration and accept the Seller Terms & Conditions."
              : currentStep === 4
                ? declarationsComplete
                  ? "Draw your signature before continuing."
                  : "Complete each required declaration and accept the Seller Terms & Conditions."
                : "Complete all required details before continuing.");
        }
        return;
      }
      setFormError("");
      setCurrentStep((step) => step + 1);
      return;
    }
    if (!validateAccountStep()) return;
    setCheckingEmailStatus(true);
    try {
      const status = await getEmailVerificationStatus(normalizedEmail);
      if (!status.verified || status.email !== normalizedEmail) {
        setVerifiedEmail("");
        formRef.current?.elements.namedItem("email")?.setCustomValidity("Verify this email address before continuing.");
        formRef.current?.elements.namedItem("email")?.reportValidity();
        setFormError("Verify your email address before continuing.");
        return;
      }
      setVerifiedEmail(status.email);
      setOtpStatus("Email verified successfully");
      setFormError("");
      setCurrentStep(1);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not confirm email verification. Try again.");
    } finally {
      setCheckingEmailStatus(false);
    }
  }

  function renderDocument(document, isRequired = true) {
    if (renderedDocumentIds.has(document.id)) return null;
    renderedDocumentIds.add(document.id);
    const files = uploadedFiles[document.id] || [];
    return (
      <DocumentUpload
        key={document.id}
        document={document}
        files={files}
        error={fileErrors[document.id]}
        existing={previousDocuments.find((item) => item.id === document.id)}
        approved={approvedIds.has(document.id) && files.length === 0}
      required={isRequired && requiredIds.has(document.id)}
      complete={hasSubmittedDocument(document)}
        onChange={(event) => {
          const pickedFiles = Array.from(event.currentTarget.files || []);
          const nextFiles = document.multiple ? pickedFiles : pickedFiles.slice(0, 1);
          const error = fileError(nextFiles);
          if (error || nextFiles.some((file) => !isAllowedFile(file))) {
            setFileErrors((current) => ({ ...current, [document.id]: error || "Choose a PDF, JPG or PNG file under 5 MB." }));
            event.currentTarget.value = "";
            return;
          }
          setFileErrors((current) => ({ ...current, [document.id]: "" }));
          setUploadedFiles((current) => ({ ...current, [document.id]: nextFiles }));
          event.currentTarget.value = "";
        }}
        onRemove={() => {
          setUploadedFiles((current) => ({ ...current, [document.id]: [] }));
          setFileErrors((current) => ({ ...current, [document.id]: "" }));
        }}
      />
    );
  }

  function toggleProductType(id) {
    setDraftMessage("");
    if (id === "healthcare") clearSignature();
    const nextProductTypes = selectedProductTypes.includes(id)
      ? selectedProductTypes.filter((value) => value !== id)
      : [...selectedProductTypes, id];
    const removedProductConditions = (PRODUCT_TYPES[id]?.conditional || []).map((condition) => condition.id);
    const removingHealthcare = id === "healthcare" && selectedProductTypes.includes(id);
    const nextHealthTypes = removingHealthcare ? [] : selectedHealthTypes;
    const healthConditionIds = removingHealthcare ? Object.values(HEALTH_TYPES).flatMap((healthType) => (healthType.conditional || []).map((condition) => condition.id)) : [];
    const nextConditionalIds = selectedProductTypes.includes(id)
      ? conditionalIds.filter((value) => !removedProductConditions.includes(value) && !healthConditionIds.includes(value))
      : conditionalIds;
    setSelectedProductTypes(nextProductTypes);
    setSelectedSubcategories((current) => Object.fromEntries(Object.entries(current).filter(([type]) => nextProductTypes.includes(type))));
    setSelectedHealthTypes(nextHealthTypes);
    setConditionalIds(nextConditionalIds);
    if (removingHealthcare) {
      setHealthLegalDeclaration(false);
      setRestrictedDrugDeclaration(false);
    }
    clearInactiveFiles(sellerType, nextConditionalIds, nextProductTypes, nextHealthTypes);
  }

  function toggleHealthType(id) {
    setDraftMessage("");
    const removing = selectedHealthTypes.includes(id);
    const nextHealthTypes = removing ? selectedHealthTypes.filter((value) => value !== id) : [...selectedHealthTypes, id];
    const conditionIds = (HEALTH_TYPES[id]?.conditional || []).map((condition) => condition.id);
    const nextConditionalIds = removing ? conditionalIds.filter((value) => !conditionIds.includes(value)) : conditionalIds;
    setSelectedHealthTypes(nextHealthTypes);
    setConditionalIds(nextConditionalIds);
    clearInactiveFiles(sellerType, nextConditionalIds, selectedProductTypes, nextHealthTypes);
  }

  function toggleConditional(id) {
    setDraftMessage("");
    const condition = [
      ...(profile?.conditional || []),
      ...Object.values(PRODUCT_TYPES).flatMap((product) => product.conditional || []),
      ...selectedHealthTypes.flatMap((healthTypeId) => HEALTH_TYPES[healthTypeId]?.conditional || []),
    ].find((item) => item.id === id);
    let nextConditionalIds = conditionalIds.includes(id)
      ? conditionalIds.filter((value) => value !== id)
      : condition?.group === "gst"
        ? [...conditionalIds.filter((value) => !GST_CONDITION_IDS.includes(value)), id]
        : [...conditionalIds, id];
    setConditionalIds(nextConditionalIds);
    clearInactiveFiles(sellerType, nextConditionalIds, selectedProductTypes, selectedHealthTypes);
  }

  function clearInactiveFiles(nextSellerType, nextConditionalIds, nextProductTypes, nextHealthTypes = selectedHealthTypes) {
    const activeIds = new Set([
      ...requiredDocs(nextSellerType, nextConditionalIds, nextProductTypes, nextHealthTypes, { gstStatus }).map((document) => document.id),
      ...(SELLER_TYPES[nextSellerType]?.optional || []).map((document) => document.id),
    ]);
    setUploadedFiles((current) => Object.fromEntries(Object.entries(current).filter(([id]) => activeIds.has(id))));
    setFileErrors((current) => Object.fromEntries(Object.entries(current).filter(([id]) => activeIds.has(id))));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setAttemptedSubmit(true);
    setFormError("");
    setSuccessMessage("");
    const formData = new FormData(event.currentTarget);
    const submittedEmail = String(formData.get("email") || email).trim().toLowerCase();
    if (currentStep === 0 && !validateAccountStep()) {
      return;
    }
    if (verifiedEmail !== submittedEmail) {
      setFormError("Verify your email address before submitting.");
      return;
    }
    if (!sellerType) {
      setFormError("Choose a seller profile to continue.");
      return;
    }
    if (selectedProductTypes.length === 0) {
      setFormError("Select at least one product type.");
      return;
    }
    if (healthcareSelected && selectedHealthTypes.length === 0) {
      setFormError("Select at least one Health & Wellness product type.");
      return;
    }
    const phoneDigits = String(formData.get("phoneNumber") || "").replace(/\D/g, "").slice(-10);
    if (children && !/^[6-9]\d{9}$/.test(phoneDigits)) {
      setFormError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (children && !String(formData.get("businessName") || "").trim()) {
      setFormError("Enter your business or shop name.");
      return;
    }
    if (!declarationsComplete) {
      setCurrentStep(3);
      setFormError("Complete each required declaration and accept the Seller Terms & Conditions.");
      return;
    }
    if (!signatureComplete) {
      setCurrentStep(4);
      setFormError("Capture your signature before continuing to Review.");
      return;
    }
    const activeDocumentIds = new Set([...required, ...optional].map((document) => document.id));
    const unresolvedFileErrors = Object.entries(fileErrors)
      .filter(([id, error]) => requiredIds.has(id) && activeDocumentIds.has(id) && error);
    if (unresolvedFileErrors.length > 0) {
      setFormError("Fix the file type or size errors before submitting.");
      return;
    }
    const missing = required.filter((document) => (
      !hasSubmittedDocument(document)
    ));
    if (missing.length > 0) {
      setFormError(`Upload each required document: ${missing.map((document) => document.label).join(", ")}.`);
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmit({
        sellerType,
        selectedProductTypes,
        selectedSubcategories,
        selectedHealthTypes,
        gstStatus,
        gstNumber,
        gstEligibilityConfirmed,
        healthBusinessType,
        conditionalIds,
        healthLegalDeclaration: healthcareSelected && healthLegalDeclaration,
        restrictedDrugDeclaration: healthcareSelected && restrictedDrugDeclaration,
        uploadedFiles: activeUploads,
        optionalDocuments: optional,
        agreementAcceptance,
        policyAccepted: !children || policyAccepted,
        email: submittedEmail,
        emailVerified: true,
        sellerChecklistAcknowledged,
        sellerDeclarationAccepted,
        sellerAuthorised,
        eSignConsent,
        signatureData,
        signatureId,
        signatureCapturedAt,
        signatureStatus: "PROTOTYPE",
        account: {
          name: String(formData.get("name") || ""),
          email: submittedEmail,
          password: String(formData.get("password") || ""),
          confirmPassword: String(formData.get("confirmPassword") || ""),
          businessName: String(formData.get("businessName") || ""),
          phoneNumber: children ? `+91${phoneDigits}` : initialSubmission?.phoneNumber || "",
        },
      });
      setSuccessMessage(result?.message || "Your demo verification form was submitted.");
    } catch (error) {
      setFormError(getAuthErrorMessage(error, "Could not submit the verification form. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  function saveDraft(event) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");
    const formData = new FormData(event.currentTarget.form);
    try {
      sellerService.saveDraft({
        sellerType,
        selectedProductTypes,
        selectedSubcategories,
        selectedHealthTypes,
        gstStatus,
        gstNumber,
        gstEligibilityConfirmed,
        healthBusinessType,
        conditionalIds,
        healthLegalDeclaration,
        restrictedDrugDeclaration,
        sellerChecklistAcknowledged,
        sellerDeclarationAccepted,
        sellerAuthorised,
        eSignConsent,
        agreementAcceptance,
        signatureId,
        account: {
          name: String(formData.get("name") || ""),
          email: String(formData.get("email") || email),
          businessName: String(formData.get("businessName") || ""),
          phoneNumber: String(formData.get("phoneNumber") || ""),
        },
      });
      setDraftMessage("Draft saved. You can continue where you left off.");
    } catch (error) {
      setDraftMessage("");
      setFormError(error instanceof Error ? error.message : "Could not save this seller draft.");
    }
  }

  return (
    <form
      ref={formRef}
      className="seller-verification-form"
      noValidate
      onInput={updateAccountProgress}
      onChange={() => setDraftMessage("")}
      onSubmit={handleSubmit}
    >
      <section className="seller-onboarding" aria-labelledby="seller-verification-title">
        <h2 id="seller-verification-title">Seller verification</h2>
        <ol className="seller-registration-progress" aria-label="Registration progress">
          {progressSteps.map((step, index) => (
            <li
              key={step}
              className={index < progressIndex ? "complete" : index === progressIndex ? "current" : ""}
              aria-current={index === progressIndex ? "step" : undefined}
            >
              <span>{index < progressIndex ? "✓" : index + 1}</span><small>{step}</small>
            </li>
          ))}
        </ol>
        <div className="seller-registration-mobile-progress" aria-live="polite"><div><strong>{progressSteps[currentStep]}</strong><span>Step {currentStep + 1} of {progressSteps.length}</span></div><span className="seller-registration-mobile-track"><span style={{ width: `${((currentStep + 1) / progressSteps.length) * 100}%` }} /></span></div>
        <p className="seller-demo-notice" role="note">Your application is reviewed before seller access is enabled.</p>
        <section className="seller-step-panel" aria-label="Account details" hidden={currentStep !== 0}>{children}
        {!children && <p>Account details are already on file for this seller.</p>}
        <section className="seller-email-verification" aria-labelledby="seller-email-verification-heading">
          <div className="seller-email-verification-head"><h3 id="seller-email-verification-heading">Verify your email</h3>{emailIsVerified && <Badge tone="approved">Verified</Badge>}</div>
          <p className="seller-form-hint">Account email: <strong>{email || "Enter your email above"}</strong></p>
          {emailIsVerified ? <p className="seller-form-success" role="status">Email verified successfully</p> : <>
            <Button type="button" variant="secondary" disabled={!normalizedEmail || requestingOtp || otpResendSeconds > 0} onClick={requestEmailOtp}>{requestingOtp ? "Sending code…" : otpResendSeconds > 0 ? `Resend code in ${formatCountdown(otpResendSeconds)}` : otpSentTo === normalizedEmail ? "Resend code" : "Send email code"}</Button>
            {otpSentTo === normalizedEmail && <>{import.meta.env.DEV && devOtpCode && otpExpirySeconds > 0 && <p className="seller-form-hint" role="status">Local testing code: <code>{devOtpCode}</code></p>}<p className="seller-form-hint" role="timer">{otpExpirySeconds > 0 ? `Code expires in ${formatCountdown(otpExpirySeconds)}.` : "Code expired. Request a new code."}</p><div className="seller-email-otp-row"><Input id="seller-email-otp" type="text" label="Email verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={otpCode} onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))} hint="Enter the 6-digit code." /><Button type="button" variant="secondary" disabled={verifyingOtp || otpCode.length !== 6 || otpExpirySeconds === 0} onClick={verifyEmailOtp}>{verifyingOtp ? "Verifying…" : "Verify Email"}</Button></div></>}
            {otpError && <p className="seller-form-error" role="alert">{otpError}</p>}{otpStatus && <p className="seller-form-success" role="status">{otpStatus}</p>}
          </>}
        </section></section>
        {currentStep === 1 && <section className="seller-step-panel" aria-label="Seller and business details">
        <Select
          id="seller-profile"
          name="sellerType"
          label="Seller profile"
          value={sellerType}
          required
          error={attemptedSubmit ? businessErrors.sellerType : ""}
          options={[
            { value: "", label: "Choose your seller type" },
            ...Object.entries(SELLER_TYPES).map(([value, item]) => ({ value, label: item.label })),
          ]}
          onChange={(event) => {
            const nextType = event.target.value;
            const supportedConditions = new Set((SELLER_TYPES[nextType]?.conditional || []).map((condition) => condition.id));
            Object.values(PRODUCT_TYPES).filter((item) => selectedProductTypes.some((id) => PRODUCT_TYPES[id] === item)).forEach((item) => (item.conditional || []).forEach((condition) => supportedConditions.add(condition.id)));
            selectedHealthTypes.forEach((healthTypeId) => (HEALTH_TYPES[healthTypeId]?.conditional || []).forEach((condition) => supportedConditions.add(condition.id)));
            const nextConditionalIds = conditionalIds.filter((id) => supportedConditions.has(id));
            setSellerType(nextType);
            setConditionalIds(nextConditionalIds);
            clearInactiveFiles(nextType, nextConditionalIds, selectedProductTypes, selectedHealthTypes);
            setFormError("");
          }}
        />
        <fieldset className="seller-product-types">
          <legend>What will you sell?</legend>
          <div className="seller-product-type-grid">
            {Object.entries(PRODUCT_TYPES).map(([id, productType]) => (
              <div key={id} className="seller-product-type-option">
                <label className="seller-choice">
                  <input type="checkbox" checked={selectedProductTypes.includes(id)} onChange={() => toggleProductType(id)} />
                  <span className="seller-category-card-content">{(() => { const Icon = PRODUCT_ICONS[id]; return <Icon size={22} aria-hidden="true" />; })()}<strong>{productType.label}</strong></span>
                </label>
              </div>
            ))}
          </div>
          <p className="seller-form-hint">Select every product type that applies. Applicable category documents become required.</p>
          {attemptedSubmit && businessErrors.productTypes && <p className="seller-form-error" role="alert">{businessErrors.productTypes}</p>}
        </fieldset>
        {selectedProductTypes.map((id) => {
          const subcategories = PRODUCT_TYPES[id]?.subcategories || [];
          if (!subcategories.length) return null;
          const selected = selectedSubcategories[id] || [];
          return <fieldset className="seller-health-types" key={`${id}-subcategories`}>
            <legend>{PRODUCT_TYPES[id].label} subcategories</legend>
            <div className="seller-health-type-grid">
              {subcategories.map((name) => <label className="seller-health-type-option seller-choice" key={name}>
                <input type="checkbox" checked={selected.includes(name)} onChange={() => setSelectedSubcategories((current) => {
                  const values = current[id] || [];
                  const next = values.includes(name) ? values.filter((value) => value !== name) : [...values, name];
                  return { ...current, [id]: next };
                })} />
                <span>{name}</span>
              </label>)}
            </div>
            {attemptedSubmit && businessErrors.subcategories[id] && <p className="seller-form-error" role="alert">{businessErrors.subcategories[id]}</p>}
          </fieldset>;
        })}
        <section className="seller-activity-checks" aria-label="Applicable business activity checks">
          <h3>Business activities and applicable requirements</h3>
          {[...(profile?.conditional || []), ...selectedProductTypes.flatMap((id) => PRODUCT_TYPES[id]?.conditional || [])].map((condition) => <label className="seller-choice" key={condition.id}><input type="checkbox" checked={conditionalIds.includes(condition.id)} onChange={() => toggleConditional(condition.id)} /><span>{condition.when}</span></label>)}
        </section>
        {healthcareSelected && <section className="seller-healthcare-section" aria-labelledby="seller-health-types-heading">
          <fieldset className="seller-health-types">
            <legend id="seller-health-types-heading">What kind of health products?</legend>
            <div className="seller-health-type-grid">
              {Object.entries(HEALTH_TYPES).map(([healthTypeId, healthType]) => <label className="seller-health-type-option seller-choice" key={healthTypeId}>
                <input type="checkbox" checked={selectedHealthTypes.includes(healthTypeId)} onChange={() => toggleHealthType(healthTypeId)} />
                <span>{healthType.label}</span>
              </label>)}
            </div>
            {attemptedSubmit && businessErrors.healthTypes && <p className="seller-form-error" role="alert">{businessErrors.healthTypes}</p>}
          </fieldset>
          <fieldset className="seller-health-business-type"><legend>Health & Wellness business type</legend><label className="seller-choice"><input type="radio" name="healthBusinessType" checked={healthBusinessType === "medical_shop"} onChange={() => setHealthBusinessType("medical_shop")} /><span>Medical Shop / Pharmacy</span></label><label className="seller-choice"><input type="radio" name="healthBusinessType" checked={healthBusinessType === "general_store"} onChange={() => setHealthBusinessType("general_store")} /><span>General Health & Wellness Store</span></label><p className="seller-form-hint">Medicines, prescription and pharmaceutical products cannot be listed.</p>{attemptedSubmit && businessErrors.healthBusinessType && <p className="seller-form-error" role="alert">{businessErrors.healthBusinessType}</p>}</fieldset>
        </section>}
        <fieldset className="seller-gst-choice">
          <legend>GST registration status</legend>
          <label className="seller-choice">
            <input
              type="radio"
              name="gstStatus"
              checked={gstStatus === "gst_registered"}
              onChange={() => {
                setGstStatus("gst_registered");
                setGstEligibilityConfirmed(false);
              }}
            />
            <span>GST-registered seller</span>
          </label>
          <label className="seller-choice">
            <input
              type="radio"
              name="gstStatus"
              checked={gstStatus === "gst_enrolment"}
              onChange={() => {
                setGstStatus("gst_enrolment");
                setGstEligibilityConfirmed(false);
              }}
            />
            <span>Eligible unregistered goods seller</span>
          </label>
          {attemptedSubmit && businessErrors.gstStatus && <p className="seller-form-error" role="alert">{businessErrors.gstStatus}</p>}
          {gstStatus === "gst_registered" && (
            <>
              <Input
                id="seller-gstin"
                name="gstNumber"
                label="GSTIN"
                value={gstNumber}
                onChange={(event) => setGstNumber(normalizeGstin(event.target.value))}
                placeholder="15-character GSTIN"
                hint="Upload the GST registration certificate in Document Verification."
                error={attemptedSubmit ? businessErrors.gstNumber : ""}
              />
              {import.meta.env.DEV && (
                <p className="seller-form-hint" role="note">
                  <strong>Test GSTIN fixture (local development only):</strong>{" "}
                  <code>{TEST_GSTIN}</code> — synthetic value, not registry-verified.{" "}
                  <Button type="button" variant="secondary" onClick={() => setGstNumber(TEST_GSTIN)}>
                    Use test GSTIN
                  </Button>
                </p>
              )}
            </>
          )}
          {gstStatus === "gst_enrolment" && (
            <>
              <p className="seller-form-hint">Provide the applicable GST portal enrolment details and proof. Eligibility must be verified before sales are enabled.</p>
              <label className="seller-choice">
                <input type="checkbox" checked={gstEligibilityConfirmed} onChange={(event) => setGstEligibilityConfirmed(event.target.checked)} />
                <span>I confirm I am eligible to sell goods under the applicable GST enrolment rules.</span>
              </label>
              {attemptedSubmit && businessErrors.gstEligibility && <p className="seller-form-error" role="alert">{businessErrors.gstEligibility}</p>}
            </>
          )}
        </fieldset>
        </section>}
        {currentStep === 2 && <section className="seller-step-panel" aria-label="Document verification">
        {profile && (
          <>
            <section className="seller-upload-section" aria-labelledby="required-documents-heading">
              <h3 id="required-documents-heading">Upload required documents</h3>
              <div className="seller-upload-grid">{required.map((document) => renderDocument(document))}</div>
            </section>
            {optional.length > 0 && (
              <details className="seller-optional-section">
                <summary>Optional documents</summary>
                <div className="seller-upload-grid">
                  {optional.map((document) => renderDocument(document, false))}
                </div>
              </details>
            )}
            <section className="seller-upload-section" aria-labelledby="conditional-documents-heading">
              <h3 id="conditional-documents-heading">Conditional documents — only when applicable</h3>
              <div className="seller-condition-list">
                {profile.conditional.map((condition) => {
                  const checked = conditionalIds.includes(condition.id);
                  return (
                    <fieldset key={condition.id} className="seller-condition">
                      <label className="seller-choice">
                        <input type="checkbox" checked={checked} onChange={() => toggleConditional(condition.id)} />
                        <span>{condition.when}</span>
                      </label>
                      {checked && (() => {
                        const rows = condition.docs.map((document) => renderDocument(document)).filter(Boolean);
                        return rows.length
                          ? <div className="seller-option-documents">{rows}</div>
                          : <p className="seller-form-hint">This document is already requested once for another selected requirement.</p>;
                      })()}
                      {condition.hint && <p className="seller-form-hint">{condition.hint}</p>}
                    </fieldset>
                  );
                })}
              </div>
            </section>
          </>
        )}

        </section>}
        {currentStep === 3 && <section className="seller-step-panel" aria-label="Declarations and seller agreement">
        <fieldset className="seller-declarations">
          <legend>Declarations</legend>
          <label className="seller-choice">
            <input
              name="sellerChecklistAcknowledged"
              type="checkbox"
              checked={sellerChecklistAcknowledged}
              onChange={(event) => {
                setSellerChecklistAcknowledged(event.target.checked);
                clearSignature();
              }}
              required
            />
            <span>I confirm that all information and documents submitted in this application are accurate and complete.</span>
          </label>
          <label className="seller-choice">
            <input
              name="sellerDeclarationAccepted"
              type="checkbox"
              checked={sellerDeclarationAccepted}
              onChange={(event) => {
                setSellerDeclarationAccepted(event.target.checked);
                clearSignature();
              }}
              required
            />
            <span>I confirm that products are genuine, lawful, accurately described and not prohibited, and that ownership/compliance evidence can be provided on request.</span>
          </label>
          {healthcareSelected && <>
            <label className="seller-choice">
              <input type="checkbox" checked={healthLegalDeclaration} onChange={(event) => { setHealthLegalDeclaration(event.target.checked); clearSignature(); }} required />
              <span>I will list only lawful, non-medicinal Health & Wellness accessories.</span>
            </label>
            <label className="seller-choice">
              <input type="checkbox" checked={restrictedDrugDeclaration} onChange={(event) => { setRestrictedDrugDeclaration(event.target.checked); clearSignature(); }} required />
              <span>I will not list medicines, prescription products or pharmaceutical goods on DailyMrt.</span>
            </label>
          </>}
        </fieldset>

        <fieldset className="seller-agreement">
          <legend>Seller agreement</legend>
          <Button type="button" variant="secondary" onClick={() => setAgreementOpen(true)}>
            Read Seller Terms &amp; Conditions
          </Button>
          <label className="seller-choice seller-terms-acceptance">
            <input
              name="sellerAgreementAccepted"
              type="checkbox"
              checked={agreementAccepted}
              onChange={(event) => {
                const accepted = event.target.checked;
                setAgreementAcceptance(accepted
                  ? { version: SELLER_AGREEMENT_VERSION, acceptedAt: new Date().toISOString() }
                  : null);
                clearSignature();
              }}
              required
            />
            <span>
              <strong>I have read and agree to the Seller Terms &amp; Conditions</strong>
              <small>By agreeing, I confirm the declarations above and consent to electronic signing.</small>
            </span>
          </label>
          <label className="seller-choice"><input type="checkbox" checked={sellerAuthorised} onChange={(event) => { setSellerAuthorised(event.target.checked); clearSignature(); }} required /><span>I confirm that I am authorised to represent this business.</span></label>
          <label className="seller-choice"><input type="checkbox" checked={eSignConsent} onChange={(event) => { setESignConsent(event.target.checked); clearSignature(); }} required /><span>I consent to electronic signing of this agreement when DailyMrt's signing provider is available.</span></label>
          {children && <label className="seller-choice seller-terms-acceptance"><input type="checkbox" checked={policyAccepted} onChange={(event) => { setPolicyAccepted(event.target.checked); clearSignature(); }} required /><span>I agree to the <a href="/terms-of-use" target="_blank" rel="noreferrer">Terms and Conditions</a> and <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></label>}
          {agreementAcceptance && <p className="seller-form-hint">Accepted {new Date(agreementAcceptance.acceptedAt).toLocaleString()} · version {agreementAcceptance.version}</p>}
        </fieldset>

        </section>}
        {currentStep === 4 && (
          <section className="seller-step-panel seller-signature-step" aria-label="Digital signature">
            <h3>Digital Signature</h3>
            <p>Sign the agreement using your mouse or touchscreen.</p>
            <dl className="seller-review-summary">
              <dt>Seller name</dt><dd>{formRef.current?.elements.namedItem("name")?.value || initialSubmission?.sellerName || "Seller"}</dd>
              <dt>Business name</dt><dd>{formRef.current?.elements.namedItem("businessName")?.value || initialSubmission?.businessName || "Business"}</dd>
              <dt>Designation</dt><dd>Owner / Authorised Representative</dd>
              <dt>Agreement ID</dt><dd>{signatureId}</dd>
              <dt>Signing date</dt><dd>{signatureCapturedAt ? new Date(signatureCapturedAt).toLocaleDateString("en-IN") : "Set when you sign"}</dd>
            </dl>
            <canvas
              ref={signatureCanvasRef}
              className="seller-signature-pad"
              width="900"
              height="260"
              aria-label="Draw your signature"
              onPointerDown={(event) => { event.preventDefault(); drawSignature(event); }}
              onPointerMove={(event) => { event.preventDefault(); drawSignature(event); }}
              onPointerUp={(event) => { event.preventDefault(); drawSignature(event); }}
              onPointerCancel={(event) => { event.preventDefault(); drawSignature(event); }}
            />
            <p className={signatureData ? "seller-form-success" : "seller-form-hint"} role={signatureData ? "status" : "note"}>
              {signatureData
                ? import.meta.env.DEV
                  ? "Test signature captured"
                  : "Signature captured. eSign verification is required before Admin Approval."
                : "Draw your signature in the box above."}
            </p>
            <div className="seller-signature-actions">
              <Button type="button" variant="secondary" onClick={clearSignature}>Clear Signature</Button>
              <Button type="button" variant="secondary" onClick={() => setAgreementReviewOpen(true)}>Review Seller Terms &amp; Conditions</Button>
            </div>
          </section>
        )}
        {currentStep === 5 && (
          <section className="seller-step-panel" aria-label="Review and submit">
            <h3>Review your application</h3>
            <dl className="seller-review-summary">
              <dt>Seller profile</dt><dd>{profile?.label || "Not selected"}</dd>
              <dt>Categories</dt><dd>{selectedProductTypes.map((id) => PRODUCT_TYPES[id].label).join(", ") || "None selected"}</dd>
              <dt>GST status</dt><dd>{gstStatus === "gst_registered" ? `GST registered · ${gstNumber}` : gstStatus === "gst_enrolment" ? "Eligible unregistered goods seller" : "Not selected"}</dd>
              <dt>Documents</dt><dd>{required.filter(hasSubmittedDocument).length} of {required.length} required documents provided</dd>
              <dt>Agreement version</dt><dd>{agreementAccepted ? agreementAcceptance.version : "Not accepted"}</dd>
              <dt>Agreement accepted</dt><dd>{agreementAccepted ? new Date(agreementAcceptance.acceptedAt).toLocaleString() : "Not accepted"}</dd>
              <dt>Signature</dt><dd>{signatureComplete ? import.meta.env.DEV ? "Test signature captured" : "Captured; eSign verification pending" : "Not captured"}</dd>
            </dl>
            <p>Your application will remain pending until Admin verification is complete.</p>
          </section>
        )}
        {formError && <p className="seller-form-error" role="alert">{formError}</p>}
        {successMessage && <p className="seller-form-success" role="status">{successMessage}</p>}
        {draftMessage && <p className="seller-form-success" role="status">{draftMessage}</p>}
        <nav className="seller-step-actions" aria-label="Registration actions">{currentStep > 0 && <Button type="button" variant="secondary" disabled={submitting} onClick={() => { setCurrentStep((step) => step - 1); setFormError(""); }}><ChevronLeft size={16} /> Back</Button>}{children && <Button type="button" variant="secondary" disabled={submitting} onClick={saveDraft}>Save as Draft</Button>}{currentStep < 5 ? <Button type="button" disabled={submitting || checkingEmailStatus} onClick={continueRegistration}>{checkingEmailStatus ? "Checking email…" : currentStep === 3 ? "I Agree & Continue" : "Continue"} <ChevronRight size={16} /></Button> : <Button type="submit" disabled={submitting || !accountDetailsComplete || !sellerDetailsComplete || !documentsComplete || !declarationsComplete || !signatureComplete}>{submitting ? "Submitting…" : submitLabel}</Button>}</nav>
        <Modal open={agreementReviewOpen} onClose={() => setAgreementReviewOpen(false)} title="Seller Terms &amp; Conditions"><div className="seller-agreement-content"><p><strong>Agreement {signatureId} · version {SELLER_AGREEMENT_VERSION}</strong></p><p>Sellers agree to provide accurate product information, offer genuine and lawful products, maintain applicable licences, and cooperate with marketplace verification.</p><p>This agreement summary remains subject to the complete Seller Terms &amp; Conditions provided by DailyMrt.</p></div></Modal>
        <Modal open={agreementOpen} onClose={() => setAgreementOpen(false)} title="Seller Terms &amp; Conditions">
          <div className="seller-agreement-content">
            <p><strong>Demo terms · version {SELLER_AGREEMENT_VERSION}</strong></p>
            <p>Sellers agree to provide accurate product information, offer genuine and lawful products, and maintain any licences or approvals that apply to their activity.</p>
            <p>Sellers must cooperate with verification and provide ownership, sourcing or compliance evidence when requested. Product listings remain subject to marketplace review.</p>
            <p>This demo summary is not a substitute for the final marketplace agreement. DailyMrt must publish and review complete terms before production.</p>
          </div>
        </Modal>
      </section>
    </form>
  );
}
