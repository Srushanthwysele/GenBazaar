import { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, NavLink, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Drawer as UiDrawer, Input, Modal, PasswordVisibilityToggle, Select } from "../../components/Ui";
import Logo from "../../components/Logo";
import EmailOtpVerification from "../auth/components/EmailOtpVerification";
import { ADMIN_NAVIGATION, ADMIN_ROLE_LABELS, adminService, CUSTOMER_SUSPENSION_REASONS, SELLER_STATUS_REASONS } from "./adminService";
import {
  getAdminDashboard,
  getAdminReports,
  createAdminCategory,
  listAdminCategories,
  listAdminAuditLogs,
  listAdminCustomers,
  listAdminOrders,
  listAdminProducts,
  listAdminSellers,
  reorderAdminCategories,
  updateAdminCategory,
  updateAdminCategoryStatus,
  updateAdminCustomerStatus,
  updateAdminProductStatus,
  updateAdminSellerStatus,
} from "./adminApi";
import { registerDemoUser, signInDevelopmentSuperAdmin } from "../../services/demoAuth";
import { sellerService } from "../../services/sellerService";
import { supportTicketService } from "../../services/supportTicketService";
import { apiRequest, isBackendSession, saveApiSession } from "../../services/api";
import VirtualTryOnAnalytics from "./VirtualTryOnAnalytics";
import { HEALTH_TYPES, PRODUCT_TYPES, SELLER_TYPES, normalizeSellerType } from "../seller/verificationConfig";
import {
  getAdminVerificationDocument,
  listAdminVerificationSubmissions,
  reviewAdminVerificationDocument,
  reviewAdminVerificationSubmission,
} from "../seller/verificationApi.js";

const TITLES = {
  overview: "Marketplace overview",
  customers: "Customer management",
  sellers: "Seller management",
  verification: "Seller verification",
  products: "Product moderation",
  categories: "Category management",
  "virtual-try-on": "AI Virtual Try-On",
  orders: "Order management",
  subscriptions: "Subscription management",
  complaints: "Complaint management",
  reviews: "Review moderation",
  reports: "Marketplace reports",
  admins: "Admin accounts",
  audit: "Audit logs",
  settings: "Admin settings",
};

const ADMIN_LOGIN_PHOTO = "https://images.unsplash.com/photo-1681276145283-dc19e0ffb8d1?auto=format&fit=crop&fm=jpg&q=85&w=1800";

export class AdminRenderErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("DailyMrt admin route error", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const message = this.state.error instanceof Error
      ? this.state.error.message
      : "The Admin page could not be displayed.";
    return <main className="admin-gate"><section className="panel" role="alert">
      <span className="eyebrow">Admin portal error</span>
      <h1>This page could not be displayed</h1>
      <p>{message}</p>
      <div className="admin-modal-actions">
        <Button variant="secondary" onClick={() => window.location.reload()}>Reload page</Button>
        <Link className="button primary" to="/">Return home</Link>
      </div>
    </section></main>;
  }
}

