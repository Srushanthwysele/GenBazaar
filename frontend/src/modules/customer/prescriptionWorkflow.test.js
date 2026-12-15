import assert from "node:assert/strict";
import test from "node:test";
import {
  PRESCRIPTION_DEMO_STATUSES,
  canAddPrescriptionDemoProduct,
  capPrescriptionDemoQuantity,
  createPendingMockPrescription,
  isPrescriptionCartLineValid,
  withSimulatedPrescriptionStatus,
} from "./prescriptionWorkflow.js";

const product = { id: 77, categoryId: "medicines-healthcare", name: "Demo-Rx Medicine", prescriptionRequired: true };
const customer = { id: "customer-demo", role: "customer" };
const makePending = () => createPendingMockPrescription({ id: "request-1", reference: "RX-DEMO-1", product, customer, createdAt: "2026-12-14T00:00:00.000Z" });

test("mock prescription upload creates a pending-only fictional request", () => {
  const request = makePending();
  assert.equal(request.status, "Pending Verification");
  assert.equal(request.mockOnly, true);
  assert.equal(request.sampleDocument, "Fictional sample preview only");
  assert.equal(canAddPrescriptionDemoProduct(product, request, customer), false);
});

test("simulated approval enables only the approved quantity, capped at two units", () => {
  const approved = withSimulatedPrescriptionStatus(makePending(), "Approved");
  assert.equal(approved.approvedQuantity, 2);
  assert.equal(canAddPrescriptionDemoProduct(product, approved, customer), true);
  assert.equal(capPrescriptionDemoQuantity(9, approved), 2);
  assert.equal(isPrescriptionCartLineValid({ ...product, quantity: 2 }, [approved], customer), true);
  assert.equal(isPrescriptionCartLineValid({ ...product, quantity: 3 }, [approved], customer), false);
});

test("simulated rejection explains the sample reason and a resubmission starts pending", () => {
  const rejected = withSimulatedPrescriptionStatus(makePending(), "Rejected");
  assert.match(rejected.feedback, /Sample rejection reason/);
  assert.equal(canAddPrescriptionDemoProduct(product, rejected, customer), false);
  const retry = createPendingMockPrescription({ id: "request-2", reference: "RX-DEMO-2", product, customer });
  assert.equal(retry.status, "Pending Verification");
  assert.deepEqual(PRESCRIPTION_DEMO_STATUSES, ["Pending Verification", "Under Review", "Approved", "Rejected", "Resubmission Required"]);
});

test("products without prescriptionRequired are not gated by prescription workflow", () => {
  const nonPrescription = { id: 88, categoryId: "medicines-healthcare", prescriptionRequired: false };
  assert.equal(createPendingMockPrescription({ id: "x", reference: "x", product: nonPrescription, customer }), null);
  assert.equal(canAddPrescriptionDemoProduct(nonPrescription, null, customer), true);
  assert.equal(isPrescriptionCartLineValid({ ...nonPrescription, quantity: 1 }, [], customer), true);
});
