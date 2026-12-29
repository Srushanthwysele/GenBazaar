import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ClipboardList, Package, RefreshCw, Search, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button, Modal } from "../../components/Ui.jsx";
import { resolveApiAssetUrl } from "../../services/api.js";
import { loadOrderList } from "../../services/orderListState.js";
import { getSellerOrder, getSellerOrders, rejectSellerOrder } from "../../services/sellerOrderService.js";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const statusNames = {
  placed: "Awaiting payment",
  confirmed: "Confirmed",
  processing: "Processing",
  ready_for_pickup: "Ready for pickup",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function displayStatus(status) {
  const normalized = String(status || "unknown").toLowerCase();
  return statusNames[normalized] || normalized.replaceAll("_", " ");
}

function addressLines(address) {
  return address
    ? [address.line1, address.line2, address.landmark, address.city, address.state, address.postalCode, address.country].filter(Boolean)
    : [];
}

function SellerOrderItems({ items, detail = false }) {
  return (
    <div className={detail ? "seller-order-details-items" : "seller-order-product-list"}>
      {items.map((item) => {
        const image = resolveApiAssetUrl(item.image);
        return detail
          ? <article key={item.id}>
              <span className="seller-order-details-item-image">{image ? <img src={image} alt="" /> : <Package size={24} />}</span>
              <div><strong>{item.name}</strong>{item.sku && <small>SKU: {item.sku}</small>}{item.variantName && <small>{item.variantName}</small>}<small>Quantity: {item.quantity} · {money.format(item.unitPrice)} each</small></div>
              <b>{money.format(item.lineTotal)}</b>
            </article>
          : <div className="seller-order-product" key={item.id}>
              <span className="seller-order-product-image">{image ? <img src={image} alt="" /> : <Package size={24} />}</span>
              <div><h3>{item.name}</h3>{item.sku && <p>SKU: {item.sku}</p>}<small>Quantity: {item.quantity}</small></div>
            </div>;
      })}
    </div>
  );
}

function RejectionDialog({ order, onClose, onSubmit, saving }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const normalized = reason.trim();
    if (normalized.length < 5) {
      setError("Enter a clear reason of at least five characters.");
      return;
    }
    setError("");
    try {
      await onSubmit(order, normalized);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not reject this seller order.");
    }
  }

  return (
    <Modal open={Boolean(order)} onClose={onClose} title="Reject this seller order">
      {order && <form className="seller-order-reject-form" onSubmit={submit}>
        <p>Only your seller order will be cancelled. Other sellers’ items in the customer order remain unchanged.</p>
        <label htmlFor="seller-order-rejection-reason">Reason<textarea id="seller-order-rejection-reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} required /></label>
        {error && <p role="alert">{error}</p>}
        <div className="seller-order-modal-actions">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Keep order</Button>
          <Button type="submit" disabled={saving}>{saving ? "Rejecting…" : "Reject seller order"}</Button>
        </div>
      </form>}
    </Modal>
  );
}