export function AdminLogin({ user, onAuthenticated }) {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState("super_admin");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (user) return <Navigate to="/admin" replace />;

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const email = String(form.get("email") || "");
      const password = String(form.get("password") || "");
      if (selectedRole === "super_admin") {
        const developmentUser = await signInDevelopmentSuperAdmin({ email, password });
        if (developmentUser) {
          onAuthenticated(developmentUser);
          navigate("/admin", { replace: true });
          return;
        }
      }
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: {
          email,
          password,
          role: "admin",
        },
      });
      const adminRole = result.user?.adminRole;
      const validAdminRole = ["super_admin", "verification_admin", "operations_admin"].includes(adminRole);
      const selectedRoleMatches = selectedRole === "super_admin"
        ? adminRole === "super_admin"
        : validAdminRole && adminRole !== "super_admin";
      if (result.user?.role !== "admin" || !validAdminRole || !selectedRoleMatches) {
        throw new Error("This account's permissions do not match the selected admin type.");
      }
      onAuthenticated(saveApiSession(result));
      navigate("/admin", { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="admin-login-page">
    <section className="admin-login-visual" style={{ "--admin-login-photo": `url("${ADMIN_LOGIN_PHOTO}")` }}>
      <Link to="/" className="admin-login-home"><span aria-hidden="true">←</span> Back to Home</Link>
      <div className="admin-login-branding"><Logo className="admin-login-logo" /><h1>Admin Hub</h1><span className="admin-login-underline" /><p>Secure access to manage the marketplace.</p></div>
    </section>
    <section className="admin-login-content">
      <div className="admin-login-form-wrap">
        <div className="admin-login-tabs admin-login-role-tabs" role="tablist" aria-label="Admin account type">
          <button type="button" role="tab" aria-selected={selectedRole === "super_admin"} className={selectedRole === "super_admin" ? "selected" : ""} onClick={() => { setSelectedRole("super_admin"); setError(""); }}>Super Admin</button>
          <button type="button" role="tab" aria-selected={selectedRole !== "super_admin"} className={selectedRole !== "super_admin" ? "selected" : ""} onClick={() => { setSelectedRole("admin"); setError(""); }}>Admin</button>
        </div>
        <span className="admin-login-eyebrow">DailyMrt OPERATIONS</span>
        <h2>Welcome back</h2>
        <form className="admin-login-form" onSubmit={submit}>
          <label htmlFor="admin-login-email">Email address</label>
          <div className="admin-login-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg><input id="admin-login-email" name="email" type="email" autoComplete="username" placeholder="name@company.com" required /></div>
          <div className="admin-login-password-label"><label htmlFor="admin-login-password">Password</label><Link to="/forgot-password">Forgot?</Link></div>
          <div className="admin-login-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input id="admin-login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required /><button type="button" className="admin-login-eye" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}><svg viewBox="0 0 24 24" aria-hidden="true">{showPassword ? <><path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 8.5 4.2 9.5 7-.4 1.2-1.3 2.5-2.5 3.6M6.2 6.2C3.9 7.6 2.8 9.7 2.5 12c.6 1.7 2.2 3.8 4.8 5.2A11 11 0 0 0 12 19c1.1 0 2.1-.2 3.1-.5"/></> : <><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/></>}</svg></button></div>
          <button className="admin-login-submit" type="submit" disabled={busy}>{busy ? "Signing in…" : "Secure Access"}<span aria-hidden="true">→</span></button>
          {error && <p className="admin-login-error" role="alert">{error}</p>}
        </form>
        <div className="admin-login-security"><span aria-hidden="true">◆</span> DailyMrt Security</div>
      </div>
    </section>
  </main>;
}
function Table({ columns, rows, empty = "No records available." }) {
  return rows.length ? (
    <div className="admin-table-scroll"><table className="admin-table"><thead><tr>{columns.map((column) => <th key={column.label}>{column.label}</th>)}</tr></thead><tbody>
      {rows.map((row) => <tr key={row.id}>{columns.map((column) => <td key={column.label}>{column.render ? column.render(row) : row[column.key] ?? "—"}</td>)}</tr>)}
    </tbody></table></div>
  ) : <div className="empty-table">{empty}</div>;
}

function Status({ value }) {
  return <span className={`admin-status status-${String(value).toLowerCase().replaceAll(" ", "-")}`}>{value}</span>;
}

function matchesDirectorySearch(query, textValues, phoneValue = "") {
  const searchText = query.trim().toLowerCase();
  if (!searchText) return true;
  const searchDigits = query.replace(/\D/g, "");
  return textValues.some((value) => String(value || "").toLowerCase().includes(searchText))
    || Boolean(searchDigits && String(phoneValue || "").replace(/\D/g, "").includes(searchDigits));
}

function ReasonActionModal({ open, onClose, title, actionLabel, idPrefix, reasons, reason, notes, onReasonChange, onNotesChange, onSubmit }) {
  return <Modal open={open} onClose={onClose} title={title}>
    <form className="admin-reason-form" onSubmit={onSubmit}>
      <label htmlFor={`${idPrefix}-reason`}>Reason
        <select id={`${idPrefix}-reason`} value={reason} onChange={(event) => onReasonChange(event.target.value)} required>
          <option value="">Select a reason</option>
          {reasons.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label htmlFor={`${idPrefix}-notes`}>Notes{reason === "Other" ? " (required)" : " (optional)"}
        <textarea id={`${idPrefix}-notes`} value={notes} onChange={(event) => onNotesChange(event.target.value)} required={reason === "Other"} rows={4} />
      </label>
      <div className="admin-modal-actions">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={!reason || (reason === "Other" && !notes.trim())}>{actionLabel}</Button>
      </div>
    </form>
  </Modal>;
}

function Dashboard({ actor, refresh }) {
  const [dashboard, setDashboard] = useState(null);
  useEffect(() => {
    let active = true;
    if (!isBackendSession()) {
      try { setDashboard(adminService.getDashboard(actor)); }
      catch (error) { setDashboard({ error: error.message }); }
      return () => { active = false; };
    }

    getAdminDashboard()
      .then((data) => {
        if (!active) return;
        setDashboard({
          stats: [
            ["Total Customers", data.totalCustomers],
            ["Total Sellers", data.totalSellers],
            ["Active Products", data.activeProducts],
            ["Pending Seller Verifications", data.pendingSellers],
            ["Total Orders", data.totalOrders],
            ["Pending Orders", data.pendingOrders],
            ["Revenue", `₹${Number(data.revenue).toLocaleString("en-IN")}`],
            ["Pending Payments", data.pendingPayments],
          ],
          recentOrders: data.recentOrders,
          pendingSellers: [],
          monthlySales: [],
          recentComplaints: [],
          recentActivities: data.recentActivities,
        });
      })
      .catch((error) => {
        if (active) setDashboard({ error: error instanceof Error ? error.message : "Could not load Admin data." });
      });
    return () => { active = false; };
  }, [actor, refresh]);
  if (!dashboard) return <p role="status">Loading dashboard…</p>;
  if (dashboard.error) return <p className="admin-error" role="alert">{dashboard.error}</p>;
  return <>
    <div className="stat-grid">{dashboard.stats.map(([label, value]) => {
      const liveDirectoryStat = isBackendSession() && ["Total Customers", "Total Sellers", "Approved Sellers", "Pending Seller Verifications"].includes(label);
      return <article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong><small>{liveDirectoryStat ? "Live backend data" : "Mock sample data"}</small></article>;
    })}</div>
    <div className="workspace-grid">
      <section className="panel"><div className="panel-head"><h2>Recent orders</h2><Link to="/admin/orders">View all</Link></div>
        <Table columns={[{ label: "Order", key: "id" }, { label: "Customer", key: "customer" }, { label: "Status", render: (row) => <Status value={row.status} /> }, { label: "Total", render: (row) => `₹${row.total.toLocaleString("en-IN")}` }]} rows={dashboard.recentOrders} />
      </section>
      <section className="panel"><div className="panel-head"><h2>Seller queue</h2><Link to="/admin/verification">Review</Link></div>
        <Table columns={[{ label: "Business", key: "businessName" }, { label: "Status", render: (row) => <Status value={row.status} /> }, { label: "Joined", key: "joinedAt" }]} rows={dashboard.pendingSellers} empty="No pending seller verifications." />
      </section>
      <section className="panel"><h2>Sales trend · sample figures</h2><div className="admin-bars" aria-label="Monthly sales sample chart">{dashboard.monthlySales.map((item) => <div key={item.month}><span style={{ height: `${Math.max(14, (item.amount / 166000) * 100)}%` }} /><small>{item.month}</small></div>)}</div></section>
      <section className="panel"><h2>Recent complaints</h2><Table columns={[{ label: "Case", key: "id" }, { label: "Subject", key: "subject" }, { label: "Status", render: (row) => <Status value={row.status} /> }]} rows={dashboard.recentComplaints} /></section>
    </div>
  </>;
}

function useAdminDirectory(loadRecords, live, revision) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!live) {
      setRecords([]);
      setLoading(false);
      setError("");
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError("");
    loadRecords()
      .then((result) => {
        if (active) setRecords(result);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load Admin records.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [live, loadRecords, revision]);

  return { records, loading, error };
}

function CustomerManagement({ actor, run, revision }) {
  const live = isBackendSession();
  const { records, loading, error } = useAdminDirectory(listAdminCustomers, live, revision);
  const customers = live ? records : adminService.getCustomers(actor);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [suspendCustomer, setSuspendCustomer] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [suspensionNotes, setSuspensionNotes] = useState("");
  const [customerDetails, setCustomerDetails] = useState(null);
  const [reactivateCustomer, setReactivateCustomer] = useState(null);
  const matchingCustomers = customers.filter((customer) => {
    const matchesSearch = matchesDirectorySearch(search, [customer.name, customer.email], customer.mobile);
    const matchesStatus = statusFilter === "all" || customer.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  function closeSuspension() {
    setSuspendCustomer(null);
    setSuspensionReason("");
    setSuspensionNotes("");
  }

  function submitSuspension(event) {
    event.preventDefault();
    if (!suspendCustomer || !suspensionReason) return;
    run(
      () => live
        ? updateAdminCustomerStatus(suspendCustomer.id, "suspended", { reason: suspensionReason, notes: suspensionNotes })
        : adminService.updateCustomerStatus(suspendCustomer.id, "suspended", actor, { reason: suspensionReason, notes: suspensionNotes }),
      closeSuspension,
    );
  }

  function confirmReactivation() {
    if (!reactivateCustomer) return;
    run(
      () => live
        ? updateAdminCustomerStatus(reactivateCustomer.id, "active")
        : adminService.updateCustomerStatus(reactivateCustomer.id, "active", actor),
      () => setReactivateCustomer(null),
    );
  }

  return <section className="panel"><div className="panel-head"><h2>Customers</h2><span>{live ? "Live backend accounts" : "Sample customer records"}</span></div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    {live && loading && <p role="status">Loading customer accounts…</p>}
    <div className="customer-management-controls">
      <input type="search" aria-label="Search customers" placeholder="Search by mobile number, name or email" value={search} onChange={(event) => setSearch(event.target.value)} />
      <select aria-label="Filter customers by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
        <option value="all">All</option><option value="active">Active</option><option value="suspended">Suspended</option>
      </select>
      <span role="status">{matchingCustomers.length} matching {matchingCustomers.length === 1 ? "customer" : "customers"}</span>
    </div>
    {!loading && !error && <Table columns={[
      { label: "Customer", render: (row) => <><b>{row.name}</b><small className="admin-cell-subtitle">{row.email}</small></> },
      { label: "Mobile", key: "mobile" }, { label: "Registered", key: "registeredAt" }, { label: "Orders", key: "orders" },
      { label: "Status", render: (row) => <div className="customer-status-stack"><Status value={row.status} />{row.status === "suspended" && row.suspension && <button type="button" className="customer-suspension-reason" onClick={() => setCustomerDetails(row)} aria-label={`View suspension details for ${row.name}`}>{row.suspension.reason}</button>}</div> },
      { label: "Action", render: (row) => row.status === "active"
        ? <Button variant="secondary" onClick={() => { setSuspendCustomer(row); setSuspensionReason(""); setSuspensionNotes(""); }}>Suspend</Button>
        : <Button variant="secondary" onClick={() => setReactivateCustomer(row)}>Reactivate</Button> },
    ]} rows={matchingCustomers} empty={live ? "No customer accounts found." : "No customer found"} />}
    <p className="admin-help">{live ? "Suspending a customer blocks sign-in and revokes their active refresh sessions." : "Customer records contain only sample data. Use suspension for account safety; never expose or export unnecessary personal information."}</p>
    <ReasonActionModal open={Boolean(suspendCustomer)} onClose={closeSuspension} title={`Suspend ${suspendCustomer?.name || "customer"}`} actionLabel="Confirm suspension" idPrefix="customer-suspension" reasons={CUSTOMER_SUSPENSION_REASONS} reason={suspensionReason} notes={suspensionNotes} onReasonChange={setSuspensionReason} onNotesChange={setSuspensionNotes} onSubmit={submitSuspension} />
    <Modal open={Boolean(customerDetails)} onClose={() => setCustomerDetails(null)} title="Suspension details">
      {customerDetails?.suspension && <dl className="customer-suspension-details">
        <div><dt>Customer</dt><dd>{customerDetails.name}</dd></div>
        <div><dt>Reason</dt><dd>{customerDetails.suspension.reason}</dd></div>
        <div><dt>Notes</dt><dd>{customerDetails.suspension.notes || "No additional notes."}</dd></div>
        <div><dt>Admin</dt><dd>{customerDetails.suspension.admin}</dd></div>
        <div><dt>Date</dt><dd>{new Date(customerDetails.suspension.date).toLocaleString()}</dd></div>
      </dl>}
    </Modal>
    <Modal open={Boolean(reactivateCustomer)} onClose={() => setReactivateCustomer(null)} title="Reactivate customer">
      <p>Are you sure you want to reactivate {reactivateCustomer?.name}?</p>
      <div className="customer-modal-actions">
        <Button variant="secondary" onClick={() => setReactivateCustomer(null)}>Cancel</Button>
        <Button onClick={confirmReactivation}>Confirm reactivation</Button>
      </div>
    </Modal>
  </section>;
}

function SellerManagement({ actor, run, revision }) {
  useSyncExternalStore(sellerService.subscribe, sellerService.getSubmissions, sellerService.getSubmissions);
  const live = isBackendSession();
  const { records, loading, error } = useAdminDirectory(listAdminSellers, live, revision);
  const sellers = live ? records : adminService.getSellers(actor);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [detailsSellerId, setDetailsSellerId] = useState("");
  const [reasonAction, setReasonAction] = useState(null);
  const [actionReason, setActionReason] = useState("");
  const [actionNotes, setActionNotes] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const matches = sellers.filter((seller) => matchesDirectorySearch(
    search,
    [seller.businessName, seller.name, seller.email],
    seller.phoneNumber,
  ) && (statusFilter === "all" || seller.status === statusFilter));
  const selectedSeller = sellers.find((seller) => seller.id === detailsSellerId) || null;
  const statusLabels = { pending: "Pending", approved: "Approved", rejected: "Rejected", suspended: "Suspended" };

  function closeReasonAction() {
    setReasonAction(null);
    setActionReason("");
    setActionNotes("");
  }

  function requestAction(seller, action) {
    if (action === "reject" || action === "suspend") {
      setReasonAction({ seller, action });
      setActionReason("");
      setActionNotes("");
      return;
    }
    setConfirmAction({ seller, action });
  }

  function submitReasonAction(event) {
    event.preventDefault();
    if (!reasonAction || !actionReason) return;
    const { seller, action } = reasonAction;
    run(
      () => live
        ? updateAdminSellerStatus(seller.id, action, { reason: actionReason, notes: actionNotes })
        : adminService.updateSellerStatus(seller.id, action, { reason: actionReason, notes: actionNotes }, actor),
      closeReasonAction,
    );
  }

  function submitConfirmedAction() {
    if (!confirmAction) return;
    const { seller, action } = confirmAction;
    run(
      () => live
        ? updateAdminSellerStatus(seller.id, action)
        : adminService.updateSellerStatus(seller.id, action, {}, actor),
      () => setConfirmAction(null),
    );
  }

  return <>
    <section className="panel">
      <div className="panel-head"><h2>Seller directory</h2><span>{live ? "Live backend accounts" : "Sample seller records"}</span></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {live && loading && <p role="status">Loading seller accounts…</p>}
      <div className="customer-management-controls">
        <input type="search" aria-label="Search sellers" placeholder="Search by business, owner, mobile or email" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Filter sellers by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
        <span role="status">{matches.length} matching {matches.length === 1 ? "seller" : "sellers"}</span>
      </div>
      {!loading && !error && <Table columns={[
        { label: "Business name", render: (row) => <button type="button" className="seller-business-link" onClick={() => setDetailsSellerId(row.id)}><b>{row.businessName}</b></button> },
        { label: "Owner / email", render: (row) => <><b>{row.name}</b><small className="admin-cell-subtitle">{row.email}</small></> },
        { label: "Mobile", key: "phoneNumber" },
        { label: "Registered", render: (row) => row.joinedAt ? new Date(row.joinedAt).toLocaleDateString() : "—" },
        { label: "Products", key: "productCount" },
        { label: "Orders", key: "orders" },
        { label: "Rating", render: (row) => row.rating == null ? "—" : `${row.rating} / 5` },
        { label: "Status", render: (row) => <div className="customer-status-stack"><Status value={statusLabels[row.status] || row.status} />{row.statusReason && <button type="button" className="customer-suspension-reason" onClick={() => setDetailsSellerId(row.id)}>{row.statusReason.reason}</button>}</div> },
        { label: "Action", render: (row) => <div className="admin-actions seller-row-actions">
          {row.status === "pending" && (live
            ? <Link to={`/admin/verification?seller=${encodeURIComponent(row.id)}`}>Review verification documents</Link>
            : <><Button onClick={() => requestAction(row, "approve")}>Approve</Button><Button variant="danger" onClick={() => requestAction(row, "reject")}>Reject</Button></>)}
          {row.status === "approved" && <Button variant="secondary" onClick={() => requestAction(row, "suspend")}>Suspend</Button>}
          {row.status === "suspended" && <Button variant="secondary" onClick={() => requestAction(row, "reactivate")}>Reactivate</Button>}
          {row.status === "rejected" && <Link to={`/admin/verification?seller=${row.id}`}>View verification</Link>}
        </div> },
      ]} rows={matches} empty={live ? "No seller accounts found." : "No seller found"} />}
    </section>

    <UiDrawer open={Boolean(selectedSeller)} onClose={() => setDetailsSellerId("")} title={selectedSeller?.businessName || "Seller details"}>
      {selectedSeller && <div className="seller-detail-content">
        <section>
          <h3>Business details</h3>
          <dl className="seller-detail-grid">
            <div><dt>Owner</dt><dd>{selectedSeller.name}</dd></div>
            <div><dt>Email</dt><dd>{selectedSeller.email}</dd></div>
            <div><dt>Mobile</dt><dd>{selectedSeller.phoneNumber}</dd></div>
            <div><dt>Business address</dt><dd>{selectedSeller.businessAddress || "Not provided"}</dd></div>
            <div><dt>Seller type</dt><dd>{selectedSeller.type}</dd></div>
            <div><dt>Registered</dt><dd>{selectedSeller.joinedAt ? new Date(selectedSeller.joinedAt).toLocaleString() : "—"}</dd></div>
            <div className="seller-detail-wide"><dt>Description</dt><dd>{selectedSeller.description || "Not provided"}</dd></div>
          </dl>
        </section>
        <section>
          <h3>Verification status</h3>
          <p><Status value={statusLabels[selectedSeller.status] || selectedSeller.status} />{selectedSeller.statusReason && <span className="seller-inline-reason"> · {selectedSeller.statusReason.reason}</span>}</p>
          <ul className="seller-detail-list">{selectedSeller.documents.map((document) => <li key={document.id}>{document.documentName || document.label}<Status value={document.status.replaceAll("_", " ")} /></li>)}</ul>
          <Link to={`/admin/verification?seller=${selectedSeller.id}`} onClick={() => setDetailsSellerId("")}>Open verification</Link>
        </section>
        <section>
          <h3>Marketplace activity</h3>
          <dl className="seller-detail-grid">
            <div><dt>Product count</dt><dd>{selectedSeller.productCount}</dd></div>
            <div><dt>Order count</dt><dd>{selectedSeller.orders}</dd></div>
            <div><dt>Average rating</dt><dd>{selectedSeller.rating == null ? "No ratings" : `${selectedSeller.rating} / 5`}</dd></div>
            <div><dt>Complaints</dt><dd>{selectedSeller.complaints.length}</dd></div>
            <div className="seller-detail-wide"><dt>Product categories</dt><dd>{selectedSeller.products || "None"}</dd></div>
          </dl>
          {selectedSeller.complaints.length > 0 && <ul className="seller-detail-list">{selectedSeller.complaints.map((complaint) => <li key={complaint.id}><span><b>{complaint.id}</b> · {complaint.subject} · {complaint.status}</span></li>)}</ul>}
        </section>
        <section>
          <h3>Action history</h3>
          {selectedSeller.actionHistory.length ? <ol className="seller-action-history">{selectedSeller.actionHistory.map((item, index) => <li key={`${item.date}-${index}`}>
            <b>{item.action}</b><span>{item.admin || "Admin"} · {item.date ? new Date(item.date).toLocaleString() : "—"}</span>
            {item.reason && <span>Reason: {item.reason}</span>}{item.notes && <span>Notes: {item.notes}</span>}{item.record && <span>{item.record}</span>}
          </li>)}</ol> : <p className="admin-help">No action history recorded.</p>}
        </section>
      </div>}
    </UiDrawer>

    <ReasonActionModal open={Boolean(reasonAction)} onClose={closeReasonAction} title={`${reasonAction?.action === "reject" ? "Reject" : "Suspend"} ${reasonAction?.seller.businessName || "seller"}`} actionLabel={`Confirm ${reasonAction?.action || "action"}`} idPrefix="seller-status" reasons={SELLER_STATUS_REASONS} reason={actionReason} notes={actionNotes} onReasonChange={setActionReason} onNotesChange={setActionNotes} onSubmit={submitReasonAction} />
    <Modal open={Boolean(confirmAction)} onClose={() => setConfirmAction(null)} title={`${confirmAction?.action === "approve" ? "Approve" : "Reactivate"} seller`}>
      <p>Are you sure you want to {confirmAction?.action} {confirmAction?.seller.businessName}?</p>
      <div className="admin-modal-actions">
        <Button variant="secondary" onClick={() => setConfirmAction(null)}>Cancel</Button>
        <Button onClick={submitConfirmedAction}>Confirm {confirmAction?.action}</Button>
      </div>
    </Modal>
  </>;
}

function LiveVerificationQueue({ run, revision }) {
  const { records, loading, error } = useAdminDirectory(
    listAdminVerificationSubmissions,
    true,
    revision,
  );
  const location = useLocation();
  const requestedSellerId = new URLSearchParams(location.search).get("seller") || "";
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [documentReasons, setDocumentReasons] = useState({});
  const [decisionReason, setDecisionReason] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [previewUrls, setPreviewUrls] = useState({});
  const previewUrlRefs = useRef(new Set());

  useEffect(() => () => {
    previewUrlRefs.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlRefs.current.clear();
  }, []);

  const visibleSubmissions = records.filter((submission) => {
    const matchesSearch = [
      submission.seller?.name,
      submission.seller?.email,
      submission.business?.name,
    ].some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase()));
    return matchesSearch && (statusFilter === "all" || submission.status === statusFilter);
  });
  const selected = records.find((item) => item.id === selectedId)
    || records.find((item) => item.seller?.id === requestedSellerId)
    || visibleSubmissions[0]
    || records[0]
    || null;

  const latestDocuments = useMemo(() => {
    const latest = new Map();
    for (const document of selected?.documents || []) {
      const current = latest.get(document.type);
      if (!current || document.version > current.version) latest.set(document.type, document);
    }
    return latest;
  }, [selected]);
  const canApprove = Boolean(selected?.requirements?.length)
    && selected.requirements.every((item) => latestDocuments.get(item.type)?.status === "approved");

  async function openDocument(document, sellerId) {
    setDocumentError("");
    try {
      const blob = await getAdminVerificationDocument(sellerId, document.id);
      const url = URL.createObjectURL(blob);
      previewUrlRefs.current.add(url);
      setPreviewUrls((current) => ({ ...current, [document.id]: url }));
    } catch (previewError) {
      setDocumentError(previewError instanceof Error ? previewError.message : "Could not open this private document.");
    }
  }

  function reviewDocument(document, status) {
    const reason = documentReasons[document.id] || "";
    run(() => reviewAdminVerificationDocument(document.id, status, reason));
  }

  function reviewSubmission(status) {
    run(
      () => reviewAdminVerificationSubmission(selected.id, status, decisionReason),
      () => setDecisionReason(""),
    );
  }

  if (loading) return <section className="panel"><h2>Seller verification queue</h2><p role="status">Loading verification submissions…</p></section>;
  if (error) return <section className="panel"><h2>Seller verification queue</h2><p className="admin-error" role="alert">{error}</p></section>;

  return <div className="admin-stack">
    <section className="panel">
      <div className="panel-head"><h2>Seller verification queue</h2><Button type="button" variant="secondary" onClick={() => run(async () => {}, undefined)}>Refresh</Button></div>
      <div className="customer-management-controls">
        <input type="search" aria-label="Search verification submissions" placeholder="Search business, seller or email" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Filter verification submissions" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="changes_requested">Changes requested</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <span role="status">{visibleSubmissions.length} submissions</span>
      </div>
      {records.length === 0
        ? <p className="admin-help">No real verification submissions are available.</p>
        : visibleSubmissions.length === 0
          ? <p className="admin-help">No submissions match the selected search and status.</p>
          : <div className="responsive-table"><table>
            <thead><tr><th>Business</th><th>Seller</th><th>Submitted</th><th>Status</th><th>Review</th></tr></thead>
            <tbody>{visibleSubmissions.map((submission) => <tr key={submission.id}>
              <td>{submission.business?.name || "Business profile missing"}</td>
              <td>{submission.seller?.name}<small className="admin-cell-subtitle">{submission.seller?.email}</small></td>
              <td>{submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : "—"}</td>
              <td><Status value={submission.status.replaceAll("_", " ")} /></td>
              <td><Button type="button" variant="secondary" onClick={() => setSelectedId(submission.id)}>{selected?.id === submission.id ? "Selected" : "Review"}</Button></td>
            </tr>)}</tbody>
          </table></div>}
    </section>

    {selected && <section className="panel">
      <div className="panel-head"><h2>{selected.business?.name || "Seller verification"}</h2><Status value={selected.status.replaceAll("_", " ")} /></div>
      <div className="admin-record-summary">
        <div><span>Seller</span><b>{selected.seller?.name || "—"}</b></div>
        <div><span>Email</span><b>{selected.seller?.email || "—"}</b></div>
        <div><span>Phone</span><b>{selected.seller?.phone || "Not provided"}</b></div>
        <div><span>Business address</span><b>{[selected.business?.address, selected.business?.city, selected.business?.state].filter(Boolean).join(", ") || "Not provided"}</b></div>
        <div><span>Submitted</span><b>{selected.submittedAt ? new Date(selected.submittedAt).toLocaleString() : "—"}</b></div>
        <div><span>Previous decision</span><b>{selected.reviewer ? `${selected.reviewer} · ${selected.reviewedAt ? new Date(selected.reviewedAt).toLocaleString() : ""}` : "No review yet"}</b></div>
      </div>
      {selected.reason && <p className="admin-reason">{selected.reason}</p>}
      {documentError && <p className="admin-error" role="alert">{documentError}</p>}
      <h3>Submitted documents</h3>
      {selected.documents.length
        ? <div className="admin-document-list">{selected.documents.map((document) => {
          const previewUrl = previewUrls[document.id];
          const isCurrentSubmission = document.submissionId === selected.id;
          const canReview = isCurrentSubmission && document.status === "pending" && selected.status === "pending";
          return <article className="admin-document" key={document.id}>
            <div className="admin-document-heading">
              <div><h3>{document.label}{document.required ? " · Required" : ""} · v{document.version}</h3>
                <span>{document.originalFilename || "Filename unavailable"}{document.fileSize ? ` · ${Math.ceil(document.fileSize / 1024)} KB` : ""}</span></div>
              <Status value={document.status.replaceAll("_", " ")} />
            </div>
            <p className="admin-help">Uploaded: {document.uploadedAt ? new Date(document.uploadedAt).toLocaleString() : "—"}{document.reviewerName ? ` · Reviewed by ${document.reviewerName}` : ""}{document.reviewedAt ? ` · ${new Date(document.reviewedAt).toLocaleString()}` : ""}</p>
            {document.reason && <p className="admin-reason">{document.reason}</p>}
            <div className="admin-actions">
              {previewUrl
                ? <a className="button secondary" href={previewUrl} target="_blank" rel="noopener noreferrer">Open private document</a>
                : <Button type="button" variant="secondary" onClick={() => openDocument(document, selected.seller.id)}>View private document</Button>}
              {canReview && <>
                <Button type="button" onClick={() => reviewDocument(document, "approved")}>Approve document</Button>
                <Button type="button" variant="secondary" disabled={!documentReasons[document.id]?.trim()} onClick={() => reviewDocument(document, "changes_requested")}>Request changes</Button>
                <Button type="button" variant="danger" disabled={!documentReasons[document.id]?.trim()} onClick={() => reviewDocument(document, "rejected")}>Reject</Button>
              </>}
            </div>
            {canReview && <label className="admin-field">Reason (required for rejection or requested changes)<textarea value={documentReasons[document.id] || ""} onChange={(event) => setDocumentReasons((current) => ({ ...current, [document.id]: event.target.value }))} /></label>}
          </article>;
        })}</div>
        : <p className="admin-help">No document versions were submitted with this verification.</p>}
      {selected.status === "pending" && <>
        <label className="admin-field">Reason for rejection or requested changes<textarea value={decisionReason} onChange={(event) => setDecisionReason(event.target.value)} /></label>
        <div className="admin-actions">
          <Button type="button" disabled={!canApprove} onClick={() => reviewSubmission("approved")}>Approve seller verification</Button>
          <Button type="button" variant="secondary" disabled={!decisionReason.trim()} onClick={() => reviewSubmission("changes_requested")}>Request resubmission</Button>
          <Button type="button" variant="danger" disabled={!decisionReason.trim()} onClick={() => reviewSubmission("rejected")}>Reject verification</Button>
        </div>
        {!canApprove && <p className="admin-help">Approve each latest required document before final seller approval.</p>}
      </>}
    </section>}
  </div>;
}

function Verification({ actor, run, revision }) {
  if (isBackendSession()) {
    return <LiveVerificationQueue run={run} revision={revision} />;
  }
  return <DemoVerification actor={actor} run={run} revision={revision} />;
}

function DemoVerification({ actor, run, revision }) {
  useSyncExternalStore(sellerService.subscribe, sellerService.getSubmissions, sellerService.getSubmissions);
  const { records, loading, error } = useAdminDirectory(listAdminSellers, false, revision);
  const location = useLocation();
  const requestedSellerId = new URLSearchParams(location.search).get("seller") || "";
  const sellers = live ? records : adminService.getSellers(actor);
  const [sellerId, setSellerId] = useState(requestedSellerId || sellers.find((seller) => seller.status !== "approved")?.id || sellers[0]?.id || "");
  const [reasonByDocument, setReasonByDocument] = useState({});
  const [extraDocument, setExtraDocument] = useState("");
  const [extraReason, setExtraReason] = useState("");
  const [healthChecks, setHealthChecks] = useState({ nonMedicinal: false, noPrescription: false, compliance: false });
  const [healthReason, setHealthReason] = useState("");
  useEffect(() => {
    if (requestedSellerId) setSellerId(requestedSellerId);
    else if (!sellerId && sellers[0]) setSellerId(sellers[0].id);
  }, [requestedSellerId, sellerId, sellers.length]);
  const seller = sellers.find((item) => item.id === sellerId);
  const isHealthcare = seller?.selectedProductTypes?.includes("healthcare");
  const statusLabels = {
    not_uploaded: "Not Uploaded",
    pending: "Pending",
    approved: "Approved",
    changes_requested: "Changes Requested",
    rejected: "Rejected",
    suspended: "Suspended",
  };
  return <div className="admin-stack">
    <section className="panel"><div className="panel-head"><h2>Seller verification queue</h2><Status value={statusLabels[seller?.status] || seller?.status || "None"} /></div>
      <Select id="admin-seller-select" label="Select seller" value={sellerId} onChange={(event) => setSellerId(event.target.value)} options={sellers.map((item) => ({ value: item.id, label: `${item.businessName} · ${statusLabels[item.status] || item.status}` }))} />
      {seller?.statusReason && <p className="admin-reason">Seller status reason: {seller.statusReason.reason}{seller.statusReason.notes ? ` · ${seller.statusReason.notes}` : ""}</p>}
      {seller && <>
        <div className="admin-record-summary">
          <div><span>Seller</span><b>{seller.name}</b></div>
          <div><span>Business</span><b>{seller.businessName || "Not provided"}</b></div>
          <div><span>Email</span><b>{seller.email}</b></div>
          <div><span>Mobile</span><b>{seller.phoneNumber || "Not provided"}</b></div>
          <div><span>Seller type</span><b>{SELLER_TYPES[normalizeSellerType(seller.sellerType)]?.label || seller.type}</b></div>
          <div><span>GST registration</span><b>{seller.conditionalIds.includes("gst_registered") ? "Registered" : seller.conditionalIds.includes("gst_enrolment") ? `Enrolment route · ${seller.gstEligibilityStatus}` : "Not registered / not declared"}</b></div>
          <div><span>Product categories</span><b>{seller.selectedProductTypes.map((id) => PRODUCT_TYPES[id]?.label || id).join(", ")}</b></div>
          {isHealthcare && <div><span>Health product types</span><b>{(seller.selectedHealthTypes || []).map((id) => HEALTH_TYPES[id]?.label || id).join(", ") || "None selected"}</b></div>}
          <div><span>Submitted</span><b>{seller.submittedAt ? new Date(seller.submittedAt).toLocaleString() : "—"}</b></div>
        </div>
        <p className="admin-help">Mock metadata only: file names are recorded, but files are not uploaded, stored, previewable or accessible. No seller notification service is connected.</p>
        {isHealthcare && <section className="admin-document">
          <h3>Health & Wellness seller details · compliance review</h3>
          <fieldset className="admin-health-checklist"><legend>Confirm before approval</legend>
            {[["nonMedicinal", "Products are non-medicinal Health & Wellness accessories"], ["noPrescription", "No prescription or pharmaceutical products are included"], ["compliance", "Applicable general product compliance evidence is present"]].map(([id, label]) => <label key={id}><input type="checkbox" checked={healthChecks[id]} onChange={(event) => setHealthChecks((old) => ({ ...old, [id]: event.target.checked }))} />{label}</label>)}
          </fieldset>
          <label className="admin-field">Reason for rejection or requested changes<textarea value={healthReason} onChange={(event) => setHealthReason(event.target.value)} /></label>
          <div className="admin-actions">
            <Button disabled={!Object.values(healthChecks).every(Boolean) || seller.documents.some((doc) => doc.required && doc.status !== "approved")} onClick={() => { if (window.confirm("Approve this Health & Wellness verification in the demo?")) run(() => adminService.reviewHealthcareVerification(seller.id, "approved", "", healthChecks, actor)); }}>Approve Health & Wellness</Button>
            <Button variant="secondary" disabled={!healthReason.trim()} onClick={() => { if (window.confirm("Request changes for this Health & Wellness verification?")) run(() => adminService.reviewHealthcareVerification(seller.id, "changes_requested", healthReason, healthChecks, actor)); }}>Request changes</Button>
            <Button variant="danger" disabled={!healthReason.trim()} onClick={() => { if (window.confirm("Reject this Health & Wellness verification?")) run(() => adminService.reviewHealthcareVerification(seller.id, "rejected", healthReason, healthChecks, actor)); }}>Reject</Button>
          </div>
        </section>}
        {seller.conditionalIds.includes("gst_enrolment") && <section className="admin-document">
          <h3>Unregistered seller enrolment eligibility</h3>
          <p>Current status: <Status value={seller.gstEligibilityStatus || "pending"} /></p>
          {seller.gstEligibilityReview?.reason && <p className="admin-reason">{seller.gstEligibilityReview.reason}</p>}
          <label className="admin-field">Reason if eligibility is rejected<textarea value={reasonByDocument.gstEligibility || ""} onChange={(event) => setReasonByDocument((old) => ({ ...old, gstEligibility: event.target.value }))} /></label>
          <div className="admin-actions">
            <Button variant="secondary" onClick={() => run(() => adminService.reviewGstEligibility(seller.id, true, "", actor))}>Approve eligibility</Button>
            <Button variant="danger" onClick={() => run(() => adminService.reviewGstEligibility(seller.id, false, reasonByDocument.gstEligibility || "", actor))}>Reject eligibility</Button>
          </div>
        </section>}
        <div className="admin-document-list">{seller.documents.map((doc) => <article className="admin-document" key={doc.id}>
          <div className="admin-document-heading"><div><h3>{doc.documentName || doc.label}{doc.required ? " · Required" : " · Optional"}</h3><span>{doc.fileName || doc.files.map((file) => file.name).join(", ") || "Not submitted"}</span></div><Status value={statusLabels[doc.status] || doc.status} /></div>
          <p className="admin-help">Uploaded: {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleString() : "Not uploaded"}{doc.additional && doc.requestReason ? ` · Request reason: ${doc.requestReason}` : ""}</p>
          {doc.adminRemarks && <p className="admin-reason">Admin remarks: {doc.adminRemarks}</p>}
          {doc.reviewHistory?.length > 0 && <details><summary>Review history ({doc.reviewHistory.length})</summary>{doc.reviewHistory.map((item, index) => <p key={`${item.reviewDate}-${index}`}>{item.decision} · {item.reviewedBy} · {item.reason || "No reason"} · {item.reviewDate ? new Date(item.reviewDate).toLocaleString() : "—"}</p>)}</details>}
          <label className="admin-field">Reason (required for rejection or changes)<textarea value={reasonByDocument[doc.id] || ""} onChange={(event) => setReasonByDocument((old) => ({ ...old, [doc.id]: event.target.value }))} /></label>
          <div className="admin-actions">
            <Button variant="secondary" disabled={!doc.files.length} onClick={() => run(() => adminService.reviewSellerDocument(seller.id, doc.id, "approved", "", actor))}>Approve document</Button>
            <Button variant="secondary" disabled={!doc.files.length} onClick={() => run(() => adminService.reviewSellerDocument(seller.id, doc.id, "changes_requested", reasonByDocument[doc.id] || "", actor))}>Request changes</Button>
            <Button variant="danger" disabled={!doc.files.length} onClick={() => run(() => adminService.reviewSellerDocument(seller.id, doc.id, "rejected", reasonByDocument[doc.id] || "", actor))}>Reject document</Button>
          </div>
        </article>)}</div>
        <form className="admin-inline-form" onSubmit={(event) => { event.preventDefault(); run(() => adminService.requestSellerDocument(seller.id, extraDocument, extraReason, actor), () => { setExtraDocument(""); setExtraReason(""); }); }}>
          <Input id="admin-additional-document" label="Request another document" value={extraDocument} onChange={(event) => setExtraDocument(event.target.value)} placeholder="Document name" />
          <Input id="admin-additional-document-reason" label="Request reason" required value={extraReason} onChange={(event) => setExtraReason(event.target.value)} placeholder="Explain why this document is required" />
          <Button type="submit" variant="secondary">Request document</Button>
        </form>
      </>}
      {!seller && <p className="admin-help">No seller registration submissions are available yet. Seller registrations will appear here automatically.</p>}
    </section>
  </div>;
}

function ProductModeration({ actor, run }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reasons, setReasons] = useState({});
  useEffect(() => {
    let active = true;
    listAdminProducts()
      .then((rows) => {
        if (active) setProducts(Array.isArray(rows) ? rows : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  if (loading) return <p role="status">Loading products…</p>;
  if (error) return <p className="admin-error" role="alert">{error}</p>;
  return <section className="panel"><h2>Product review</h2><p className="admin-help">Product approval does not publish a listing by itself. The customer catalogue also requires an active business, approved seller verification, an active seller account and an active category. Category assignment does not verify seller compliance documents.</p>
    <Table columns={[
      { label: "Product", render: (row) => <><b>{row.name}</b><small className="admin-cell-subtitle">{row.id}</small></> }, { label: "Seller", key: "seller" },
      { label: "Category", key: "category" }, { label: "Price", render: (row) => `₹${row.price.toLocaleString("en-IN")}` },
      { label: "Status", render: (row) => <Status value={row.status} /> },
      { label: "Catalogue eligibility", render: (row) => row.catalogueEligible
        ? <span>Eligible for catalogue</span>
        : <div><b>Not visible to customers</b><small className="admin-cell-subtitle">{row.publicationBlockers.join(" ")}</small>{row.sellerId && (row.businessStatus !== "active" || row.sellerVerificationStatus !== "approved" || row.sellerAccountStatus !== "active") && <Link to={`/admin/verification?seller=${encodeURIComponent(row.sellerId)}`}>Review seller eligibility</Link>}</div> },
      { label: "Review action", render: (row) => <div className="admin-product-actions"><input aria-label={`Reason for ${row.name}`} placeholder="Reason if rejecting" value={reasons[row.id] || ""} onChange={(event) => setReasons((old) => ({ ...old, [row.id]: event.target.value }))} /><Button variant="secondary" onClick={() => run(() => updateAdminProductStatus(row.id, "approved"))}>Approve</Button><Button variant="danger" onClick={() => run(() => updateAdminProductStatus(row.id, "rejected"))}>Reject</Button><Button variant="secondary" onClick={() => run(() => updateAdminProductStatus(row.id, "inactive"))}>Deactivate</Button></div> },
    ]} rows={products} />
  </section>;
}

function CategoryManagement({ actor, run }) {
  if (isBackendSession()) {
    return <PersistentCategoryManagement />;
  }
  return <DemoCategoryManagement actor={actor} run={run} />;
}

function DemoCategoryManagement({ actor, run }) {
  const categories = adminService.getCategories(actor);
  const blank = { name: "", description: "", requiresFssai: false, image: "", status: "active" };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    setError("");
    try {
      adminService.saveCategory({ ...form, ...(editing ? { id: editing } : {}) }, actor);
      setForm(blank); setEditing("");
    } catch (actionError) { setError(actionError.message); }
  }
  return <div className="admin-stack"><section className="panel"><h2>{editing ? "Edit category" : "Add category"}</h2><form className="admin-category-form" onSubmit={submit}>
    <Input id="admin-category-name" label="Category name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
    <label className="admin-field">Description<textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
    <Input id="admin-category-image" label="Image URL (optional)" type="url" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} />
    <label className="admin-checkbox"><input type="checkbox" checked={form.requiresFssai} onChange={(event) => setForm({ ...form, requiresFssai: event.target.checked })} /> Requires approved FSSAI for food listings</label>
    <div className="admin-actions"><Button type="submit">{editing ? "Save category" : "Create category"}</Button>{editing && <Button type="button" variant="secondary" onClick={() => { setEditing(""); setForm(blank); }}>Cancel</Button>}</div>
    {error && <p className="admin-error" role="alert">{error}</p>}
  </form></section>
  <section className="panel"><h2>Marketplace categories</h2><Table columns={[
    { label: "Category", render: (row) => <><b>{row.name}</b><small className="admin-cell-subtitle">{row.description}</small></> },
    { label: "Food safety", render: (row) => row.requiresFssai ? "Approved FSSAI required" : "Not required" }, { label: "Status", render: (row) => <Status value={row.status} /> },
    { label: "Actions", render: (row) => <div className="admin-actions"><Button variant="secondary" onClick={() => { setEditing(row.id); setForm({ ...row }); }}>Edit</Button><Button variant="secondary" onClick={() => run(() => adminService.updateCategoryStatus(row.id, row.status === "active" ? "inactive" : "active", actor))}>{row.status === "active" ? "Deactivate" : "Activate"}</Button><Button variant="danger" onClick={() => run(() => adminService.deleteCategory(row.id, actor))}>Delete</Button></div> },
  ]} rows={categories} /></section></div>;
}

function PersistentCategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    parentId: "",
    displayOrder: "",
    active: true,
  });
  const [editing, setEditing] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadCategories() {
    setLoading(true);
    setError("");
    try {
      const rows = await listAdminCategories();
      if (!Array.isArray(rows)) {
        throw new Error("The category service returned an invalid response.");
      }
      setCategories(rows);
    } finally {
      setLoading(false);
    }
  }

  function refreshCategories() {
    loadCategories().catch((loadError) => {
      setError(loadError instanceof Error ? loadError.message : "Could not load categories.");
    });
  }

  useEffect(() => {
    refreshCategories();
  }, []);

  const mainCategories = categories
    .filter((category) => !category.parentId)
    .sort((left, right) => left.displayOrder - right.displayOrder || left.name.localeCompare(right.name));
  const rows = mainCategories.flatMap((mainCategory) => [
    mainCategory,
    ...categories
      .filter((category) => category.parentId === mainCategory.id)
      .sort((left, right) => left.displayOrder - right.displayOrder || left.name.localeCompare(right.name)),
  ]);
  const editingCategory = categories.find((category) => category.id === editing);
  const editingHasChildren = Boolean(
    editingCategory && categories.some((category) => category.parentId === editingCategory.id),
  );

  function resetForm() {
    setForm({
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      parentId: "",
      displayOrder: "",
      active: true,
    });
    setEditing("");
  }

  function beginEdit(category) {
    setEditing(category.id);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      imageUrl: category.imageUrl || "",
      parentId: category.parentId || "",
      displayOrder: String(category.displayOrder),
      active: category.active,
    });
    setError("");
    setMessage("");
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const input = {
        name: form.name.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
        parentId: form.parentId || null,
        ...(form.displayOrder === "" ? {} : { displayOrder: Number(form.displayOrder) }),
        active: form.active,
      };
      if (editing) await updateAdminCategory(editing, input);
      else await createAdminCategory(input);
      resetForm();
      await loadCategories();
      setMessage(editing ? "Category updated." : "Category created.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(category) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await updateAdminCategoryStatus(category.id, !category.active);
      await loadCategories();
      setMessage(category.active ? "Category deactivated." : "Category activated.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update category status.");
    } finally {
      setSaving(false);
    }
  }

  async function moveCategory(category, direction) {
    const siblings = rows.filter((item) => item.parentId === category.parentId);
    const currentIndex = siblings.findIndex((item) => item.id === category.id);
    const nextIndex = currentIndex + direction;
    if (nextIndex < 0 || nextIndex >= siblings.length) return;
    const nextOrder = [...siblings];
    [nextOrder[currentIndex], nextOrder[nextIndex]] = [nextOrder[nextIndex], nextOrder[currentIndex]];

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await reorderAdminCategories(category.parentId || null, nextOrder.map((item) => item.id));
      await loadCategories();
      setMessage("Category order updated.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not reorder categories.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="admin-stack">
    <section className="panel">
      <h2>{editing ? "Edit category" : "Add category or subcategory"}</h2>
      <form className="admin-category-form" onSubmit={submit}>
        <Input id="admin-category-name" label="Category name" required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <Input id="admin-category-slug" label="Slug (optional)" maxLength={120} value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Generated from the category name" />
        <label className="admin-field">Description (optional)<textarea maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <Input id="admin-category-image" label="Image URL (optional)" type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} />
        <Select id="admin-category-parent" label="Parent category" value={form.parentId} disabled={Boolean(editing && editingHasChildren)} onChange={(event) => setForm({ ...form, parentId: event.target.value })} options={[{ value: "", label: "Main category" }, ...mainCategories.filter((category) => category.id !== editing).map((category) => ({ value: category.id, label: category.name }))]} />
        <Input id="admin-category-order" label="Display order" type="number" min={0} step={1} value={form.displayOrder} onChange={(event) => setForm({ ...form, displayOrder: event.target.value })} placeholder="Appended automatically when blank" />
        <label className="admin-checkbox"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />Active</label>
        <p className="admin-help">Category assignment does not verify seller compliance documents.</p>
        <div className="admin-actions"><Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save category" : "Create category"}</Button>{editing && <Button type="button" variant="secondary" disabled={saving} onClick={resetForm}>Cancel</Button>}</div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        {message && <p className="auth-otp-success" role="status">{message}</p>}
      </form>
    </section>
    <section className="panel">
      <div className="panel-head"><h2>Marketplace categories</h2><Button variant="secondary" disabled={loading || saving} onClick={refreshCategories}>Refresh</Button></div>
      {loading ? <p role="status">Loading categories…</p> : error && categories.length === 0 ? null : rows.length === 0 ? <div className="empty-state compact"><p>No categories are configured. Create a main category to get started.</p></div> : <Table columns={[
        { label: "Category", render: (row) => <><b>{row.parentId ? `↳ ${row.name}` : row.name}</b>{row.parent && <small className="admin-cell-subtitle">Under {row.parent.name}</small>}<small className="admin-cell-subtitle">{row.slug}</small>{row.description && <small className="admin-cell-subtitle">{row.description}</small>}</> },
        { label: "Display order", key: "displayOrder" },
        { label: "Status", render: (row) => <Status value={row.active ? "active" : "inactive"} /> },
        { label: "Actions", render: (row) => {
          const siblings = rows.filter((item) => item.parentId === row.parentId);
          const index = siblings.findIndex((item) => item.id === row.id);
          return <div className="admin-actions"><Button variant="secondary" disabled={saving} onClick={() => beginEdit(row)}>Edit</Button><Button variant="secondary" disabled={saving} onClick={() => toggleActive(row)}>{row.active ? "Deactivate" : "Activate"}</Button><Button variant="secondary" disabled={saving || index === 0} onClick={() => moveCategory(row, -1)} aria-label={`Move ${row.name} up`}>Move up</Button><Button variant="secondary" disabled={saving || index === siblings.length - 1} onClick={() => moveCategory(row, 1)} aria-label={`Move ${row.name} down`}>Move down</Button></div>;
        } },
      ]} rows={rows} />}
    </section>
  </div>;
}

