import { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, NavLink, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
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
  LayoutGrid,
  List,
  Menu,
  MessageSquareWarning,
  MoreVertical,
  Plus,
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
  verification: "Seller Verification & Agreements",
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

const ADMIN_NAV_GROUPS = [
  { label: "WORKSPACE", ids: ["overview"] },
  { label: "MARKETPLACE MANAGEMENT", ids: ["customers", "sellers", "verification", "products", "categories", "orders", "virtual-try-on"] },
  { label: "BUSINESS MANAGEMENT", ids: ["subscriptions"] },
  { label: "CUSTOMER SUPPORT", ids: ["complaints", "reviews"] },
  { label: "ACCOUNT", ids: ["reports", "settings"] },
];

function AdminNavIcon({ id }) {
  const icons = {
    overview: LayoutDashboard,
    customers: Users,
    sellers: Store,
    verification: BadgeCheck,
    products: Package,
    categories: Tags,
    "virtual-try-on": ScanLine,
    orders: ShoppingBag,
    subscriptions: CreditCard,
    complaints: MessageSquareWarning,
    reviews: Star,
    reports: BarChart3,
    settings: Settings,
  };
  const Icon = icons[id] || LayoutDashboard;
  return <Icon aria-hidden="true" />;
}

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

function friendlyAdminError(error, subject = "This information") {
  const message = error instanceof Error ? error.message : String(error || "");
  if (/401|unauthorized|session/i.test(message)) {
    return "Your sign-in session has expired or is not authorized. Sign in again to continue.";
  }
  if (/403|forbidden|permission/i.test(message)) {
    return `This account does not have permission to ${subject.toLowerCase()}.`;
  }
  return message || `Could not load ${subject.toLowerCase()}.`;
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
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    if (!isBackendSession()) {
      try { setDashboard(adminService.getDashboard(actor)); }
      catch (error) { setDashboard({ error: error.message }); }
      return () => { active = false; };
    }

    Promise.allSettled([getAdminDashboard(), listAdminProducts()])
      .then(([dashboardResult, productResult]) => {
        if (dashboardResult.status === "rejected") {
          if (active) setDashboard({ error: dashboardResult.reason instanceof Error ? dashboardResult.reason.message : "Could not load Admin data." });
          return;
        }
        const data = dashboardResult.value;
        const products = productResult.status === "fulfilled" ? productResult.value : [];
        if (!active) return;
        const pendingProducts = products.filter((product) =>
          ["pending", "Pending", "PENDING"].includes(product.status)
        ).length;
        setDashboard({
          stats: [
            ["Total Customers", data.totalCustomers],
            ["Total Sellers", data.totalSellers],
            ["Approved Sellers", Math.max(0, Number(data.totalSellers || 0) - Number(data.pendingSellers || 0))],
            ["Pending Seller Verifications", data.pendingSellers],
            ["Total Products", data.activeProducts],
            ["Pending Products", pendingProducts],
            ["Total Orders", data.totalOrders],
            ["Pending Orders", data.pendingOrders],
            ["Total Revenue", `₹${Number(data.revenue || 0).toLocaleString("en-IN")}`],
          ],
          recentOrders: data.recentOrders,
          pendingSellers: [],
          monthlySales: [],
          recentComplaints: [],
          recentActivities: data.recentActivities,
        });
      })
      .catch((error) => {
        if (active) setDashboard({ error: friendlyAdminError(error, "view the dashboard") });
      });
    return () => { active = false; };
  }, [actor, refresh]);
  if (!dashboard) return <p role="status">Loading dashboard…</p>;
  if (dashboard.error) return <p className="admin-error" role="alert">{dashboard.error}</p>;
  const statConfig = [
    ["Total Customers", "/admin/customers", Users, "soft-green", "customers"],
    ["Total Sellers", "/admin/sellers", Store, "soft-blue", "sellers"],
    ["Approved Sellers", "/admin/sellers", BadgeCheck, "lavender", "sellers"],
    ["Pending Seller Verifications", "/admin/verification", ShieldCheck, "soft-orange", "verification"],
    ["Total Products", "/admin/products", Package, "lavender", "products"],
    ["Pending Products", "/admin/products", PackageCheck, "soft-orange", "products"],
    ["Total Orders", "/admin/orders", ShoppingCart, "soft-blue", "orders"],
    ["Pending Orders", "/admin/orders", ShoppingBag, "lavender", "orders"],
    ["Total Revenue", "/admin/reports", IndianRupee, "soft-green", "reports"],
  ].filter(([, , , , section]) => adminService.canAccess(actor, section));
  const statValue = new Map(dashboard.stats);
  const liveStats = isBackendSession();
  const liveDirectoryStat = (label) => liveStats && [
    "Total Customers",
    "Total Sellers",
    "Approved Sellers",
    "Pending Seller Verifications",
    "Total Products",
    "Pending Products",
    "Total Orders",
    "Pending Orders",
    "Total Revenue",
  ].includes(label);
  const pendingVerificationCount = statValue.get("Pending Seller Verifications") ?? 0;
  const pendingProductCount = statValue.get("Pending Products") ?? 0;
  const unresolvedComplaints = dashboard.recentComplaints.filter((item) => item.status !== "Resolved").length;
  const displayDate = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date());
  const quickActions = [
    ["View Customers", "/admin/customers", Users, "customers"],
    ["Manage Sellers", "/admin/sellers", Store, "sellers"],
    ["Review Verification", "/admin/verification", ShieldCheck, "verification"],
    ["Manage Products", "/admin/products", Package, "products"],
    ["View Orders", "/admin/orders", ShoppingBag, "orders"],
    ["View Reports", "/admin/reports", BarChart3, "reports"],
  ].filter(([, , , section]) => adminService.canAccess(actor, section));

  const attentionActions = [
    adminService.canAccess(actor, "verification") && {
      id: "seller-verification",
      icon: <ShieldCheck />,
      tone: "orange",
      title: "Pending seller verification",
      description: `${pendingVerificationCount} seller ${pendingVerificationCount === 1 ? "application" : "applications"} awaiting review`,
      label: "Review",
      route: "/admin/verification",
    },
    adminService.canAccess(actor, "products") && {
      id: "product-approvals",
      icon: <PackageCheck />,
      tone: "lavender",
      title: "Pending product approvals",
      description: `${pendingProductCount} products need moderation`,
      label: "Review",
      route: "/admin/products",
    },
    adminService.canAccess(actor, "orders") && {
      id: "pending-orders",
      icon: <ShoppingBag />,
      tone: "blue",
      title: "Pending orders",
      description: `${statValue.get("Pending Orders") ?? "Live count unavailable"} pending`,
      label: "Manage",
      route: "/admin/orders",
    },
    adminService.canAccess(actor, "complaints") && {
      id: "complaints",
      icon: <MessageSquareWarning />,
      tone: "green",
      title: "Customer complaints",
      description: `${unresolvedComplaints} unresolved items in the demo data`,
      label: "Resolve",
      route: "/admin/complaints",
    },
    adminService.canAccess(actor, "reviews") && {
      id: "reviews",
      icon: <Star />,
      tone: "lavender",
      title: "Customer reviews",
      description: "Moderate available review reports",
      label: "Moderate",
      route: "/admin/reviews",
    },
  ].filter(Boolean);

  return <div className="admin-dashboard">
    <section className="admin-welcome">
      <div className="admin-welcome-copy">
        <div className="admin-welcome-date"><CalendarDays aria-hidden="true" />{displayDate}</div>
        <h2>Welcome back, {actor.name || ADMIN_ROLE_LABELS[actor.adminRole] || "Admin"}</h2>
        <p>Here is your marketplace overview. Review activity, approvals and operations from one place.</p>
        <div className="admin-welcome-actions">
          {adminService.canAccess(actor, "verification") && <Link className="admin-primary-action" to="/admin/verification"><ShieldCheck aria-hidden="true" />Review verification</Link>}
          {adminService.canAccess(actor, "reports") && <Link className="admin-secondary-action" to="/admin/reports"><BarChart3 aria-hidden="true" />View reports</Link>}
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
        <span className="admin-data-caption">{liveStats ? "Live backend data with clearly identified demo metrics" : "Local demo data"}</span>
      </div>
      <div className="admin-stat-grid">
        {statConfig.map(([label, route, Icon, tone]) => (
          <button className={`admin-stat-card ${tone}`} type="button" key={label} onClick={() => navigate(route)} aria-label={`Open ${label}`}>
            <span className="admin-stat-icon"><Icon aria-hidden="true" /></span>
            <span className="admin-stat-label">{label}</span>
            <strong>{statValue.get(label) ?? "—"}</strong>
            <small>
              <span className={liveDirectoryStat(label) ? "live-dot" : "demo-dot"} />
              {liveDirectoryStat(label) ? "Live backend data" : "Demo data"}
            </small>
            <ChevronRight className="admin-stat-arrow" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>

    <section className="admin-attention-section" aria-labelledby="admin-attention-title">
      <div className="admin-section-heading">
        <div><span className="admin-section-kicker">Action centre</span><h2 id="admin-attention-title">Needs your attention</h2></div>
        <span className="admin-alert-count">{attentionActions.length} authorized actions</span>
      </div>
      <div className="admin-attention-grid">
        {attentionActions.map((action) => (
          <article key={action.id}>
            <span className={`attention-icon ${action.tone}`}>{action.icon}</span>
            <div><b>{action.title}</b><p>{action.description}</p></div>
            <Link to={action.route}>{action.label}</Link>
          </article>
        ))}
      </div>
    </section>

    <section className="admin-analytics-grid" aria-label="Marketplace analytics">
      <article className="admin-analytics-card admin-sales-card">
        <div className="panel-head"><div><span className="admin-section-kicker">Sales overview</span><h2>Revenue trend</h2></div><span className="admin-demo-label">Demo data</span></div>
        <div className="admin-chart-filter" role="group" aria-label="Sales chart period">
          <button type="button" disabled title="Daily live sales are unavailable">Today</button>
          <button type="button" className="active" disabled title="Showing available demo monthly data">7 days</button>
          <button type="button" disabled title="30-day live sales are unavailable">30 days</button>
        </div>
        <div className="admin-bars" aria-label="Monthly sample sales chart">{dashboard.monthlySales.map((item) => <div key={item.month} title={`${item.month}: sample ₹${item.amount.toLocaleString("en-IN")}`}><span style={{ height: `${Math.max(14, (item.amount / 166000) * 100)}%` }} /><small>{item.month}</small></div>)}</div>
        <p className="admin-chart-note">Sample trend only. Live marketplace sales are not yet available.</p>
      </article>
      <article className="admin-analytics-card">
        <div className="panel-head"><div><span className="admin-section-kicker">Marketplace activity</span><h2>Growth indicators</h2></div></div>
        <div className="admin-growth-list">
          {adminService.canAccess(actor, "orders") && <div><span><ShoppingCart />Order trends</span><b>Demo</b><small>Not connected</small></div>}
          {adminService.canAccess(actor, "customers") && <div><span><Users />Customer growth</span><b>{liveStats ? statValue.get("Total Customers") ?? "—" : "Demo"}</b><small>{liveStats ? "Live customer count" : "Sample data"}</small></div>}
          {adminService.canAccess(actor, "sellers") && <div><span><Store />Seller growth</span><b>{liveStats ? statValue.get("Total Sellers") ?? "—" : "Demo"}</b><small>{liveStats ? "Live seller count" : "Sample data"}</small></div>}
          {adminService.canAccess(actor, "categories") && <div><span><Tags />Category performance</span><b>Demo</b><small>Not connected</small></div>}
        </div>
      </article>
    </section>

    {(adminService.canAccess(actor, "orders") || adminService.canAccess(actor, "verification")) && (
      <section className="admin-activity-grid">
        {adminService.canAccess(actor, "orders") && (
          <article className="admin-table-card">
            <div className="panel-head"><div><span className="admin-section-kicker">Latest transactions</span><h2>Recent orders</h2></div><Link to="/admin/orders">View all</Link></div>
            <Table columns={[
              { label: "Order", key: "id" },
              { label: "Customer", key: "customer" },
              { label: "Status", render: (row) => <Status value={row.status} /> },
              { label: "Date", render: (row) => row.date ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(row.date)) : "—" },
              { label: "Total", render: (row) => `₹${Number(row.total || 0).toLocaleString("en-IN")}` },
            ]} rows={dashboard.recentOrders} empty="No recent orders are available." />
          </article>
        )}
        {adminService.canAccess(actor, "verification") && (
          <article className="admin-table-card">
            <div className="panel-head"><div><span className="admin-section-kicker">Registration queue</span><h2>Seller activity</h2></div><Link to="/admin/verification">Review</Link></div>
            <Table columns={[
              { label: "Business", key: "businessName" },
              { label: "Status", render: (row) => <Status value={row.status} /> },
              { label: "Submitted", render: (row) => row.joinedAt ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(row.joinedAt)) : "—" },
            ]} rows={dashboard.pendingSellers} empty="No pending seller verifications." />
          </article>
        )}
      </section>
    )}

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
  const [sortBy, setSortBy] = useState("registered-desc");
  const [page, setPage] = useState(1);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [suspendCustomer, setSuspendCustomer] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [suspensionNotes, setSuspensionNotes] = useState("");
  const [customerDetails, setCustomerDetails] = useState(null);
  const [reactivateCustomer, setReactivateCustomer] = useState(null);
  const pageSize = 10;

  useEffect(() => {
    if (!loading && !error && (live ? records.length || records.length === 0 : customers.length >= 0)) {
      setLastUpdated(new Date());
    }
  }, [loading, error, records.length, live]);

  const normalizeStatus = (status) => String(status || "").toLowerCase();
  const matchingCustomers = customers.filter((customer) => {
    const matchesSearch = matchesDirectorySearch(
      search,
      [customer.id, customer.name, customer.email, customer.city, customer.location],
      customer.mobile,
    );
    const matchesStatus = statusFilter === "all" || customer.status === statusFilter;
    return matchesSearch && matchesStatus;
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
  const inactiveCount = customers.filter((customer) => normalizeStatus(customer.status) === "inactive").length;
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
    return String(mobile || "").trim() || "Not Available";
  };
  const maskEmail = (email) => email ? String(email) : "Not Available";
  const initials = (name) => String(name || "Customer").split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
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
      <div className="admin-customer-heading-copy">
        <span className="admin-section-kicker">User management</span>
        <h2>Customers</h2>
        <p>View and manage your marketplace customers.</p>
      </div>
      <div className="admin-customer-header-actions">
        <button className="admin-secondary-button" type="button" onClick={() => setRetryRevision((value) => value + 1)} disabled={loading}><RefreshCw className={loading ? "is-spinning" : ""} />Refresh</button>
        <button className="admin-primary-button" type="button" onClick={exportCustomers} disabled={!sortedCustomers.length}><Download />Export Customers</button>
      </div>
    </div>

    {loading && live && <div className="admin-customer-skeleton" role="status" aria-label="Loading customers">
      <div className="admin-summary-skeleton" />{[1,2,3,4].map((item) => <div className="admin-card-skeleton" key={item} />)}
      <div className="admin-table-skeleton"><i /><i /><i /><i /><i /></div>
    </div>}

    {!loading && error && <div className="admin-api-error" role="alert">
      <span><CircleAlert /></span><div><h3>{sessionExpired ? "Your session needs attention" : "Customers could not be loaded"}</h3><p>{sessionExpired ? "Your session may have expired or the account may no longer have permission to view customers." : error}</p></div>
      <button type="button" className="admin-secondary-button" onClick={() => sessionExpired ? window.location.assign("/admin/login") : setRetryRevision((value) => value + 1)}>{sessionExpired ? "Sign in again" : "Try again"}</button>
    </div>}

    {!loading && !error && <>
      <section className="admin-customer-overview" aria-labelledby="admin-customer-overview-title">
        <div className="admin-customer-overview-heading">
          <div>
            <h3 id="admin-customer-overview-title">Customer overview</h3>
            {lastUpdated && <p>Last updated {formatDate(lastUpdated, true)}</p>}
          </div>
          {live && <span className="admin-customer-live"><i />Live data</span>}
        </div>
        <div className="admin-customer-summary">
          <article className="soft-blue"><span><Users /></span><div><small>Total Customers</small><strong>{customers.length}</strong><p>{live ? "Authorized customer records" : "Sample customer records"}</p></div></article>
          <article className="soft-green"><span><BadgeCheck /></span><div><small>Active Customers</small><strong>{activeCount}</strong><p>{live ? "Currently active accounts" : "Sample active accounts"}</p></div></article>
          <article className="lavender"><span><UserRound /></span><div><small>New Customers</small><strong>{newCount === "Not Available" ? "Unavailable" : newCount}</strong><p>{live ? "Registered in the last 30 days" : "Sample registration activity"}</p></div></article>
          <article className="soft-red"><span><CircleAlert /></span><div><small>Inactive Customers</small><strong>{inactiveCount}</strong><p>{live ? "Accounts marked inactive" : "Sample inactive accounts"}</p></div></article>
        </div>
      </section>

      <div className="admin-customer-directory">
        <div className="admin-customer-filter-bar">
          <label className="admin-customer-search"><Search /><span className="sr-only">Search customers</span><input type="search" placeholder="Search name, email or phone" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
          <label className="admin-customer-filter"><span>Status</span><select aria-label="Filter customers by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="inactive">Inactive</option></select></label>
          <label className="admin-customer-filter"><span>Registration date</span><select aria-label="Sort customers by registration date" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="registered-desc">Newest first</option><option value="registered-asc">Oldest first</option><option value="name-asc">Name A-Z</option><option value="name-desc">Name Z-A</option></select></label>
          <button type="button" className="admin-clear-filter" onClick={clearFilters}>Clear Filters</button>
        </div>

        <div className="admin-customer-results-heading"><b>{matchingCustomers.length} {matchingCustomers.length === 1 ? "customer" : "customers"}</b>{matchingCustomers.length > pageSize && <span>Showing {(safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, matchingCustomers.length)} of {matchingCustomers.length}</span>}</div>

        {!sortedCustomers.length ? <div className="admin-customer-empty"><span><Users /></span><h3>{customers.length ? "No matching customers" : "No customers found"}</h3><p>{customers.length ? "Try changing or clearing your search and filters." : "No authorized customer records are currently available."}</p>{customers.length > 0 && <button type="button" className="admin-secondary-button" onClick={clearFilters}>Clear Filters</button>}</div> : <>
          <div className="admin-customer-table-wrap">
            <table className="admin-customer-table">
              <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Location</th><th>Registered</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
              <tbody>{pagedCustomers.map((customer) => {
                const status = normalizeStatus(customer.status);
                const blocked = ["suspended", "blocked", "inactive"].includes(status);
                const location = customer.location || customer.city || "Not Available";
                return <tr key={customer.id}>
                  <td><button className="admin-customer-person" type="button" onClick={() => setCustomerDetails(customer)}><span className="admin-customer-avatar">{initials(customer.name)}</span><span><b>{customer.name || "Unnamed customer"}</b><small>View profile</small></span></button></td>
                  <td>{maskEmail(customer.email)}</td>
                  <td>{maskMobile(customer.mobile)}</td>
                  <td>{location}</td>
                  <td>{formatDate(customer.registeredAt)}</td>
                  <td><span className={`admin-account-status ${blocked ? "blocked" : "active"}`}><i />{status === "inactive" ? "Inactive" : status === "suspended" ? "Suspended" : "Active"}</span></td>
                  <td><button className="admin-customer-view-button" type="button" onClick={() => setCustomerDetails(customer)}>View Details</button></td>
                </tr>;
              })}</tbody>
            </table>
          </div>

          <div className="admin-customer-mobile-list">{pagedCustomers.map((customer) => {
            const status = normalizeStatus(customer.status);
            const blocked = ["suspended", "blocked", "inactive"].includes(status);
            return <article className="admin-customer-mobile-card" key={customer.id}>
              <button className="admin-customer-mobile-person" type="button" onClick={() => setCustomerDetails(customer)}><span className="admin-customer-avatar">{initials(customer.name)}</span><span><b>{customer.name || "Unnamed customer"}</b><small>{customer.email || "Email not available"}</small></span></button>
              <div className="admin-customer-mobile-status"><span className={`admin-account-status ${blocked ? "blocked" : "active"}`}><i />{status === "inactive" ? "Inactive" : status === "suspended" ? "Suspended" : "Active"}</span></div>
              <dl>
                <div><dt>Phone</dt><dd>{maskMobile(customer.mobile)}</dd></div>
                <div><dt>Location</dt><dd>{customer.location || customer.city || "Not Available"}</dd></div>
                <div><dt>Registered</dt><dd>{formatDate(customer.registeredAt)}</dd></div>
                <div><dt>Orders</dt><dd>{Number.isFinite(Number(customer.orders)) ? Number(customer.orders) : "Not Available"}</dd></div>
              </dl>
              <button className="admin-customer-view-button admin-customer-mobile-view" type="button" onClick={() => setCustomerDetails(customer)}>View Details</button>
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
        <section className="admin-customer-detail-section"><h3>Account activity</h3>{customerDetails.suspension ? <dl className="admin-customer-suspension-detail"><div><dt>Status reason</dt><dd>{customerDetails.suspension.reason}</dd></div><div><dt>Notes</dt><dd>{customerDetails.suspension.notes || "No additional notes."}</dd></div><div><dt>Admin</dt><dd>{customerDetails.suspension.admin || "Not Available"}</dd></div><div><dt>Updated</dt><dd>{formatDate(customerDetails.suspension.date, true)}</dd></div></dl> : <p>No account suspension or reactivation activity is recorded for this customer.</p>}
          {["suspended", "blocked", "inactive"].includes(normalizeStatus(customerDetails.status))
            ? <button type="button" className="admin-secondary-button" onClick={() => setReactivateCustomer(customerDetails)}>Unblock Account</button>
            : <button type="button" className="admin-secondary-button admin-danger-button" onClick={() => { setSuspendCustomer(customerDetails); setSuspensionReason(""); setSuspensionNotes(""); }}>Block Account</button>}
        </section>
      </div>}
    </UiDrawer>
  </section>;
}

function SellerManagement({ actor, run, revision }) {
  useSyncExternalStore(sellerService.subscribe, sellerService.getSubmissions, sellerService.getSubmissions);
  const live = isBackendSession();
  const { records, loading, error } = useAdminDirectory(listAdminSellers, live, revision);
  const sellers = live ? records : adminService.getSellers(actor);
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("registered-desc");
  const [page, setPage] = useState(1);
  const [detailsSellerId, setDetailsSellerId] = useState("");
  const [reasonAction, setReasonAction] = useState(null);
  const [actionReason, setActionReason] = useState("");
  const [actionNotes, setActionNotes] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const sellerCategories = [...new Set(sellers.map((seller) => seller.sellerType || seller.type).filter(Boolean))];
  const matches = sellers.filter((seller) => {
    const matchesSearch = matchesDirectorySearch(
      search,
      [seller.businessName, seller.name, seller.email],
      seller.phoneNumber,
    );
    const verificationMatches = verificationFilter === "all" || seller.status === verificationFilter;
    const accountMatches = accountFilter === "all"
      || (accountFilter === "active" && seller.status !== "suspended")
      || (accountFilter === "inactive" && seller.status === "suspended");
    const categoryMatches = categoryFilter === "all"
      || String(seller.sellerType || seller.type || "") === categoryFilter;
    return matchesSearch && verificationMatches && accountMatches && categoryMatches;
  });
  const sortedMatches = [...matches].sort((left, right) => {
    if (sortBy === "registered-asc") return new Date(left.joinedAt || 0) - new Date(right.joinedAt || 0);
    if (sortBy === "name-asc") return String(left.businessName || "").localeCompare(String(right.businessName || ""));
    if (sortBy === "name-desc") return String(right.businessName || "").localeCompare(String(left.businessName || ""));
    return new Date(right.joinedAt || 0) - new Date(left.joinedAt || 0);
  });
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(sortedMatches.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedMatches = sortedMatches.slice((safePage - 1) * pageSize, safePage * pageSize);
  const selectedSeller = sellers.find((seller) => seller.id === detailsSellerId) || null;
  const statusLabels = { pending: "Pending", approved: "Approved", rejected: "Rejected", suspended: "Suspended" };

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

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

  const sellerInitials = (name) => String(name || "Seller")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const formatSellerDate = (value) => value
    ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value))
    : "Not Available";
  const sellerCategoryLabel = (seller) => SELLER_TYPES[seller.sellerType || seller.type]?.label
    || seller.sellerType
    || seller.type
    || "Not Available";
  const clearSellerFilters = () => {
    setSearch("");
    setVerificationFilter("all");
    setAccountFilter("all");
    setCategoryFilter("all");
    setSortBy("registered-desc");
    setPage(1);
  };
  const verifiedCount = sellers.filter((seller) => seller.status === "approved").length;
  const pendingCount = sellers.filter((seller) => seller.status === "pending").length;
  const inactiveCount = sellers.filter((seller) => seller.status === "suspended").length;

  return <>
    <section className="admin-seller-page">
      <div className="admin-seller-page-header">
        <div className="admin-seller-heading-copy">
          <span className="admin-section-kicker">Marketplace management</span>
          <h2>Sellers</h2>
          <p>View and manage local businesses on DailyMrt.</p>
        </div>
        {live && <span className="admin-seller-live"><i />Live data</span>}
      </div>

      {error && <p className="admin-error" role="alert">{friendlyAdminError(error, "view sellers")}</p>}

      <section className="admin-seller-overview" aria-labelledby="admin-seller-overview-title">
        <div className="admin-seller-overview-heading">
          <h3 id="admin-seller-overview-title">Seller overview</h3>
          <span>{live ? "Live backend accounts" : "Sample seller records"}</span>
        </div>
        <div className="admin-seller-summary">
          <article className="soft-blue"><span><Store /></span><div><small>Total Sellers</small><strong>{sellers.length}</strong><p>Registered businesses</p></div></article>
          <article className="soft-green"><span><BadgeCheck /></span><div><small>Verified Sellers</small><strong>{verifiedCount}</strong><p>Verified accounts</p></div></article>
          <article className="lavender"><span><ShieldCheck /></span><div><small>Pending Verification</small><strong>{pendingCount}</strong><p>Awaiting review</p></div></article>
          <article className="soft-red"><span><CircleAlert /></span><div><small>Inactive Sellers</small><strong>{inactiveCount}</strong><p>Suspended accounts</p></div></article>
        </div>
      </section>

      <div className="admin-seller-directory">
        <div className="admin-seller-filter-bar">
          <label className="admin-seller-search"><Search /><span className="sr-only">Search sellers</span><input type="search" aria-label="Search sellers" placeholder="Search shop, owner or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
          <label className="admin-seller-filter"><span>Category</span><select aria-label="Filter sellers by category" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}><option value="all">All categories</option>{sellerCategories.map((category) => <option key={category} value={category}>{SELLER_TYPES[category]?.label || category}</option>)}</select></label>
          <label className="admin-seller-filter"><span>Verification</span><select aria-label="Filter sellers by verification status" value={verificationFilter} onChange={(event) => { setVerificationFilter(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Verified</option><option value="rejected">Rejected</option></select></label>
          <label className="admin-seller-filter"><span>Account</span><select aria-label="Filter sellers by account status" value={accountFilter} onChange={(event) => { setAccountFilter(event.target.value); setPage(1); }}><option value="all">All accounts</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
          <label className="admin-seller-filter"><span>Registered</span><select aria-label="Sort sellers by registration date" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="registered-desc">Newest first</option><option value="registered-asc">Oldest first</option><option value="name-asc">Shop name A-Z</option><option value="name-desc">Shop name Z-A</option></select></label>
          <button type="button" className="admin-seller-clear" onClick={clearSellerFilters}>Clear Filters</button>
        </div>

        <div className="admin-seller-results-heading">
          <b>{matches.length} {matches.length === 1 ? "seller" : "sellers"}</b>
          {matches.length > pageSize && <span>Showing {(safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, matches.length)} of {matches.length}</span>}
        </div>

        {live && loading ? <p className="admin-seller-loading" role="status">Loading seller accounts…</p> : !sortedMatches.length ? (
          <div className="admin-seller-empty"><span><Store /></span><h3>No matching sellers</h3><p>Try changing or clearing the search and filters.</p><button type="button" className="admin-secondary-button" onClick={clearSellerFilters}>Clear Filters</button></div>
        ) : <>
          <div className="admin-seller-table-wrap">
            <table className="admin-seller-table">
              <thead><tr><th>Shop</th><th>Owner</th><th>Category</th><th>Phone</th><th>Email</th><th>Location</th><th>Registered</th><th>Verification</th><th>Account</th><th><span className="sr-only">Details</span></th></tr></thead>
              <tbody>{pagedMatches.map((seller) => {
                const verificationStatus = statusLabels[seller.status] || seller.status || "Not Available";
                const accountInactive = seller.status === "suspended";
                return <tr key={seller.id}>
                  <td><button type="button" className="admin-seller-shop" onClick={() => setDetailsSellerId(seller.id)}><span className="admin-seller-avatar">{sellerInitials(seller.businessName)}</span><b>{seller.businessName || "Unnamed shop"}</b></button></td>
                  <td>{seller.name || "Not Available"}</td>
                  <td>{sellerCategoryLabel(seller)}</td>
                  <td>{seller.phoneNumber || "Not Available"}</td>
                  <td>{seller.email || "Not Available"}</td>
                  <td>{seller.businessAddress || "Not Available"}</td>
                  <td>{formatSellerDate(seller.joinedAt)}</td>
                  <td><span className={`admin-seller-status verification-${String(seller.status || "unknown").toLowerCase()}`}>{verificationStatus}</span></td>
                  <td><span className={`admin-seller-status ${accountInactive ? "account-inactive" : "account-active"}`}><i />{accountInactive ? "Inactive" : "Active"}</span></td>
                  <td><button type="button" className="admin-seller-view" onClick={() => setDetailsSellerId(seller.id)}>View Details</button></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <div className="admin-seller-mobile-list">{pagedMatches.map((seller) => {
            const verificationStatus = statusLabels[seller.status] || seller.status || "Not Available";
            const accountInactive = seller.status === "suspended";
            return <article className="admin-seller-mobile-card" key={seller.id}>
              <button type="button" className="admin-seller-mobile-shop" onClick={() => setDetailsSellerId(seller.id)}><span className="admin-seller-avatar">{sellerInitials(seller.businessName)}</span><span><b>{seller.businessName || "Unnamed shop"}</b><small>{sellerCategoryLabel(seller)}</small></span></button>
              <dl>
                <div><dt>Owner</dt><dd>{seller.name || "Not Available"}</dd></div>
                <div><dt>Phone</dt><dd>{seller.phoneNumber || "Not Available"}</dd></div>
                <div><dt>Email</dt><dd>{seller.email || "Not Available"}</dd></div>
                <div><dt>Location</dt><dd>{seller.businessAddress || "Not Available"}</dd></div>
                <div><dt>Registered</dt><dd>{formatSellerDate(seller.joinedAt)}</dd></div>
              </dl>
              <div className="admin-seller-mobile-status"><span className={`admin-seller-status verification-${String(seller.status || "unknown").toLowerCase()}`}>{verificationStatus}</span><span className={`admin-seller-status ${accountInactive ? "account-inactive" : "account-active"}`}><i />{accountInactive ? "Inactive" : "Active"}</span></div>
              <button type="button" className="admin-seller-view admin-seller-mobile-view" onClick={() => setDetailsSellerId(seller.id)}>View Details</button>
            </article>;
          })}</div>
        </>}

        {sortedMatches.length > pageSize && <nav className="admin-seller-pagination" aria-label="Seller directory pagination"><button type="button" disabled={safePage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Previous page"><ChevronLeft /></button><span>Page {safePage} of {totalPages}</span><button type="button" disabled={safePage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} aria-label="Next page"><ChevronRight /></button></nav>}
      </div>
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
          {adminService.canAccess(actor, "verification") && <Link to={`/admin/verification?seller=${selectedSeller.id}`} onClick={() => setDetailsSellerId("")}>Open verification</Link>}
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
        <section>
          <h3>Account status</h3>
          <p>{selectedSeller.status === "suspended" ? "Inactive — this seller account is suspended." : "Active — this seller account is available for marketplace operations."}</p>
          {selectedSeller.status === "approved" && <button type="button" className="admin-secondary-button admin-danger-button" onClick={() => { setDetailsSellerId(""); requestAction(selectedSeller, "suspend"); }}>Suspend Account</button>}
          {selectedSeller.status === "suspended" && <button type="button" className="admin-secondary-button" onClick={() => { setDetailsSellerId(""); requestAction(selectedSeller, "reactivate"); }}>Reactivate Account</button>}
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
      setDocumentError(friendlyAdminError(previewError, "open this private document"));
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
  if (error) return <section className="panel"><h2>Seller verification queue</h2><p className="admin-error" role="alert">{friendlyAdminError(error, "view seller verification")}</p></section>;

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
  const live = false;
  const sellers = adminService.getSellers(actor);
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

function ProductModeration({ actor, run }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sellerFilter, setSellerFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [actionMessage, setActionMessage] = useState("");
  const pageSize = 10;
  useEffect(() => {
    let active = true;
    if (!isBackendSession()) {
      setProducts(adminService.getProducts(actor));
      setLoading(false);
      setError("");
      return () => { active = false; };
    }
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
  if (error) return <p className="admin-error" role="alert">{friendlyAdminError(error, "view products")}</p>;
  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))].sort();
  const sellers = [...new Map(products.map((product) => [product.sellerId || product.seller, product])).values()];
  const matchingProducts = products.filter((product) => {
    const matchesSearch = matchesDirectorySearch(search, [product.id, product.name, product.seller]);
    const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
    const matchesSeller = sellerFilter === "all" || String(product.sellerId || product.seller) === sellerFilter;
    const matchesStatus = statusFilter === "all" || product.status === statusFilter;
    return matchesSearch && matchesCategory && matchesSeller && matchesStatus;
  });
  const sortedProducts = [...matchingProducts].sort((left, right) => {
    if (sortBy === "price-asc") return Number(left.price || 0) - Number(right.price || 0);
    if (sortBy === "price-desc") return Number(right.price || 0) - Number(left.price || 0);
    return String(left.name || "").localeCompare(String(right.name || ""));
  });
  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = sortedProducts.slice((safePage - 1) * pageSize, safePage * pageSize);
  const approvedCount = products.filter((product) => product.status === "approved").length;
  const pendingCount = products.filter((product) => product.status === "pending").length;
  const rejectedCount = products.filter((product) => product.status === "rejected").length;
  const formatPrice = (value) => Number.isFinite(Number(value)) ? `₹${Number(value).toLocaleString("en-IN")}` : "Not Available";
  const formatProductDate = (value) => value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "Not Available";
  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setSellerFilter("all");
    setStatusFilter("all");
    setStockFilter("all");
    setSortBy("name-asc");
    setPage(1);
  };
  const requestStatusChange = (product, status) => setConfirmation({ product, status });
  const confirmStatusChange = () => {
    if (!confirmation) return;
    const { product, status } = confirmation;
    setActionMessage("");
    run(
      () => updateAdminProductStatus(product.id, status),
      () => {
        setConfirmation(null);
        setActionMessage(status === "approved" ? "Product approved successfully." : status === "rejected" ? "Product rejected successfully." : "Product deactivated successfully.");
      },
    );
  };

  return <section className="admin-product-page">
    <div className="admin-product-page-header">
      <div className="admin-product-heading-copy">
        <span className="admin-section-kicker">Marketplace management</span>
        <h2>Products</h2>
        <p>Manage products listed by your sellers.</p>
      </div>
      {isBackendSession() && <span className="admin-product-live"><i />Live data</span>}
    </div>

    <section className="admin-product-overview" aria-labelledby="admin-product-overview-title">
      <div className="admin-product-overview-heading"><h3 id="admin-product-overview-title">Product overview</h3><span>{isBackendSession() ? "Live backend accounts" : "Sample product records"}</span></div>
      <div className="admin-product-summary">
        <article className="soft-blue"><span><Package /></span><div><small>Total Products</small><strong>{products.length}</strong><p>All listed products</p></div></article>
        <article className="soft-green"><span><BadgeCheck /></span><div><small>Approved Products</small><strong>{approvedCount}</strong><p>Approved listings</p></div></article>
        <article className="lavender"><span><CircleAlert /></span><div><small>Pending Approval</small><strong>{pendingCount}</strong><p>Waiting for review</p></div></article>
        <article className="soft-red"><span><PackageCheck /></span><div><small>Rejected Products</small><strong>{rejectedCount}</strong><p>Not approved</p></div></article>
      </div>
    </section>

    {actionMessage && <p className="auth-otp-success" role="status">{actionMessage}</p>}
    <div className="admin-product-directory">
      <div className="admin-product-filter-bar">
        <label className="admin-product-search"><Search /><span className="sr-only">Search products</span><input type="search" aria-label="Search products" placeholder="Search name, ID or seller" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
        <label className="admin-product-filter"><span>Category</span><select aria-label="Filter products by category" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}><option value="all">All categories</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
        <label className="admin-product-filter"><span>Seller</span><select aria-label="Filter products by seller" value={sellerFilter} onChange={(event) => { setSellerFilter(event.target.value); setPage(1); }}><option value="all">All sellers</option>{sellers.map((seller) => <option key={seller.sellerId || seller.seller} value={seller.sellerId || seller.seller}>{seller.seller}</option>)}</select></label>
        <label className="admin-product-filter"><span>Approval</span><select aria-label="Filter products by approval status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="inactive">Inactive</option></select></label>
        <label className="admin-product-filter"><span>Stock</span><select aria-label="Filter products by stock availability" value={stockFilter} onChange={(event) => { setStockFilter(event.target.value); setPage(1); }}><option value="all">Stock data unavailable</option></select></label>
        <label className="admin-product-filter"><span>Sort</span><select aria-label="Sort products" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="name-asc">Name A-Z</option><option value="price-asc">Price low to high</option><option value="price-desc">Price high to low</option><option value="listed-desc" disabled>Listing date unavailable</option></select></label>
        <button type="button" className="admin-product-clear" onClick={clearFilters}>Clear Filters</button>
      </div>

      <div className="admin-product-results-heading"><b>{matchingProducts.length} {matchingProducts.length === 1 ? "product" : "products"}</b>{matchingProducts.length > pageSize && <span>Showing {(safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, matchingProducts.length)} of {matchingProducts.length}</span>}</div>
      {!sortedProducts.length ? (
        <div className="admin-product-empty"><span><Package /></span><h3>No matching products</h3><p>Try changing or clearing the search and filters.</p><button type="button" className="admin-secondary-button" onClick={clearFilters}>Clear Filters</button></div>
      ) : <>
        <div className="admin-product-table-wrap">
          <table className="admin-product-table">
            <thead><tr><th>Product</th><th>Seller / Shop</th><th>Category</th><th>Price</th><th>Stock</th><th>Listed</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{pagedProducts.map((product) => (
              <tr key={product.id}>
                <td><button type="button" className="admin-product-name" onClick={() => setSelectedProduct(product)}><span className="admin-product-thumbnail"><Package /></span><span><b>{product.name || "Unnamed product"}</b><small>{product.id}</small></span></button></td>
                <td>{product.seller || "Not Available"}</td>
                <td>{product.category || "Not Available"}</td>
                <td><b>{formatPrice(product.price)}</b></td>
                <td>{product.stock == null ? "Not Available" : product.stock}</td>
                <td>{formatProductDate(product.createdAt)}</td>
                <td><span className={`admin-product-status status-${String(product.status || "unknown").toLowerCase()}`}>{product.status || "Not Available"}</span></td>
                <td><button type="button" className="admin-product-view" onClick={() => setSelectedProduct(product)}>View Details</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <div className="admin-product-mobile-list">{pagedProducts.map((product) => (
          <article className="admin-product-mobile-card" key={product.id}>
            <button type="button" className="admin-product-mobile-name" onClick={() => setSelectedProduct(product)}><span className="admin-product-thumbnail"><Package /></span><span><b>{product.name || "Unnamed product"}</b><small>{product.id}</small></span></button>
            <dl>
              <div><dt>Seller / Shop</dt><dd>{product.seller || "Not Available"}</dd></div>
              <div><dt>Category</dt><dd>{product.category || "Not Available"}</dd></div>
              <div><dt>Selling price</dt><dd>{formatPrice(product.price)}</dd></div>
              <div><dt>Stock</dt><dd>{product.stock == null ? "Not Available" : product.stock}</dd></div>
              <div><dt>Listed</dt><dd>{formatProductDate(product.createdAt)}</dd></div>
            </dl>
            <div className="admin-product-mobile-status"><span className={`admin-product-status status-${String(product.status || "unknown").toLowerCase()}`}>{product.status || "Not Available"}</span></div>
            <button type="button" className="admin-product-view admin-product-mobile-view" onClick={() => setSelectedProduct(product)}>View Details</button>
          </article>
        ))}</div>
      </>}
      {sortedProducts.length > pageSize && <nav className="admin-product-pagination" aria-label="Product directory pagination"><button type="button" disabled={safePage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Previous page"><ChevronLeft /></button><span>Page {safePage} of {totalPages}</span><button type="button" disabled={safePage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} aria-label="Next page"><ChevronRight /></button></nav>}
    </div>

    <UiDrawer open={Boolean(selectedProduct)} onClose={() => setSelectedProduct(null)} title={selectedProduct?.name || "Product details"}>
      {selectedProduct && <div className="admin-product-detail">
        <section className="admin-product-detail-profile">
          <span className="admin-product-detail-image"><Package /></span>
          <div><h3>{selectedProduct.name || "Unnamed product"}</h3><p>{selectedProduct.id}</p><span className={`admin-product-status status-${String(selectedProduct.status || "unknown").toLowerCase()}`}>{selectedProduct.status || "Not Available"}</span></div>
        </section>
        <dl className="admin-product-detail-grid">
          <div><dt>Description</dt><dd>{selectedProduct.description || "Not Available"}</dd></div>
          <div><dt>Selling price</dt><dd>{formatPrice(selectedProduct.price)}</dd></div>
          <div><dt>Original price</dt><dd>{formatPrice(selectedProduct.originalPrice)}</dd></div>
          <div><dt>Available stock</dt><dd>{selectedProduct.stock == null ? "Not Available" : selectedProduct.stock}</dd></div>
          <div><dt>Category</dt><dd>{selectedProduct.category || "Not Available"}</dd></div>
          <div><dt>Listing date</dt><dd>{formatProductDate(selectedProduct.createdAt)}</dd></div>
        </dl>
        <section className="admin-product-detail-section"><h3>Seller information</h3><p><b>{selectedProduct.seller || "Not Available"}</b></p></section>
        <section className="admin-product-detail-section"><h3>Specifications</h3><p>{selectedProduct.specifications || "Not Available — specifications are not included in the Admin product response."}</p></section>
        <section className="admin-product-detail-section"><h3>Existing rejection reason</h3><p>{selectedProduct.rejectionReason || "No rejection reason is available."}</p></section>
        <section className="admin-product-detail-actions">
          <button type="button" className="admin-secondary-button" onClick={() => requestStatusChange(selectedProduct, "approved")} disabled={selectedProduct.status === "approved"}>Approve</button>
          <button type="button" className="admin-secondary-button admin-danger-button" onClick={() => requestStatusChange(selectedProduct, "rejected")} disabled={selectedProduct.status === "rejected"}>Reject</button>
          <button type="button" className="admin-secondary-button" onClick={() => requestStatusChange(selectedProduct, "inactive")} disabled={selectedProduct.status === "inactive"}>Deactivate</button>
        </section>
      </div>}
    </UiDrawer>

    <Modal open={Boolean(confirmation)} onClose={() => setConfirmation(null)} title={confirmation?.status === "approved" ? "Approve this product?" : confirmation?.status === "rejected" ? "Reject this product?" : "Deactivate this product?"}>
      <p>{confirmation ? `Confirm ${confirmation.status === "approved" ? "approval" : confirmation.status === "rejected" ? "rejection" : "deactivation"} for ${confirmation.product.name}.` : ""}</p>
      <div className="admin-modal-actions"><Button variant="secondary" onClick={() => setConfirmation(null)}>Cancel</Button><Button onClick={confirmStatusChange}>Confirm</Button></div>
    </Modal>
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
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [viewMode, setViewMode] = useState("grid");
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  function submit(event) {
    event.preventDefault();
    setError("");
    try {
      adminService.saveCategory({ ...form, ...(editing ? { id: editing } : {}) }, actor);
      setForm(blank);
      setEditing("");
      setFormOpen(false);
    } catch (actionError) { setError(actionError.message); }
  }
  const activeCount = categories.filter((category) => category.status === "active").length;
  const inactiveCount = categories.length - activeCount;
  const visibleCategories = categories
    .filter((category) => category.name.toLowerCase().includes(search.trim().toLowerCase()))
    .filter((category) => statusFilter === "all" || category.status === statusFilter)
    .sort((left, right) => sortBy === "name-desc" ? right.name.localeCompare(left.name) : left.name.localeCompare(right.name));
  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setSortBy("name-asc"); };
  return <section className="admin-category-page">
    <div className="admin-category-page-header">
      <div className="admin-category-heading-copy"><span className="admin-section-kicker">Marketplace management</span><h2>Categories</h2><p>Organize your marketplace products.</p></div>
      <button type="button" className="admin-primary-button" onClick={() => { setEditing(""); setForm(blank); setFormOpen(true); }}><Plus />Add Category</button>
    </div>
    <section className="admin-category-overview" aria-labelledby="demo-category-overview-title">
      <div className="admin-category-overview-heading"><h3 id="demo-category-overview-title">Category overview</h3></div>
      <div className="admin-category-summary">
        <article className="soft-blue"><span><Tags /></span><div><small>Total Categories</small><strong>{categories.length}</strong><p>All categories</p></div></article>
        <article className="soft-green"><span><BadgeCheck /></span><div><small>Active Categories</small><strong>{activeCount}</strong><p>Available for listings</p></div></article>
        <article className="lavender"><span><Boxes /></span><div><small>Subcategories</small><strong>0</strong><p>Backend subcategories unavailable</p></div></article>
        <article className="soft-red"><span><CircleAlert /></span><div><small>Inactive Categories</small><strong>{inactiveCount}</strong><p>Not available</p></div></article>
      </div>
    </section>
    <div className="admin-category-directory">
      <div className="admin-category-toolbar">
        <label className="admin-category-search"><Search /><span className="sr-only">Search categories</span><input type="search" aria-label="Search categories" placeholder="Search category name" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label className="admin-category-filter"><span>Status</span><select aria-label="Filter categories by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
        <label className="admin-category-filter"><span>Sort</span><select aria-label="Sort categories" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="name-asc">Name A-Z</option><option value="name-desc">Name Z-A</option></select></label>
        <button type="button" className="admin-category-clear" onClick={clearFilters}>Clear Filters</button>
        <div className="admin-category-view-switch" aria-label="Category view"><button type="button" className={viewMode === "grid" ? "active" : ""} aria-label="Grid view" onClick={() => setViewMode("grid")}><LayoutGrid /></button><button type="button" className={viewMode === "list" ? "active" : ""} aria-label="List view" onClick={() => setViewMode("list")}><List /></button></div>
      </div>
      <div className="admin-category-results-heading"><b>{visibleCategories.length} {visibleCategories.length === 1 ? "category" : "categories"}</b></div>
      {!visibleCategories.length ? <div className="admin-category-empty"><span><Tags /></span><h3>No matching categories</h3><p>Try changing or clearing the search and filters.</p><button type="button" className="admin-secondary-button" onClick={clearFilters}>Clear Filters</button></div> : <div className={`admin-category-cards ${viewMode === "list" ? "list-view" : "grid-view"}`}>
        {visibleCategories.map((category) => <article className="admin-category-card" key={category.id}>
          <div className="admin-category-card-icon">{category.image ? <img src={category.image} alt="" /> : <Tags />}</div>
          <div className="admin-category-card-copy"><h3>{category.name}</h3><p>{category.description || "No description provided."}</p></div>
          <div className="admin-category-card-stats"><span><b>0</b> subcategories</span><span><b>Not Available</b> listed products</span></div>
          <div className="admin-category-card-status"><span className={category.status === "active" ? "active" : "inactive"}><i />{category.status === "active" ? "Active" : "Inactive"}</span></div>
          <div className="admin-category-card-actions"><button type="button" className="admin-category-manage" onClick={() => { setEditing(category.id); setForm({ ...category }); setFormOpen(true); }}>Manage</button><button type="button" className="admin-category-edit" onClick={() => { setEditing(category.id); setForm({ ...category }); setFormOpen(true); }}>Edit</button></div>
        </article>)}
      </div>}
    </div>
    <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Edit category" : "Add category"}>
      <form className="admin-category-modal-form" onSubmit={submit}>
        <Input id="admin-category-name" label="Category name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <label className="admin-field">Description<textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <Input id="admin-category-image" label="Image URL (optional)" type="url" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} />
        <label className="admin-checkbox"><input type="checkbox" checked={form.requiresFssai} onChange={(event) => setForm({ ...form, requiresFssai: event.target.checked })} />Requires approved FSSAI</label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-modal-actions"><Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button><Button type="submit">{editing ? "Save category" : "Create category"}</Button></div>
      </form>
    </Modal>
  </section>;
}

function PersistentCategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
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
  const [formOpen, setFormOpen] = useState(false);
  const [managedCategoryId, setManagedCategoryId] = useState("");
  const [statusConfirmation, setStatusConfirmation] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [viewMode, setViewMode] = useState("grid");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const pageSize = 12;

  async function loadCategories() {
    setLoading(true);
    setError("");
    try {
      const [rows, productRows] = await Promise.all([
        listAdminCategories(),
        listAdminProducts().catch(() => null),
      ]);
      if (!Array.isArray(rows)) {
        throw new Error("The category service returned an invalid response.");
      }
      setCategories(rows);
      setProducts(Array.isArray(productRows) ? productRows : []);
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
    setFormOpen(false);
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
    setFormOpen(true);
    setError("");
    setMessage("");
  }

  function beginCreate(parentId = "") {
    resetForm();
    setForm((current) => ({ ...current, parentId }));
    setFormOpen(true);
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

  const subcategories = categories.filter((category) => category.parentId);
  const activeCount = categories.filter((category) => category.active).length;
  const inactiveCount = categories.length - activeCount;
  const matchingCategories = mainCategories.filter((category) => {
    const matchesSearch = category.name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? category.active : !category.active);
    return matchesSearch && matchesStatus;
  });
  const sortedCategories = [...matchingCategories].sort((left, right) => {
    if (sortBy === "name-desc") return right.name.localeCompare(left.name);
    if (sortBy === "order") return (left.displayOrder ?? 0) - (right.displayOrder ?? 0);
    return left.name.localeCompare(right.name);
  });
  const totalPages = Math.max(1, Math.ceil(sortedCategories.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedCategories = sortedCategories.slice((safePage - 1) * pageSize, safePage * pageSize);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const clearCategoryFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setSortBy("name-asc");
    setPage(1);
  };
  const productCountForCategory = (category) => products.filter((product) => product.category === category.name).length;
  const subcategoryCountForCategory = (category) => categories.filter((item) => item.parentId === category.id).length;
  const managedCategory = categories.find((category) => category.id === managedCategoryId) || null;
  const managedSubcategories = managedCategory
    ? categories.filter((category) => category.parentId === managedCategory.id)
    : [];

  return <section className="admin-category-page">
    <div className="admin-category-page-header">
      <div className="admin-category-heading-copy">
        <span className="admin-section-kicker">Marketplace management</span>
        <h2>Categories</h2>
        <p>Organize your marketplace products.</p>
      </div>
      <button type="button" className="admin-primary-button" onClick={() => beginCreate()}><Plus />Add Category</button>
    </div>

    <section className="admin-category-overview" aria-labelledby="admin-category-overview-title">
      <div className="admin-category-overview-heading"><h3 id="admin-category-overview-title">Category overview</h3></div>
      <div className="admin-category-summary">
        <article className="soft-blue"><span><Tags /></span><div><small>Total Categories</small><strong>{categories.length}</strong><p>All categories</p></div></article>
        <article className="soft-green"><span><BadgeCheck /></span><div><small>Active Categories</small><strong>{activeCount}</strong><p>Available for listings</p></div></article>
        <article className="lavender"><span><Boxes /></span><div><small>Subcategories</small><strong>{subcategories.length}</strong><p>Linked categories</p></div></article>
        <article className="soft-red"><span><CircleAlert /></span><div><small>Inactive Categories</small><strong>{inactiveCount}</strong><p>Not available</p></div></article>
      </div>
    </section>

    {message && <p className="auth-otp-success" role="status">{message}</p>}
    {error && categories.length === 0 && <p className="admin-error" role="alert">{friendlyAdminError(error, "view categories")}</p>}

    <div className="admin-category-directory">
      <div className="admin-category-toolbar">
        <label className="admin-category-search"><Search /><span className="sr-only">Search categories</span><input type="search" aria-label="Search categories" placeholder="Search category name" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
        <label className="admin-category-filter"><span>Status</span><select aria-label="Filter categories by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
        <label className="admin-category-filter"><span>Sort</span><select aria-label="Sort categories" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="name-asc">Name A-Z</option><option value="name-desc">Name Z-A</option><option value="order">Display order</option></select></label>
        <button type="button" className="admin-category-clear" onClick={clearCategoryFilters}>Clear Filters</button>
        <div className="admin-category-view-switch" aria-label="Category view">
          <button type="button" className={viewMode === "grid" ? "active" : ""} aria-label="Grid view" onClick={() => setViewMode("grid")}><LayoutGrid /></button>
          <button type="button" className={viewMode === "list" ? "active" : ""} aria-label="List view" onClick={() => setViewMode("list")}><List /></button>
        </div>
      </div>

      <div className="admin-category-results-heading"><b>{matchingCategories.length} {matchingCategories.length === 1 ? "category" : "categories"}</b>{matchingCategories.length > pageSize && <span>Showing {(safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, matchingCategories.length)} of {matchingCategories.length}</span>}</div>
      {loading ? <p className="admin-category-loading" role="status">Loading categories…</p> : sortedCategories.length === 0 ? (
        <div className="admin-category-empty"><span><Tags /></span><h3>No matching categories</h3><p>Try changing or clearing the search and filters.</p><button type="button" className="admin-secondary-button" onClick={clearCategoryFilters}>Clear Filters</button></div>
      ) : <>
        <div className={`admin-category-cards ${viewMode === "list" ? "list-view" : "grid-view"}`}>
          {pagedCategories.map((category) => {
            const subcategoryCount = subcategoryCountForCategory(category);
            const productCount = productCountForCategory(category);
            return <article className="admin-category-card" key={category.id}>
              <div className="admin-category-card-icon">{category.imageUrl ? <img src={category.imageUrl} alt="" /> : <Tags />}</div>
              <div className="admin-category-card-copy"><h3>{category.name}</h3><p>{category.description || "No description provided."}</p></div>
              <div className="admin-category-card-stats"><span><b>{subcategoryCount}</b> subcategories</span><span><b>{productCount}</b> listed products</span></div>
              <div className="admin-category-card-status"><span className={category.active ? "active" : "inactive"}><i />{category.active ? "Active" : "Inactive"}</span></div>
              <div className="admin-category-card-actions"><button type="button" className="admin-category-manage" onClick={() => setManagedCategoryId(category.id)}>Manage</button><button type="button" className="admin-category-edit" onClick={() => beginEdit(category)}>Edit</button></div>
            </article>;
          })}
        </div>
        {sortedCategories.length > pageSize && <nav className="admin-category-pagination" aria-label="Category pagination"><button type="button" disabled={safePage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Previous page"><ChevronLeft /></button><span>Page {safePage} of {totalPages}</span><button type="button" disabled={safePage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} aria-label="Next page"><ChevronRight /></button></nav>}
      </>}
    </div>

    <Modal open={formOpen} onClose={() => { if (!saving) resetForm(); }} title={editing ? "Edit category" : "Add category or subcategory"}>
      <form className="admin-category-modal-form" onSubmit={submit}>
        <Input id="admin-category-name" label="Category name" required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <Input id="admin-category-slug" label="Slug (optional)" maxLength={120} value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Generated from the category name" />
        <label className="admin-field">Description (optional)<textarea maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <Input id="admin-category-image" label="Image URL (optional)" type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} />
        <Select id="admin-category-parent" label="Parent category" value={form.parentId} disabled={Boolean(editing && editingHasChildren)} onChange={(event) => setForm({ ...form, parentId: event.target.value })} options={[{ value: "", label: "Main category" }, ...mainCategories.filter((category) => category.id !== editing).map((category) => ({ value: category.id, label: category.name }))]} />
        <Input id="admin-category-order" label="Display order" type="number" min={0} step={1} value={form.displayOrder} onChange={(event) => setForm({ ...form, displayOrder: event.target.value })} placeholder="Appended automatically when blank" />
        <label className="admin-checkbox"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />Active</label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-modal-actions"><Button type="button" variant="secondary" disabled={saving} onClick={resetForm}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save category"}</Button></div>
      </form>
    </Modal>

    <UiDrawer open={Boolean(managedCategory)} onClose={() => setManagedCategoryId("")} title={managedCategory?.name || "Manage category"}>
      {managedCategory && <div className="admin-category-manage-panel">
        <section><h3>Subcategories</h3>{managedSubcategories.length ? <div className="admin-category-sublist">{managedSubcategories.map((subcategory) => <article key={subcategory.id}><div><b>{subcategory.name}</b><span>{subcategory.active ? "Active" : "Inactive"}</span></div><div className="admin-actions"><Button variant="secondary" onClick={() => beginEdit(subcategory)}>Edit</Button><Button variant="secondary" onClick={() => setStatusConfirmation(subcategory)}>{subcategory.active ? "Deactivate" : "Activate"}</Button></div></article>)}</div> : <p className="admin-help">No subcategories have been added.</p>}<button type="button" className="admin-secondary-button" onClick={() => { setManagedCategoryId(""); beginCreate(managedCategory.id); }}><Plus />Add subcategory</button></section>
        <section><h3>Category status</h3><p>{managedCategory.active ? "Active" : "Inactive"} · Display order {managedCategory.displayOrder}</p><button type="button" className="admin-secondary-button" onClick={() => setStatusConfirmation(managedCategory)}>{managedCategory.active ? "Deactivate category" : "Activate category"}</button></section>
      </div>}
    </UiDrawer>

    <Modal open={Boolean(statusConfirmation)} onClose={() => setStatusConfirmation(null)} title={statusConfirmation?.active ? "Deactivate category?" : "Activate category?"}>
      <p>{statusConfirmation?.active ? `Deactivate ${statusConfirmation.name}?` : `Activate ${statusConfirmation?.name}?`}</p>
      <div className="admin-modal-actions"><Button variant="secondary" onClick={() => setStatusConfirmation(null)}>Cancel</Button><Button onClick={async () => { const category = statusConfirmation; setStatusConfirmation(null); if (category) await toggleActive(category); }}>{statusConfirmation?.active ? "Deactivate" : "Activate"}</Button></div>
    </Modal>
  </section>;
}

function Orders({ actor }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  useEffect(() => {
    let active = true;
    if (!isBackendSession()) {
      setOrders(adminService.getOrders(actor));
      setError("");
      setLoading(false);
      return () => { active = false; };
    }
    listAdminOrders()
      .then((rows) => {
        if (active) setOrders(Array.isArray(rows) ? rows : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load orders.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const matching = orders.filter((order) => {
    const textMatches = matchesDirectorySearch(search, [order.id, order.customer, order.seller]);
    const statusMatches = statusFilter === "all" || String(order.status).toLowerCase() === statusFilter;
    const paymentMatches = paymentFilter === "all" || String(order.paymentStatus).toLowerCase() === paymentFilter;
    const date = order.date ? String(order.date).slice(0, 10) : "";
    const fromMatches = !fromDate || (date && date >= fromDate);
    const toMatches = !toDate || (date && date <= toDate);
    return textMatches && statusMatches && paymentMatches && fromMatches && toMatches;
  });
  const sorted = [...matching].sort((left, right) => {
    if (sortBy === "amount-desc") return Number(right.total || 0) - Number(left.total || 0);
    if (sortBy === "amount-asc") return Number(left.total || 0) - Number(right.total || 0);
    if (sortBy === "date-asc") return new Date(left.date || 0) - new Date(right.date || 0);
    return new Date(right.date || 0) - new Date(left.date || 0);
  });
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);
  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setPaymentFilter("all"); setFromDate(""); setToDate(""); setSortBy("date-desc"); setPage(1); };
  const statusCounts = orders.reduce((counts, order) => {
    const status = String(order.status || "").toLowerCase();
    counts[status] = (counts[status] || 0) + 1;
    return counts;
  }, {});
  const formatDate = (value) => value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "Not Available";
  if (loading) return <div className="admin-workspace-loading" role="status">Loading orders…</div>;
  if (error) return <p className="admin-error" role="alert">{friendlyAdminError(error, "view orders")}</p>;
  return <section className="admin-managed-page">
    <div className="admin-managed-page-header"><div><span className="admin-section-kicker">Marketplace operations</span><h2>Orders</h2><p>Review and track marketplace orders.</p></div>{isBackendSession() && <span className="admin-live-pill"><i />Live data</span>}</div>
    <section className="admin-managed-overview"><div className="admin-managed-section-heading"><h3>Order overview</h3></div><div className="admin-managed-summary admin-orders-summary">
      <article className="soft-blue"><span><ShoppingCart /></span><div><small>Total Orders</small><strong>{orders.length}</strong><p>All orders</p></div></article>
      <article className="lavender"><span><PackageCheck /></span><div><small>Processing</small><strong>{statusCounts.processing || 0}</strong><p>Being prepared</p></div></article>
      <article className="soft-orange"><span><ShoppingBag /></span><div><small>Shipped</small><strong>{statusCounts.shipped || 0}</strong><p>In delivery</p></div></article>
      <article className="soft-green"><span><BadgeCheck /></span><div><small>Delivered</small><strong>{statusCounts.delivered || 0}</strong><p>Completed</p></div></article>
    </div></section>
    <div className="admin-managed-directory">
      <div className="admin-managed-filter-bar">
        <label className="admin-managed-search"><Search /><span className="sr-only">Search orders</span><input type="search" aria-label="Search orders" placeholder="Search order, customer or seller" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
        <label className="admin-managed-filter"><span>Order status</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="all">All statuses</option>{["placed","processing","packed","shipped","delivered","cancelled"].map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label>
        <label className="admin-managed-filter"><span>Payment</span><select value={paymentFilter} onChange={(event) => { setPaymentFilter(event.target.value); setPage(1); }}><option value="all">All payments</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="refunded">Refunded</option></select></label>
        <label className="admin-managed-filter"><span>From</span><input type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} /></label>
        <label className="admin-managed-filter"><span>To</span><input type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1); }} /></label>
        <label className="admin-managed-filter"><span>Sort</span><select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="amount-desc">Amount high to low</option><option value="amount-asc">Amount low to high</option></select></label>
        <button type="button" className="admin-managed-clear" onClick={clearFilters}>Clear Filters</button>
      </div>
      <div className="admin-managed-results-heading"><b>{matching.length} {matching.length === 1 ? "order" : "orders"}</b></div>
      {!sorted.length ? <div className="admin-managed-empty"><ShoppingCart /><h3>No matching orders</h3><p>Change or clear the filters to see more orders.</p></div> : <>
        <div className="admin-managed-table-wrap"><table className="admin-managed-table"><thead><tr><th>Order</th><th>Customer</th><th>Seller</th><th>Status</th><th>Payment</th><th>Date</th><th>Amount</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{paged.map((order) => <tr key={order.id}><td><b>{order.id}</b></td><td>{order.customer}</td><td>{order.seller}</td><td><Status value={order.status} /></td><td>{order.paymentStatus || "Not Available"}</td><td>{formatDate(order.date)}</td><td>₹{Number(order.total || 0).toLocaleString("en-IN")}</td><td><button type="button" className="admin-managed-view" onClick={() => setSelectedOrder(order)}>View Order</button></td></tr>)}</tbody></table></div>
        <div className="admin-managed-mobile-list">{paged.map((order) => <article className="admin-managed-mobile-card" key={order.id}><div><b>{order.id}</b><Status value={order.status} /></div><dl><div><dt>Customer</dt><dd>{order.customer}</dd></div><div><dt>Seller</dt><dd>{order.seller}</dd></div><div><dt>Payment</dt><dd>{order.paymentStatus || "Not Available"}</dd></div><div><dt>Date</dt><dd>{formatDate(order.date)}</dd></div><div><dt>Amount</dt><dd>₹{Number(order.total || 0).toLocaleString("en-IN")}</dd></div></dl><button type="button" className="admin-managed-view" onClick={() => setSelectedOrder(order)}>View Order</button></article>)}</div>
      </>}
      {sorted.length > pageSize && <nav className="admin-managed-pagination"><button type="button" disabled={safePage === 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {safePage} of {totalPages}</span><button type="button" disabled={safePage === totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></nav>}
    </div>
    <UiDrawer open={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title={selectedOrder ? `Order ${selectedOrder.id}` : "Order details"}>
      {selectedOrder && <div className="admin-managed-detail"><dl><div><dt>Customer</dt><dd>{selectedOrder.customer}</dd></div><div><dt>Seller</dt><dd>{selectedOrder.seller}</dd></div><div><dt>Fulfilment</dt><dd>{selectedOrder.fulfillment || "Not Available"}</dd></div><div><dt>Payment</dt><dd>{selectedOrder.paymentStatus || "Not Available"}</dd></div><div><dt>Order date</dt><dd>{formatDate(selectedOrder.date)}</dd></div><div><dt>Amount</dt><dd>₹{Number(selectedOrder.total || 0).toLocaleString("en-IN")}</dd></div></dl><section><h3>Order timeline</h3><ol className="admin-timeline"><li className="active"><b>Order received</b><span>{formatDate(selectedOrder.date)}</span></li><li className={String(selectedOrder.status).toLowerCase() !== "placed" ? "active" : ""}><b>Processing status</b><span>{selectedOrder.status || "Not Available"}</span></li></ol></section></div>}
    </UiDrawer>
  </section>;
}

function Subscriptions({ actor }) {
  const subscriptions = adminService.getSubscriptions(actor);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const matching = subscriptions.filter((item) => {
    const matchesSearch = `${item.id} ${item.seller} ${item.plan}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch && (statusFilter === "all" || item.status === statusFilter);
  });
  const counts = subscriptions.reduce((result, item) => {
    result[item.status] = (result[item.status] || 0) + 1;
    return result;
  }, {});
  return <section className="admin-managed-page">
    <div className="admin-managed-page-header"><div><span className="admin-section-kicker">Business management</span><h2>Subscriptions</h2><p>Review seller plans and renewal information.</p></div><span className="admin-demo-pill">Sample data</span></div>
    <section className="admin-managed-overview"><div className="admin-managed-section-heading"><h3>Subscription overview</h3></div><div className="admin-managed-summary">
      <article className="soft-blue"><span><CreditCard /></span><div><small>Total Subscriptions</small><strong>{subscriptions.length}</strong><p>All records</p></div></article>
      <article className="soft-green"><span><BadgeCheck /></span><div><small>Active</small><strong>{counts.active || 0}</strong><p>Current plans</p></div></article>
      <article className="lavender"><span><CalendarDays /></span><div><small>Upcoming renewals</small><strong>Not Available</strong><p>Live renewal feed unavailable</p></div></article>
      <article className="soft-orange"><span><CircleAlert /></span><div><small>Expired</small><strong>{counts.expired || counts.cancelled || 0}</strong><p>Past records</p></div></article>
    </div></section>
    <div className="admin-managed-directory">
      <div className="admin-managed-filter-bar"><label className="admin-managed-search"><Search /><span className="sr-only">Search subscriptions</span><input type="search" aria-label="Search subscriptions" placeholder="Search seller or plan" value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="admin-managed-filter"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option></select></label><button type="button" className="admin-managed-clear" onClick={() => { setSearch(""); setStatusFilter("all"); }}>Clear Filters</button></div>
      <div className="admin-managed-results-heading"><b>{matching.length} subscriptions</b><span>Prices and billing actions are not simulated</span></div>
      {!matching.length ? <div className="admin-managed-empty"><CreditCard /><h3>No matching subscriptions</h3><p>Change or clear the filters.</p></div> : <div className="admin-subscription-grid">{matching.map((item) => <article className="admin-subscription-card" key={item.id}><div className="admin-subscription-icon"><CreditCard /></div><div><small>{item.plan}</small><h3>{item.seller}</h3><p>{item.billing}</p></div><b>₹{Number(item.amount || 0).toLocaleString("en-IN")}</b><Status value={item.status} /><button type="button" className="admin-managed-view" onClick={() => setSelected(item)}>View Details</button></article>)}</div>}
    </div>
    <UiDrawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.seller || "Subscription details"}>{selected && <dl className="admin-managed-detail"><div><dt>Plan</dt><dd>{selected.plan}</dd></div><div><dt>Amount</dt><dd>₹{Number(selected.amount || 0).toLocaleString("en-IN")}</dd></div><div><dt>Billing cycle</dt><dd>{selected.billing}</dd></div><div><dt>Status</dt><dd>{selected.status}</dd></div><div><dt>Renewal date</dt><dd>{selected.renewsAt || "Not Available"}</dd></div><div><dt>Payment status</dt><dd>Not Available — no billing backend is connected</dd></div></dl>}</UiDrawer>
  </section>;
}

function Reviews({ actor, run }) {
  const reviews = adminService.getReviews(actor);
  const [reasons, setReasons] = useState({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const visible = reviews.filter((review) => {
    const matchesSearch = `${review.id} ${review.customer} ${review.product}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch && (statusFilter === "all" || review.status === statusFilter);
  });
  const avg = reviews.length ? (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length).toFixed(1) : "Not Available";
  return <section className="admin-managed-page">
    <div className="admin-managed-page-header"><div><span className="admin-section-kicker">Customer support</span><h2>Reviews</h2><p>Moderate customer feedback using existing actions.</p></div><span className="admin-demo-pill">Sample data</span></div>
    <section className="admin-managed-overview"><div className="admin-managed-section-heading"><h3>Review overview</h3></div><div className="admin-managed-summary">
      <article className="soft-blue"><span><Star /></span><div><small>Total Reviews</small><strong>{reviews.length}</strong><p>Available records</p></div></article>
      <article className="soft-green"><span><BadgeCheck /></span><div><small>Average Rating</small><strong>{avg}</strong><p>Out of 5</p></div></article>
      <article className="soft-orange"><span><TrendingUp /></span><div><small>Positive Reviews</small><strong>{reviews.filter((row) => row.rating >= 4).length}</strong><p>4 or 5 stars</p></div></article>
      <article className="soft-red"><span><CircleAlert /></span><div><small>Negative Reviews</small><strong>{reviews.filter((row) => row.rating <= 2).length}</strong><p>1 or 2 stars</p></div></article>
    </div></section>
    <div className="admin-managed-directory">
      <div className="admin-managed-filter-bar"><label className="admin-managed-search"><Search /><span className="sr-only">Search reviews</span><input type="search" aria-label="Search reviews" placeholder="Search customer or product" value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="admin-managed-filter"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="visible">Visible</option><option value="hidden">Hidden</option><option value="removed">Removed</option></select></label><button type="button" className="admin-managed-clear" onClick={() => { setSearch(""); setStatusFilter("all"); }}>Clear Filters</button></div>
      <div className="admin-managed-results-heading"><b>{visible.length} reviews</b></div>
      <div className="admin-review-grid">{visible.map((row) => <article className="admin-review-card" key={row.id}><div className="admin-review-top"><div><b>{row.customer}</b><small>{row.product}</small></div><Status value={row.status} /></div><div className="admin-review-rating" aria-label={`${row.rating} out of 5`}>{Array.from({ length: 5 }).map((_, index) => <Star key={index} className={index < row.rating ? "filled" : ""} />)}</div><p>{row.text}</p><div className="admin-review-actions"><button type="button" className="admin-managed-view" onClick={() => setSelected(row)}>View Details</button></div></article>)}</div>
    </div>
    <UiDrawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.id || "Review details"}>{selected && <div className="admin-managed-detail"><dl><div><dt>Customer</dt><dd>{selected.customer}</dd></div><div><dt>Product</dt><dd>{selected.product}</dd></div><div><dt>Rating</dt><dd>{selected.rating} / 5</dd></div><div><dt>Status</dt><dd>{selected.status}</dd></div></dl><section><h3>Review</h3><p>{selected.text}</p></section><label className="admin-managed-field"><span>Moderation reason</span><input type="text" aria-label="Moderation reason" value={reasons[selected.id] || ""} placeholder="Reason required" onChange={(event) => setReasons((old) => ({ ...old, [selected.id]: event.target.value }))} /></label><div className="admin-product-detail-actions"><button type="button" className="admin-secondary-button" disabled={selected.status === "hidden"} onClick={() => run(() => adminService.moderateReview(selected.id, "hidden", reasons[selected.id] || "", actor), () => setSelected(null))}>Hide review</button><button type="button" className="admin-secondary-button admin-danger-button" disabled={selected.status === "removed"} onClick={() => run(() => adminService.moderateReview(selected.id, "removed", reasons[selected.id] || "", actor), () => setSelected(null))}>Remove review</button></div></div>}</UiDrawer>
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const visibleComplaints = complaints.filter((complaint) => {
    const matchesSearch = `${complaint.id} ${complaint.subject} ${complaint.customer} ${complaint.seller}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch && (statusFilter === "all" || complaint.status === statusFilter);
  });

  const matchingTickets = supportTickets.filter((ticket) => {
    const text = `${ticket.id} ${ticket.name} ${ticket.email} ${ticket.subject} ${ticket.description}`.toLowerCase();
    return text.includes(supportSearch.trim().toLowerCase()) && (supportStatus === "all" || ticket.status === supportStatus);
  });

  function updateSupportTicket(id, updates) {
    run(() => supportTicketService.updateTicket(id, updates), () => setSupportTickets(supportTicketService.getTickets()));
  }

  const openCount = complaints.filter((row) => ["Open", "In Progress", "Awaiting Response"].includes(row.status)).length;
  const resolvedCount = complaints.filter((row) => ["Resolved", "Closed"].includes(row.status)).length;
  return <section className="admin-managed-page">
    <div className="admin-managed-page-header"><div><span className="admin-section-kicker">Customer support</span><h2>Complaints</h2><p>Review and manage customer support cases.</p></div><span className="admin-demo-pill">Sample data</span></div>
    <section className="admin-managed-overview"><div className="admin-managed-section-heading"><h3>Complaint overview</h3></div><div className="admin-managed-summary">
      <article className="soft-blue"><span><MessageSquareWarning /></span><div><small>Total Complaints</small><strong>{complaints.length}</strong><p>Available cases</p></div></article>
      <article className="lavender"><span><CircleAlert /></span><div><small>Open</small><strong>{openCount}</strong><p>Need attention</p></div></article>
      <article className="soft-orange"><span><RefreshCw /></span><div><small>In Progress</small><strong>{complaints.filter((row) => row.status === "In Progress").length}</strong><p>Being handled</p></div></article>
      <article className="soft-green"><span><BadgeCheck /></span><div><small>Resolved</small><strong>{resolvedCount}</strong><p>Closed cases</p></div></article>
    </div></section>
    <div className="admin-managed-directory">
      <div className="admin-managed-filter-bar"><label className="admin-managed-search"><Search /><span className="sr-only">Search complaints</span><input type="search" aria-label="Search complaints" placeholder="Search case, customer or issue" value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="admin-managed-filter"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{["Open","In Progress","Awaiting Response","Resolved","Closed"].map((status) => <option key={status}>{status}</option>)}</select></label><button type="button" className="admin-managed-clear" onClick={() => { setSearch(""); setStatusFilter("all"); }}>Clear Filters</button></div>
      <div className="admin-managed-results-heading"><b>{visibleComplaints.length} complaints</b></div>
      <div className="admin-complaint-list">{visibleComplaints.map((row) => <article className="admin-complaint-card" key={row.id}><div><b>{row.id}</b><Status value={row.status} /></div><h3>{row.subject}</h3><p>{row.customer} · {row.seller}</p><small>Opened {row.openedAt}</small><button type="button" className="admin-managed-view" onClick={() => setSelected(row)}>View Details</button></article>)}</div>
    </div>
    <section className="admin-managed-directory"><div className="admin-managed-results-heading"><b>Help Center demo tickets</b><span>{matchingTickets.length} matching tickets</span></div><div className="admin-managed-filter-bar"><label className="admin-managed-search"><Search /><span className="sr-only">Search support tickets</span><input type="search" aria-label="Search support tickets" placeholder="Search ticket, customer or subject" value={supportSearch} onChange={(event) => setSupportSearch(event.target.value)} /></label><label className="admin-managed-filter"><span>Status</span><select aria-label="Filter support tickets" value={supportStatus} onChange={(event) => setSupportStatus(event.target.value)}><option value="all">All statuses</option>{["Open","In Progress","Awaiting Response","Resolved","Closed"].map((value) => <option key={value}>{value}</option>)}</select></label></div><div className="admin-complaint-list">{matchingTickets.map((ticket) => <article className="admin-complaint-card" key={ticket.id}><div><b>{ticket.id}</b><Status value={ticket.status} /></div><h3>{ticket.subject}</h3><p>{ticket.name} · {ticket.category}</p><small>{ticket.description}</small><label className="admin-managed-field"><span>Status</span><select value={ticket.status} onChange={(event) => updateSupportTicket(ticket.id, { status: event.target.value })}>{["Open","In Progress","Awaiting Response","Resolved","Closed"].map((value) => <option key={value}>{value}</option>)}</select></label></article>)}</div></section>
    <UiDrawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.id || "Complaint details"}>{selected && <div className="admin-managed-detail"><dl><div><dt>Customer</dt><dd>{selected.customer}</dd></div><div><dt>Seller</dt><dd>{selected.seller}</dd></div><div><dt>Status</dt><dd>{selected.status}</dd></div><div><dt>Assignee</dt><dd>{selected.assignee}</dd></div><div><dt>Opened</dt><dd>{selected.openedAt}</dd></div></dl><section><h3>Issue</h3><p>{selected.subject}</p></section><label className="admin-managed-field"><span>Resolution details</span><textarea value={resolution[selected.id] ?? selected.resolution} onChange={(event) => setResolution((old) => ({ ...old, [selected.id]: event.target.value }))} /></label><label className="admin-managed-field"><span>Internal note</span><input value={remark[selected.id] || ""} onChange={(event) => setRemark((old) => ({ ...old, [selected.id]: event.target.value }))} /></label><div className="admin-product-detail-actions"><button type="button" className="admin-secondary-button" onClick={() => run(() => adminService.updateComplaint(selected.id, { remark: remark[selected.id] || "" }, actor))}>Add note</button><button type="button" className="admin-secondary-button" onClick={() => run(() => adminService.updateComplaint(selected.id, { status: "Resolved", resolution: resolution[selected.id] || "" }, actor), () => setSelected(null))}>Resolve complaint</button></div></div>}</UiDrawer>
  </section>;
}

function Reports({ actor }) {
  const [reports, setReports] = useState({ topProducts: [], categories: [], orderStatuses: [], monthlySales: [] });
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("monthly");
  useEffect(() => {
    let active = true;
    if (!isBackendSession()) {
      setReports(adminService.getReports(actor));
      setError("");
      return () => { active = false; };
    }
    getAdminReports()
      .then((data) => {
        if (active) setReports(data);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load reports.");
      });
    return () => { active = false; };
  }, []);
  if (error) return <p className="admin-error" role="alert">{friendlyAdminError(error, "view reports")}</p>;
  const maxSales = Math.max(1, ...reports.monthlySales.map((item) => item.amount));
  const orderStatusRows = reports.orderStatuses.map((item) => ({ id: item.status, ...item }));
  const categoryRows = reports.categories.map((item) => ({ ...item, id: item.id || item.name }));

  const visibleSales = period === "monthly" ? reports.monthlySales : reports.monthlySales.slice(-3);
  return <section className="admin-managed-page">
    <div className="admin-managed-page-header"><div><span className="admin-section-kicker">Marketplace analytics</span><h2>Reports</h2><p>Review marketplace performance using available data.</p></div><span className={isBackendSession() ? "admin-live-pill" : "admin-demo-pill"}>{isBackendSession() ? "Live data" : "Sample data"}</span></div>
    <div className="admin-managed-toolbar"><label className="admin-managed-filter"><span>Period</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="monthly">Monthly</option><option value="recent">Recent 3 months</option></select></label></div>
    <section className="admin-report-grid">
      <article className="admin-report-card"><div className="panel-head"><div><span className="admin-section-kicker">Sales overview</span><h3>Sales trend</h3></div></div>{visibleSales.length ? <div className="admin-bars" aria-label="Sales trend chart">{visibleSales.map((item) => <div key={item.month}><span title={`₹${item.amount.toLocaleString("en-IN")}`} style={{ height: `${Math.max(14, (item.amount / maxSales) * 100)}%` }} /><small>{item.month}</small></div>)}</div> : <p className="admin-help">Sales data is unavailable.</p>}</article>
      <article className="admin-report-card"><div className="panel-head"><div><span className="admin-section-kicker">Order performance</span><h3>Orders by status</h3></div></div><Table columns={[{ label: "Status", key: "status" }, { label: "Orders", key: "count" }]} rows={orderStatusRows} /></article>
    </section>
    <div className="admin-report-grid"><article className="admin-report-card"><div className="panel-head"><div><span className="admin-section-kicker">Product performance</span><h3>Top products by price</h3></div></div><Table columns={[{ label: "Product", key: "name" }, { label: "Seller", key: "seller" }, { label: "Category", key: "category" }, { label: "Price", render: (row) => `₹${row.price.toLocaleString("en-IN")}` }]} rows={reports.topProducts} /></article><article className="admin-report-card"><div className="panel-head"><div><span className="admin-section-kicker">Category performance</span><h3>Category coverage</h3></div></div><Table columns={[{ label: "Category", key: "name" }, { label: "Products", key: "products" }, { label: "Status", render: (row) => <Status value={row.status} /> }]} rows={categoryRows} /></article></div>
  </section>;
}

function AdminSettings({ actor }) {
  const [notifications, setNotifications] = useState(true);
  const [language, setLanguage] = useState("English");
  const [compact, setCompact] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("dailymrt:admin-preferences") || "{}");
      setNotifications(saved.notifications ?? true);
      setLanguage(saved.language || "English");
      setCompact(saved.compact ?? false);
    } catch {
      setNotifications(true);
    }
  }, []);
  const savePreferences = (event) => {
    event.preventDefault();
    try {
      localStorage.setItem("dailymrt:admin-preferences", JSON.stringify({ notifications, language, compact }));
      setMessage("Preferences saved on this browser.");
    } catch {
      setMessage("Preferences could not be saved in this browser.");
    }
  };
  return <section className="admin-managed-page">
    <div className="admin-managed-page-header"><div><span className="admin-section-kicker">Account</span><h2>Settings</h2><p>Manage your profile and supported preferences.</p></div></div>
    <div className="admin-settings-grid">
      <article className="admin-settings-card"><h3>Profile</h3><dl className="admin-managed-detail"><div><dt>Name</dt><dd>{actor.name || "Not Available"}</dd></div><div><dt>Email</dt><dd>{actor.email || "Not Available"}</dd></div><div><dt>Role</dt><dd>{ADMIN_ROLE_LABELS[actor.adminRole] || "Admin"}</dd></div></dl></article>
      <form className="admin-settings-card" onSubmit={savePreferences}><h3>Preferences</h3><label className="admin-managed-toggle"><input type="checkbox" checked={notifications} onChange={(event) => setNotifications(event.target.checked)} /><span><b>Notifications</b><small>Show browser preference only</small></span></label><label className="admin-managed-field"><span>Language</span><select value={language} onChange={(event) => setLanguage(event.target.value)}><option>English</option><option disabled>Hindi — not available</option></select></label><label className="admin-managed-toggle"><input type="checkbox" checked={compact} onChange={(event) => setCompact(event.target.checked)} /><span><b>Compact display</b><small>Use a denser layout where supported</small></span></label><div className="admin-modal-actions"><button type="button" className="admin-secondary-button" onClick={() => { setNotifications(true); setLanguage("English"); setCompact(false); setMessage(""); }}>Cancel</button><button type="submit" className="admin-primary-button">Save Changes</button></div>{message && <p className="auth-otp-success" role="status">{message}</p>}</form>
      <article className="admin-settings-card"><h3>Security</h3><p className="admin-help">Password change is not available for Admin accounts in the current application API.</p><Link className="admin-detail-link" to="/forgot-password">Open password recovery<ChevronRight /></Link></article>
    </div>
  </section>;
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
    if (!isBackendSession()) {
      setLogs(adminService.getAuditLogs(actor));
      setError("");
      return () => { active = false; };
    }
    listAdminAuditLogs()
      .then((rows) => {
        if (active) setLogs(Array.isArray(rows) ? rows : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load audit logs.");
      });
    return () => { active = false; };
  }, []);
  if (error) return <p className="admin-error" role="alert">{friendlyAdminError(error, "view audit logs")}</p>;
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
  const navigate = useNavigate();
  const section = location.pathname.split("/")[2] || "overview";
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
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
  const searchMatches = useMemo(() => allowedNavigation.filter((item) =>
    item.label.toLowerCase().includes(globalSearch.trim().toLowerCase())
  ), [allowedNavigation, globalSearch]);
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
  const title = section === "overview" && user.adminRole === "operations_admin"
    ? "Operations Dashboard"
    : section === "products" && user.adminRole === "operations_admin"
      ? "Products"
    : section === "categories" && user.adminRole === "operations_admin"
      ? "Categories"
    : TITLES[section] || "Admin portal";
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
    settings: <AdminSettings actor={user} />,
  }[section] || <section className="panel"><p>This Admin page is not available.</p></section>;
  const renderNavGroup = (group) => {
    const items = allowedNavigation.filter((item) => group.ids.includes(item.id));
    if (!items.length) return null;
    return (
      <div className="admin-nav-group" key={group.label}>
        <span className="admin-nav-group-label">{group.label}</span>
        {items.map((item) => (
          <NavLink key={item.id} end={item.id === "overview"} to={item.path} onClick={() => setMobileNavOpen(false)}>
            <AdminNavIcon id={item.id} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    );
  };
  const superAdminItems = allowedNavigation.filter((item) => ["admins", "audit"].includes(item.id));

  function submitPageSearch(event) {
    event.preventDefault();
    const match = searchMatches[0];
    if (match) {
      setGlobalSearch("");
      setMobileSearchOpen(false);
      navigate(match.path);
    }
  }

  return (
    <main className={`admin-app-shell${sidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      {mobileNavOpen && (
        <button type="button" className="admin-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />
      )}
      <aside className={`admin-sidebar${mobileNavOpen ? " mobile-open" : ""}`} aria-label="Admin portal navigation">
        <div className="admin-sidebar-brand">
          <Logo className="workspace-brand" to="/admin" ariaLabel="DailyMrt Admin dashboard" />
          <button ref={mobileNavCloseRef} type="button" className="admin-sidebar-mobile-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X /></button>
        </div>
        <div className="admin-sidebar-hub"><span>Admin Hub</span></div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {ADMIN_NAV_GROUPS.map(renderNavGroup)}
          {superAdminItems.length > 0 && (
            <div className="admin-nav-group">
              <span className="admin-nav-group-label">SUPER ADMIN</span>
              {superAdminItems.map((item) => (
                <NavLink key={item.id} to={item.path} onClick={() => setMobileNavOpen(false)}>
                  {item.id === "admins" ? <ShieldCheck aria-hidden="true" /> : <ScrollText aria-hidden="true" />}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          )}
        </nav>
      </aside>
      <section className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-page-heading">
            <button ref={mobileNavTriggerRef} type="button" className="admin-mobile-menu" aria-label="Open navigation" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen(true)}><Menu /></button>
            <button type="button" className="admin-header-collapse" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}>
              {sidebarCollapsed ? <ChevronRight /> : <ChevronLeft />}
            </button>
            <div className="admin-header-hub"><strong>Admin Hub</strong><span>{ADMIN_ROLE_LABELS[user.adminRole] || "Admin"} workspace</span></div>
          </div>
          <div className="admin-header-actions">
            <form className={`admin-global-search${mobileSearchOpen ? " mobile-open" : ""}`} role="search" onSubmit={submitPageSearch} onClick={() => setMobileSearchOpen(true)}>
              <Search aria-hidden="true" />
              <label className="sr-only" htmlFor="admin-page-search">Search pages</label>
              <input id="admin-page-search" value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search pages" />
              <kbd>⌘K</kbd>
            </form>
            <div className="admin-header-popover-wrap">
              <button type="button" className="admin-icon-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((open) => !open); setProfileOpen(false); }}>
                <Bell /><span className="admin-notification-dot" />
              </button>
              {notificationsOpen && (
                <div className="admin-popover admin-notifications">
                  <b>Notifications</b>
                  <p>No new system alerts. Review pending work from the dashboard.</p>
                  <Link to="/admin" onClick={() => setNotificationsOpen(false)}>Open dashboard</Link>
                </div>
              )}
            </div>
            <div className="admin-header-popover-wrap">
              <button type="button" className="admin-profile-button" aria-label="Open admin account menu" aria-expanded={profileOpen} onClick={() => { setProfileOpen((open) => !open); setNotificationsOpen(false); }}>
                <span className="admin-profile-avatar"><UserRound /></span>
                <span className="admin-profile-copy"><b>{user.name || "Admin"}</b><small>{ADMIN_ROLE_LABELS[user.adminRole] || "Admin"}</small></span>
                <ChevronDown />
              </button>
              {profileOpen && (
                <div className="admin-popover admin-profile-menu">
                  <Link to="/admin/settings" onClick={() => setProfileOpen(false)}><Settings /> Account settings</Link>
                  <button type="button" onClick={onSignOut}><LogOut /> Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="admin-main-scroll">
          <div className="admin-content-heading"><h1>{title}</h1></div>
          <div className="admin-mock-banner" role="note">{isBackendSession() ? "Live marketplace records are shown where available. Demo-only areas are clearly labeled." : "This local Admin session uses sample data. Sign in with a provisioned backend Admin account for live records."}</div>
          {feedback && <p className="admin-error" role="alert">{feedback}</p>}
          {content}
        </main>
      </section>
    </main>
  );
}

function HealthcareDemoManagement({ requests, onStatusChange }) {
  const statuses = ["Pending Verification", "Under Review", "Approved", "Rejected", "Resubmission Required"];
  return <div className="admin-healthcare-demo"><section className="panel prescription-demo-banner"><h2>Simulated workflow</h2><p>All pharmacies are unverified demo storefronts. License checks, document review and prescription decisions are not performed. Status changes below are for UI testing only and never authorize a sale.</p><p>Real prescription files and patient information are not collected or stored.</p></section><section className="panel"><h2>Pharmacy verification</h2><p>Demo Local Pharmacy · Unverified · License not submitted in this demo</p><p>Demo Wellness Supply Store · Unverified · License not submitted in this demo</p><p>Unverified pharmacies and their medicine listings remain unavailable for real purchase.</p></section><section className="panel"><h2>Mock prescription requests</h2>{requests.length ? <div className="prescription-request-list">{requests.map((item) => <article className="prescription-request-card" key={item.id}><div><b>{item.reference}</b><p>{item.productName} · Customer session {item.customerId}</p><span className="prescription-status">{item.status}</span><p>Fictional preview · no real document</p></div><label>Simulate status<select value={item.status} onChange={(event) => onStatusChange?.(item.id, event.target.value)} aria-label={`Simulate status for ${item.reference}`}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></article>)}</div> : <p>No mock requests submitted.</p>}</section></div>;
}