export default function SellerOrdersPortal() {
  const location = useLocation();
  const navigate = useNavigate();
  const selectedOrderId = useMemo(() => {
    const match = location.pathname.match(/^\/seller\/orders\/([^/?]+)$/);
    return match ? decodeURIComponent(match[1]) : "";
  }, [location.pathname]);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [statusCounts, setStatusCounts] = useState({});
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [notice, setNotice] = useState("");
  const [rejectionOrder, setRejectionOrder] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selectedOrderId) return undefined;
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      setOrders([]);
      setStatusCounts({});
      setPagination((current) => ({ ...current, total: 0, pages: 0 }));
      loadOrderList(() => getSellerOrders({
        page: pagination.page,
        limit: pagination.limit,
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
        q: search || undefined,
      }), pagination, "Could not load seller orders.").then((result) => {
        if (!active) return;
        setOrders(result.items);
        setPagination(result.pagination);
        setStatusCounts(result.statusCounts);
        setError(result.error);
      }).finally(() => {
        if (active) setLoading(false);
      });
    }, search ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [selectedOrderId, pagination.page, pagination.limit, status, from, to, search, refreshKey]);

  useEffect(() => {
    if (!selectedOrderId) {
      setSelectedOrder(null);
      return undefined;
    }
    let active = true;
    setDetailLoading(true);
    setDetailError("");
    getSellerOrder(selectedOrderId).then((result) => {
      if (active) setSelectedOrder(result);
    }).catch((requestError) => {
      if (active) {
        setSelectedOrder(null);
        setDetailError(requestError instanceof Error ? requestError.message : "Could not load this seller order.");
      }
    }).finally(() => {
      if (active) setDetailLoading(false);
    });
    return () => { active = false; };
  }, [selectedOrderId, refreshKey]);

  async function rejectOrder(order, reason) {
    setSaving(true);
    setNotice("");
    try {
      await rejectSellerOrder(order.id, reason);
      setRejectionOrder(null);
      setNotice(`Seller order ${order.orderNumber} was cancelled. Reserved stock for your items was released.`);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Could not reject this seller order.";
      setError(message);
      throw new Error(message);
    } finally {
      setSaving(false);
    }
  }

  if (selectedOrderId) {
    if (detailLoading) return <section className="seller-orders-page" aria-live="polite">Loading order details…</section>;
    if (detailError) return <section className="seller-orders-page"><p className="seller-orders-error" role="alert">{detailError}</p><Button variant="secondary" onClick={() => navigate("/seller/orders")}>Back to orders</Button></section>;
    if (!selectedOrder) return null;
    const address = addressLines(selectedOrder.customer?.deliveryAddress);
    const canReject = selectedOrder.status === "placed" && selectedOrder.paymentStatus === "pending";
    return <section className="seller-order-details-page">
      <button type="button" className="seller-order-back-button" onClick={() => navigate("/seller/orders")}><ArrowLeft size={17} />Back to Orders</button>
      {notice && <p role="status" className="seller-orders-feedback">{notice}</p>}
      <div className="seller-order-details-heading"><div><span>Seller order details</span><h2>{selectedOrder.orderNumber}</h2><time>{new Date(selectedOrder.placedAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}</time></div><span className="seller-order-details-status">{displayStatus(selectedOrder.status)}</span></div>
      <div className="seller-order-details-layout">
        <div className="seller-order-details-main">
          <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><Package size={19} /></span><h3>Your products</h3></div><SellerOrderItems items={selectedOrder.items || []} detail /><p className="seller-order-details-note">Only items assigned to your seller account are shown.</p></section>
          <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><ClipboardList size={19} /></span><h3>Order status history</h3></div>{selectedOrder.statusHistory?.length ? <ol className="seller-order-timeline">{selectedOrder.statusHistory.map((event, index) => <li key={`${event.action}-${event.at}-${index}`}><span>✓</span><div><strong>{event.action}</strong><time>{new Date(event.at).toLocaleString("en-IN")}</time>{event.reason && <p>{event.reason}</p>}</div></li>)}</ol> : <p className="seller-order-details-empty-copy">No seller status changes have been recorded.</p>}</section>
        </div>
        <aside className="seller-order-details-side">
          <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><ClipboardList size={19} /></span><h3>Fulfillment status</h3></div><dl className="seller-order-details-facts"><div><dt>Payment status</dt><dd>{displayStatus(selectedOrder.paymentStatus)}</dd></div><div><dt>Seller subtotal</dt><dd><strong>{money.format(selectedOrder.subtotal)}</strong></dd></div><div><dt>Delivery mode</dt><dd>{displayStatus(selectedOrder.fulfillmentMode)}</dd></div></dl>          <p className="seller-order-modal-note">Seller fulfillment transitions are not enabled because no trusted payment-verification flow is connected. No payment confirmation is simulated.</p></section>
          <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><Package size={19} /></span><h3>Delivery information</h3></div><p>{selectedOrder.customer?.name || "Customer name unavailable"}</p><address>{address.length ? address.map((line) => <span key={line}>{line}<br /></span>) : "Delivery address unavailable"}</address></section>
          {canReject && <section className="seller-order-details-card"><Button variant="secondary" onClick={() => setRejectionOrder(selectedOrder)}><X size={16} />Reject unpaid seller order</Button></section>}
        </aside>
      </div>
      <RejectionDialog order={rejectionOrder} onClose={() => setRejectionOrder(null)} onSubmit={rejectOrder} saving={saving} />
    </section>;
  }

  const totalOrders = Object.values(statusCounts).reduce((sum, count) => sum + Number(count), 0);
  const summary = [
    ["Total orders", totalOrders, "orange"],
    ["Awaiting payment", statusCounts.placed || 0, "blue"],
    ["Processing", (statusCounts.confirmed || 0) + (statusCounts.processing || 0), "lavender"],
    ["Delivered", statusCounts.delivered || 0, "green"],
  ];

  return <section className="seller-orders-page">
    <div className="seller-orders-demo-note" role="note"><ClipboardList size={18} /><p>Orders and customer delivery details are loaded from the backend. Fulfillment remains locked while payment is pending; this page never marks orders paid or confirmed.</p></div>
    {notice && <div className="seller-orders-feedback" role="status">{notice}</div>}
    <section className="seller-orders-summary-grid" aria-label="Order summary">{summary.map(([label, count, tone]) => <article className={`seller-orders-summary-card tone-${tone}`} key={label}><span><Package size={21} /></span><div><small>{label}</small><strong>{count}</strong></div></article>)}</section>
    <section className="seller-orders-list-panel">
      <div className="seller-orders-list-heading"><div><span>Order management</span><h2>Your seller orders</h2></div><Button variant="secondary" onClick={() => setRefreshKey((current) => current + 1)}><RefreshCw size={16} />Refresh Orders</Button></div>
      <div className="seller-orders-tools">
        <label className="seller-orders-search"><Search size={19} /><span className="sr-only">Search order ID or product</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} placeholder="Search order ID or product" /></label>
        <label className="seller-orders-date-filter"><span>From</span><input aria-label="Filter from date" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} /></label>
        <label className="seller-orders-date-filter"><span>To</span><input aria-label="Filter to date" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} /></label>
        <label className="seller-orders-status-filter"><span>Status</span><select aria-label="Filter seller orders by status" value={status} onChange={(event) => { setStatus(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }}><option value="">All statuses</option>{Object.entries(statusNames).map(([value, label]) => <option value={value.toUpperCase()} key={value}>{label}</option>)}</select></label>
      </div>
      {error && <p className="seller-orders-error" role="alert">{error}</p>}
      {loading
        ? <p role="status">Loading seller orders…</p>
        : orders.length === 0
          ? <div className="seller-orders-empty"><span><Package size={27} /></span><h3>{error ? "Orders could not be loaded" : "No seller orders found"}</h3><p>{error ? "Retry after checking your connection." : "Orders containing your products will appear here."}</p>{error && <Button variant="secondary" onClick={() => setRefreshKey((current) => current + 1)}>Try again</Button>}</div>
          : <div className="seller-orders-card-grid">{orders.map((order) => {
            const canReject = order.status === "placed" && order.paymentStatus === "pending";
            return <article className="seller-order-card" key={order.id}>
              <header className="seller-order-card-header"><div><span>Order ID</span><strong>{order.orderNumber}</strong></div><span className={`seller-order-status status-${order.status === "placed" ? "new" : order.status}`}>{displayStatus(order.status)}</span></header>
              <div className="seller-order-card-meta"><time>{new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time><span>Payment: {displayStatus(order.paymentStatus)}</span></div>
              <SellerOrderItems items={order.items || []} />
              <div className="seller-order-detail-grid"><div><span>Your subtotal</span><strong>{money.format(order.subtotal)}</strong></div><div><span>Customer</span><strong>{order.customer?.name || "Unavailable"}</strong></div><div><span>Delivery locality</span><strong>{[order.customer?.deliveryAddress?.city, order.customer?.deliveryAddress?.postalCode].filter(Boolean).join(" · ") || "Unavailable"}</strong></div><div><span>Items</span><strong>{order.items?.reduce((sum, item) => sum + item.quantity, 0) || 0}</strong></div></div>
              <p className="seller-order-modal-note">Seller fulfillment transitions are not enabled because no trusted payment-verification flow is connected.</p>
              <div className="seller-order-card-actions">{canReject && <Button variant="secondary" onClick={() => setRejectionOrder(order)}><X size={16} />Reject order group</Button>}<Link className="seller-order-details-link" to={`/seller/orders/${encodeURIComponent(order.id)}`}>View Order Details</Link></div>
            </article>;
          })}</div>}
      {pagination.pages > 1 && <div className="seller-order-modal-actions" aria-label="Order pagination"><Button variant="secondary" disabled={pagination.page <= 1 || loading} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}>Previous</Button><span>Page {pagination.page} of {pagination.pages}</span><Button variant="secondary" disabled={pagination.page >= pagination.pages || loading} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}>Next</Button></div>}
    </section>
    <RejectionDialog order={rejectionOrder} onClose={() => setRejectionOrder(null)} onSubmit={rejectOrder} saving={saving} />
  </section>;
}