function Orders({ actor }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    listAdminOrders()
      .then((rows) => {
        if (active) setOrders(Array.isArray(rows) ? rows : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load orders.");
      });
    return () => { active = false; };
  }, []);
  if (error) return <p className="admin-error" role="alert">{error}</p>;
  return <section className="panel"><h2>Orders</h2><Table columns={[
    { label: "Order", key: "id" }, { label: "Customer", key: "customer" }, { label: "Seller", key: "seller" },
    { label: "Fulfilment", key: "fulfillment" }, { label: "Order status", render: (row) => <Status value={row.status} /> },
    { label: "Payment", key: "paymentStatus" }, { label: "Date", key: "date" }, { label: "Total", render: (row) => `₹${row.total.toLocaleString("en-IN")}` },
  ]} rows={orders} /></section>;
}

function Subscriptions({ actor }) {
  const subscriptions = adminService.getSubscriptions(actor);
  return <section className="panel"><h2>Seller subscriptions · sample records</h2><Table columns={[
    { label: "Subscription", key: "id" }, { label: "Seller", key: "seller" }, { label: "Plan", key: "plan" },
    { label: "Billing", key: "billing" }, { label: "Amount", render: (row) => `₹${row.amount.toLocaleString("en-IN")}` },
    { label: "Status", render: (row) => <Status value={row.status} /> }, { label: "Renews", key: "renewsAt" },
  ]} rows={subscriptions} /></section>;
}

