import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  FileUp,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Button } from "../../components/Ui";
import {
  getSellerVerification,
  getSellerVerificationDocument,
  replaceSellerVerificationDocument,
  submitSellerVerification,
  uploadSellerVerificationDocument,
} from "./verificationApi.js";

const STATUS_LABELS = {
  not_submitted: "Not submitted",
  pending: "Under review",
  changes_requested: "Changes requested",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
};
const ACCOUNT_STATUS_LABELS = {
  active: "Active",
  suspended: "Suspended",
  inactive: "Inactive",
};
const BUSINESS_STATUS_LABELS = {
  draft: "Draft",
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
};
const ACCEPTED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function documentStatusLabel(status) {
  return (
    {
      draft: "Ready to submit",
      pending: "Under review",
      approved: "Approved",
      rejected: "Rejected",
      changes_requested: "Changes requested",
      not_submitted: "Not uploaded",
    }[status] || "Not uploaded"
  );
}

export default function SellerVerificationPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [previews, setPreviews] = useState({});
  const previewUrls = useRef(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getSellerVerification();
      if (
        !result ||
        typeof result.status !== "string" ||
        !Array.isArray(result.requirements) ||
        !Array.isArray(result.documents) ||
        !Array.isArray(result.history)
      ) {
        throw new Error(
          "The verification service returned an invalid response.",
        );
      }
      setData(result);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load seller verification.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    return () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    };
  }, [load]);

  const documentsByType = useMemo(() => {
    const grouped = new Map();
    for (const document of data?.documents || []) {
      const documents = grouped.get(document.type) || [];
      documents.push(document);
      grouped.set(document.type, documents);
    }
    for (const documents of grouped.values()) {
      documents.sort((left, right) => right.version - left.version);
    }
    return grouped;
  }, [data?.documents]);
  const latestDocuments = useMemo(() => {
    const latest = new Map();
    for (const [type, documents] of documentsByType) {
      if (documents.length) latest.set(type, documents[0]);
    }
    return latest;
  }, [documentsByType]);
  const requiredComplete = useMemo(() => {
    const required = (data?.requirements || []).filter((item) => item.required);
    return (
      required.length > 0 &&
      required.every((item) => {
        const documents = documentsByType.get(item.type) || [];
        if (!item.multiple) {
          const document = documents[0];
          return (
            document?.status === "draft" ||
            document?.status === "approved" ||
            (document?.status === "pending" && Boolean(document.submissionId))
          );
        }
        return documents.some(
          (document) =>
            document.status === "draft" ||
            document.status === "approved" ||
            (document.status === "pending" && Boolean(document.submissionId)),
        );
      })
    );
  }, [data?.requirements, documentsByType]);
  const hasCorrection = useMemo(
    () =>
      (data?.requirements || []).some(
        (item) =>
          item.required &&
          (documentsByType.get(item.type) || []).some(
            (document) => document.status === "draft",
          ),
      ),
    [data?.requirements, documentsByType],
  );

  async function uploadDocument(requirement, event) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (!files.length) return;
    const invalid = files.find(
      (file) => !ACCEPTED_TYPES.has(file.type) || file.size > MAX_FILE_SIZE,
    );
    if (invalid) {
      setError("Choose a PDF, JPG or PNG file no larger than 5 MB.");
      return;
    }
    const typeDocuments = documentsByType.get(requirement.type) || [];
    const latest = typeDocuments[0];
    const rejectedDocument = typeDocuments.find((document) =>
      ["rejected", "changes_requested"].includes(document.status),
    );
    if (
      latest?.status === "pending" &&
      (!requirement.multiple || data.status === "pending")
    ) {
      setError("This document is already under review and cannot be changed.");
      return;
    }
    if (latest?.status === "approved" && data.status === "approved") {
      setError(
        "An approved document can only be replaced after an Admin requests changes.",
      );
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      for (const [index, file] of files.entries()) {
        if (index === 0 && rejectedDocument) {
          await replaceSellerVerificationDocument(rejectedDocument.id, file);
        } else {
          await uploadSellerVerificationDocument(requirement.type, file);
        }
      }
      setNotice(
        `${requirement.label} uploaded securely. Submit the updated documents for review.`,
      );
      await load();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "The document upload failed.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submit() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await submitSellerVerification();
      setNotice("Your verification documents were submitted for Admin review.");
      await load();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit verification.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function loadPreview(document) {
    setError("");
    try {
      const blob = await getSellerVerificationDocument(document.id);
      const url = URL.createObjectURL(blob);
      previewUrls.current.add(url);
      setPreviews((current) => ({ ...current, [document.id]: url }));
    } catch (previewError) {
      setError(
        previewError instanceof Error
          ? previewError.message
          : "Could not open this private document.",
      );
    }
  }

  if (loading && !data) {
    return (
      <section className="seller-verification-page" aria-busy="true">
        <p role="status">Loading your saved verification…</p>
      </section>
    );
  }
  if (error && !data) {
    return (
      <section className="seller-verification-page">
        <div className="panel" role="alert">
          <h2>Verification could not be loaded</h2>
          <p>{error}</p>
          <div className="seller-verification-actions">
            <Button type="button" onClick={load}>
              <RefreshCw size={16} />
              Try again
            </Button>
            <Link className="button secondary" to="/seller/profile">
              Open Business Profile
            </Link>
          </div>
        </div>
      </section>
    );
  }
  if (!data) {
    return (
      <section className="seller-verification-page">
        <div className="panel" role="alert">
          <h2>Verification is unavailable</h2>
          <p>No verification data was returned. Refresh or contact support.</p>
          <Button type="button" onClick={load}>
            Try again
          </Button>
        </div>
      </section>
    );
  }

  const status = data.status || "not_submitted";
  const isPending = status === "pending";
  const canEdit = !isPending && status !== "suspended";
  const statusLabel = STATUS_LABELS[status] || "Not submitted";

  return (
    <section className="seller-verification-page">
      <section className="seller-verification-welcome">
        <div className="seller-verification-welcome-copy">
          <span>SELLER VERIFICATION</span>
          <h2>Verify Your Business</h2>
          <p>
            Upload the documents that apply to your business and track each
            review here.
          </p>
          <div className="seller-verification-status-row">
            <span>Status</span>
            <strong>{statusLabel}</strong>
          </div>
          <div className="seller-verification-status-row">
            <span>Seller account</span>
            <strong>
              {ACCOUNT_STATUS_LABELS[data.seller?.accountStatus] ||
                "Status unavailable"}
            </strong>
          </div>
          <div className="seller-verification-status-row">
            <span>Business</span>
            <strong>
              {BUSINESS_STATUS_LABELS[data.business?.status] ||
                "Status unavailable"}
            </strong>
          </div>
        </div>
        <div className="seller-verification-shield" aria-hidden="true">
          <ShieldCheck size={58} strokeWidth={1.7} />
        </div>
        <div className="seller-verification-progress">
          <div>
            <strong>
              {
                data.requirements.filter(
                  (item) =>
                    item.required &&
                    ["draft", "pending", "approved"].includes(
                      latestDocuments.get(item.type)?.status,
                    ),
                ).length
              }{" "}
              of {data.requirements.filter((item) => item.required).length}{" "}
              required documents ready
            </strong>
          </div>
          <div
            role="progressbar"
            aria-label="Required document progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={requiredComplete ? 100 : 0}
          >
            <span style={{ width: requiredComplete ? "100%" : "0%" }} />
          </div>
        </div>
      </section>

      {data.reason && (
        <section className="seller-verification-review-alert" role="status">
          <span>
            <Clock3 size={19} />
          </span>
          <div>
            <h3>Admin review note</h3>
            <p>{data.reason}</p>
          </div>
        </section>
      )}
      {status === "approved" && (
        <section className="seller-verification-approved-note">
          <CheckCircle2 size={18} />
          <p>
            <strong>Seller verification approved.</strong> Business activation
            and product publication are managed separately.
          </p>
        </section>
      )}
      {isPending && (
        <section className="seller-verification-approved-note tone-pending">
          <Clock3 size={18} />
          <p>
            <strong>Under review.</strong> Your submitted documents are being
            reviewed by an authorized Admin.
          </p>
        </section>
      )}

      <section className="seller-verification-step-card">
        <div className="seller-verification-step-heading">
          <span>
            <FileUp size={21} />
          </span>
          <div>
            <h2>Required and applicable documents</h2>
            <p>
              {data.business?.name || "Your business"} · document requirements
              depend on your seller profile and selected product categories.
            </p>
          </div>
        </div>
        {data.requirements.length ? (
          <div className="seller-verification-document-grid">
            {data.requirements.map((requirement) => {
              const document = latestDocuments.get(requirement.type);
              const typeDocuments =
                documentsByType.get(requirement.type) || [];
              const rejected = typeDocuments.some((item) =>
                ["rejected", "changes_requested"].includes(item.status),
              );
              const canUpload =
                canEdit &&
                (!typeDocuments.length ||
                  rejected ||
                  typeDocuments.some((item) => item.status === "draft") ||
                  (["rejected", "changes_requested"].includes(status) &&
                    typeDocuments.some((item) => item.status === "approved")));
              return (
                <article
                  className="seller-verification-document-card"
                  key={requirement.type}
                >
                  <div className="seller-verification-document-heading">
                    <span>
                      <FileText size={20} />
                    </span>
                    <div>
                      <h3>{requirement.label}</h3>
                      <p>
                        {requirement.required
                          ? "Required for this seller profile."
                          : "Optional supporting document."}
                      </p>
                    </div>
                    <strong
                      className={
                        document?.status === "approved"
                          ? "is-approved"
                          : rejected
                            ? "is-rejected"
                            : ""
                      }
                    >
                      {documentStatusLabel(document?.status)}
                    </strong>
                  </div>
                  {typeDocuments.map((uploadedDocument) => {
                    const previewUrl = previews[uploadedDocument.id];
                    return (
                      <div key={uploadedDocument.id}>
                        {uploadedDocument.reason && (
                          <p className="seller-verification-reason">
                            {uploadedDocument.reason}
                          </p>
                        )}
                        <div className="seller-verification-file-preview">
                          <div>
                            <span>
                              <FileText size={24} />
                            </span>
                            <div>
                              <strong>
                                {uploadedDocument.originalFilename}
                              </strong>
                              <small>
                                {documentStatusLabel(uploadedDocument.status)} ·
                                Version {uploadedDocument.version}
                                {uploadedDocument.fileSize
                                  ? ` · ${Math.ceil(uploadedDocument.fileSize / 1024)} KB`
                                  : ""}
                                {uploadedDocument.reviewedAt
                                  ? ` · Reviewed ${new Date(uploadedDocument.reviewedAt).toLocaleString()}`
                                  : ""}
                              </small>
                            </div>
                          </div>
                          <div>
                            {previewUrl ? (
                              <a
                                href={previewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Eye size={15} />
                                Open private document
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => loadPreview(uploadedDocument)}
                              >
                                <Eye size={15} />
                                View
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {canUpload && (
                      <label className="seller-verification-upload">
                        <Upload size={23} />
                        <strong>
                          {rejected
                            ? "Replace document"
                            : document
                              ? "Upload another file"
                              : "Upload Document"}
                        </strong>
                        <span>PDF, JPG or PNG · maximum 5 MB</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          multiple={Boolean(requirement.multiple)}
                          onChange={(event) =>
                            uploadDocument(requirement, event)
                          }
                          disabled={saving}
                        />
                      </label>
                    )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="seller-verification-empty-docs">
            <ShieldCheck size={27} />
            <h3>No verification requirements are configured</h3>
            <p>Contact support before submitting a verification request.</p>
          </div>
        )}
        <p className="seller-verification-field-note">
          <LockKeyhole size={16} />
          Documents are private and available only to you and authorized
          verification Admins.
        </p>
      </section>

      {error && (
        <p className="seller-verification-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="seller-verification-success" role="status">
          {notice}
        </p>
      )}
      <nav
        className="seller-verification-actions"
        aria-label="Verification actions"
      >
        <Button
          type="button"
          variant="secondary"
          onClick={load}
          disabled={loading || saving}
        >
          <RefreshCw size={16} />
          Refresh status
        </Button>
        <Button
          type="button"
          onClick={submit}
          disabled={
            saving ||
            loading ||
            isPending ||
            status === "approved" ||
            status === "suspended" ||
            !requiredComplete ||
            (["changes_requested", "rejected"].includes(status) &&
              !hasCorrection)
          }
        >
          {saving
            ? "Saving…"
            : status === "approved"
              ? "Verification approved"
              : status === "changes_requested" || status === "rejected"
              ? "Resubmit for review"
              : "Submit for Admin review"}
        </Button>
      </nav>

      <section className="seller-verification-step-card">
        <div className="seller-verification-step-heading">
          <span>
            <Clock3 size={21} />
          </span>
          <div>
            <h2>Submission history</h2>
            <p>
              Previous submissions and Admin review decisions remain available.
            </p>
          </div>
        </div>
        {data.history.length ? (
          <ol className="seller-action-history">
            {data.history.map((submission) => (
              <li key={submission.id}>
                <b>{STATUS_LABELS[submission.status] || submission.status}</b>
                <span>
                  Submitted {new Date(submission.submittedAt).toLocaleString()}
                </span>
                {submission.reviewer && (
                  <span>Reviewed by {submission.reviewer}</span>
                )}
                {submission.reviewedAt && (
                  <span>
                    {new Date(submission.reviewedAt).toLocaleString()}
                  </span>
                )}
                {submission.reason && <span>Reason: {submission.reason}</span>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="admin-help">No verification submissions yet.</p>
        )}
      </section>
    </section>
  );
}

export class SellerVerificationErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="seller-verification-page">
        <div className="panel" role="alert">
          <h2>Verification could not be displayed</h2>
          <p>
            Your saved documents have not been changed. Reload the page or
            return to your dashboard.
          </p>
          <div className="seller-verification-actions">
            <Button type="button" onClick={() => window.location.reload()}>
              Reload page
            </Button>
            <Link className="button secondary" to="/seller">
              Seller dashboard
            </Link>
          </div>
        </div>
      </section>
    );
  }
}
