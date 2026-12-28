import { isEmailVerified } from "../../services/authService";
import { SELLER_TYPES, normalizeSellerType, FSSAI_DOCUMENT_ID } from "../seller/verificationConfig";
import { sellerService } from "../../services/sellerService";
import { formatCurrency } from "../../utils/formatCurrency.js";

const INVITATION_TTL_MS = 24 * 60 * 60 * 1000;
const ADMIN_ROLES = new Set(["super_admin", "verification_admin", "operations_admin"]);
export const CUSTOMER_SUSPENSION_REASONS = ["Fake orders", "Payment fraud", "Abusive behaviour", "Too many returns", "Other"];
export const SELLER_STATUS_REASONS = ["Invalid documents", "Fake products", "Poor quality", "Late or missing deliveries", "Fraud", "Customer complaints", "Other"];
const invitations = new Map();
const listeners = new Set();

const data = {
  customers: [
    { id: "CUS-1042", name: "Aarav Mehta", email: "aarav.mehta@example.test", mobile: "+919876540001", status: "active", registeredAt: "2026-10-12", orders: 2 },
    { id: "CUS-1041", name: "Isha Nair", email: "isha.nair@example.test", mobile: "+919876540002", status: "active", registeredAt: "2026-10-11", orders: 1 },
    { id: "CUS-1038", name: "Kabir Shah", email: "kabir.shah@example.test", mobile: "+919876540003", status: "suspended", registeredAt: "2026-10-08", orders: 2, suspension: { reason: "Too many returns", notes: "Repeated return requests across recent orders.", admin: "Operations Admin", date: "2026-10-10T09:30:00.000Z" } },
  ],
  products: [
    { id: "PRD-771", name: "Small-batch granola", sellerId: "SEL-2101", seller: "Sunday Pantry", category: "Food & Home", price: 640, status: "pending" },
    { id: "PRD-768", name: "Hand-thrown ceramic cup", sellerId: "SEL-2098", seller: "Earth & Form", category: "Home Living", price: 890, status: "approved" },
    { id: "PRD-763", name: "Woven market tote", sellerId: "SEL-2092", seller: "The Woven Room", category: "Fashion", price: 1250, status: "pending" },
    { id: "PRD-752", name: "Botanical soy candle", sellerId: "SEL-2087", seller: "Quiet Leaf", category: "Beauty", price: 980, status: "inactive" },
  ],
  categories: [
    { id: "handmade", name: "Handmade", description: "Small-batch goods made by independent creators.", requiresFssai: false, status: "active", image: "" },
    { id: "food-home", name: "Food & Home", description: "Local pantry goods and home essentials.", requiresFssai: true, status: "active", image: "" },
    { id: "fashion", name: "Fashion", description: "Independent clothing and textile labels.", requiresFssai: false, status: "active", image: "" },
    { id: "beauty", name: "Beauty", description: "Personal care from local businesses.", requiresFssai: false, status: "active", image: "" },
    { id: "home-living", name: "Home Living", description: "Thoughtfully made items for the home.", requiresFssai: false, status: "active", image: "" },
  ],
  orders: [
    { id: "GB-24018", customer: "Aarav Mehta", seller: "Sunday Pantry", status: "Placed", paymentStatus: "Paid", fulfillment: "Seller delivery", date: "2026-10-14", total: 1280 },
    { id: "GB-24015", customer: "Isha Nair", seller: "Earth & Form", status: "Processing", paymentStatus: "Paid", fulfillment: "Customer pickup", date: "2026-10-13", total: 890 },
    { id: "GB-24007", customer: "Aarav Mehta", seller: "The Woven Room", status: "Shipped", paymentStatus: "Paid", fulfillment: "Seller delivery", date: "2026-10-11", total: 1250 },
    { id: "GB-23986", customer: "Kabir Shah", seller: "Quiet Leaf", status: "Cancelled", paymentStatus: "Refunded", fulfillment: "Seller delivery", date: "2026-10-08", total: 980 },
  ],
  subscriptions: [
    { id: "SUB-104", seller: "Earth & Form", plan: "Growth", billing: "Monthly", amount: 1499, status: "active", renewsAt: "2026-11-10" },
    { id: "SUB-098", seller: "The Woven Room", plan: "Starter", billing: "Monthly", amount: 0, status: "trial", renewsAt: "2026-10-28" },
    { id: "SUB-091", seller: "Quiet Leaf", plan: "Growth", billing: "Annual", amount: 14990, status: "paused", renewsAt: "2027-01-02" },
  ],
  complaints: [
    { id: "CMP-308", subject: "Delivery arrived late", customer: "Isha Nair", seller: "Earth & Form", status: "Open", assignee: "Unassigned", openedAt: "2026-10-14", remarks: [], resolution: "" },
    { id: "CMP-305", subject: "Item differs from listing", customer: "Kabir Shah", seller: "Quiet Leaf", status: "In Progress", assignee: "Operations Admin", openedAt: "2026-10-12", remarks: ["Seller response requested."], resolution: "" },
    { id: "CMP-299", subject: "Order status not updated", customer: "Mira Das", seller: "Sunday Pantry", status: "Resolved", assignee: "Operations Admin", openedAt: "2026-10-08", remarks: [], resolution: "Seller confirmed delivery." },
  ],
  reviews: [
    { id: "REV-540", customer: "Aarav Mehta", product: "Hand-thrown ceramic cup", rating: 5, text: "Beautiful finish and carefully packed.", status: "visible", date: "2026-10-14", reason: "" },
    { id: "REV-536", customer: "Kabir Shah", product: "Botanical soy candle", rating: 1, text: "Contains personal contact details: 9876500000", status: "flagged", date: "2026-10-12", reason: "" },
    { id: "REV-531", customer: "Isha Nair", product: "Woven market tote", rating: 4, text: "Good quality and arrived as described.", status: "visible", date: "2026-10-10", reason: "" },
  ],
  adminAccounts: [],
  monthlySales: [{ month: "May", amount: 92000 }, { month: "Jun", amount: 114000 }, { month: "Jul", amount: 108000 }, { month: "Aug", amount: 137000 }, { month: "Sep", amount: 152000 }, { month: "Oct", amount: 166000 }],
  auditLogs: [],
};

