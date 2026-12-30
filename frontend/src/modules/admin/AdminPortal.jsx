import { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, NavLink, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { formatCurrency } from "../../utils/formatCurrency.js";
import {
  Archive,
  BarChart3,
  Bell,
  BadgeCheck,
  Boxes,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CreditCard,
  Download,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  MoreVertical,
  Package,
  PackageCheck,
  RefreshCw,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  Tags,
  TrendingUp,
  UserRound,
  Users,
  X,
  IndianRupee,
  ScanLine,
  ScrollText,
  SlidersHorizontal,
} from "lucide-react";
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
  listAdminBusinessActivationRequests,
  listAdminCustomers,
  listAdminOrders,
  listAdminProducts,
  listAdminSellers,
  downloadAdminSellerDocument,
  reviewAdminSellerDocument,
  reorderAdminCategories,
  updateAdminCategory,
  updateAdminCategoryStatus,
  updateAdminCustomerStatus,
  updateAdminEliteMembership,
  reviewAdminBusinessActivation,
  updateAdminProductStatus,
  updateAdminProductCollectionTier,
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
  overview: "Admin Dashboard",
  customers: "Customer management",
  sellers: "Seller management",
  verification: "Seller Verification & Agreements",
  products: "Product moderation",
  categories: "Category management",
  "virtual-try-on": "AI Virtual Try-On",
  orders: "Order management",
  subscriptions: "Subscription management",
  complaints: "Customer Support",
  reviews: "Review moderation",
  payments: "Payments & Settlements",
  returns: "Returns & Refunds",
  marketing: "Marketing",
  rewards: "Rewards & Coupons",
  reports: "Reports & Analytics",
  admins: "Roles & Permissions",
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

function AdminBarChart({ items, emptyMessage, formatter = (value) => value }) {
  if (!items.length) return <div className="admin-chart-empty">{emptyMessage}</div>;
  const maximum = Math.max(1, ...items.map((item) => Number(item.value) || 0));
  return <div className="admin-bars" role="img" aria-label="Bar chart">
    {items.map((item) => <div key={item.label} title={`${item.label}: ${formatter(item.value)}`}>
      <span style={{ height: `${Math.max(3, (Number(item.value || 0) / maximum) * 100)}%` }} />
      <small>{item.label}</small>
    </div>)}
  </div>;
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
  const [retry, setRetry] = useState(0);
  const [chartPeriod, setChartPeriod] = useState(180);
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    if (!isBackendSession()) {
      try { setDashboard(adminService.getDashboard(actor)); }
      catch (error) { setDashboard({ error: error.message }); }
      return () => { active = false; };
    }

    setDashboard(null);
    getAdminDashboard()
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.stats)) {
          setDashboard(data);
          return;
        }
        const stats = [
          ["Total Customers", data?.totalCustomers],
          ["Registered Sellers", data?.totalSellers],
          ["Pending Seller Applications", data?.pendingSellers],
          ["Active Products", data?.activeProducts],
          ["Total Orders", data?.totalOrders],
          ["Pending Orders", data?.pendingOrders],
          ["Total Marketplace Revenue", data?.revenue],
          ["Pending Payments", data?.pendingPayments],
        ].filter(([, value]) => value !== undefined && value !== null);
        setDashboard({
          ...data,
          stats,
          recentOrders: Array.isArray(data?.recentOrders) ? data.recentOrders : [],
          pendingSellers: Array.isArray(data?.pendingSellersList) ? data.pendingSellersList : [],
          monthlySales: Array.isArray(data?.monthlySales) ? data.monthlySales : [],
        });
      })
      .catch((error) => {
        if (active) setDashboard({ error: error instanceof Error ? error.message : "Could not load Admin data." });
      });
    return () => { active = false; };
  }, [actor, refresh, retry]);
  if (!dashboard) return <p role="status" className="admin-loading">Loading marketplace metrics…</p>;
  if (dashboard.error) return <section className="panel admin-load-error"><p className="admin-error" role="alert">{dashboard.error}</p><Button variant="secondary" onClick={() => setRetry((value) => value + 1)}>Try again</Button></section>;
  const statConfig = [
    ["Total Customers", "/admin/customers", Users, "soft-green"],
    ["Registered Sellers", "/admin/sellers", Store, "soft-blue"],
    ["Verified Sellers", "/admin/sellers", BadgeCheck, "lavender"],
    ["Pending Seller Applications", "/admin/verification", ShieldCheck, "soft-orange"],
    ["Total Products", "/admin/products", Package, "lavender"],
    ["Active Products", "/admin/products", Package, "lavender"],
    ["Total Orders", "/admin/orders", ShoppingCart, "soft-blue"],
    ["Pending Orders", "/admin/orders", ShoppingCart, "soft-blue"],
    ["Total Marketplace Revenue", "/admin/reports", IndianRupee, "soft-green"],
    ["Pending Support Tickets", "/admin/complaints", MessageSquareWarning, "soft-orange"],
    ["Pending Payments", "/admin/orders", CreditCard, "soft-orange"],
  ];
  const statValue = new Map(dashboard.stats);
  const liveStats = isBackendSession();
  const pendingVerificationCount = statValue.get("Pending Seller Applications") ?? 0;
  const pendingProductCount = statValue.get("Pending Products") ?? 0;
  const unresolvedComplaints = statValue.get("Pending Support Tickets") ?? 0;
  const displayDate = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date());
  const since = Date.now() - chartPeriod * 24 * 60 * 60 * 1000;
  const salesItems = liveStats
    ? chartPeriod === 180
      ? (dashboard.monthlySales || []).map((item) => ({ label: item.month, value: Number(item.amount) || 0 }))
      : (dashboard.salesTrend || []).filter((item) => new Date(item.period).getTime() >= since).map((item) => ({
        label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(item.period)),
        value: Number(item.value) || 0,
      }))
    : chartPeriod === 180
      ? (dashboard.monthlySales || []).map((item) => ({ label: item.month, value: Number(item.amount) || 0 }))
      : [];
  const customerGrowthItems = liveStats
    ? chartPeriod === 180
      ? (dashboard.monthlyCustomerGrowth || []).map((item) => ({ label: item.month, value: Number(item.count) || 0 }))
      : (dashboard.customerGrowth || []).filter((item) => new Date(item.period).getTime() >= since).map((item) => ({
          label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(item.period)),
          value: Number(item.value) || 0,
        }))
    : (dashboard.customerGrowth || []).map((item) => ({
        label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(item.period)),
        value: Number(item.value) || 0,
      }));
  const orderStatistics = dashboard.orderStatistics || [];
  const categoryPerformance = dashboard.categoryPerformance || [];
  const quickActions = [
    ["View Customers", "/admin/customers", Users],
    ["Manage Sellers", "/admin/sellers", Store],
    ["Review Verification", "/admin/verification", ShieldCheck],
    ["Manage Products", "/admin/products", Package],
    ["View Orders", "/admin/orders", ShoppingBag],
    ["View Reports", "/admin/reports", BarChart3],
  ];

  return <div className="admin-dashboard">
    <section className="admin-welcome">
      <div className="admin-welcome-copy">
        <div className="admin-welcome-date"><CalendarDays aria-hidden="true" />{displayDate}</div>
        <h2>Welcome back, {actor.name || ADMIN_ROLE_LABELS[actor.adminRole] || "Admin"}</h2>
        <p>Here is your marketplace overview. Review activity, approvals and operations from one place.</p>
        <div className="admin-welcome-actions">
          <Link className="admin-primary-action" to="/admin/verification"><ShieldCheck aria-hidden="true" />Review verification</Link>
          <Link className="admin-secondary-action" to="/admin/reports"><BarChart3 aria-hidden="true" />View reports</Link>
        </div>
      </div>
      <div className="admin-welcome-art" aria-hidden="true">
        <div className="admin-welcome-orbit orbit-one" />
        <div className="admin-welcome-orbit orbit-two" />
        <div className="admin-welcome-icon"><ShoppingBag /></div>
      </div>
    </section>

    <section className="admin-summary-section" aria-labelledby="admin-summary-title">
      <div className="admin-section-heading">
        <div><span className="admin-section-kicker">Marketplace snapshot</span><h2 id="admin-summary-title">Key performance</h2></div>
        <span className="admin-data-caption">{liveStats ? "Live authenticated marketplace records" : "Sample Admin data"}</span>
      </div>
      <div className="admin-stat-grid">
        {statConfig.map(([label, route, Icon, tone]) => (
          <button className={`admin-stat-card ${tone}`} type="button" key={label} onClick={() => navigate(route)} aria-label={`Open ${label}`}>
            <span className="admin-stat-icon"><Icon aria-hidden="true" /></span>
            <span className="admin-stat-label">{label}</span>
            <strong>{label === "Total Marketplace Revenue" && statValue.has(label) ? formatCurrency(Number(statValue.get(label))) : statValue.get(label) ?? "—"}</strong>
            <small><span className={liveStats ? "live-dot" : "demo-dot"} />{liveStats ? "Live backend data" : "Sample data"}</small>
            <ChevronRight className="admin-stat-arrow" aria-hidden="true" />
          </button>
        ))}
      </div>
      {dashboard.revenueNote && <p className="admin-chart-note">{dashboard.revenueNote}</p>}
    </section>

    <section className="admin-attention-section" aria-labelledby="admin-attention-title">
      <div className="admin-section-heading">
        <div><span className="admin-section-kicker">Action centre</span><h2 id="admin-attention-title">Needs your attention</h2></div>
        <span className="admin-alert-count">{pendingVerificationCount + pendingProductCount + unresolvedComplaints} open items</span>
      </div>
      <div className="admin-attention-grid">
        <article><span className="attention-icon orange"><ShieldCheck /></span><div><b>Pending seller verification</b><p>{pendingVerificationCount} seller {pendingVerificationCount === 1 ? "application" : "applications"} awaiting review</p></div><Link to="/admin/verification">Review</Link></article>
        <article><span className="attention-icon lavender"><PackageCheck /></span><div><b>Pending product approvals</b><p>{pendingProductCount} products need moderation</p></div><Link to="/admin/products">View details</Link></article>
        <article><span className="attention-icon blue"><MessageSquareWarning /></span><div><b>Unresolved complaints</b><p>{unresolvedComplaints} complaints need a response</p></div><Link to="/admin/complaints">View details</Link></article>
        <article><span className="attention-icon green"><CreditCard /></span><div><b>Failed payments</b><p>No live payment feed is connected</p></div><span className="admin-unavailable">Unavailable</span></article>
        <article><span className="attention-icon orange"><ReceiptText /></span><div><b>Pending refunds</b><p>No live refund feed is connected</p></div><span className="admin-unavailable">Unavailable</span></article>
      </div>
    </section>

    <section className="admin-analytics-grid admin-live-analytics" aria-label="Marketplace analytics">
      <article className="admin-analytics-card admin-sales-card">
        <div className="panel-head"><div><span className="admin-section-kicker">Sales overview</span><h2>Revenue trend</h2></div><span className={`admin-demo-label ${liveStats ? "is-live" : ""}`}>{liveStats ? "Live payments" : "Sample data"}</span></div>
        <div className="admin-chart-filter" role="group" aria-label="Sales chart period">{[[7, "7 days"], [30, "30 days"], [180, "6 months"]].map(([days, label]) => <button key={days} type="button" className={chartPeriod === days ? "active" : ""} aria-pressed={chartPeriod === days} onClick={() => setChartPeriod(days)}>{label}</button>)}</div>
        <AdminBarChart items={salesItems} formatter={formatCurrency} emptyMessage={liveStats ? "No successful payment records for this period." : "The sample revenue series is available for the six-month view."} />
        {!liveStats && <p className="admin-chart-note">Illustrative sample data only; not live marketplace revenue.</p>}
      </article>
      <article className="admin-analytics-card"><div className="panel-head"><div><span className="admin-section-kicker">Customer growth</span><h2>New customer registrations</h2></div></div><AdminBarChart items={customerGrowthItems} emptyMessage={liveStats ? "No customer registrations in this period." : "Historical sample growth is unavailable."} /></article>
      <article className="admin-analytics-card"><div className="panel-head"><div><span className="admin-section-kicker">Order statistics</span><h2>Orders by status</h2></div></div><AdminBarChart items={orderStatistics.map((item) => ({ label: item.status, value: Number(item.count) || 0 }))} emptyMessage="No order records are available." /></article>
      <article className="admin-analytics-card"><div className="panel-head"><div><span className="admin-section-kicker">Category performance</span><h2>Sales by category</h2></div></div><AdminBarChart items={categoryPerformance.map((item) => ({ label: item.name, value: Number(item.sales) || 0 }))} formatter={formatCurrency} emptyMessage="No paid product sales are available by category." /></article>
    </section>

    <section className="admin-activity-grid">
      <article className="admin-table-card">
        <div className="panel-head"><div><span className="admin-section-kicker">Latest transactions</span><h2>Recent orders</h2></div><Link to="/admin/orders">View all</Link></div>
        <Table columns={[
          { label: "Order", key: "id" },
          { label: "Customer", key: "customer" },
          { label: "Status", render: (row) => <Status value={row.status} /> },
          { label: "Date", render: (row) => row.date ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(row.date)) : "—" },
          { label: "Total", render: (row) => formatCurrency(Number(row.total || 0)) },
        ]} rows={dashboard.recentOrders} />
      </article>
      <article className="admin-table-card">
        <div className="panel-head"><div><span className="admin-section-kicker">Registration queue</span><h2>Seller activity</h2></div><Link to="/admin/verification">Review</Link></div>
        <Table columns={[
          { label: "Business", key: "businessName" },
          { label: "Status", render: (row) => <Status value={row.status} /> },
          { label: "Submitted", render: (row) => row.joinedAt ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(row.joinedAt)) : "—" },
        ]} rows={dashboard.pendingSellers} empty="No pending seller verifications." />
      </article>
    </section>

    <section className="admin-quick-actions" aria-labelledby="admin-quick-title">
      <div className="admin-section-heading"><div><span className="admin-section-kicker">Shortcuts</span><h2 id="admin-quick-title">Quick actions</h2></div></div>
      <div className="admin-quick-grid">{quickActions.map(([label, route, Icon]) => <Link key={label} to={route}><span><Icon /></span>{label}<ChevronRight /></Link>)}</div>
    </section>
  </div>;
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
  const [retryRevision, setRetryRevision] = useState(0);
  const { records, loading, error } = useAdminDirectory(listAdminCustomers, live, revision + retryRevision);
  const customers = live ? records : adminService.getCustomers(actor);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [sortBy, setSortBy] = useState("registered-desc");
  const [page, setPage] = useState(1);
  const [actionMenuId, setActionMenuId] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [suspendCustomer, setSuspendCustomer] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [suspensionNotes, setSuspensionNotes] = useState("");
  const [customerDetails, setCustomerDetails] = useState(null);
  const [reactivateCustomer, setReactivateCustomer] = useState(null);
  const pageSize = 10;
  const canManageEliteMembership = ["super_admin", "operations_admin"].includes(actor?.adminRole);

  useEffect(() => {
    if (!loading && !error && (live ? records.length || records.length === 0 : customers.length >= 0)) {
      setLastUpdated(new Date());
    }
  }, [loading, error, records.length, live]);

  const normalizeStatus = (status) => String(status || "").toLowerCase();
  const matchingCustomers = customers.filter((customer) => {
    const matchesSearch = matchesDirectorySearch(search, [customer.id, customer.name, customer.email, customer.city], customer.mobile);
    const matchesStatus = statusFilter === "all" || customer.status === statusFilter;
    const matchesCity = !cityFilter || String(customer.city || "").toLowerCase().includes(cityFilter.toLowerCase());
    const matchesDate = !dateFilter || (customer.registeredAt && String(customer.registeredAt).slice(0, 10) === dateFilter);
    return matchesSearch && matchesStatus && matchesCity && matchesDate;
  });
  const sortedCustomers = [...matchingCustomers].sort((left, right) => {
    if (sortBy === "name-asc") return String(left.name || "").localeCompare(String(right.name || ""));
    if (sortBy === "name-desc") return String(right.name || "").localeCompare(String(left.name || ""));
    if (sortBy === "orders-desc") return Number(right.orders || 0) - Number(left.orders || 0);
    if (sortBy === "registered-asc") return new Date(left.registeredAt || 0) - new Date(right.registeredAt || 0);
    return new Date(right.registeredAt || 0) - new Date(left.registeredAt || 0);
  });
  const totalPages = Math.max(1, Math.ceil(sortedCustomers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedCustomers = sortedCustomers.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const activeCount = customers.filter((customer) => normalizeStatus(customer.status) === "active").length;
  const blockedCount = customers.filter((customer) => ["suspended", "blocked", "inactive"].includes(normalizeStatus(customer.status))).length;
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const newCount = customers.some((customer) => customer.registeredAt)
    ? customers.filter((customer) => customer.registeredAt && new Date(customer.registeredAt) >= thirtyDaysAgo).length
    : "Not Available";

  const formatDate = (value, withTime = false) => {
    if (!value) return "Not Available";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not Available";
    return new Intl.DateTimeFormat("en-IN", withTime
      ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
      : { day: "2-digit", month: "short", year: "numeric" }).format(date);
  };
  const maskMobile = (mobile) => {
    const digits = String(mobile || "").replace(/\D/g, "");
    if (!digits) return "Not Available";
    return digits.length <= 4 ? `••••${digits}` : `•••• •••• ${digits.slice(-4)}`;
  };
  const maskEmail = (email) => email ? String(email) : "Not Available";
  const initials = (name) => String(name || "Customer").split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setCityFilter("");
    setDateFilter("");
    setSortBy("registered-desc");
    setPage(1);
  }

  function exportCustomers() {
    const exportRows = sortedCustomers.map((customer) => ({
      "Customer ID": customer.id || "",
      "Full Name": customer.name || "",
      Email: customer.email || "",
      Mobile: customer.mobile || "",
      "Registration Date": customer.registeredAt ? formatDate(customer.registeredAt) : "",
      "Total Orders": Number.isFinite(Number(customer.orders)) ? Number(customer.orders) : "",
      Status: normalizeStatus(customer.status) === "suspended" ? "Blocked" : normalizeStatus(customer.status),
    }));
    if (!exportRows.length) return;
    const headers = Object.keys(exportRows[0]);
    const csv = [
      headers.join(","),
      ...exportRows.map((row) => headers.map((header) => `"${String(row[header] ?? "").replaceAll('"', '""')}"`).join(",")),
    ].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dailyMrt-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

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

  const sessionExpired = /401|403|session|unauthorized|permission|forbidden/i.test(error);

  return <section className="admin-customer-page">
    <div className="admin-customer-page-header">
      <div><span className="admin-section-kicker">User management</span><h2>Customers</h2><p>Review customer accounts, registration details and account status.</p></div>
      <div className="admin-customer-header-actions">
        <button className="admin-secondary-button" type="button" onClick={() => setRetryRevision((value) => value + 1)} disabled={loading}><RefreshCw className={loading ? "is-spinning" : ""} />Refresh</button>
        <button className="admin-primary-button" type="button" onClick={exportCustomers} disabled={!sortedCustomers.length}><Download />Export Customers</button>
      </div>
    </div>
    <div className="admin-customer-meta"><span>{live ? "Live backend accounts" : "Sample customer records"}</span>{lastUpdated && <span>Last updated {formatDate(lastUpdated, true)}</span>}</div>

    {loading && live && <div className="admin-customer-skeleton" role="status" aria-label="Loading customers">
      <div className="admin-summary-skeleton" />{[1,2,3,4].map((item) => <div className="admin-card-skeleton" key={item} />)}
      <div className="admin-table-skeleton"><i /><i /><i /><i /><i /></div>
    </div>}

    {!loading && error && <div className="admin-api-error" role="alert">
      <span><CircleAlert /></span><div><h3>{sessionExpired ? "Your session needs attention" : "Customers could not be loaded"}</h3><p>{sessionExpired ? "Your session may have expired or the account may no longer have permission to view customers." : error}</p></div>
      <button type="button" className="admin-secondary-button" onClick={() => sessionExpired ? window.location.assign("/admin/login") : setRetryRevision((value) => value + 1)}>{sessionExpired ? "Sign in again" : "Try again"}</button>
    </div>}

    {!loading && !error && <>
      <div className="admin-customer-summary">
        <article className="soft-blue"><span><Users /></span><div><small>Total Customers</small><strong>{customers.length}</strong><p>Authorized customer records</p></div></article>
        <article className="soft-green"><span><BadgeCheck /></span><div><small>Active Customers</small><strong>{activeCount}</strong><p>Currently active accounts</p></div></article>
        <article className="lavender"><span><UserRound /></span><div><small>New Customers</small><strong>{newCount}</strong><p>Registered in the last 30 days</p></div></article>
        <article className="soft-red"><span><CircleAlert /></span><div><small>Blocked Customers</small><strong>{blockedCount}</strong><p>Suspended or inactive accounts</p></div></article>
      </div>

      <div className="admin-customer-directory">
        <div className="admin-customer-filter-bar">
          <label className="admin-customer-search"><Search /><span className="sr-only">Search customers</span><input type="search" placeholder="Search name, ID or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
          <label className="admin-customer-filter"><span>Status</span><select aria-label="Filter customers by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Blocked</option></select></label>
          <label className="admin-customer-filter"><span>City</span><input type="text" aria-label="Filter customers by city" placeholder={customers.some((customer) => customer.city) ? "City" : "City not in API"} value={cityFilter} onChange={(event) => { setCityFilter(event.target.value); setPage(1); }} disabled={!customers.some((customer) => customer.city)} /></label>
          <label className="admin-customer-filter"><span>Registered</span><input type="date" aria-label="Filter customers by registration date" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value); setPage(1); }} /></label>
          <label className="admin-customer-filter"><span>Sort</span><select aria-label="Sort customers" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="registered-desc">Newest first</option><option value="registered-asc">Oldest first</option><option value="name-asc">Name A-Z</option><option value="name-desc">Name Z-A</option><option value="orders-desc">Most orders</option></select></label>
          <button type="button" className="admin-clear-filter" onClick={clearFilters}>Clear Filters</button>
        </div>

        <div className="admin-customer-results-heading"><b>{matchingCustomers.length} {matchingCustomers.length === 1 ? "customer" : "customers"}</b>{matchingCustomers.length > pageSize && <span>Showing {(safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, matchingCustomers.length)} of {matchingCustomers.length}</span>}</div>

        {!sortedCustomers.length ? <div className="admin-customer-empty"><span><Users /></span><h3>{customers.length ? "No matching customers" : "No customers found"}</h3><p>{customers.length ? "Try changing or clearing your search and filters." : "No authorized customer records are currently available."}</p>{customers.length > 0 && <button type="button" className="admin-secondary-button" onClick={clearFilters}>Clear Filters</button>}</div> : <>
          <div className="admin-customer-table-wrap">
            <table className="admin-customer-table">
              <thead><tr><th>Customer</th><th>Customer ID</th><th>Email</th><th>Mobile</th><th>City</th><th>Registered</th><th>Orders</th><th>Elite membership</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{pagedCustomers.map((customer) => {
                const status = normalizeStatus(customer.status);
                const blocked = ["suspended", "blocked", "inactive"].includes(status);
                return <tr key={customer.id}>
                  <td><button className="admin-customer-person" type="button" onClick={() => setCustomerDetails(customer)}><span className="admin-customer-avatar">{initials(customer.name)}</span><span><b>{customer.name || "Unnamed customer"}</b><small>View profile</small></span></button></td>
                  <td><span className="admin-customer-id">{customer.id || "Not Available"}</span></td>
                  <td>{maskEmail(customer.email)}</td>
                  <td>{maskMobile(customer.mobile)}</td>
                  <td>{customer.city || "Not Available"}</td>
                  <td>{formatDate(customer.registeredAt)}</td>
                  <td>{Number.isFinite(Number(customer.orders)) ? Number(customer.orders) : "Not Available"}</td>
                  <td>{live
                    ? <select
                      aria-label={`Elite membership status for ${customer.name}`}
                      value={customer.eliteMembershipStatus || "NOT_ENROLLED"}
                      disabled={!canManageEliteMembership}
                      onChange={(event) => run(
                        () => updateAdminEliteMembership(customer.id, event.target.value),
                        () => setRetryRevision((value) => value + 1),
                      )}
                    >
                      {customer.eliteMembershipStatus === "PENDING_APPROVAL" && <option value="PENDING_APPROVAL" disabled>Pending approval</option>}
                      <option value="NOT_ENROLLED">Not enrolled</option>
                      <option value="ACTIVE">Active</option>
                      <option value="SUSPENDED">Suspended</option>
                    </select>
                    : "Unavailable in demo records"}</td>
                  <td><span className={`admin-account-status ${blocked ? "blocked" : "active"}`}><i />{blocked ? "Blocked" : "Active"}</span></td>
                  <td className="admin-customer-action-cell"><button className="admin-customer-menu-button" type="button" aria-label={`Actions for ${customer.name}`} aria-expanded={actionMenuId === customer.id} onClick={() => setActionMenuId((value) => value === customer.id ? "" : customer.id)}><MoreVertical /></button>
                    {actionMenuId === customer.id && <div className="admin-customer-action-menu" role="menu">
                      <button type="button" role="menuitem" onClick={() => { setCustomerDetails(customer); setActionMenuId(""); }}><UserRound />View Customer</button>
                      <Link role="menuitem" to="/admin/orders" onClick={() => setActionMenuId("")}><ShoppingBag />View Orders</Link>
                      <Link role="menuitem" to="/admin/complaints" onClick={() => setActionMenuId("")}><MessageSquareWarning />View Complaints</Link>
                      {blocked
                        ? <button type="button" role="menuitem" onClick={() => { setReactivateCustomer(customer); setActionMenuId(""); }}><BadgeCheck />Unblock Account</button>
                        : <button type="button" role="menuitem" className="danger" onClick={() => { setSuspendCustomer(customer); setSuspensionReason(""); setSuspensionNotes(""); setActionMenuId(""); }}><CircleAlert />Block Account</button>}
                    </div>}
                  </td>
                </tr>;
              })}</tbody>
            </table>
          </div>

          <div className="admin-customer-mobile-list">{pagedCustomers.map((customer) => {
            const blocked = ["suspended", "blocked", "inactive"].includes(normalizeStatus(customer.status));
            return <article className="admin-customer-mobile-card" key={customer.id}>
              <button className="admin-customer-mobile-person" type="button" onClick={() => setCustomerDetails(customer)}><span className="admin-customer-avatar">{initials(customer.name)}</span><span><b>{customer.name || "Unnamed customer"}</b><small>{customer.email || "Email not available"}</small></span></button>
              <div className="admin-customer-mobile-status"><span className={`admin-account-status ${blocked ? "blocked" : "active"}`}><i />{blocked ? "Blocked" : "Active"}</span><button type="button" aria-label={`Actions for ${customer.name}`} onClick={() => setActionMenuId((value) => value === customer.id ? "" : customer.id)}><MoreVertical /></button></div>
              {actionMenuId === customer.id && <div className="admin-customer-mobile-actions" role="menu"><button type="button" onClick={() => { setCustomerDetails(customer); setActionMenuId(""); }}>View Customer</button><Link to="/admin/orders" onClick={() => setActionMenuId("")}>View Orders</Link><Link to="/admin/complaints" onClick={() => setActionMenuId("")}>View Complaints</Link>{blocked ? <button type="button" onClick={() => { setReactivateCustomer(customer); setActionMenuId(""); }}>Unblock Account</button> : <button type="button" onClick={() => { setSuspendCustomer(customer); setSuspensionReason(""); setSuspensionNotes(""); setActionMenuId(""); }}>Block Account</button>}</div>}
              <dl><div><dt>Customer ID</dt><dd>{customer.id || "Not Available"}</dd></div><div><dt>Mobile</dt><dd>{maskMobile(customer.mobile)}</dd></div><div><dt>City</dt><dd>{customer.city || "Not Available"}</dd></div><div><dt>Registered</dt><dd>{formatDate(customer.registeredAt)}</dd></div><div><dt>Orders</dt><dd>{Number.isFinite(Number(customer.orders)) ? Number(customer.orders) : "Not Available"}</dd></div><div><dt>Elite membership</dt><dd>{live ? <select aria-label={`Elite membership status for ${customer.name}`} value={customer.eliteMembershipStatus || "NOT_ENROLLED"} disabled={!canManageEliteMembership} onChange={(event) => run(() => updateAdminEliteMembership(customer.id, event.target.value), () => setRetryRevision((value) => value + 1))}>{customer.eliteMembershipStatus === "PENDING_APPROVAL" && <option value="PENDING_APPROVAL" disabled>Pending approval</option>}<option value="NOT_ENROLLED">Not enrolled</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select> : "Unavailable in demo records"}</dd></div></dl>
            </article>;
          })}</div>
        </>}

        {sortedCustomers.length > pageSize && <nav className="admin-customer-pagination" aria-label="Customer directory pagination"><button type="button" disabled={safePage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Previous page"><ChevronLeft /></button><span>Page {safePage} of {totalPages}</span><button type="button" disabled={safePage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} aria-label="Next page"><ChevronRight /></button></nav>}
      </div>
    </>}

    <ReasonActionModal open={Boolean(suspendCustomer)} onClose={closeSuspension} title={`Block ${suspendCustomer?.name || "customer"}?`} actionLabel="Confirm block" idPrefix="customer-suspension" reasons={CUSTOMER_SUSPENSION_REASONS} reason={suspensionReason} notes={suspensionNotes} onReasonChange={setSuspensionReason} onNotesChange={setSuspensionNotes} onSubmit={submitSuspension} />
    <Modal open={Boolean(reactivateCustomer)} onClose={() => setReactivateCustomer(null)} title={`Unblock ${reactivateCustomer?.name || "customer"}?`}>
      <p>This restores the customer's active account status through the existing authorized account-management function.</p>
      <div className="customer-modal-actions"><Button variant="secondary" onClick={() => setReactivateCustomer(null)}>Cancel</Button><Button onClick={confirmReactivation}>Confirm unblock</Button></div>
    </Modal>
    <UiDrawer open={Boolean(customerDetails)} onClose={() => setCustomerDetails(null)} title={customerDetails ? `${customerDetails.name || "Customer"} profile` : "Customer details"}>
      {customerDetails && <div className="admin-customer-detail">
        <section className="admin-customer-detail-profile"><span className="admin-customer-detail-avatar">{initials(customerDetails.name)}</span><div><h3>{customerDetails.name || "Unnamed customer"}</h3><p>{customerDetails.id || "Customer ID not available"}</p><span className={`admin-account-status ${["suspended","blocked","inactive"].includes(normalizeStatus(customerDetails.status)) ? "blocked" : "active"}`}><i />{["suspended","blocked","inactive"].includes(normalizeStatus(customerDetails.status)) ? "Blocked" : "Active"}</span></div></section>
        <dl className="admin-customer-detail-grid"><div><dt>Registered email</dt><dd>{maskEmail(customerDetails.email)}</dd></div><div><dt>Mobile number</dt><dd>{maskMobile(customerDetails.mobile)}</dd></div><div><dt>City</dt><dd>{customerDetails.city || "Not Available"}</dd></div><div><dt>Registration date</dt><dd>{formatDate(customerDetails.registeredAt)}</dd></div><div><dt>Total orders</dt><dd>{Number.isFinite(Number(customerDetails.orders)) ? Number(customerDetails.orders) : "Not Available"}</dd></div><div><dt>Total spending</dt><dd>Not Available</dd></div></dl>
        <section className="admin-customer-detail-section"><h3>Order history</h3><p>{customerDetails.orders ? "Backend order records are available in Order Management, but customer-specific history is not included in this API response." : "No order count is available in this account record."}</p><Link className="admin-detail-link" to="/admin/orders">Open Order Management<ChevronRight /></Link></section>
        <section className="admin-customer-detail-section"><h3>Returns and refunds</h3><p>Not Available — customer-specific history is not included in this API response.</p></section>
        <section className="admin-customer-detail-section"><h3>Saved addresses</h3><p>Not Available — the Admin customer API does not expose saved addresses.</p></section>
        <section className="admin-customer-detail-section"><h3>Complaints and support</h3><p>Customer-specific support history is not included in this API response.</p><Link className="admin-detail-link" to="/admin/complaints">Open Complaints<ChevronRight /></Link></section>
        <section className="admin-customer-detail-section"><h3>Ratings and reviews</h3><p>Not Available — customer-specific review history is not included in this API response.</p></section>
        <section className="admin-customer-detail-section"><h3>Account activity</h3>{customerDetails.suspension ? <dl className="admin-customer-suspension-detail"><div><dt>Status reason</dt><dd>{customerDetails.suspension.reason}</dd></div><div><dt>Notes</dt><dd>{customerDetails.suspension.notes || "No additional notes."}</dd></div><div><dt>Admin</dt><dd>{customerDetails.suspension.admin || "Not Available"}</dd></div><div><dt>Updated</dt><dd>{formatDate(customerDetails.suspension.date, true)}</dd></div></dl> : <p>No account suspension or reactivation activity is recorded for this customer.</p>}</section>
      </div>}
    </UiDrawer>
  </section>;
}

