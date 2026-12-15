export const PRESCRIPTION_DEMO_STATUSES = ["Pending Verification", "Under Review", "Approved", "Rejected", "Resubmission Required"];

export function latestPrescriptionRequest(requests, productId, customerId) {
  return requests.filter((request) => request.productId === productId && request.customerId === customerId).at(-1) || null;
}

export function isPrescriptionDemoProduct(product) {
  return product?.categoryId === "medicines-healthcare" && product.prescriptionRequired === true;
}

export function canAddPrescriptionDemoProduct(product, request, customer) {
  return !isPrescriptionDemoProduct(product)
    || (customer?.role === "customer" && request?.status === "Approved" && request.productId === product.id && request.customerId === customer.id);
}

export function approvedPrescriptionQuantity(request) {
  return request?.status === "Approved" ? Math.min(2, Math.max(0, Number(request.approvedQuantity) || 0)) : 0;
}

export function capPrescriptionDemoQuantity(quantity, request) {
  return Math.min(Math.max(0, Number(quantity) || 0), approvedPrescriptionQuantity(request));
}

export function createPendingMockPrescription({ id, reference, product, customer, createdAt = new Date().toISOString() }) {
  if (!isPrescriptionDemoProduct(product) || customer?.role !== "customer") return null;
  return {
    id, reference, customerId: customer.id, productId: product.id,
    productName: product.name, sellerId: product.sellerId, sellerName: product.seller,
    requestedQuantity: 1, status: "Pending Verification",
    feedback: "Demo request received. No pharmacist review occurs.",
    createdAt, mockOnly: true, sampleDocument: "Fictional sample preview only",
  };
}

export function withSimulatedPrescriptionStatus(request, status) {
  const feedbackByStatus = {
    "Pending Verification": "Awaiting simulated verification; no document checks occur.",
    "Under Review": "Simulated review state. No pharmacist is reviewing this request.",
    Approved: "Simulated approval only. This is not pharmacist verification and does not authorize real dispensing.",
    Rejected: "Sample rejection reason: the fictional sample preview is incomplete. Resubmit the sample to try again.",
    "Resubmission Required": "Sample resubmission requested. Use the fictional sample again to continue the demo.",
  };
  if (!PRESCRIPTION_DEMO_STATUSES.includes(status)) return request;
  const feedback = feedbackByStatus[status];
  return { ...request, status, feedback, approvedQuantity: status === "Approved" ? 2 : undefined };
}

export function isPrescriptionCartLineValid(item, requests, customer) {
  if (!isPrescriptionDemoProduct(item)) return true;
  const request = latestPrescriptionRequest(requests, item.id, customer?.id);
  const approvedQuantity = approvedPrescriptionQuantity(request);
  return canAddPrescriptionDemoProduct(item, request, customer) && item.quantity >= 1 && item.quantity <= approvedQuantity;
}