function emit() { listeners.forEach((listener) => listener()); }

function assertRole(actor, roles) {
  if (actor?.role !== "admin" || actor.status === "inactive") throw new Error("An active Admin session is required.");
  if (!roles.includes(actor.adminRole)) throw new Error("Your Admin role does not have permission for this action.");
}

function audit(actor, action, record, details) {
  data.auditLogs.unshift({ id: crypto.randomUUID(), admin: actor.name, action, record, details, date: new Date().toISOString() });
  emit();
}

function invitationByToken(token) {
  const invitation = invitations.get(token);
  if (!invitation) throw new Error("This invitation is unavailable. It may have expired or was created in another browser session.");
  if (invitation.status !== "pending") throw new Error("This invitation has already been used or revoked.");
  if (Date.now() >= invitation.expiresAt) {
    invitation.status = "expired";
    throw new Error("This invitation has expired. Ask a Super Admin to resend it.");
  }
  return invitation;
}

export const ADMIN_ROLE_LABELS = {
  super_admin: "Super Admin",
  verification_admin: "Verification Admin",
  operations_admin: "Operations Admin",
};

export const ADMIN_NAVIGATION = [
  { id: "overview", label: "Dashboard", path: "/admin", roles: ["super_admin", "verification_admin", "operations_admin"] },
  { id: "customers", label: "Customers", path: "/admin/customers", roles: ["super_admin", "operations_admin"] },
  { id: "sellers", label: "Sellers", path: "/admin/sellers", roles: ["super_admin", "verification_admin", "operations_admin"] },
  { id: "verification", label: "Seller Verification", path: "/admin/verification", roles: ["super_admin", "verification_admin"] },
  { id: "products", label: "Products", path: "/admin/products", roles: ["super_admin", "verification_admin", "operations_admin"] },
  { id: "categories", label: "Categories", path: "/admin/categories", roles: ["super_admin", "operations_admin"] },
  { id: "virtual-try-on", label: "AI Virtual Try-On", path: "/admin/virtual-try-on", roles: ["super_admin", "operations_admin"] },
  { id: "orders", label: "Orders", path: "/admin/orders", roles: ["super_admin", "operations_admin"] },
  { id: "subscriptions", label: "Subscriptions", path: "/admin/subscriptions", roles: ["super_admin", "operations_admin"] },
  { id: "complaints", label: "Customer Support", path: "/admin/complaints", roles: ["super_admin", "operations_admin"] },
  { id: "reviews", label: "Reviews", path: "/admin/reviews", roles: ["super_admin", "operations_admin"] },
  { id: "payments", label: "Payments & Settlements", path: "/admin/payments", roles: ["super_admin", "operations_admin"] },
  { id: "returns", label: "Returns & Refunds", path: "/admin/returns", roles: ["super_admin", "operations_admin"] },
  { id: "marketing", label: "Marketing", path: "/admin/marketing", roles: ["super_admin", "operations_admin"] },
  { id: "rewards", label: "Rewards & Coupons", path: "/admin/rewards", roles: ["super_admin", "operations_admin"] },
  { id: "reports", label: "Reports & Analytics", path: "/admin/reports", roles: ["super_admin", "verification_admin", "operations_admin"] },
  { id: "admins", label: "Roles & Permissions", path: "/admin/admins", roles: ["super_admin"] },
  { id: "audit", label: "Audit logs", path: "/admin/audit", roles: ["super_admin"] },
  { id: "settings", label: "Settings", path: "/admin/settings", roles: ["super_admin", "verification_admin", "operations_admin"] },
];