function BusinessActivationQueue({ run, revision }) {
  const { records, loading, error } = useAdminDirectory(
    listAdminBusinessActivationRequests,
    true,
    revision,
  );
  const [selectedId, setSelectedId] = useState("");
  const [decisionReason, setDecisionReason] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [previewUrls, setPreviewUrls] = useState({});
  const previewUrlRefs = useRef(new Set());
  const selected = records.find((business) => business.id === selectedId)
    || records[0]
    || null;

  useEffect(() => () => {
    previewUrlRefs.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlRefs.current.clear();
  }, []);

  async function openDocument(document, sellerId) {
    setDocumentError("");
    try {
      const blob = await getAdminVerificationDocument(sellerId, document.id);
      const url = URL.createObjectURL(blob);
      previewUrlRefs.current.add(url);
      setPreviewUrls((current) => ({ ...current, [document.id]: url }));
    } catch (previewError) {
      setDocumentError(
        previewError instanceof Error
          ? previewError.message
          : "Could not open this private document.",
      );
    }
  }

  function decide(decision) {
    if (!selected) return;
    run(
      () => reviewAdminBusinessActivation(
        selected.id,
        decision,
        decision === "reject" ? decisionReason.trim() : undefined,
      ),
      () => setDecisionReason(""),
    );
  }

  const requiredDocuments = selected?.documents.filter(
    (document) => document.required && document.current,
  ) || [];
  const canApprove = Boolean(
    selected
    && selected.seller.accountStatus === "active"
    && selected.seller.verificationStatus === "approved"
    && requiredDocuments.length > 0
    && requiredDocuments.every((document) => document.status === "approved"),
  );
  const approvalBlockers = selected
    ? [
        selected.seller.accountStatus !== "active"
          ? `Seller account is ${selected.seller.accountStatus}.`
          : "",
        selected.seller.verificationStatus !== "approved"
          ? `Seller verification is ${selected.seller.verificationStatus}.`
          : "",
        ...requiredDocuments
          .filter((document) => document.status !== "approved")
          .map((document) => `${document.name} is ${document.status}.`),
      ].filter(Boolean)
    : [];

  if (loading) {
    return <section className="panel"><h2>Business activation requests</h2><p role="status">Loading pending requests…</p></section>;
  }
  if (error) {
    return <section className="panel"><h2>Business activation requests</h2><p className="admin-error" role="alert">{error}</p></section>;
  }

  return <div className="admin-stack">
    <section className="panel" id="business-activation">
      <div className="panel-head"><h2>Business activation requests</h2><span>{records.length} pending</span></div>
      <p className="admin-help">Business activation is separate from seller verification and product approval. Approving a business does not activate any products.</p>
      {records.length
        ? <Table columns={[
            { label: "Business", render: (row) => <><b>{row.name}</b><small className="admin-cell-subtitle">{row.id}</small></> },
            { label: "Seller", render: (row) => <>{row.seller.name}<small className="admin-cell-subtitle">{row.seller.email}</small></> },
            { label: "Seller verification", render: (row) => <Status value={row.seller.verificationStatus} /> },
            { label: "Requested", render: (row) => row.activationRequestedAt ? new Date(row.activationRequestedAt).toLocaleString() : "—" },
            { label: "Review", render: (row) => <Button type="button" variant="secondary" onClick={() => setSelectedId(row.id)}>{selected?.id === row.id ? "Selected" : "Review"}</Button> },
          ]} rows={records} />
        : <p className="admin-help">No business activation requests are awaiting review.</p>}
    </section>

    {selected && <section className="panel">
      <div className="panel-head"><h2>{selected.name}</h2><Status value="Pending review" /></div>
      <dl className="seller-detail-grid">
        <div><dt>Business type</dt><dd>{selected.businessType || "Not provided"}</dd></div>
        <div><dt>Owner</dt><dd>{selected.ownerName || selected.seller.name}</dd></div>
        <div><dt>Seller account</dt><dd>{selected.seller.accountStatus}</dd></div>
        <div><dt>Seller verification</dt><dd>{selected.seller.verificationStatus}</dd></div>
        <div><dt>Business description</dt><dd>{selected.description || "Not provided"}</dd></div>
        <div><dt>Categories</dt><dd>{selected.categories.map((category) => `${category.parentName ? `${category.parentName} / ` : ""}${category.name}${category.active ? "" : " (inactive)"}`).join(", ") || "Not provided"}</dd></div>
        <div><dt>Address</dt><dd>{[selected.addressLine, selected.area, selected.city, selected.district, selected.state, selected.postalCode].filter(Boolean).join(", ") || "Not provided"}</dd></div>
        <div><dt>Pickup address</dt><dd>{selected.pickupAddress || "Not provided"}</dd></div>
        <div><dt>Business phone</dt><dd>{selected.businessPhone || selected.ownerPhone || selected.seller.phone || "Not provided"}</dd></div>
        <div><dt>Business email</dt><dd>{selected.email || selected.seller.email || "Not provided"}</dd></div>
        <div><dt>WhatsApp</dt><dd>{selected.whatsapp || "Not provided"}</dd></div>
        <div><dt>Year established</dt><dd>{selected.yearEstablished || "Not provided"}</dd></div>
        <div className="seller-detail-wide"><dt>Opening hours</dt><dd>{selected.openingHours ? JSON.stringify(selected.openingHours) : "Not provided"}</dd></div>
        <div><dt>Requested</dt><dd>{selected.activationRequestedAt ? new Date(selected.activationRequestedAt).toLocaleString() : "—"}</dd></div>
      </dl>

      <h3>Seller compliance documents</h3>
      {selected.documents.length
        ? <div className="admin-document-list">{selected.documents.map((document) => {
            const previewUrl = previewUrls[document.id];
            return <article className="admin-document" key={document.id}>
              <div className="admin-document-heading">
                <div><h3>{document.name}{document.required ? " · Required" : ""} · v{document.version}</h3>
                  <span>{document.current ? "Current version" : "Superseded version"}{document.reviewerName ? ` · Reviewed by ${document.reviewerName}` : ""}{document.reviewedAt ? ` · ${new Date(document.reviewedAt).toLocaleString()}` : ""}</span></div>
                <Status value={document.status.replaceAll("_", " ")} />
              </div>
              {document.reason && <p className="admin-reason">{document.reason}</p>}
              <div className="admin-actions">
                {previewUrl
                  ? <a className="button secondary" href={previewUrl} target="_blank" rel="noopener noreferrer">Open private document</a>
                  : <Button type="button" variant="secondary" onClick={() => openDocument(document, selected.seller.id)}>View private document</Button>}
                {document.required && document.current && document.status !== "approved" && <Button
                  type="button"
                  variant="secondary"
                  disabled={!previewUrl}
                  onClick={() => run(() => reviewAdminSellerDocument(selected.seller.id, document.id, "approved"))}
                >
                  Approve document
                </Button>}
              </div>
            </article>;
          })}</div>
        : <p className="admin-help">No seller documents are attached to this business.</p>}
      {documentError && <p className="admin-error" role="alert">{documentError}</p>}
      <p className="admin-help"><Link to={`/admin/verification?seller=${encodeURIComponent(selected.seller.id)}`}>Open seller verification and document review</Link></p>

      {approvalBlockers.length > 0 && <p className="admin-error" role="alert">Approval blocked: {approvalBlockers.join(" ")}</p>}
      <label className="admin-field">Reason (required to reject)<textarea maxLength={1000} value={decisionReason} onChange={(event) => setDecisionReason(event.target.value)} /></label>
      <div className="admin-actions">
        <Button type="button" disabled={!canApprove} onClick={() => decide("approve")}>Approve business activation</Button>
        <Button type="button" variant="danger" disabled={!decisionReason.trim()} onClick={() => decide("reject")}>Reject request</Button>
      </div>
    </section>}
  </div>;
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
    {live && <BusinessActivationQueue run={run} revision={revision} />}
    <section className="panel">
      <div className="panel-head"><h2>Seller directory</h2><span>{live ? "Live backend accounts" : "Sample seller records"}</span></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      { live && loading && <p role="status">Loading seller accounts…</p>}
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
            <div><dt>Seller account</dt><dd>{statusLabels[selectedSeller.sellerAccountStatus] || selectedSeller.sellerAccountStatus || "Unknown"}</dd></div>
            <div><dt>Seller verification</dt><dd>{statusLabels[selectedSeller.sellerVerificationStatus] || selectedSeller.sellerVerificationStatus || "Unknown"}</dd></div>
            <div><dt>Business status</dt><dd>{statusLabels[selectedSeller.businessStatus] || selectedSeller.businessStatus || "Unknown"}</dd></div>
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
    && selected.requirements.every((item) => {
      if (item.multiple) {
        const submittedDocuments = selected.documents.filter(
          (document) =>
            document.type === item.type &&
            document.submissionId === selected.id,
        );
        if (submittedDocuments.length) {
          return submittedDocuments.every(
            (document) => document.status === "approved",
          );
        }
      }
      return latestDocuments.get(item.type)?.status === "approved";
    });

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
  if (error) return <section className="panel"><h2>Seller verification queue</h2><p className="admin-error" role="alert">{error}</p><Button type="button" variant="secondary" onClick={() => run(async () => {}, undefined)}>Try again</Button></section>;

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
  const live = isBackendSession();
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
  if (live) {
    return <section className="panel">
      <div className="panel-head"><h2>Seller verification queue</h2><span>{seller?.status ? statusLabels[seller.status] || seller.status : "Live records"}</span></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading && <p role="status">Loading seller accounts…</p>}
      {!loading && !error && sellers.length === 0 && <p className="admin-help">No seller accounts are available.</p>}
      {!loading && !error && sellers.length > 0 && <>
        <Select id="admin-seller-select" label="Select seller" value={sellerId} onChange={(event) => setSellerId(event.target.value)} options={sellers.map((item) => ({ value: item.id, label: `${item.businessName} · ${statusLabels[item.status] || item.status}` }))} />
        {seller && <div className="admin-record-summary">
          <div><span>Seller</span><b>{seller.name}</b></div>
          <div><span>Business</span><b>{seller.businessName || "Not provided"}</b></div>
          <div><span>Email</span><b>{seller.email}</b></div>
          <div><span>Mobile</span><b>{seller.phoneNumber || "Not provided"}</b></div>
          <div><span>Seller type</span><b>{SELLER_TYPES[normalizeSellerType(seller.sellerType)]?.label || seller.type}</b></div>
          <div><span>Product categories</span><b>{seller.selectedProductTypes.map((id) => PRODUCT_TYPES[id]?.label || id).join(", ") || "None"}</b></div>
          <div><span>Verification status</span><b>{statusLabels[seller.status] || seller.status}</b></div>
          <div><span>Registered</span><b>{seller.submittedAt ? new Date(seller.submittedAt).toLocaleString() : "—"}</b></div>
        </div>}
        {seller && <>
          <h3>Seller Verification &amp; Agreements</h3>
          <p className="admin-help">Selected subcategories: {Object.entries(seller.selectedSubcategories || {}).flatMap(([category, values]) => (values || []).map((value) => `${PRODUCT_TYPES[category]?.label || category}: ${value}`)).join(" · ") || "No subcategories recorded"}</p>
          <p className="admin-help">Signature status: {seller.signatureStatus || "NOT_STARTED"}. Approval requires a verified provider signature.</p>
          {seller.signatureData && <section className="admin-seller-signature"><h3>Captured seller signature</h3><p>Agreement {seller.signatureReference || "—"} · {seller.signatureCapturedAt ? new Date(seller.signatureCapturedAt).toLocaleString("en-IN") : "Date unavailable"} · {seller.signatureStatus === "VERIFIED" ? "Provider verified" : "Prototype capture; not verified"}</p><img src={seller.signatureData} alt={`Signature captured for ${seller.name}`} /></section>}
          <div className="admin-document-list">{(seller.documents || []).map((doc) => <article className="admin-document" key={doc.id}>
            <div className="admin-document-heading"><div><h3>{doc.documentName || doc.label}</h3><span>{doc.fileName || doc.files?.map((file) => file.name).join(", ") || "Uploaded document"}</span></div><Status value={statusLabels[doc.status] || doc.status} /></div>
            {doc.adminRemarks && <p className="admin-reason">{doc.adminRemarks}</p>}
            <label className="admin-field">Correction or rejection reason<textarea value={reasonByDocument[doc.id] || ""} onChange={(event) => setReasonByDocument((old) => ({ ...old, [doc.id]: event.target.value }))} /></label>
            <div className="admin-actions"><Button variant="secondary" onClick={async () => { try { const file = await downloadAdminSellerDocument(seller.id, doc.id); const url = URL.createObjectURL(file); const link = document.createElement("a"); link.href = url; link.download = doc.fileName || doc.documentName || "seller-document"; link.click(); URL.revokeObjectURL(url); } catch (downloadError) { run(() => Promise.reject(downloadError)); } }}>View / download</Button><Button variant="secondary" onClick={() => run(() => reviewAdminSellerDocument(seller.id, doc.id, "approved"))}>Approve</Button><Button variant="secondary" disabled={!reasonByDocument[doc.id]?.trim()} onClick={() => run(() => reviewAdminSellerDocument(seller.id, doc.id, "changes_requested", reasonByDocument[doc.id]))}>Request correction</Button><Button variant="danger" disabled={!reasonByDocument[doc.id]?.trim()} onClick={() => run(() => reviewAdminSellerDocument(seller.id, doc.id, "rejected", reasonByDocument[doc.id]))}>Reject</Button></div>
          </article>)}</div>
        </>}
      </>}
    </section>;
  }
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

