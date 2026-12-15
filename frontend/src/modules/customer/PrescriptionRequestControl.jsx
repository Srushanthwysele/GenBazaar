import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal } from "../../components/Ui";

export default function PrescriptionRequestControl({ product, requests = [], user, onSubmit, onSimulateStatus, compact = false }) {
  const [open, setOpen] = useState(false);
  const [sampleSelected, setSampleSelected] = useState(false);
  const navigate = useNavigate();
  const request = requests.filter((entry) => entry.productId === product.id && entry.customerId === user?.id).at(-1);
  const status = request?.status;
  const canResubmit = status === "Rejected" || status === "Resubmission Required";

  function submit() {
    if (user?.role !== "customer") {
      navigate("/login/customer", { state: { message: "Sign in to use the prescription demo", returnTo: window.location.pathname } });
      return;
    }
    if (!sampleSelected) return;
    onSubmit(product, 1);
    setSampleSelected(false);
    setOpen(false);
  }

  return <>
    {status && <span className={`prescription-status status-${status.toLowerCase().replaceAll(/[^a-z]+/g, "-")}`}>Prescription: {status}{status === "Approved" ? " · demo quantity limit: 2" : ""}</span>}
    {request?.feedback && <small className="prescription-feedback">{request.feedback}</small>}
    {status !== "Approved" && <button type="button" className={`button secondary prescription-open${compact ? " compact" : ""}`} onClick={(event) => { event.stopPropagation(); setSampleSelected(false); setOpen(true); }}>
      {canResubmit ? "Resubmit Prescription" : status ? "View Prescription" : "Upload Prescription"}
    </button>}
    {status === "Pending Verification" && <div className="prescription-simulator-controls" aria-label="Frontend demo status controls">
      <button type="button" className="button secondary" onClick={() => onSimulateStatus?.(request.id, "Approved")}>Simulate Approval</button>
      <button type="button" className="button secondary" onClick={() => onSimulateStatus?.(request.id, "Rejected")}>Simulate Rejection</button>
    </div>}
    <Modal open={open} onClose={() => setOpen(false)} title="Prescription upload demo">
      <div className="prescription-demo-modal">
        <p className="prescription-demo-warning"><b>Fictional demo only.</b> This modal does not accept, upload or store real prescriptions or patient information. No pharmacist review takes place.</p>
        <p>Real document upload and camera capture are disabled. Select the sample prescription to demonstrate this flow.</p>
        <button type="button" className="button secondary" onClick={() => setSampleSelected(true)}>Use Sample Prescription</button>
        {sampleSelected && <div className="mock-prescription-preview" aria-label="Fictional sample prescription preview">
          <span>SAMPLE ONLY · NOT A VALID PRESCRIPTION</span>
          <b>GENBAZAAR DEMO CLINIC</b>
          <p>Fictional sample · no patient details</p>
          <p>Demo-Rx Medicine · sample quantity 2</p>
          <small>Illustrative preview only · not for medical use</small>
        </div>}
        <p className="prescription-demo-warning">Approval and rejection controls below only change demo UI state. They are not a pharmacist decision or dispensing authorization.</p>
        <button type="button" className="button primary wide" disabled={!sampleSelected} onClick={submit}>Submit for Verification</button>
      </div>
    </Modal>
  </>;
}