function Reviews({ actor, run }) {
  const reviews = adminService.getReviews(actor);
  const [reasons, setReasons] = useState({});
  return <section className="panel"><h2>Customer reviews</h2><Table columns={[
    { label: "Review", render: (row) => <><b>{row.customer}</b><small className="admin-cell-subtitle">{row.id}</small></> },
    { label: "Product", key: "product" },
    { label: "Rating", render: (row) => `${row.rating} / 5` },
    { label: "Feedback", key: "text" },
    { label: "Status", render: (row) => <Status value={row.status} /> },
    { label: "Moderation", render: (row) => <div className="admin-product-actions"><input aria-label={`Moderation reason for ${row.id}`} placeholder="Reason required" value={reasons[row.id] || ""} onChange={(event) => setReasons((old) => ({ ...old, [row.id]: event.target.value }))} /><Button variant="secondary" disabled={row.status === "hidden"} onClick={() => run(() => adminService.moderateReview(row.id, "hidden", reasons[row.id] || "", actor))}>Hide</Button><Button variant="danger" disabled={row.status === "removed"} onClick={() => run(() => adminService.moderateReview(row.id, "removed", reasons[row.id] || "", actor))}>Remove</Button></div> },
  ]} rows={reviews} />
  </section>;
}

function Complaints({ actor, run }) {
  const complaints = adminService.getComplaints(actor);
  const [resolution, setResolution] = useState({});
  const [remark, setRemark] = useState({});
  const [supportSearch, setSupportSearch] = useState("");
  const [supportStatus, setSupportStatus] = useState("all");
  const [supportTickets, setSupportTickets] = useState(() => supportTicketService.getTickets());
  const [response, setResponse] = useState({});

  const matchingTickets = supportTickets.filter((ticket) => {
    const text = `${ticket.id} ${ticket.name} ${ticket.email} ${ticket.subject} ${ticket.description}`.toLowerCase();
    return text.includes(supportSearch.trim().toLowerCase()) && (supportStatus === "all" || ticket.status === supportStatus);
  });

  function updateSupportTicket(id, updates) {
    run(() => supportTicketService.updateTicket(id, updates), () => setSupportTickets(supportTicketService.getTickets()));
  }

  return <section className="panel"><h2>Customer complaints</h2><Table columns={[
    { label: "Case", key: "id" }, { label: "Issue", render: (row) => <><b>{row.subject}</b><small className="admin-cell-subtitle">{row.customer} · {row.seller}</small></> },
    { label: "Opened", key: "openedAt" }, { label: "Assignee", key: "assignee" }, { label: "Status", render: (row) => <Status value={row.status} /> },
    { label: "Case actions", render: (row) => <div className="admin-case-actions">
      <select aria-label={`Status for ${row.id}`} value={row.status} onChange={(event) => run(() => adminService.updateComplaint(row.id, { status: event.target.value, ...(event.target.value === "Resolved" ? { resolution: resolution[row.id] || "" } : {}) }, actor))}><option>Open</option><option>In Progress</option><option>Awaiting Response</option><option>Resolved</option><option>Closed</option></select>
      <input aria-label={`Resolution for ${row.id}`} placeholder="Resolution details" value={resolution[row.id] ?? row.resolution} onChange={(event) => setResolution((old) => ({ ...old, [row.id]: event.target.value }))} />
      <input aria-label={`Internal note for ${row.id}`} placeholder="Internal note" value={remark[row.id] || ""} onChange={(event) => setRemark((old) => ({ ...old, [row.id]: event.target.value }))} />
      <Button variant="secondary" onClick={() => run(() => adminService.updateComplaint(row.id, { remark: remark[row.id] || "" }, actor), () => setRemark((old) => ({ ...old, [row.id]: "" })))}>Add note</Button>
    </div> },
  ]} rows={complaints} />
    {complaints.map((row) => row.remarks.length > 0 && <p className="admin-help" key={row.id}><b>{row.id} notes:</b> {row.remarks.map((item) => typeof item === "string" ? item : item.text).join(" · ")}</p>)}

    <div className="panel-head support-admin-head"><h2>Help Center demo tickets</h2><span>Browser-local records</span></div>
    <div className="customer-management-controls">
      <input type="search" aria-label="Search support tickets" placeholder="Search ticket, customer or subject" value={supportSearch} onChange={(event) => setSupportSearch(event.target.value)} />
      <select aria-label="Filter support tickets by status" value={supportStatus} onChange={(event) => setSupportStatus(event.target.value)}><option value="all">All statuses</option>{["Open", "In Progress", "Awaiting Response", "Resolved", "Closed"].map((value) => <option key={value}>{value}</option>)}</select>
      <span role="status">{matchingTickets.length} matching tickets</span>
    </div>
    <Table columns={[
      { label: "Ticket", render: (row) => <><b>{row.id}</b><small className="admin-cell-subtitle">{row.category}</small></> },
      { label: "Customer", render: (row) => <>{row.name}<small className="admin-cell-subtitle">{row.email || "Email not provided"}</small></> },
      { label: "Issue", render: (row) => <><b>{row.subject}</b><small className="admin-cell-subtitle">{row.description}</small></> },
      { label: "Order", render: (row) => row.orderId || "Not applicable" },
      { label: "Status", render: (row) => <select aria-label={`Support status for ${row.id}`} value={row.status} onChange={(event) => updateSupportTicket(row.id, { status: event.target.value })}>{["Open", "In Progress", "Awaiting Response", "Resolved", "Closed"].map((value) => <option key={value}>{value}</option>)}</select> },
      { label: "Response", render: (row) => <div className="admin-case-actions"><input aria-label={`Response for ${row.id}`} placeholder="Add demo response" value={response[row.id] ?? row.response ?? ""} onChange={(event) => setResponse((old) => ({ ...old, [row.id]: event.target.value }))}/><Button variant="secondary" onClick={() => updateSupportTicket(row.id, { response: response[row.id] || "" })}>Send demo response</Button></div> },
    ]} rows={matchingTickets} empty="No support tickets found." />
  </section>;
}

