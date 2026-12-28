import { useEffect, useState } from "react";
import { ArrowLeft, Package, RefreshCw } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../../components/Ui.jsx";
import { resolveApiAssetUrl } from "../../../services/api.js";
import { loadOrderList } from "../../../services/orderListState.js";
import { cancelCustomerOrder, getCustomerOrder, getCustomerOrders } from "../../../services/customerOrderService.js";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const statusNames = {
  placed: "Payment pending",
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

function OrderProduct({ item }) {
  const image = resolveApiAssetUrl(item.image);
  return <article className="customer-order-product">
    <span className="customer-order-product-image">{image ? <img src={image} alt="" /> : <Package size={23} />}</span>
    <div><strong>{item.name}</strong>{item.sku && <small>SKU: {item.sku}</small>}{item.variantName && <small>{item.variantName}</small>}<small>Quantity: {item.quantity} × {money.format(item.unitPrice)}</small></div>
    <b>{money.format(item.lineTotal)}</b>
  </article>;
}

function addressText(address) {
  return address
    ? [address.line1, address.line2, address.landmark, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(", ")
    : "Delivery address unavailable";
}

export default function CustomerOrdersPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [order, setOrder] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const request = orderId
      ? getCustomerOrder(orderId).then((result) => {
        if (active) setOrder(result);
      })
      : loadOrderList(
        () => getCustomerOrders({ page: pagination.page, limit: pagination.limit }),
        pagination,
        "Could not load your orders.",
      ).then((result) => {
        if (!active) return;
        setOrders(result.items);
        setPagination(result.pagination);
        setError(result.error);
        setOrder(null);
      });
    request.catch((requestError) => {
      if (active) {
        setError(requestError instanceof Error ? requestError.message : "Could not load your orders.");
        setOrder(null);
        if (!orderId) {
          setOrders([]);
          setPagination((current) => ({ ...current, total: 0, pages: 0 }));
        }
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [orderId, pagination.page, pagination.limit, refreshKey, notice]);

  async function cancelPendingOrder(event) {
    event.preventDefault();
    const reason = cancelReason.trim();
    if (reason.length < 5) {
      setError("Enter a cancellation reason of at least five characters.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await cancelCustomerOrder(order.id, reason);
      setNotice("The unpaid order was cancelled and its reserved inventory was released.");
      setCancelReason("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not cancel this order.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className="inner-page customer-orders-page" aria-live="polite"><p>Loading your orders…</p></main>;
  if (error && !order && orderId) return <main className="inner-page customer-orders-page"><p role="alert">{error}</p><Link className="button secondary" to="/orders">Back to order history</Link></main>;

  if (orderId && order) {
    const canCancel = order.status === "placed" && order.paymentStatus === "pending";
    return <main className="inner-page customer-orders-page">
      <button type="button" className="customer-orders-back" onClick={() => navigate("/orders")}><ArrowLeft size={17} />Back to My Orders</button>
      {notice && <p className="customer-orders-notice" role="status">{notice}</p>}
      {error && <p className="customer-orders-error" role="alert">{error}</p>}
      <header className="customer-orders-heading"><div><span className="eyebrow">Order details</span><h1>{order.orderNumber}</h1><p>Placed {new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}</p></div><span className={`customer-order-status status-${order.status}`}>{displayStatus(order.status)}</span></header>
      <section className="customer-order-summary-grid"><div><span>Payment status</span><strong>{displayStatus(order.paymentStatus)}</strong></div><div><span>Order total</span><strong>{money.format(order.total)}</strong></div><div><span>Delivery address</span><strong>{addressText(order.address)}</strong></div></section>
      {order.sellerOrders?.map((sellerOrder) => <section className="customer-order-seller-group" key={sellerOrder.id}>
        <header><div><span>Seller</span><h2>{sellerOrder.sellerName}</h2></div><span className={`customer-order-status status-${sellerOrder.status}`}>{displayStatus(sellerOrder.status)}</span></header>
        <div className="customer-order-products">{sellerOrder.items.map((item) => <OrderProduct item={item} key={item.id} />)}</div>
        <p className="customer-order-seller-subtotal">Seller subtotal <strong>{money.format(sellerOrder.subtotal)}</strong></p>
        {sellerOrder.status === "shipped"
          ? <p className="customer-orders-muted">Shipment tracking will appear when it is available.</p>
          : null}
        {sellerOrder.statusHistory?.length > 0 && <ol className="customer-order-history">{sellerOrder.statusHistory.map((event, index) => <li key={`${event.action}-${event.at}-${index}`}><strong>{event.action}</strong><time>{new Date(event.at).toLocaleString("en-IN")}</time>{event.reason && <p>{event.reason}</p>}</li>)}</ol>}
      </section>)}
      {order.statusHistory?.length > 0 && <section className="customer-order-seller-group"><h2>Order history</h2><ol className="customer-order-history">{order.statusHistory.map((event, index) => <li key={`${event.action}-${event.at}-${index}`}><strong>{event.action}</strong><time>{new Date(event.at).toLocaleString("en-IN")}</time>{event.reason && <p>{event.reason}</p>}</li>)}</ol></section>}
      {canCancel && <form className="customer-order-cancel-form" onSubmit={cancelPendingOrder}><h2>Cancel pending checkout</h2><p>This only applies before payment is verified and fulfillment begins.</p><label htmlFor="customer-order-cancel-reason">Reason<textarea id="customer-order-cancel-reason" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} minLength={5} maxLength={500} required /></label><Button type="submit" variant="secondary" disabled={saving}>{saving ? "Cancelling…" : "Cancel unpaid order"}</Button></form>}
    </main>;
  }

  return <main className="inner-page customer-orders-page">
    <header className="customer-orders-heading"><div><span className="eyebrow">Your purchases</span><h1>My Orders</h1><p>{pagination.total} order{pagination.total === 1 ? "" : "s"} from your account</p></div><Button variant="secondary" onClick={() => setRefreshKey((current) => current + 1)}><RefreshCw size={16} />Refresh</Button></header>
    {error && <p className="customer-orders-error" role="alert">{error}</p>}
    {orders.length === 0
      ? <section className="panel"><div className="empty-state compact"><p>{error ? "Orders could not be loaded." : "No database orders yet. Orders from your account will appear here."}</p>{error ? <Button variant="secondary" onClick={() => setRefreshKey((current) => current + 1)}>Try again</Button> : <Link className="button primary" to="/shop">Start shopping</Link>}</div></section>
      : <div className="order-history-list">{orders.map((entry) => <article className="order-history-card" key={entry.id}>
        <header><div><span className="eyebrow">{entry.orderNumber}</span><p>Placed {new Date(entry.placedAt).toLocaleDateString("en-IN")}</p></div><span className={`customer-order-status status-${entry.status}`}>{displayStatus(entry.status)}</span></header>
        <div className="customer-order-group-summary">{entry.sellerOrders?.map((sellerOrder) => <div key={sellerOrder.id}><strong>{sellerOrder.sellerName}</strong><span>{displayStatus(sellerOrder.status)}</span><p>{sellerOrder.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</p></div>)}</div>
        <div className="customer-order-history-actions"><span>Payment: {displayStatus(entry.paymentStatus)} · Total {money.format(entry.total)}</span><Link className="button secondary" to={`/orders/${encodeURIComponent(entry.id)}`}>View order details</Link></div>
      </article>)}</div>}
    {pagination.pages > 1 && <div className="customer-order-pagination"><Button variant="secondary" disabled={pagination.page <= 1} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}>Previous</Button><span>Page {pagination.page} of {pagination.pages}</span><Button variant="secondary" disabled={pagination.page >= pagination.pages} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}>Next</Button></div>}
  </main>;
}
