import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CalendarDays,
  ChartNoAxesCombined,
  CircleAlert,
  ClipboardList,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { hasApiSession, resolveApiAssetUrl } from "../../../services/api.js";
import {
  getSellerDashboardOrders,
  getSellerDashboardSummary,
} from "../../../services/sellerDashboardService.js";
import {
  formatIndiaDate,
  getSellerDashboardRange,
  isValidSellerDashboardRange,
  SELLER_DASHBOARD_PRESETS,
} from "../sellerDashboardDates.js";
import "./SellerDashboard.css";

const CURRENCY = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
const INTEGER = new Intl.NumberFormat("en-IN");
const PAGE_SIZE = 5;

function formatMoney(value) {
  return value === null || value === undefined ? "—" : CURRENCY.format(value);
}

function formatDate(value, options = { day: "numeric", month: "short" }) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    ...options,
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function formatRangeDate(value) {
  return formatDate(`${value}T00:00:00+05:30`, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatStatus(value) {
  return String(value || "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatChange(value) {
  if (value === null || value === undefined) return "No prior-period baseline";
  const direction = value > 0 ? "+" : "";
  return `${direction}${value}% vs previous period`;
}

function periodLabel(period) {
  return formatDate(`${period}T00:00:00+05:30`, {
    day: "numeric",
    month: "short",
  });
}

function KpiCard({ title, value, note, change, icon: Icon, href, tone }) {
  const content = (
    <>
      <span className="seller-dashboard-kpi-icon"><Icon size={20} /></span>
      <span className="seller-dashboard-kpi-title">{title}</span>
      <strong className="seller-dashboard-kpi-value">{value}</strong>
      <span className={`seller-dashboard-kpi-change${change?.startsWith("-") ? " is-down" : ""}`}>
        {change?.startsWith("-") ? <ArrowDownRight size={15} /> : change ? <ArrowUpRight size={15} /> : null}
        {change || note}
      </span>
    </>
  );

  return href
    ? <Link className={`seller-dashboard-kpi tone-${tone}`} to={href} title={note}>{content}</Link>
    : <article className={`seller-dashboard-kpi tone-${tone}`} title={note}>{content}</article>;
}

function DashboardSkeleton() {
  return (
    <div className="seller-dashboard-skeleton" role="status" aria-label="Loading seller analytics">
      <div className="seller-dashboard-skeleton-grid">
        {Array.from({ length: 8 }, (_, index) => <div className="seller-dashboard-skeleton-card" key={index} />)}
      </div>
      <div className="seller-dashboard-skeleton-card seller-dashboard-skeleton-chart" />
      <div className="seller-dashboard-skeleton-grid seller-dashboard-skeleton-lower">
        <div className="seller-dashboard-skeleton-card" />
        <div className="seller-dashboard-skeleton-card" />
      </div>
      <span className="seller-dashboard-sr-only">Loading dashboard data</span>
    </div>
  );
}

function MetricChart({
  data,
  metric,
  onMetricChange,
  salesAvailable,
  granularity,
  onGranularityChange,
}) {
  const [visible, setVisible] = useState(true);
  const metrics = [
    { id: "grossSales", label: "Gross sales", financial: true, color: "#4a5a3a" },
    { id: "orders", label: "Orders", financial: false, color: "#c98d67" },
    { id: "units", label: "Units sold", financial: true, color: "#6e8e65" },
  ];
  const selected = metrics.find((item) => item.id === metric) || metrics[0];
  const unavailable = selected.financial && !salesAvailable;
  const values = data.map((point) => Number(point[metric] || 0));
  const maximum = Math.max(1, ...values);
  const points = data.map((point, index) => {
    const x = data.length < 2 ? 360 : 48 + (index / (data.length - 1)) * 650;
    const y = 176 - (Number(point[metric] || 0) / maximum) * 142;
    return { ...point, x, y, value: Number(point[metric] || 0) };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <section className="seller-dashboard-panel seller-dashboard-chart-panel" aria-labelledby="seller-dashboard-chart-heading">
      <div className="seller-dashboard-panel-heading seller-dashboard-chart-heading">
        <div>
          <span className="seller-dashboard-eyebrow">PERFORMANCE</span>
          <h2 id="seller-dashboard-chart-heading">Sales and order trends</h2>
          <p>Order activity uses order date. Revenue and units include verified paid orders only.</p>
        </div>
        <div className="seller-dashboard-granularity" role="group" aria-label="Chart grouping">
          {["daily", "weekly", "monthly"].map((group) => (
            <button
              type="button"
              key={group}
              className={granularity === group ? "is-active" : ""}
              aria-pressed={granularity === group}
              onClick={() => onGranularityChange(group)}
            >
              {formatStatus(group)}
            </button>
          ))}
        </div>
      </div>
      <div className="seller-dashboard-chart-tabs" role="group" aria-label="Chart metric">
        {metrics.map((item) => (
          <button
            type="button"
            key={item.id}
            className={metric === item.id ? "is-active" : ""}
            aria-pressed={metric === item.id}
            onClick={() => {
              onMetricChange(item.id);
              setVisible(true);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {unavailable
        ? <div className="seller-dashboard-empty seller-dashboard-chart-empty" role="status">
            <Wallet size={22} />
            <div>
              <strong>Revenue analytics will appear once verified payment records are available.</strong>
              <p>Unpaid orders are excluded; no checkout or payment is treated as successful.</p>
            </div>
          </div>
        : !data.length
          ? <div className="seller-dashboard-empty seller-dashboard-chart-empty" role="status">
              <ChartNoAxesCombined size={22} />
              <div>
                <strong>No order activity for this period</strong>
                <p>Try another date range to review your seller orders.</p>
              </div>
            </div>
          : !visible
            ? <div className="seller-dashboard-empty seller-dashboard-chart-empty" role="status">
                <ChartNoAxesCombined size={22} />
                <div><strong>Chart series hidden</strong><p>Use the legend below to show it again.</p></div>
              </div>
            : <div className="seller-dashboard-chart-wrap">
                <svg
                  className="seller-dashboard-chart"
                  viewBox="0 0 720 220"
                  role="img"
                  aria-label={`${selected.label} trend for the selected period`}
                >
                  {[34, 105, 176].map((y) => (
                    <line key={y} x1="48" x2="700" y1={y} y2={y} className="seller-dashboard-chart-gridline" />
                  ))}
                  {points.length > 1 && <polyline points={line} fill="none" stroke={selected.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
                  {points.map((point) => (
                    <circle
                      key={point.period}
                      cx={point.x}
                      cy={point.y}
                      r="5"
                      fill={selected.color}
                      tabIndex="0"
                      aria-label={`${periodLabel(point.period)}: ${metric === "grossSales" ? formatMoney(point.value) : INTEGER.format(point.value)}`}
                    >
                      <title>{`${periodLabel(point.period)} · ${metric === "grossSales" ? formatMoney(point.value) : INTEGER.format(point.value)}`}</title>
                    </circle>
                  ))}
                  {points.length > 0 && [points[0], points[Math.floor((points.length - 1) / 2)], points[points.length - 1]]
                    .filter((point, index, all) => all.findIndex((entry) => entry.period === point.period) === index)
                    .map((point) => (
                      <text key={`label-${point.period}`} x={point.x} y="205" textAnchor="middle" className="seller-dashboard-chart-label">
                        {periodLabel(point.period)}
                      </text>
                    ))}
                </svg>
              </div>}
      <div className="seller-dashboard-chart-legend">
        <button
          type="button"
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <span className={`seller-dashboard-legend-dot${visible ? "" : " is-hidden"}`} style={{ "--legend-color": selected.color }} />
          <span>{selected.label}</span>
          <span className="seller-dashboard-legend-toggle">{visible ? "Hide" : "Show"} series</span>
        </button>
        <span>Previous-period comparisons are available only when both periods contain verified data.</span>
      </div>
    </section>
  );
}

function SellerDashboardPage({ user, licenceStatus }) {
  const [preset, setPreset] = useState("last30");
  const [range, setRange] = useState(() => getSellerDashboardRange("last30"));
  const [draftRange, setDraftRange] = useState(range);
  const [rangeError, setRangeError] = useState("");
  const [granularity, setGranularity] = useState("daily");
  const [metric, setMetric] = useState("orders");
  const [refreshKey, setRefreshKey] = useState(0);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [ordersResult, setOrdersResult] = useState(null);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [orderPage, setOrderPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setSummary(null);
    setSummaryError("");
    setSummaryLoading(true);
    setLastUpdated(null);

    if (!hasApiSession()) {
      setSummaryLoading(false);
      setSummaryError("Live analytics requires a signed-in backend seller account.");
      return () => controller.abort();
    }

    getSellerDashboardSummary({ ...range, granularity }, controller.signal)
      .then((result) => {
        if (!active) return;
        setSummary(result);
        setLastUpdated(new Date());
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        setSummary(null);
        setSummaryError(error instanceof Error ? error.message : "Could not load seller analytics.");
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [range.from, range.to, granularity, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setOrdersResult(null);
    setOrdersError("");
    setOrdersLoading(true);
    const timer = window.setTimeout(() => {
      if (!hasApiSession()) {
        setOrdersLoading(false);
        setOrdersError("Sign in with a backend seller account to load recent orders.");
        return;
      }
      getSellerDashboardOrders({
        ...range,
        page: orderPage,
        limit: PAGE_SIZE,
        status: orderStatus || undefined,
        q: orderSearch || undefined,
        sortBy,
        sortOrder,
      }, controller.signal)
        .then((result) => {
          if (active) setOrdersResult(result);
        })
        .catch((error) => {
          if (!active || controller.signal.aborted) return;
          setOrdersResult(null);
          setOrdersError(error instanceof Error ? error.message : "Could not load recent orders.");
        })
        .finally(() => {
          if (active) setOrdersLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [range.from, range.to, orderPage, orderStatus, orderSearch, sortBy, sortOrder, refreshKey, ordersRefreshKey]);

  function choosePreset(nextPreset) {
    setPreset(nextPreset);
    setRangeError("");
    if (nextPreset === "custom") {
      setDraftRange(range);
      return;
    }
    const nextRange = getSellerDashboardRange(nextPreset);
    setRange(nextRange);
    setDraftRange(nextRange);
    setOrderPage(1);
    const days = Math.round((Date.parse(`${nextRange.to}T00:00:00Z`) - Date.parse(`${nextRange.from}T00:00:00Z`)) / 86_400_000) + 1;
    setGranularity(days <= 31 ? "daily" : days <= 180 ? "weekly" : "monthly");
  }

  function applyCustomRange() {
    const today = formatIndiaDate(new Date());
    if (!isValidSellerDashboardRange(draftRange.from, draftRange.to, today)) {
      setRangeError("Choose a valid range ending today or earlier.");
      return;
    }
    setRangeError("");
    setRange(draftRange);
    setOrderPage(1);
    const days = Math.round((Date.parse(`${draftRange.to}T00:00:00Z`) - Date.parse(`${draftRange.from}T00:00:00Z`)) / 86_400_000) + 1;
    setGranularity(days <= 31 ? "daily" : days <= 180 ? "weekly" : "monthly");
  }

  function changeSort(field) {
    if (sortBy === field) {
      setSortOrder((current) => current === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setOrderPage(1);
  }

  const businessName = summary?.business?.name || user?.businessName || user?.name || "your shop";
  const todayLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const hourInIndia = Number(new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(new Date()));
  const pages = ordersResult?.pagination?.pages ?? 0;
  const summaryValues = summary?.summary;
  const cards = summaryValues ? [
    { title: "Total orders", value: INTEGER.format(summaryValues.totalOrders), note: "Seller orders placed in this date range.", change: formatChange(summary.comparison.totalOrdersPercent), icon: ClipboardList, href: "/seller/orders", tone: "olive" },
    { title: "Verified gross sales", value: formatMoney(summaryValues.grossSales), note: "Paid seller item subtotals; not a settlement balance.", change: summaryValues.salesAvailable ? formatChange(summary.comparison.grossSalesPercent) : "No verified payment records", icon: Wallet, href: "/seller/orders", tone: "peach" },
    { title: "Average order value", value: formatMoney(summaryValues.averageOrderValue), note: "Gross seller subtotal divided by verified paid seller orders.", change: "Verified payments only", icon: ChartNoAxesCombined, href: "/seller/orders", tone: "sage" },
    { title: "Units sold", value: summaryValues.unitsSold === null ? "—" : INTEGER.format(summaryValues.unitsSold), note: "Units in verified paid, non-cancelled seller orders.", change: summaryValues.salesAvailable ? formatChange(summary.comparison.unitsSoldPercent) : "No verified payment records", icon: Package, href: "/seller/products", tone: "blue" },
    { title: "Active products", value: INTEGER.format(summaryValues.activeProducts), note: "Approved listings that meet current seller, business and category visibility rules.", change: `${INTEGER.format(summaryValues.totalProducts)} total products`, icon: ShieldCheck, href: "/seller/products", tone: "sage" },
    { title: "Awaiting payment", value: INTEGER.format(summaryValues.pendingOrders), note: "Unpaid placed orders. They cannot be fulfilled until payment is verified.", change: "No seller payment action", icon: ClipboardList, href: "/seller/orders", tone: "peach" },
    { title: "Low-stock products", value: INTEGER.format(summaryValues.lowStockProducts), note: "Available stock is between 1 and 10 units.", change: "Reserved units excluded", icon: CircleAlert, href: "/seller/inventory", tone: "gold" },
    { title: "Out of stock", value: INTEGER.format(summaryValues.outOfStockProducts), note: "No currently available product or variant inventory.", change: "Reserved units excluded", icon: Boxes, href: "/seller/inventory", tone: "rose" },
  ] : [];

  return (
    <div className="seller-dashboard">
      {licenceStatus !== "none" && licenceStatus !== "valid" && (
        <div className="seller-dashboard-license" role="status">
          {licenceStatus === "expired"
            ? "Your drug licence has expired. Upload a renewed licence to resume selling."
            : "Your drug licence expires within 30 days. Upload a renewal before it expires."}
          <Link to="/seller/verification">Review verification</Link>
        </div>
      )}
      <header className="seller-dashboard-header">
        <div>
          <span className="seller-dashboard-eyebrow">YOUR BUSINESS AT A GLANCE</span>
          <h2>Good {hourInIndia < 12 ? "morning" : hourInIndia < 17 ? "afternoon" : "evening"}, {businessName}</h2>
          <p>{todayLabel} · Performance is based on authenticated seller data.</p>
          {lastUpdated && <small>Last updated {formatDate(lastUpdated, { hour: "numeric", minute: "2-digit" })}</small>}
        </div>
        <div className="seller-dashboard-header-actions">
          <label className="seller-dashboard-date-select">
            <CalendarDays size={17} />
            <span className="seller-dashboard-sr-only">Date range</span>
            <select value={preset} onChange={(event) => choosePreset(event.target.value)}>
              {SELLER_DASHBOARD_PRESETS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <button
            type="button"
            className="seller-dashboard-refresh"
            onClick={() => setRefreshKey((current) => current + 1)}
            disabled={summaryLoading}
            aria-label="Refresh dashboard"
          >
            <RefreshCw size={17} className={summaryLoading ? "is-spinning" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </header>
      {preset === "custom" && (
        <section className="seller-dashboard-custom-range" aria-label="Custom date range">
          <label>From<input type="date" value={draftRange.from} max={formatIndiaDate(new Date())} onChange={(event) => setDraftRange((current) => ({ ...current, from: event.target.value }))} /></label>
          <label>To<input type="date" value={draftRange.to} max={formatIndiaDate(new Date())} onChange={(event) => setDraftRange((current) => ({ ...current, to: event.target.value }))} /></label>
          <button type="button" onClick={applyCustomRange} disabled={!isValidSellerDashboardRange(draftRange.from, draftRange.to)}>Apply range</button>
          {rangeError && <p role="alert">{rangeError}</p>}
        </section>
      )}
      <div className="seller-dashboard-range-summary">
        <span>{formatRangeDate(range.from)} – {formatRangeDate(range.to)}</span>
        <span>Calendar dates use Asia/Kolkata</span>
      </div>

      {summaryError ? (
        <section className="seller-dashboard-error" role="alert">
          <CircleAlert size={23} />
          <div><strong>Dashboard data could not be loaded</strong><p>{summaryError}</p></div>
          {hasApiSession()
            ? <button type="button" onClick={() => setRefreshKey((current) => current + 1)}>Retry</button>
            : <Link to="/login/seller">Seller sign in</Link>}
        </section>
      ) : summaryLoading ? (
        <DashboardSkeleton />
      ) : summary ? (
        <>
          <section className="seller-dashboard-kpi-grid" aria-label="Business overview">
            {cards.map((card) => <KpiCard key={card.title} {...card} />)}
          </section>

          <MetricChart
            data={summary.sales || []}
            metric={metric}
            onMetricChange={setMetric}
            salesAvailable={summary.summary.salesAvailable}
            granularity={granularity}
            onGranularityChange={setGranularity}
          />

          <section className="seller-dashboard-revenue-note" aria-label="Revenue calculation">
            <div className="seller-dashboard-panel-heading">
              <span className="seller-dashboard-section-icon"><Wallet size={19} /></span>
              <div><h2>Revenue reporting</h2><p>Only recorded, verified payment data is counted.</p></div>
            </div>
            <div className="seller-dashboard-revenue-values">
              <div><span>Gross sales</span><strong>{formatMoney(summary.summary.grossSales)}</strong></div>
              <div><span>Verified paid seller orders</span><strong>{INTEGER.format(summary.summary.verifiedPaidOrders)}</strong></div>
              <div><span>Net sales after refunds</span><strong>Unavailable</strong></div>
            </div>
            <p>{summary.revenueNote}</p>
          </section>

          <div className="seller-dashboard-two-column">
            <section className="seller-dashboard-panel" aria-labelledby="seller-dashboard-products-heading">
              <div className="seller-dashboard-panel-heading">
                <span className="seller-dashboard-section-icon"><Package size={19} /></span>
                <div><h2 id="seller-dashboard-products-heading">Top-selling products</h2><p>Ranked by units in verified paid orders.</p></div>
                <Link className="seller-dashboard-view-all" to="/seller/products">Manage products</Link>
              </div>
              {summary.topProducts.length ? (
                <div className="seller-dashboard-product-list">
                  {summary.topProducts.map((product, index) => (
                    <Link className="seller-dashboard-product-row" to={`/seller/products/${product.id}/edit`} key={product.id}>
                      <span className="seller-dashboard-rank">{index + 1}</span>
                      {product.image
                        ? <img src={resolveApiAssetUrl(product.image)} alt="" />
                        : <span className="seller-dashboard-product-placeholder"><Package size={18} /></span>}
                      <span className="seller-dashboard-product-copy">
                        <strong>{product.name}</strong>
                        <small>{product.category} · {formatStatus(product.status)}</small>
                      </span>
                      <span className="seller-dashboard-product-metric"><strong>{INTEGER.format(product.unitsSold)}</strong><small>units</small></span>
                      <span className={`seller-dashboard-trend${product.declining ? " is-down" : ""}`}>
                        {product.declining ? "Declining" : product.unitsSoldPercent === null ? "New" : formatChange(product.unitsSoldPercent)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="seller-dashboard-empty" role="status">
                  <Package size={21} />
                  <div><strong>{summary.summary.salesAvailable ? "No product sales in this range" : "Product sales insights are not available yet"}</strong><p>{summary.summary.salesAvailable ? "Eligible products will appear after verified paid orders." : "Product performance requires verified paid-order data."}</p></div>
                </div>
              )}
              {summary.productsWithoutSales.length > 0 && (
                <div className="seller-dashboard-no-sales">
                  <strong>No verified sales in this period</strong>
                  <span>{summary.productsWithoutSales.map((product) => product.name).join(", ")}</span>
                </div>
              )}
            </section>

            <section className="seller-dashboard-panel" aria-labelledby="seller-dashboard-categories-heading">
              <div className="seller-dashboard-panel-heading">
                <span className="seller-dashboard-section-icon"><ChartNoAxesCombined size={19} /></span>
                <div><h2 id="seller-dashboard-categories-heading">Category performance</h2><p>Seller-owned products, verified paid orders only.</p></div>
              </div>
              {summary.categories.length ? (
                <div className="seller-dashboard-category-list">
                  {summary.categories.map((category) => {
                    const maximum = Math.max(1, ...summary.categories.map((item) => item.grossSales));
                    return (
                      <Link to="/seller/products" className="seller-dashboard-category-row" key={category.id}>
                        <span className="seller-dashboard-category-head"><strong>{category.name}</strong><small>{category.contributionPercent}% · {INTEGER.format(category.productCount)} products with sales</small></span>
                        <span className="seller-dashboard-category-track"><span style={{ width: `${Math.max(2, category.grossSales / maximum * 100)}%` }} /></span>
                        <span className="seller-dashboard-category-value">{formatMoney(category.grossSales)}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="seller-dashboard-empty" role="status">
                  <ChartNoAxesCombined size={21} />
                  <div><strong>Category analytics are unavailable</strong><p>Verified payment records are required to calculate seller category sales.</p></div>
                </div>
              )}
            </section>
          </div>

          <div className="seller-dashboard-two-column seller-dashboard-inventory-row">
            <section className="seller-dashboard-panel" aria-labelledby="seller-dashboard-inventory-heading">
              <div className="seller-dashboard-panel-heading">
                <span className="seller-dashboard-section-icon"><Boxes size={19} /></span>
                <div><h2 id="seller-dashboard-inventory-heading">Inventory intelligence</h2><p>Available quantity excludes reservations.</p></div>
                <Link className="seller-dashboard-view-all" to="/seller/inventory">View inventory</Link>
              </div>
              <div className="seller-dashboard-inventory-totals">
                <div><span>Total quantity</span><strong>{INTEGER.format(summary.inventory.quantity)}</strong></div>
                <div><span>Reserved</span><strong>{INTEGER.format(summary.inventory.reserved)}</strong></div>
                <div><span>Available</span><strong>{INTEGER.format(summary.inventory.available)}</strong></div>
              </div>
              <div className="seller-dashboard-stock-lists">
                <StockList title="Low stock" items={summary.inventory.lowStock} />
                <StockList title="Out of stock" items={summary.inventory.outOfStock} />
              </div>
            </section>

            <section className="seller-dashboard-panel seller-dashboard-alerts-panel" aria-labelledby="seller-dashboard-alerts-heading">
              <div className="seller-dashboard-panel-heading">
                <span className="seller-dashboard-section-icon"><CircleAlert size={19} /></span>
                <div><h2 id="seller-dashboard-alerts-heading">Attention today</h2><p>Current actions based on your account and listings.</p></div>
              </div>
              {summary.alerts.length ? (
                <ul className="seller-dashboard-alert-list">
                  {summary.alerts.map((alert) => (
                    <li className={`is-${alert.severity}`} key={alert.id}>
                      <span className="seller-dashboard-alert-count">{alert.count}</span>
                      <span><strong>{alert.title}</strong><small>{alert.description}</small></span>
                      <Link to={alert.href} aria-label={`Review ${alert.title}`}>Review</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="seller-dashboard-empty seller-dashboard-all-clear" role="status">
                  <ShieldCheck size={22} /><div><strong>No current dashboard alerts</strong><p>We’ll show relevant actions here when the data indicates one.</p></div>
                </div>
              )}
            </section>
          </div>

          <section className="seller-dashboard-panel seller-dashboard-orders-panel" aria-labelledby="seller-dashboard-orders-heading">
            <div className="seller-dashboard-panel-heading">
              <span className="seller-dashboard-section-icon"><ClipboardList size={19} /></span>
              <div><h2 id="seller-dashboard-orders-heading">Recent orders</h2><p>Seller-specific order subtotals; not payment settlements.</p></div>
              <Link className="seller-dashboard-view-all" to="/seller/orders">Open order management</Link>
            </div>
            <div className="seller-dashboard-order-controls">
              <label className="seller-dashboard-order-search">
                <Search size={17} />
                <span className="seller-dashboard-sr-only">Search order ID or product</span>
                <input value={orderSearch} onChange={(event) => { setOrderSearch(event.target.value); setOrderPage(1); }} placeholder="Search order ID or product" />
              </label>
              <label>
                <span className="seller-dashboard-sr-only">Filter by order status</span>
                <select value={orderStatus} onChange={(event) => { setOrderStatus(event.target.value); setOrderPage(1); }}>
                  <option value="">All statuses</option>
                  {["PLACED", "CONFIRMED", "PROCESSING", "READY_FOR_PICKUP", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
                </select>
              </label>
            </div>
            {ordersError && <div className="seller-dashboard-inline-error" role="alert"><span>{ordersError}</span><button type="button" onClick={() => setOrdersRefreshKey((current) => current + 1)}>Retry</button></div>}
            {ordersLoading ? (
              <div className="seller-dashboard-table-loading" role="status">Loading recent orders…</div>
            ) : !ordersError && ordersResult?.items?.length ? (
              <>
                <div className="seller-dashboard-table-scroll">
                  <table className="seller-dashboard-orders-table">
                    <thead><tr>
                      <th><button type="button" onClick={() => changeSort("date")}>Order date {sortBy === "date" ? (sortOrder === "asc" ? "↑" : "↓") : ""}</button></th>
                      <th>Order / products</th>
                      <th>Customer</th>
                      <th>Payment</th>
                      <th>Seller status</th>
                      <th><button type="button" onClick={() => changeSort("amount")}>Order subtotal {sortBy === "amount" ? (sortOrder === "asc" ? "↑" : "↓") : ""}</button></th>
                      <th>Action</th>
                    </tr></thead>
                    <tbody>
                      {ordersResult.items.map((order) => (
                        <tr key={order.id}>
                          <td>{formatDate(order.placedAt, { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td><strong>{order.orderNumber}</strong><small>{order.products.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</small></td>
                          <td>{order.customerName}</td>
                          <td><span className={`seller-dashboard-payment is-${order.paymentStatus}`}>{formatStatus(order.paymentStatus)}</span></td>
                          <td><span className={`seller-dashboard-order-status is-${order.status}`}>{formatStatus(order.status)}</span></td>
                          <td>{formatMoney(order.amount)}</td>
                          <td><Link to={`/seller/orders/${order.id}`}>View</Link></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="seller-dashboard-pagination">
                  <span>{ordersResult.pagination.total} seller orders · Page {orderPage} of {Math.max(1, pages)}</span>
                  <div>
                    <button type="button" onClick={() => setOrderPage((page) => page - 1)} disabled={orderPage <= 1}>Previous</button>
                    <button type="button" onClick={() => setOrderPage((page) => page + 1)} disabled={pages === 0 || orderPage >= pages}>Next</button>
                  </div>
                </div>
              </>
            ) : !ordersError ? (
              <div className="seller-dashboard-empty seller-dashboard-orders-empty" role="status">
                <ClipboardList size={22} /><div><strong>No seller orders match this view</strong><p>Try another status, search term or date range.</p></div>
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}

function StockList({ title, items }) {
  return (
    <div className="seller-dashboard-stock-list">
      <div className="seller-dashboard-stock-list-heading"><strong>{title}</strong><span>{items.length}</span></div>
      {items.length ? items.slice(0, 5).map((item) => (
        <Link to="/seller/inventory" key={item.productId} className="seller-dashboard-stock-item">
          <span>{item.name}</span><strong>{INTEGER.format(item.available)} available</strong>
        </Link>
      )) : <p className="seller-dashboard-stock-clear">No products in this group.</p>}
    </div>
  );
}

export default SellerDashboardPage;