function Reports({ actor }) {
  const [reports, setReports] = useState({ topProducts: [], categories: [], orderStatuses: [], monthlySales: [] });
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getAdminReports()
      .then((data) => {
        if (active) setReports(data);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load reports.");
      });
    return () => { active = false; };
  }, []);
  if (error) return <p className="admin-error" role="alert">{error}</p>;
  const maxSales = Math.max(1, ...reports.monthlySales.map((item) => item.amount));
  const orderStatusRows = reports.orderStatuses.map((item) => ({ id: item.status, ...item }));
  const categoryRows = reports.categories.map((item) => ({ ...item, id: item.id || item.name }));

  return <div className="admin-stack">
    <section className="panel"><h2>Monthly sales</h2><p className="admin-help">Sample figures by month.</p><div className="admin-bars" aria-label="Monthly sales sample chart">{reports.monthlySales.map((item) => <div key={item.month}><span title={`₹${item.amount.toLocaleString("en-IN")}`} style={{ height: `${Math.max(14, (item.amount / maxSales) * 100)}%` }} /><small>{item.month}</small></div>)}</div></section>
    <div className="workspace-grid">
      <section className="panel"><h2>Top products by price</h2><Table columns={[{ label: "Product", key: "name" }, { label: "Seller", key: "seller" }, { label: "Category", key: "category" }, { label: "Price", render: (row) => `₹${row.price.toLocaleString("en-IN")}` }]} rows={reports.topProducts} /></section>
      <section className="panel"><h2>Category coverage</h2><Table columns={[{ label: "Category", key: "name" }, { label: "Products", key: "products" }, { label: "Status", render: (row) => <Status value={row.status} /> }]} rows={categoryRows} /></section>
    </div>
    <section className="panel"><h2>Orders by status</h2><Table columns={[{ label: "Status", key: "status" }, { label: "Orders", key: "count" }]} rows={orderStatusRows} /></section>
  </div>;
}

