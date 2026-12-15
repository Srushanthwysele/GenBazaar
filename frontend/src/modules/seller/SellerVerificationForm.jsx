import { useMemo, useState } from "react";
import { Badge, Button, Input, Modal, Select } from "../../components/Ui";
import { sellerService } from "../../services/sellerService";
import { GST_CONDITION_IDS, PRODUCT_TYPES, sellerDocumentRequirements, SELLER_AGREEMENT_VERSION, SELLER_TYPES } from "./verificationConfig";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const ACCEPTED_EXTENSIONS = /\.(pdf|jpe?g|png)$/i;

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

function DocumentUpload({ document, files, error, existing, approved, required, onChange, onRemove }) {
  const statusLabels = {
    not_uploaded: "Not uploaded",
    pending: "Pending review",
    approved: "Approved (demo)",
    changes_requested: "Changes requested",
    rejected: "Rejected",
  };
  return (
    <div className="seller-upload-item">
      <div className="seller-upload-heading">
        <label htmlFor={`seller-document-${document.id}`}>{document.label}</label>
        {required && !approved && <Badge tone="required">Required</Badge>}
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
        required={required && !approved && files.length === 0}
        hint={document.hint || `PDF, JPG or PNG · up to 5 MB per file${document.multiple ? " · multiple files allowed" : ""}`}
        error={error}
        onChange={onChange}
      />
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
  submitLabel = "Submit for verification",
  onSubmit,
}) {
  const [sellerType, setSellerType] = useState(initialSubmission?.sellerType || initialDraft?.sellerType || "");
  const [selectedProductTypes, setSelectedProductTypes] = useState(initialSubmission?.selectedProductTypes || initialDraft?.selectedProductTypes || []);
  const [conditionalIds, setConditionalIds] = useState(() => getInitialConditionalIds(initialSubmission, initialDraft));
  const [email, setEmail] = useState(initialSubmission?.email || initialDraft?.account?.email || "");
  const [verifiedEmail, setVerifiedEmail] = useState(
    initialSubmission?.emailVerified ? initialSubmission.email.trim().toLowerCase() : ""
  );
  const [demoOtp, setDemoOtp] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSentTo, setOtpSentTo] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpStatus, setOtpStatus] = useState("");
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState({});
  const [fileErrors, setFileErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [draftMessage, setDraftMessage] = useState(
    initialDraft ? "Draft restored. Re-enter your password and re-select documents; neither is saved in drafts." : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const existingAgreementAcceptance = initialSubmission?.agreementAcceptance || initialDraft?.agreementAcceptance;
  const validAgreementAcceptance = existingAgreementAcceptance?.version === SELLER_AGREEMENT_VERSION
    && Number.isFinite(Date.parse(existingAgreementAcceptance.acceptedAt))
    ? existingAgreementAcceptance
    : null;
  const [agreementAcceptance, setAgreementAcceptance] = useState(
    validAgreementAcceptance
  );
  const [sellerChecklistAcknowledged, setSellerChecklistAcknowledged] = useState(Boolean(initialSubmission?.sellerChecklistAcknowledged || initialDraft?.sellerChecklistAcknowledged));
  const [sellerDeclarationAccepted, setSellerDeclarationAccepted] = useState(Boolean(initialSubmission?.sellerDeclarationAccepted || initialDraft?.sellerDeclarationAccepted));
  const [accountDetailsComplete, setAccountDetailsComplete] = useState(() => !children);

  const profile = SELLER_TYPES[sellerType];
  const configuredDocuments = useMemo(
    () => sellerDocumentRequirements(sellerType, conditionalIds, selectedProductTypes),
    [sellerType, conditionalIds, selectedProductTypes]
  );
  const previousDocuments = initialSubmission?.documents || [];
  const approvedIds = new Set(previousDocuments.filter((document) => document.status === "approved").map((document) => document.id));
  const additionalDocuments = previousDocuments.filter((document) => document.additional);
  const required = [
    ...configuredDocuments.filter((document) => document.required),
    ...additionalDocuments.map((document) => ({
      id: document.id,
      label: document.documentName || document.label,
      required: true,
      additional: true,
      multiple: true,
    })),
  ];
  const optional = configuredDocuments.filter((document) => !document.required);
  const requiredIds = new Set(required.map((document) => document.id));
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
  const sellerDetailsComplete = Boolean(sellerType && selectedProductTypes.length > 0 && emailIsVerified);
  const declarationsComplete = sellerChecklistAcknowledged && sellerDeclarationAccepted && Boolean(agreementAcceptance);
  const progressIndex = !accountDetailsComplete
    ? 0
    : !sellerDetailsComplete
      ? 1
      : !documentsComplete
        ? 2
        : !declarationsComplete
          ? 3
          : 4;
  const progressSteps = ["Account Details", "Seller Details", "Documents", "Declarations", "Submit"];

  function updateAccountProgress(event) {
    setDraftMessage("");
    if (!children) return;
    const formData = new FormData(event.currentTarget);
    const nextEmail = String(formData.get("email") || "");
    const nextNormalizedEmail = nextEmail.trim().toLowerCase();
    setEmail(nextEmail);
    if (
      (verifiedEmail && nextNormalizedEmail !== verifiedEmail)
      || (otpSentTo && nextNormalizedEmail !== otpSentTo)
    ) {
      setVerifiedEmail("");
      setDemoOtp("");
      setOtpCode("");
      setOtpSentTo("");
      setOtpStatus("");
      setOtpError("");
    }
    const password = String(formData.get("password") || "");
    const phoneDigits = String(formData.get("phoneNumber") || "").replace(/\D/g, "").slice(-10);
    setAccountDetailsComplete(Boolean(
      String(formData.get("name") || "").trim()
      && nextEmail.trim()
      && password.length >= 8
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
      setDemoOtp(challenge.code);
      setOtpCode("");
      setVerifiedEmail("");
      setOtpStatus("");
    } catch (error) {
      setOtpError(error instanceof Error ? error.message : "Could not request an email OTP.");
    } finally {
      setRequestingOtp(false);
    }
  }

  async function verifyEmailOtp() {
    setOtpError("");
    setOtpStatus("");
    try {
      const result = await sellerService.verifyDemoEmailOtp(normalizedEmail, otpCode);
      setVerifiedEmail(result.email);
      setDemoOtp("");
      setOtpStatus("Email verified for this demo session.");
    } catch (error) {
      setOtpError(error instanceof Error ? error.message : "Could not verify the email OTP.");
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
        required={isRequired && requiredIds.has(document.id) && !hasSubmittedDocument(document)}
        onChange={(event) => {
          const nextFiles = Array.from(event.currentTarget.files || []);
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
    setSelectedProductTypes((current) => current.includes(id)
      ? current.filter((value) => value !== id)
      : [...current, id]);
  }

  function toggleConditional(id) {
    setDraftMessage("");
    const condition = [
      ...(profile?.conditional || []),
      ...Object.values(PRODUCT_TYPES).flatMap((product) => product.conditional || []),
    ].find((item) => item.id === id);
    setConditionalIds((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      if (condition?.group === "gst") {
        return [...current.filter((value) => !GST_CONDITION_IDS.includes(value)), id];
      }
      return [...current, id];
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setFormError("");
    setSuccessMessage("");
    const formData = new FormData(event.currentTarget);
    const submittedEmail = String(formData.get("email") || email).trim().toLowerCase();
    if (!verifiedEmail || verifiedEmail !== submittedEmail) {
      setFormError("Verify your account email with an OTP before submitting.");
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
    const phoneDigits = String(formData.get("phoneNumber") || "").replace(/\D/g, "").slice(-10);
    if (children && !/^[6-9]\d{9}$/.test(phoneDigits)) {
      setFormError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (children && !String(formData.get("businessName") || "").trim()) {
      setFormError("Enter your business or shop name.");
      return;
    }
    if (!agreementAcceptance) {
      setFormError("Accept the Seller Agreement / Marketplace Terms before submitting.");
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
        conditionalIds,
        uploadedFiles: activeUploads,
        optionalDocuments: optional,
        agreementAcceptance,
        email: submittedEmail,
        emailVerified: true,
        sellerChecklistAcknowledged,
        sellerDeclarationAccepted,
        account: {
          name: String(formData.get("name") || ""),
          email: submittedEmail,
          password: String(formData.get("password") || ""),
          businessName: String(formData.get("businessName") || ""),
          phoneNumber: children ? `+91${phoneDigits}` : initialSubmission?.phoneNumber || "",
        },
      });
      setSuccessMessage(result?.message || "Your demo verification form was submitted.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not submit the verification form.");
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
        conditionalIds,
        sellerChecklistAcknowledged,
        sellerDeclarationAccepted,
        agreementAcceptance,
        account: {
          name: String(formData.get("name") || ""),
          email: String(formData.get("email") || email),
          businessName: String(formData.get("businessName") || ""),
          phoneNumber: String(formData.get("phoneNumber") || ""),
        },
      });
      setDraftMessage("Draft saved in this browser. Passwords and document files are not saved; reselect documents when you continue.");
    } catch (error) {
      setDraftMessage("");
      setFormError(error instanceof Error ? error.message : "Could not save this seller draft.");
    }
  }

  return (
    <form
      className="seller-verification-form"
      onInput={updateAccountProgress}
      onChange={() => setDraftMessage("")}
      onSubmit={handleSubmit}
    >
      {children}
      <section className="seller-onboarding" aria-labelledby="seller-verification-title">
        <h2 id="seller-verification-title">Seller verification</h2>
        <ol className="seller-registration-progress" aria-label="Registration progress">
          {progressSteps.map((step, index) => (
            <li
              key={step}
              className={index < progressIndex ? "complete" : index === progressIndex ? "current" : ""}
              aria-current={index === progressIndex ? "step" : undefined}
            >
              <span>{index + 1}</span>{step}
            </li>
          ))}
        </ol>
        <p className="seller-demo-notice" role="note">Demo: files are not uploaded or stored. Do not select real identity or bank documents.</p>
        <Select
          id="seller-profile"
          name="sellerType"
          label="Seller profile"
          value={sellerType}
          required
          options={[
            { value: "", label: "Choose your seller type" },
            ...Object.entries(SELLER_TYPES).map(([value, item]) => ({ value, label: item.label })),
          ]}
          onChange={(event) => {
            const nextType = event.target.value;
            const supportedConditions = new Set((SELLER_TYPES[nextType]?.conditional || []).map((condition) => condition.id));
            setSellerType(nextType);
            setConditionalIds((current) => current.filter((id) => supportedConditions.has(id)));
            setFormError("");
          }}
        />
        <fieldset className="seller-product-types">
          <legend>What will you sell?</legend>
          <div className="seller-product-type-grid">
            {Object.entries(PRODUCT_TYPES).map(([id, productType]) => (
              <label key={id} className="seller-choice">
                <input type="checkbox" checked={selectedProductTypes.includes(id)} onChange={() => toggleProductType(id)} />
                <span>{productType.label}</span>
              </label>
            ))}
          </div>
          <p className="seller-form-hint">Select every product type that applies. Applicable category documents become required.</p>
        </fieldset>
        <section className="seller-email-verification" aria-labelledby="seller-email-verification-heading">
          <div className="seller-email-verification-head">
            <h3 id="seller-email-verification-heading">Verify your email</h3>
            {emailIsVerified && <Badge tone="approved">Verified (demo)</Badge>}
          </div>
          <p className="seller-form-hint">Account email: <strong>{email || "Enter your email above"}</strong></p>
          <p className="seller-form-hint">Development OTP verification is handled by the backend. No email is sent until an email provider is configured.</p>
          <Button
            type="button"
            variant="secondary"
            disabled={!normalizedEmail || requestingOtp || emailIsVerified}
            onClick={requestEmailOtp}
          >
            {requestingOtp ? "Requesting…" : otpSentTo && otpSentTo === normalizedEmail ? "Resend demo OTP" : "Send email OTP"}
          </Button>
          {import.meta.env.DEV && demoOtp && otpSentTo === normalizedEmail && (
            <p className="seller-form-success" role="status">Demo OTP for local testing: <strong>{demoOtp}</strong>. It was not emailed.</p>
          )}
          <div className="seller-email-otp-row">
            <Input
              id="seller-email-otp"
              type="text"
              label="Email verification code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={otpCode}
              disabled={!otpSentTo || emailIsVerified}
              onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              hint="Enter the 6-digit code."
            />
            <Button
              type="button"
              variant="secondary"
              disabled={!otpSentTo || emailIsVerified || otpCode.length !== 6}
              onClick={verifyEmailOtp}
            >
              Verify email
            </Button>
          </div>
          {otpError && <p className="seller-form-error" role="alert">{otpError}</p>}
          {otpStatus && <p className="seller-form-success" role="status">{otpStatus}</p>}
        </section>

        {profile && (
          <>
            <section className="seller-upload-section" aria-labelledby="required-documents-heading">
              <h3 id="required-documents-heading">Upload required documents</h3>
              <div className="seller-upload-grid">
                {required.map((document) => renderDocument(document))}
              </div>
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
                      {condition.hint && <p className="seller-form-hint">{condition.hint}</p>}
                    </fieldset>
                  );
                })}
              </div>
              {Object.entries(PRODUCT_TYPES)
                .filter(([id]) => selectedProductTypes.includes(id))
                .flatMap(([, productType]) => productType.conditional || [])
                .length > 0 && (
                <div className="seller-condition-list">
                  {Object.entries(PRODUCT_TYPES)
                    .filter(([id]) => selectedProductTypes.includes(id))
                    .flatMap(([, productType]) => productType.conditional || [])
                    .map((condition) => (
                      <fieldset key={condition.id} className="seller-condition">
                        <label className="seller-choice">
                          <input type="checkbox" checked={conditionalIds.includes(condition.id)} onChange={() => toggleConditional(condition.id)} />
                          <span>{condition.when}</span>
                        </label>
                        {conditionalIds.includes(condition.id) && <p className="seller-form-hint">The applicable document will appear in the required upload list above.</p>}
                      </fieldset>
                    ))}
                </div>
              )}
            </section>
          </>
        )}

        <fieldset className="seller-declarations">
          <legend>Declarations</legend>
          <label className="seller-choice">
            <input
              name="sellerChecklistAcknowledged"
              type="checkbox"
              checked={sellerChecklistAcknowledged}
              onChange={(event) => setSellerChecklistAcknowledged(event.target.checked)}
              required
            />
            <span>I understand the documents that apply to my profile and products must be provided through a secure verification process before selling or receiving payouts.</span>
          </label>
          <label className="seller-choice">
            <input
              name="sellerDeclarationAccepted"
              type="checkbox"
              checked={sellerDeclarationAccepted}
              onChange={(event) => setSellerDeclarationAccepted(event.target.checked)}
              required
            />
            <span>I confirm that products are genuine, lawful, accurately described and not prohibited, and that ownership/compliance evidence can be provided on request. Medicines and medical devices cannot be sold on GenBazaar.</span>
          </label>
        </fieldset>

        <fieldset className="seller-agreement">
          <legend>Seller agreement</legend>
          <Button type="button" variant="secondary" onClick={() => setAgreementOpen(true)}>
            Read Seller Agreement / Marketplace Terms
          </Button>
          <label className="seller-choice">
            <input
              name="sellerAgreementAccepted"
              type="checkbox"
              checked={Boolean(agreementAcceptance)}
              onChange={(event) => setAgreementAcceptance(event.target.checked
                ? { version: SELLER_AGREEMENT_VERSION, acceptedAt: new Date().toISOString() }
                : null)}
              required
            />
            <span>I have read and accept the Seller Agreement / Marketplace Terms ({SELLER_AGREEMENT_VERSION}).</span>
          </label>
          {agreementAcceptance && <p className="seller-form-hint">Accepted {new Date(agreementAcceptance.acceptedAt).toLocaleString()} · version {agreementAcceptance.version}</p>}
        </fieldset>

        {formError && <p className="seller-form-error" role="alert">{formError}</p>}
        {successMessage && <p className="seller-form-success" role="status">{successMessage}</p>}
        {draftMessage && <p className="seller-form-success" role="status">{draftMessage}</p>}
        {children && (
          <>
            <Button type="button" variant="secondary" className="wide" disabled={submitting} onClick={saveDraft}>Save as Draft</Button>
            <p className="seller-form-hint">Drafts exclude passwords, filenames and document contents.</p>
          </>
        )}
        <Button type="submit" className="wide" disabled={submitting}>{submitting ? "Submitting…" : submitLabel}</Button>
        <Modal open={agreementOpen} onClose={() => setAgreementOpen(false)} title="Seller Agreement / Marketplace Terms">
          <div className="seller-agreement-content">
            <p><strong>Demo terms · version {SELLER_AGREEMENT_VERSION}</strong></p>
            <p>Sellers agree to provide accurate product information, offer genuine and lawful products, and maintain any licences or approvals that apply to their activity.</p>
            <p>Sellers must cooperate with verification and provide ownership, sourcing or compliance evidence when requested. Product listings remain subject to marketplace review.</p>
            <p>This demo summary is not a substitute for the final marketplace agreement. GenBazaar must publish and review complete terms before production.</p>
          </div>
        </Modal>
      </section>
    </form>
  );
}