export const adminService = {
  adapterLabel: "Mock Admin adapter — sample records are in-memory only; no real actions or emails are sent",
  canAccess(actor, section) {
    return actor?.role === "admin"
      && actor.status !== "inactive"
      && ADMIN_NAVIGATION.some((item) => item.id === section && item.roles.includes(actor.adminRole));
  },

  getDashboard(actor) {
    assertRole(actor, ["super_admin", "verification_admin", "operations_admin"]);
    const sellers = sellerService.getSubmissions().map((seller) => ({
      ...seller,
      status: seller.adminStatus || (seller.status === "changes_requested" ? "pending" : seller.status),
    }));
    const paidOrders = data.orders.filter((order) => order.paymentStatus === "Paid");
    const orderStatuses = [...data.orders.reduce((counts, order) => {
      counts.set(order.status, (counts.get(order.status) || 0) + 1);
      return counts;
    }, new Map())].map(([status, count]) => ({ status, count }));
    const categoryPerformance = data.categories.map((category) => ({
      id: category.id,
      name: category.name,
      products: data.products.filter((product) => product.category === category.name).length,
      sales: data.orders.filter((order) => data.products.some((product) => product.category === category.name && product.seller === order.seller))
        .reduce((sum, order) => sum + (order.paymentStatus === "Paid" ? order.total : 0), 0),
    }));
    const customersByDay = [...data.customers.reduce((counts, customer) => {
      const day = String(customer.registeredAt || "").slice(0, 10);
      if (day) counts.set(day, (counts.get(day) || 0) + 1);
      return counts;
    }, new Map())].map(([period, value]) => ({ period: new Date(`${period}T00:00:00.000Z`).toISOString(), value }));
    return {
      stats: [
        ["Total Customers", data.customers.length],
        ["Registered Sellers", sellers.length],
        ["Verified Sellers", sellers.filter((seller) => seller.status === "approved").length],
        ["Pending Seller Applications", sellers.filter((seller) => ["pending", "changes_requested"].includes(seller.status)).length],
        ["Total Products", data.products.length],
        ["Total Orders", data.orders.length],
        ["Total Marketplace Revenue", paidOrders.reduce((sum, order) => sum + order.total, 0)],
        ["Pending Support Tickets", data.complaints.filter((complaint) => complaint.status !== "Resolved").length],
        ["Pending Products", data.products.filter((product) => product.status === "pending").length],
      ],
      recentOrders: data.orders.slice(0, 3), recentSellers: sellers.slice(0, 3),
      pendingSellers: sellers.filter((seller) => ["pending", "changes_requested"].includes(seller.status)).map((seller) => ({
        id: seller.sellerId,
        businessName: seller.businessName || seller.sellerName,
        status: seller.status,
        joinedAt: seller.submittedAt,
      })),
      recentComplaints: data.complaints.slice(0, 3),
      monthlySales: data.monthlySales,
      customerGrowth: customersByDay,
      orderStatistics: orderStatuses,
      categoryPerformance,
      revenueNote: "Sample transaction records only.",
    };
  },
  getCustomers(actor) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    return data.customers.map((customer) => ({
      ...customer,
      suspension: customer.suspension ? { ...customer.suspension } : null,
    }));
  },
  updateCustomerStatus(id, status, actor, suspensionDetails) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    if (!["active", "suspended"].includes(status)) throw new Error("Choose a valid customer status.");
    const customer = data.customers.find((item) => item.id === id);
    if (!customer) throw new Error("Customer record not found.");
    if (status === "suspended") {
      const reason = String(suspensionDetails?.reason || "");
      const notes = String(suspensionDetails?.notes || "").trim();
      if (!CUSTOMER_SUSPENSION_REASONS.includes(reason)) throw new Error("Choose a valid suspension reason.");
      if (reason === "Other" && !notes) throw new Error("Add notes when the suspension reason is Other.");
      customer.status = status;
      customer.suspension = { reason, notes, admin: actor.name, date: new Date().toISOString() };
      audit(actor, "Customer suspended", id, `Reason: ${reason}${notes ? ` · Notes: ${notes}` : ""}`);
    } else {
      customer.status = status;
      audit(actor, "Customer reactivated", id, customer.email);
    }
    return { ...customer, suspension: customer.suspension ? { ...customer.suspension } : null };
  },

  getSellers(actor) {
    assertRole(actor, ["super_admin", "verification_admin", "operations_admin"]);
    return sellerService.getSubmissions().map((submission) => {
      const sellerProducts = data.products.filter((product) => product.sellerId === submission.sellerId);
      const productNames = new Set(sellerProducts.map((product) => product.name));
      const sellerReviews = data.reviews.filter((review) => productNames.has(review.product));
      const sellerComplaints = data.complaints.filter((complaint) => complaint.seller === submission.businessName);
      const documentHistory = submission.documents.flatMap((document) => (document.reviewHistory || []).map((item) => ({
        action: `Document ${item.decision}`,
        admin: item.reviewedBy,
        date: item.reviewDate,
        reason: item.reason,
        notes: "",
        record: document.documentName || document.label,
      })));
      const actionHistory = [...(submission.actionHistory || []), ...documentHistory]
        .sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0));
      const rating = sellerReviews.length
        ? Math.round((sellerReviews.reduce((sum, review) => sum + review.rating, 0) / sellerReviews.length) * 10) / 10
        : null;
      return {
        ...submission,
        id: submission.sellerId,
        name: submission.sellerName,
        type: SELLER_TYPES[normalizeSellerType(submission.sellerType)]?.label || submission.sellerType,
        products: submission.selectedProductTypes.map((id) => id).join(", "),
        productCount: sellerProducts.length,
        orders: data.orders.filter((order) => order.seller === submission.businessName).length,
        rating,
        complaints: sellerComplaints,
        status: submission.adminStatus || (submission.status === "changes_requested" ? "pending" : submission.status),
        statusReason: submission.statusReason ? { ...submission.statusReason } : null,
        actionHistory,
        joinedAt: submission.submittedAt,
      };
    });
  },
  updateSellerStatus(sellerId, action, details = {}, actor) {
    assertRole(actor, ["super_admin", "verification_admin", "operations_admin"]);
    if (!["approve", "reject", "suspend", "reactivate"].includes(action)) throw new Error("Choose a valid seller action.");
    const reason = String(details?.reason || "");
    const notes = String(details?.notes || "").trim();
    if (["reject", "suspend"].includes(action)) {
      if (!SELLER_STATUS_REASONS.includes(reason)) throw new Error("Choose a valid seller action reason.");
      if (reason === "Other" && !notes) throw new Error("Add notes when the reason is Other.");
    }
    const updated = sellerService.updateAdminStatus(sellerId, action, { reason, notes }, actor.name);
    const actionLabel = { approve: "approved", reject: "rejected", suspend: "suspended", reactivate: "reactivated" }[action];
    const auditDetails = reason
      ? `Reason: ${reason}${notes ? ` · Notes: ${notes}` : ""}`
      : `Seller ${actionLabel}.`;
    audit(actor, `Seller ${actionLabel}`, `${updated.businessName} · ${sellerId}`, auditDetails);
    return updated;
  },
  reviewSellerDocument(sellerId, documentId, decision, reason, actor) {
    assertRole(actor, ["super_admin", "verification_admin"]);
    const submission = sellerService.reviewDocument(sellerId, documentId, decision, reason, actor.name);
    audit(actor, `Seller document ${decision}`, `${sellerId} / ${documentId}`, reason.trim() || "Document approved.");
    return submission;
  },
  reviewHealthcareVerification(sellerId, decision, reason, checklist, actor) {
    assertRole(actor, ["super_admin", "verification_admin"]);
    const submission = sellerService.reviewHealthcareVerification(sellerId, decision, reason, checklist);
    audit(actor, `Healthcare verification ${decision}`, sellerId, reason.trim() || "Healthcare verification approved after checklist.");
    return submission;
  },
  requestSellerDocument(sellerId, label, reason, actor) {
    assertRole(actor, ["super_admin", "verification_admin"]);
    const document = sellerService.requestAdditionalDocument(sellerId, label, reason, actor.name);
    audit(actor, "Additional seller document requested", `${sellerId} / ${document.documentName}`, reason.trim());
    return document;
  },
  reviewGstEligibility(sellerId, approved, reason, actor) {
    assertRole(actor, ["super_admin", "verification_admin"]);
    const submission = sellerService.reviewGstEligibility(sellerId, approved, reason, actor.name);
    audit(actor, `Seller GST enrolment ${approved ? "approved" : "rejected"}`, sellerId, reason.trim() || "Eligibility approved.");
    return submission;
  },

  getProducts(actor) { assertRole(actor, ["super_admin", "verification_admin", "operations_admin"]); return [...data.products]; },
  moderateProduct(id, decision, reason, actor) {
    assertRole(actor, ["super_admin", "verification_admin", "operations_admin"]);
    if (!["approved", "rejected", "inactive", "restricted"].includes(decision)) throw new Error("Choose a valid product action.");
    if (decision !== "approved" && !reason.trim()) throw new Error("A reason is required for this action.");
    const product = data.products.find((item) => item.id === id);
    if (!product) throw new Error("Product record not found.");
    if (decision === "approved") {
      const category = data.categories.find((item) => item.name === product.category);
      if (category?.requiresFssai && !sellerService.hasApprovedDocument(product.sellerId, FSSAI_DOCUMENT_ID)) {
        throw new Error("This category requires an approved FSSAI document. Uploading a file is not approval.");
      }
    }
    product.status = decision;
    product.restricted = decision === "restricted";
    product.moderationReason = reason.trim();
    product.restrictionReason = decision === "restricted" ? reason.trim() : "";
    audit(actor, `Product ${decision}`, id, reason.trim() || "Product approved.");
    return { ...product };
  },

  getCategories(actor) { assertRole(actor, ["super_admin", "operations_admin"]); return [...data.categories]; },
  saveCategory(category, actor) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    const name = category.name.trim();
    if (!name || !category.description.trim()) throw new Error("Category name and description are required.");
    if (/\b(medicines?|pharmaceuticals?|prescription products?)\b/i.test(name)) throw new Error("Medicines and prescription products are not available marketplace categories.");
    const current = category.id ? data.categories.find((item) => item.id === category.id) : null;
    if (category.id && !current) throw new Error("Category record not found.");
    if (data.categories.some((item) => item.id !== category.id && item.name.toLowerCase() === name.toLowerCase())) throw new Error("A category with this name already exists.");
    const saved = { ...current, ...category, name, status: category.status || "active" };
    if (current) Object.assign(current, saved);
    else { saved.id = `CAT-${crypto.randomUUID()}`; data.categories.unshift(saved); }
    audit(actor, current ? "Category updated" : "Category created", saved.id, name);
    return { ...saved };
  },
  updateCategoryStatus(id, status, actor) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    const item = data.categories.find((category) => category.id === id);
    if (!item) throw new Error("Category record not found.");
    if (!["active", "inactive"].includes(status)) throw new Error("Choose a valid category status.");
    item.status = status;
    audit(actor, `Category ${status}`, id, item.name);
    return { ...item };
  },
  deleteCategory(id, actor) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    const category = data.categories.find((item) => item.id === id);
    if (!category) throw new Error("Category record not found.");
    if (data.products.some((product) => product.category === category.name)) throw new Error("This category has products. Deactivate it instead.");
    data.categories.splice(data.categories.indexOf(category), 1);
    audit(actor, "Category deleted", id, category.name);
  },

  getOrders(actor) { assertRole(actor, ["super_admin", "operations_admin"]); return [...data.orders]; },
  getSubscriptions(actor) { assertRole(actor, ["super_admin", "operations_admin"]); return [...data.subscriptions]; },
  updateSubscriptionStatus(id, status, actor) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    if (!["active", "paused", "cancelled"].includes(status)) throw new Error("Choose a valid subscription status.");
    const subscription = data.subscriptions.find((item) => item.id === id);
    if (!subscription) throw new Error("Subscription record not found.");
    subscription.status = status;
    audit(actor, `Subscription ${status}`, id, subscription.seller);
    return { ...subscription };
  },
  getComplaints(actor) { assertRole(actor, ["super_admin", "operations_admin"]); return [...data.complaints]; },
  updateComplaint(id, updates, actor) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    const complaint = data.complaints.find((item) => item.id === id);
    if (!complaint) throw new Error("Complaint record not found.");
    if (updates.status && !["Open", "In Progress", "Awaiting Response", "Resolved", "Closed"].includes(updates.status)) throw new Error("Choose a valid complaint status.");
    if (updates.remark !== undefined) {
      if (!updates.remark.trim()) throw new Error("Internal remarks cannot be empty.");
      complaint.remarks.push({ text: updates.remark.trim(), admin: actor.name, at: new Date().toISOString() });
    }
    if (updates.resolution !== undefined) {
      if (updates.status === "Resolved" && !updates.resolution.trim()) throw new Error("Enter resolution details before resolving.");
      complaint.resolution = updates.resolution.trim();
    }
    if (updates.status) complaint.status = updates.status;
    if (updates.assignee !== undefined) complaint.assignee = updates.assignee;
    audit(actor, "Complaint updated", id, updates.status || updates.assignee || "Internal note added.");
    return { ...complaint };
  },
  getReviews(actor) { assertRole(actor, ["super_admin", "operations_admin"]); return [...data.reviews]; },
  moderateReview(id, status, reason, actor) {
    assertRole(actor, ["super_admin", "operations_admin"]);
    if (!["hidden", "removed"].includes(status) || !reason.trim()) throw new Error("Choose an action and provide a moderation reason.");
    const review = data.reviews.find((item) => item.id === id);
    if (!review) throw new Error("Review record not found.");
    review.status = status;
    review.reason = reason.trim();
    audit(actor, `Review ${status}`, id, reason.trim());
    return { ...review };
  },

  getReports(actor) {
    assertRole(actor, ["super_admin", "verification_admin", "operations_admin"]);
    return {
      monthlySales: data.monthlySales,
      topProducts: [...data.products].sort((a, b) => b.price - a.price).slice(0, 4),
      topCategories: data.categories.map((category) => ({ ...category, products: data.products.filter((p) => p.category === category.name).length })),
      orderStatuses: ["Placed", "Confirmed", "Processing", "Ready for Pickup", "Shipped", "Delivered", "Cancelled", "Refunded"].map((status) => ({ status, count: data.orders.filter((order) => order.status === status).length })),
    };
  },
  getAuditLogs(actor) { assertRole(actor, ["super_admin"]); return [...data.auditLogs]; },
  getAdminAccounts(actor) { assertRole(actor, ["super_admin"]); return [...data.adminAccounts]; },
  getInvitations(actor) {
    assertRole(actor, ["super_admin"]);
    return [...invitations.values()].map(({ token, ...item }) => ({ ...item, status: item.status === "pending" && Date.now() >= item.expiresAt ? "expired" : item.status }));
  },
  createInvitation(email, role, actor) {
    assertRole(actor, ["super_admin"]);
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error("Enter a valid Admin email address.");
    if (!ADMIN_ROLES.has(role) || role === "super_admin") throw new Error("Choose a valid Admin role.");
    if (!import.meta.env.DEV) throw new Error("Admin invitations are not configured. No email was sent.");
    if ([...invitations.values()].some((item) => item.email === normalizedEmail && item.status === "pending" && Date.now() < item.expiresAt)) throw new Error("An active invitation already exists for this email.");
    const token = crypto.randomUUID();
    const invitation = { id: crypto.randomUUID(), email: normalizedEmail, role, status: "pending", invitedBy: actor.name, createdAt: new Date().toISOString(), expiresAt: Date.now() + INVITATION_TTL_MS, usedAt: null };
    invitations.set(token, invitation);
    audit(actor, "Admin invitation created", invitation.id, `${normalizedEmail} · ${role}`);
    return { invitation: { ...invitation }, inviteUrl: `${window.location.origin}/admin/invite/${token}` };
  },
  resendInvitation(id, actor) {
    assertRole(actor, ["super_admin"]);
    const entry = [...invitations.entries()].find(([, item]) => item.id === id);
    if (!entry) throw new Error("Invitation not found in this browser session.");
    const [oldToken, invitation] = entry;
    if (!["pending", "expired"].includes(invitation.status)) throw new Error("Only pending or expired invitations can be resent.");
    invitations.delete(oldToken);
    const token = crypto.randomUUID();
    const renewed = { ...invitation, status: "pending", createdAt: new Date().toISOString(), expiresAt: Date.now() + INVITATION_TTL_MS };
    invitations.set(token, renewed);
    audit(actor, "Admin invitation resent", id, invitation.email);
    return { invitation: { ...renewed }, inviteUrl: `${window.location.origin}/admin/invite/${token}` };
  },
  getInvitation(token) {
    const invitation = invitationByToken(token);
    return { email: invitation.email, role: invitation.role, expiresAt: invitation.expiresAt };
  },
  completeInvitation(token, email, name, accountId) {
    const invitation = invitationByToken(token);
    if (invitation.email.toLowerCase() !== String(email).trim().toLowerCase()) throw new Error("The invitation belongs to a different email address.");
    if (!name.trim()) throw new Error("Enter the invited account holder's name.");
    invitation.status = "accepted";
    invitation.usedAt = new Date().toISOString();
    invitation.accountId = accountId;
    audit({ name: name.trim(), adminRole: "super_admin" }, "Admin invitation accepted", invitation.id, `${invitation.email} · ${invitation.role}`);
    return { ...invitation };
  },
};