function AdminManagement({ actor, run, refresh }) {
  const invitations = adminService.getInvitations(actor);
  const admins = adminService.getAdminAccounts(actor);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("verification_admin");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  function invite(event) {
    event.preventDefault(); setError(""); setLink("");
    try {
      const result = adminService.createInvitation(email, role, actor);
      setLink(result.inviteUrl); setEmail(""); refresh();
    } catch (inviteError) { setError(inviteError.message); }
  }
  return <div className="admin-stack">
    <section className="panel"><h2>Admin accounts created in this session</h2><p className="admin-help">This demo list is held in memory and is not persistent. Account provisioning and role changes must be enforced by the backend.</p><Table columns={[
      { label: "Admin", render: (row) => <><b>{row.name}</b><small className="admin-cell-subtitle">{row.email}</small></> },
      { label: "Role", render: (row) => ADMIN_ROLE_LABELS[row.role] }, { label: "Status", render: (row) => <Status value={row.status} /> },
      { label: "Created", render: (row) => new Date(row.createdAt).toLocaleString() },
    ]} rows={admins} empty="No invited Admin accounts have been created in this browser session." /></section>
    <section className="panel"><h2>Invite an Admin</h2><p className="admin-help">Only a Super Admin can invite Admins. The mock invitation exists in this browser session for 24 hours; no email is sent. The recipient must verify the invited email and set a password.</p>
      <form className="admin-invite-form" onSubmit={invite}><Input id="admin-invite-email" label="Admin email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /><Select id="admin-invite-role" label="Admin role" value={role} onChange={(event) => setRole(event.target.value)} options={[{ value: "verification_admin", label: "Verification Admin" }, { value: "operations_admin", label: "Operations Admin" }]} /><Button type="submit">Create invitation</Button></form>
      {link && <div className="admin-invite-link" role="status"><b>Mock invitation link — copy and share manually for local UI testing. No email was sent.</b><input readOnly value={link} onFocus={(event) => event.target.select()} /><Link to={link.replace(window.location.origin, "")}>Open invitation</Link></div>}
      {error && <p className="admin-error" role="alert">{error}</p>}
    </section>
    <section className="panel"><h2>Invitations in this browser session</h2><Table columns={[
      { label: "Email", key: "email" }, { label: "Role", render: (row) => ADMIN_ROLE_LABELS[row.role] }, { label: "Invited by", key: "invitedBy" },
      { label: "Created", render: (row) => new Date(row.createdAt).toLocaleString() }, { label: "Expires", render: (row) => new Date(row.expiresAt).toLocaleString() }, { label: "Status", render: (row) => <Status value={row.status} /> },
      { label: "Action", render: (row) => ["pending", "expired"].includes(row.status) ? <Button variant="secondary" onClick={() => run(() => { const result = adminService.resendInvitation(row.id, actor); setLink(result.inviteUrl); })}>Resend</Button> : "—" },
    ]} rows={invitations} empty="No Admin invitations yet." /></section>
  </div>;
}