function ProductModeration({ actor, run, revision }) {
  const live = isBackendSession();
  const [products, setProducts] = useState(() => live ? [] : adminService.getProducts(actor));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reasons, setReasons] = useState({});
  const [collectionTiers, setCollectionTiers] = useState({});
  useEffect(() => {
    if (!live) {
      setProducts(adminService.getProducts(actor));
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError("");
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
  }, [actor, live, revision]);
  if (loading) return <p role="status">Loading products…</p>;
  if (error) return <p className="admin-error" role="alert">{error}</p>;
  function moderate(row, status) {
    return live
      ? updateAdminProductStatus(row.id, status, status === "rejected" ? reasons[row.id] || "" : "", row.updatedAt)
      : adminService.moderateProduct(row.id, status, reasons[row.id] || "", actor);
  }
  return <section className="panel"><h2>Product review</h2>{live
    ? <p className="admin-help">Product approval does not publish a listing by itself. The customer catalogue also requires an active business, approved seller verification, an active seller account and an active category. Category assignment does not verify seller compliance documents.</p>
    : <><p className="admin-mock-banner" role="note">These are local sample listings. Product moderation is not connected to the production product API.</p><p className="admin-help">Products in categories requiring food-safety approval cannot be published until the seller's FSSAI document is approved.</p></>}
    <Table columns={[
      { label: "Product", render: (row) => <><b>{row.name}</b><small className="admin-cell-subtitle">{row.id}</small></> }, { label: "Seller", key: "seller" },
      { label: "Category", key: "category" }, { label: "Price", render: (row) => formatCurrency(row.price) },
      { label: live ? "Product approval" : "Status", render: (row) => <Status value={row.status} /> },
      ...(live ? [
        { label: "Collection tier", render: (row) => {
          const currentTier = row.collectionTier || "STANDARD";
          const selectedTier = collectionTiers[row.id] || currentTier;
          return <div className="admin-collection-tier">
            <select aria-label={`Collection tier for ${row.name}`} value={selectedTier} onChange={(event) => setCollectionTiers((current) => ({ ...current, [row.id]: event.target.value }))}>
              <option value="STANDARD">Standard</option>
              <option value="PREMIUM">Premium</option>
              <option value="LUXURY">Luxe</option>
            </select>
            <Button variant="secondary" disabled={selectedTier === currentTier} onClick={() => run(() => updateAdminProductCollectionTier(row.id, selectedTier, row.updatedAt))}>Save</Button>
          </div>;
        } },
        { label: "Seller verification", render: (row) => <Status value={row.sellerVerificationStatus} /> },
        { label: "Seller account", render: (row) => <Status value={row.sellerAccountStatus} /> },
        { label: "Business", render: (row) => <Status value={row.businessStatus} /> },
        { label: "Category", render: (row) => <Status value={row.categoryStatus} /> },
        { label: "Catalogue eligibility", render: (row) => row.catalogueEligible
          ? <span>Visible to customers</span>
          : <div><b>Not visible to customers</b><ul className="admin-publication-blockers">{(row.publicationBlockers || []).map((blocker) => <li key={blocker}>{blocker}</li>)}</ul>
            {row.sellerId && row.businessStatus !== "active" && <Link to="/admin/sellers#business-activation">Review business activation requests</Link>}
            {row.sellerId && row.sellerVerificationStatus !== "approved" && <Link to={`/admin/verification?seller=${encodeURIComponent(row.sellerId)}`}>Review seller verification</Link>}
            {row.sellerId && row.sellerAccountStatus !== "active" && <Link to="/admin/sellers">Review seller account</Link>}
            {row.categoryStatus !== "active" && <Link to="/admin/categories">Review category status</Link>}
          </div> },
      ] : []),
      { label: "Review action", render: (row) => {
        const pending = row.status === "pending";
        const rejectionReason = reasons[row.id] || "";
        return <div className="admin-product-actions">
          <input aria-label={`Reason for ${row.name}`} placeholder={live ? "Required reason for rejection" : "Reason if rejecting or restricting"} maxLength={1000} disabled={live && !pending} value={rejectionReason} onChange={(event) => setReasons((old) => ({ ...old, [row.id]: event.target.value }))} />
          <Button variant="secondary" disabled={!pending} onClick={() => run(() => moderate(row, "approved"))}>Approve</Button>
          <Button variant="danger" disabled={!pending || !rejectionReason.trim()} onClick={() => run(() => moderate(row, "rejected"))}>Reject</Button>
          {live
            ? <Button variant="secondary" disabled={row.status !== "approved"} onClick={() => run(() => moderate(row, "inactive"))}>Deactivate</Button>
            : <Button variant="secondary" title="Possible medicine or prescription product; seller must provide proof of lawful non-medicinal classification." onClick={() => run(() => adminService.moderateProduct(row.id, "restricted", reasons[row.id] || "Possible medicine or prescription product; seller must provide proof of lawful non-medicinal classification.", actor))}>Mark Restricted</Button>}
        </div>;
      } },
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
  <section className="panel"><h2>Marketplace categories</h2><p className="admin-mock-banner" role="note">Category changes in this interface are local sample data and do not update the customer-facing catalogue.</p><Table columns={[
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
  const live = isBackendSession();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!live) {
      setOrders(adminService.getOrders(actor));
      return undefined;
    }
    let active = true;
    listAdminOrders()
      .then((rows) => {
        if (active) setOrders(Array.isArray(rows) ? rows : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load orders.");
      });
    return () => { active = false; };
  }, [actor, live]);
  if (error) return <p className="admin-error" role="alert">{error}</p>;
  return <section className="panel"><h2>Orders</h2>{!live && <p className="admin-mock-banner" role="note">These are local sample orders. Live order records and status history are not connected to Admin.</p>}<Table columns={[
    { label: "Order", key: "id" }, { label: "Customer", key: "customer" }, { label: "Seller", key: "seller" },
    { label: "Fulfilment", key: "fulfillment" }, { label: "Order status", render: (row) => <Status value={row.status} /> },
    { label: "Payment", key: "paymentStatus" }, { label: "Date", key: "date" }, { label: "Total", render: (row) => formatCurrency(row.total) },
  ]} rows={orders} /></section>;
}

function Subscriptions({ actor }) {
  const subscriptions = adminService.getSubscriptions(actor);
  return <section className="panel"><h2>Seller subscriptions · sample records</h2><Table columns={[
    { label: "Subscription", key: "id" }, { label: "Seller", key: "seller" }, { label: "Plan", key: "plan" },
    { label: "Billing", key: "billing" }, { label: "Amount", render: (row) => formatCurrency(row.amount) },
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

  return <section className="panel"><h2>Customer support</h2><p className="admin-mock-banner" role="note">Complaint records and Help Center tickets below are browser-local samples. Ticket assignment and response history are not persisted.</p><Table columns={[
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
    <section className="panel"><h2>Monthly sales</h2><p className="admin-mock-banner" role="note">Sample figures only. The Admin Dashboard chart uses authenticated payment records when a backend session is active.</p><div className="admin-bars" aria-label="Monthly sales sample chart">{reports.monthlySales.map((item) => <div key={item.month}><span title={formatCurrency(item.amount)} style={{ height: `${Math.max(14, (item.amount / maxSales) * 100)}%` }} /><small>{item.month}</small></div>)}</div></section>
    <div className="workspace-grid">
      <section className="panel"><h2>Top products by price</h2><Table columns={[{ label: "Product", key: "name" }, { label: "Seller", key: "seller" }, { label: "Category", key: "category" }, { label: "Price", render: (row) => formatCurrency(row.price) }]} rows={reports.topProducts} /></section>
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
  const live = isBackendSession();
  const { records, loading, error } = useAdminDirectory(listAdminAuditLogs, live, 0);
  const logs = live ? records : adminService.getAuditLogs(actor);
  return <section className="panel"><h2>Audit logs</h2><p className="admin-help">{live ? "Persistent audit events from the backend; the latest 200 are shown." : "Sample in-memory audit events are lost when this page session ends."}</p>{loading && <p role="status">Loading audit logs…</p>}{error && <p className="admin-error" role="alert">{error}</p>}<Table columns={[
    { label: "Time", render: (row) => new Date(row.date).toLocaleString() }, { label: "Admin", key: "admin" }, { label: "Action", key: "action" }, { label: "Record", key: "record" }, { label: "Details", key: "details" },
  ]} rows={logs} empty={loading ? "Loading audit records…" : "No audit events are available."} /></section>;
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

function AdminFeatureUnavailable({ title, explanation }) {
  return <section className="panel admin-feature-unavailable">
    <span className="admin-section-kicker">Integration status</span>
    <h2>{title}</h2>
    <p>{explanation}</p>
    <p className="admin-help">No sample transactions or successful actions are presented as live marketplace data.</p>
  </section>;
}

export default function AdminPortal({ user, onSignOut, prescriptionRequests = [], onPrescriptionStatusChange }) {
  const location = useLocation();
  const navigate = useNavigate();
  const section = location.pathname.split("/")[2] || "overview";
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const mobileNavCloseRef = useRef(null);
  const mobileNavTriggerRef = useRef(null);
  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileNavOpen]);
  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileNavCloseRef.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; };
  }, [mobileNavOpen]);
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
    products: <ProductModeration actor={user} run={run} revision={revision} />,
    categories: <CategoryManagement actor={user} run={run} />,
    "virtual-try-on": <VirtualTryOnAnalytics onSignOut={onSignOut} />,
    orders: <Orders actor={user} />,
    subscriptions: <Subscriptions actor={user} />,
    complaints: <Complaints actor={user} run={run} />,
    reviews: <Reviews actor={user} run={run} />,
    reports: <Reports actor={user} />,
    payments: <AdminFeatureUnavailable title="Payments & Settlements" explanation="A verified transaction and settlement administration API is not connected. Read-only financial records and settlement changes are therefore unavailable here." />,
    returns: <AdminFeatureUnavailable title="Returns & Refunds" explanation="Return requests and refund authorization are not connected to an Admin workflow. Refund amounts and completion statuses are not fabricated." />,
    marketing: <AdminFeatureUnavailable title="Marketing" explanation="Homepage banners, campaigns, featured listings, partner links and category imagery do not yet have a persistent Admin content API." />,
    rewards: <AdminFeatureUnavailable title="Rewards & Coupons" explanation="Reward campaigns, vouchers and coupon administration are not connected to a persistent backend service." />,
    admins: <AdminManagement actor={user} run={run} refresh={refresh} />,
    audit: <AuditLogs actor={user} />,
    settings: <section className="panel"><h2>Admin settings</h2><p>Notification preferences, account security and marketplace policies are managed by the backend in production.</p><p className="admin-help">Demo account · {ADMIN_ROLE_LABELS[user.adminRole] || "Unassigned role"}. Frontend role checks are UX only, not a security boundary.</p></section>,
  }[section] || <section className="panel"><p>This Admin page is not available.</p></section>;
  const navGroups = [
    ["OVERVIEW", ["overview"]],
    ["CUSTOMERS & SELLERS", ["customers", "sellers", "verification"]],
    ["MARKETPLACE", ["products", "categories", "orders"]],
    ["PAYMENTS", ["payments", "returns", "subscriptions"]],
    ["CUSTOMER EXPERIENCE", ["complaints", "reviews"]],
    ["GROWTH & REPORTING", ["marketing", "rewards", "reports", "virtual-try-on"]],
    ["ADMINISTRATION", ["admins", "audit", "settings"]],
  ];
  const navIcons = {
    overview: LayoutDashboard,
    customers: Users,
    sellers: Store,
    verification: BadgeCheck,
    products: Package,
    categories: Tags,
    "virtual-try-on": ScanLine,
    orders: ShoppingBag,
    payments: CreditCard,
    returns: RefreshCw,
    marketing: Store,
    rewards: Tags,
    subscriptions: ReceiptText,
    complaints: MessageSquareWarning,
    reviews: Star,
    reports: BarChart3,
    admins: ShieldCheck,
    audit: ScrollText,
    settings: Settings,
  };
  const submitGlobalSearch = (event) => {
    event.preventDefault();
    const query = globalSearch.trim().toLowerCase();
    if (!query) return;
    const match = allowedNavigation.find((item) => item.label.toLowerCase().includes(query) || item.id.includes(query));
    if (match) {
      navigate(match.path);
      setMobileNavOpen(false);
      setGlobalSearch("");
    }
  };
  const closeMobileNav = () => {
    setMobileNavOpen(false);
    window.requestAnimationFrame(() => mobileNavTriggerRef.current?.focus());
  };

  return <div className={`admin-app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
    {mobileNavOpen && <button className="admin-mobile-backdrop" type="button" aria-label="Close navigation" onClick={closeMobileNav} />}
    <aside className={`admin-sidebar ${mobileNavOpen ? "mobile-open" : ""}`} aria-label="Admin portal navigation" role={mobileNavOpen ? "dialog" : undefined} aria-modal={mobileNavOpen ? "true" : undefined}>
      <div className="admin-sidebar-brand">
        <Logo className="workspace-brand" to="/admin" ariaLabel="DailyMrt Admin Dashboard" />
        <button ref={mobileNavCloseRef} className="admin-sidebar-mobile-close" type="button" onClick={closeMobileNav} aria-label="Close navigation"><X /></button>
      </div>
      <div className="admin-sidebar-hub"><span>Admin Hub</span></div>
      <nav className="admin-nav" aria-label="Admin navigation">
        {navGroups.map(([groupName, ids]) => {
          const items = allowedNavigation.filter((item) => ids.includes(item.id));
          if (!items.length) return null;
          return <div className="admin-nav-group" key={groupName}>
            <span className="admin-nav-group-label">{groupName}</span>
            {items.map((item) => {
              const Icon = navIcons[item.id] || LayoutDashboard;
              return <NavLink key={item.id} end={item.id === "overview"} to={item.path} onClick={closeMobileNav} aria-label={item.label} title={sidebarCollapsed ? item.label : undefined}><Icon aria-hidden="true" /><span>{item.label}</span></NavLink>;
            })}
          </div>;
        })}
      </nav>
    </aside>
    <section className="admin-workspace">
      <header className="admin-topbar">
        <div className="admin-page-heading">
          <button ref={mobileNavTriggerRef} className="admin-mobile-menu" type="button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu /></button>
          <button className="admin-header-collapse" type="button" onClick={() => setSidebarCollapsed((value) => !value)} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>{sidebarCollapsed ? <ChevronRight /> : <ChevronLeft />}</button>
          <div className="admin-header-hub"><strong>Admin Hub</strong><span>{title}</span></div>
        </div>
        <div className="admin-header-actions">
          <form className="admin-global-search" role="search" onSubmit={submitGlobalSearch}>
            <Search aria-hidden="true" />
            <label className="sr-only" htmlFor="admin-global-search">Search Admin navigation</label>
            <input id="admin-global-search" value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search pages" />
            <kbd>⌘ K</kbd>
          </form>
          <div className="admin-header-popover-wrap">
            <button className="admin-icon-button" type="button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((value) => !value); setProfileOpen(false); }}><Bell /><span className="admin-notification-dot" /></button>
            {notificationsOpen && <div className="admin-popover admin-notifications" role="dialog" aria-label="Notifications"><b>Notifications</b><p>Seller and complaint updates will appear here.</p><Link to="/admin/verification" onClick={() => setNotificationsOpen(false)}>Review seller verification</Link></div>}
          </div>
          <div className="admin-header-popover-wrap">
            <button className="admin-profile-button" type="button" aria-expanded={profileOpen} onClick={() => { setProfileOpen((value) => !value); setNotificationsOpen(false); }}>
              <span className="admin-profile-avatar"><UserRound /></span><span className="admin-profile-copy"><b>{user.name}</b><small>{ADMIN_ROLE_LABELS[user.adminRole] || "Admin"}</small></span><ChevronDown />
            </button>
            {profileOpen && <div className="admin-popover admin-profile-menu" role="menu"><Link role="menuitem" to="/admin/settings" onClick={() => setProfileOpen(false)}><Settings />Settings</Link><button role="menuitem" type="button" onClick={onSignOut}><LogOut />Logout</button></div>}
          </div>
        </div>
      </header>
      <main className="admin-main-scroll">
        <div className="admin-content-heading"><h1>{title}</h1></div>
        {isBackendSession() && section === "overview" && <div className="admin-mock-banner" role="note">Dashboard metrics and charts, customer and seller directories, product and category management, orders, reports and audit records use authenticated backend data. Support and settlement workflows remain sample or unavailable. Frontend checks do not replace backend authorization.</div>}
        {!isBackendSession() && section === "overview" && <div className="admin-mock-banner" role="note">You are using the local demo Admin adapter. Customer and seller directory records are sample data until you sign in with a provisioned backend Admin account.</div>}
        {feedback && <p className="admin-error" role="alert">{feedback}</p>}
        {content}
      </main>
    </section>
  </div>;
}

function HealthcareDemoManagement({ requests, onStatusChange }) {
  const statuses = ["Pending Verification", "Under Review", "Approved", "Rejected", "Resubmission Required"];
  return <div className="admin-healthcare-demo"><section className="panel prescription-demo-banner"><h2>Simulated workflow</h2><p>All pharmacies are unverified demo storefronts. License checks, document review and prescription decisions are not performed. Status changes below are for UI testing only and never authorize a sale.</p><p>Real prescription files and patient information are not collected or stored.</p></section><section className="panel"><h2>Pharmacy verification</h2><p>Demo Local Pharmacy · Unverified · License not submitted in this demo</p><p>Demo Wellness Supply Store · Unverified · License not submitted in this demo</p><p>Unverified pharmacies and their medicine listings remain unavailable for real purchase.</p></section><section className="panel"><h2>Mock prescription requests</h2>{requests.length ? <div className="prescription-request-list">{requests.map((item) => <article className="prescription-request-card" key={item.id}><div><b>{item.reference}</b><p>{item.productName} · Customer session {item.customerId}</p><span className="prescription-status">{item.status}</span><p>Fictional preview · no real document</p></div><label>Simulate status<select value={item.status} onChange={(event) => onStatusChange?.(item.id, event.target.value)} aria-label={`Simulate status for ${item.reference}`}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></article>)}</div> : <p>No mock requests submitted.</p>}</section></div>;
}