function AuditLogs({ actor }) {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    listAdminAuditLogs()
      .then((rows) => {
        if (active) setLogs(Array.isArray(rows) ? rows : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load audit logs.");
      });
    return () => { active = false; };
  }, []);
  if (error) return <p className="admin-error" role="alert">{error}</p>;
  return <section className="panel"><h2>Persistent audit trail</h2><p className="admin-help">Audit events are loaded from the backend database.</p><Table columns={[
    { label: "Time", render: (row) => new Date(row.date).toLocaleString() }, { label: "Admin", key: "admin" }, { label: "Action", key: "action" }, { label: "Record", key: "record" }, { label: "Details", key: "details" },
  ]} rows={logs} /></section>;
}

export function AdminInviteAcceptance({ onAuthenticated }) {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState(null);
  const [inviteError, setInviteError] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    try { setInvitation(adminService.getInvitation(token)); }
    catch (loadError) { setInviteError(loadError.message); }
  }, [token]);
  async function submit(event) {
    event.preventDefault(); setError("");
    if (password.length < 8) { setError("Password must contain at least 8 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    if (verifiedEmail !== invitation.email) { setError("Verify the invited email address before continuing."); return; }
    setBusy(true);
    try {
      const user = await registerDemoUser({ name, email: invitation.email, password, role: "admin", invitationToken: token });
      onAuthenticated(user);
      navigate("/admin", { replace: true });
    } catch (submitError) { setError(submitError.message); }
    finally { setBusy(false); }
  }
  return <main className="admin-invite-page"><section className="panel">
    <Logo className="workspace-brand" /><span className="eyebrow">Admin invitation</span><h1>Accept your invitation</h1>
    <p className="admin-help">Admin access is invitation-only. This mock flow does not send email or provide production authentication.</p>
    {inviteError && <p role="alert" className="admin-error">{inviteError}</p>}
    {invitation && <>
      <p>Invited email: <b>{invitation.email}</b></p><p>Role: <b>{ADMIN_ROLE_LABELS[invitation.role]}</b></p>
      <EmailOtpVerification email={invitation.email} verifiedEmail={verifiedEmail} onVerified={setVerifiedEmail} />
      {verifiedEmail === invitation.email && <form className="admin-stack" onSubmit={submit}>
        <Input id="admin-invite-name" label="Full name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
        <div className="auth-password-field">
          <label htmlFor="admin-invite-password">Password (minimum 8 characters)</label>
          <div className="auth-password-input"><input id="admin-invite-password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /><PasswordVisibilityToggle visible={showPassword} onToggle={() => setShowPassword((visible) => !visible)} /></div>
        </div>
        <div className="auth-password-field">
          <label htmlFor="admin-invite-confirm-password">Confirm password</label>
          <div className="auth-password-input"><input id="admin-invite-confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /><PasswordVisibilityToggle visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((visible) => !visible)} /></div>
        </div>
        <Button type="submit" disabled={busy}>{busy ? "Creating account…" : "Create Admin account"}</Button>
      </form>}
    </>}
    {error && <p className="admin-error" role="alert">{error}</p>}
  </section></main>;
}

export default function AdminPortal({ user, onSignOut, prescriptionRequests = [], onPrescriptionStatusChange }) {
  const location = useLocation();
  const section = location.pathname.split("/")[2] || "overview";
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState("");
  const allowedNavigation = useMemo(() => ADMIN_NAVIGATION.filter((item) => adminService.canAccess(user, item.id)), [user]);
  const refresh = () => setRevision((value) => value + 1);
  const run = async (action, after) => {
    setFeedback("");
    try { await action(); after?.(); refresh(); }
    catch (error) { setFeedback(error instanceof Error ? error.message : "The Admin action failed."); }
  };
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== "admin" || user.status === "inactive" || !Object.hasOwn(ADMIN_ROLE_LABELS, user.adminRole)) {
    return <main className="admin-gate"><section className="panel"><span className="eyebrow">Restricted area</span><h1>Access denied</h1><p>Your account does not have an active, recognized Admin role for this workspace.</p><div className="admin-modal-actions"><Link className="button primary" to="/admin/login">Admin sign in</Link><Button variant="secondary" onClick={onSignOut}>Sign out</Button></div></section></main>;
  }
  if (!adminService.canAccess(user, section)) {
    return <main className="admin-gate"><section className="panel"><h1>Access not permitted</h1><p>Your {ADMIN_ROLE_LABELS[user.adminRole] || "Admin"} role does not have permission to view this section.</p><Link className="button primary" to="/admin">Return to overview</Link></section></main>;
  }
  const title = TITLES[section] || "Admin portal";
  const content = {
    overview: <Dashboard actor={user} refresh={revision} />,
    customers: <CustomerManagement actor={user} run={run} revision={revision} />,
    sellers: <SellerManagement actor={user} run={run} revision={revision} />,
    verification: <Verification actor={user} run={run} revision={revision} />,
    products: <ProductModeration actor={user} run={run} />,
    categories: <CategoryManagement actor={user} run={run} />,
    "virtual-try-on": <VirtualTryOnAnalytics onSignOut={onSignOut} />,
    orders: <Orders actor={user} />,
    subscriptions: <Subscriptions actor={user} />,
    complaints: <Complaints actor={user} run={run} />,
    reviews: <Reviews actor={user} run={run} />,
    reports: <Reports actor={user} />,
    admins: <AdminManagement actor={user} run={run} refresh={refresh} />,
    audit: <AuditLogs actor={user} />,
    settings: <section className="panel"><h2>Admin settings</h2><p>Notification preferences, account security and marketplace policies are managed by the backend in production.</p><p className="admin-help">Demo account · {ADMIN_ROLE_LABELS[user.adminRole] || "Unassigned role"}. Frontend role checks are UX only, not a security boundary.</p></section>,
  }[section] || <section className="panel"><p>This Admin page is not available.</p></section>;
  return <main className="workspace admin">
    <aside className="workspace-sidebar"><Logo className="workspace-brand" /><h2>Admin portal</h2><nav aria-label="Admin navigation">{allowedNavigation.map((item) => <NavLink key={item.id} end={item.id === "overview"} to={item.path}>{item.label}</NavLink>)}</nav></aside>
    <section className="workspace-main"><header><div><span className="eyebrow">{ADMIN_ROLE_LABELS[user.adminRole] || "Admin"} workspace</span><h1>{title}</h1><p>{isBackendSession() ? "Live customer and seller records · remaining modules are demo-only" : "Marketplace operations · mock adapter"}</p></div><div className="workspace-session"><span>Signed in as <b>{user.name}</b></span><Button variant="secondary" onClick={onSignOut}>Sign out</Button></div></header>
      <div className="admin-mock-banner" role="note">{isBackendSession() ? "Dashboard, customer/seller directories, product moderation, category management, orders, reports and audit logs use live backend data. Subscriptions, complaints, reviews and Admin settings still require dedicated backend workflows." : "This local Admin session uses sample data. Sign in with a provisioned backend Admin account for live records."} Frontend checks do not replace backend authorization.</div>
      {feedback && <p className="admin-error" role="alert">{feedback}</p>}
      {content}
    </section>
  </main>;
}

function HealthcareDemoManagement({ requests, onStatusChange }) {
  const statuses = ["Pending Verification", "Under Review", "Approved", "Rejected", "Resubmission Required"];
  return <div className="admin-healthcare-demo"><section className="panel prescription-demo-banner"><h2>Simulated workflow</h2><p>All pharmacies are unverified demo storefronts. License checks, document review and prescription decisions are not performed. Status changes below are for UI testing only and never authorize a sale.</p><p>Real prescription files and patient information are not collected or stored.</p></section><section className="panel"><h2>Pharmacy verification</h2><p>Demo Local Pharmacy · Unverified · License not submitted in this demo</p><p>Demo Wellness Supply Store · Unverified · License not submitted in this demo</p><p>Unverified pharmacies and their medicine listings remain unavailable for real purchase.</p></section><section className="panel"><h2>Mock prescription requests</h2>{requests.length ? <div className="prescription-request-list">{requests.map((item) => <article className="prescription-request-card" key={item.id}><div><b>{item.reference}</b><p>{item.productName} · Customer session {item.customerId}</p><span className="prescription-status">{item.status}</span><p>Fictional preview · no real document</p></div><label>Simulate status<select value={item.status} onChange={(event) => onStatusChange?.(item.id, event.target.value)} aria-label={`Simulate status for ${item.reference}`}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></article>)}</div> : <p>No mock requests submitted.</p>}</section></div>;
}
