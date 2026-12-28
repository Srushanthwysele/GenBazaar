import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine, CircleHelp, Package, RotateCcw, Search, Truck } from "lucide-react";
import { Modal } from "../../../components/Ui";
import { formatCurrency } from "../../../services/cartPricing.js";
import { orderTrackingService } from "../../../services/orderTrackingService.js";

const ORDER_FILTERS = [
  ["all", "All Orders"],
  ["processing", "Processing"],
  ["shipped", "Shipped"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
  ["returned", "Returned"],
];

const CANCELLATION_REASONS = [
  "Ordered by mistake",
  "Found a better price",
  "Delivery is taking too long",
  "Ordered the wrong item",
  "Other",
];

const RETURN_REASONS = [
  "Damaged or defective",
  "Wrong item received",
  "Item does not match description",
  "Size or fit issue",
  "Other",
];

function getStatus(order) {
  return String(order.fulfilmentStatus || order.status || "Order placed")
    .replaceAll("_", " ")
    .toLowerCase();
}

function getOrderFilter(order) {
  const status = getStatus(order);
  if (status.includes("cancel")) return "cancelled";
  if (status.includes("return") || status.includes("refund") || order.returnStatus) return "returned";
  if (status.includes("deliver") || status.includes("collect")) return "delivered";
  if (status.includes("ship") || status.includes("out for") || status.includes("picked up")) return "shipped";
  return "processing";
}

function formatStatus(value) {
  return String(value || "Status unavailable")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value, withTime = false) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-IN", withTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" }).format(date);
}

function getVariantLabel(item) {
  return [
    item.variantName,
    item.selectedOption && `${item.options?.label || "Size"}: ${item.selectedOption}`,
    item.selectedSize && `Size: ${item.selectedSize}`,
    item.selectedColor && `Colour: ${item.selectedColor}`,
  ].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(" · ");
}

function OrderProductImage({ item }) {
  const [failed, setFailed] = useState(false);
  if (!item.image || failed) {
    return <span className="order-product-image-fallback" role="img" aria-label="Product image unavailable"><Package size={22} /></span>;
  }
  return <img src={item.image} alt={item.name || "Ordered product"} loading="lazy" onError={() => setFailed(true)} />;
}

function RefundSummary({ order }) {
  const refunds = Array.isArray(order.refunds) ? order.refunds : order.refund ? [order.refund] : [];
  if (!refunds.length && !order.refundStatus) return null;
  const refund = refunds[0] || {};
  return (
    <section className="order-refund-summary">
      <h3>Refund information</h3>
      <dl>
        <div><dt>Status</dt><dd>{refund.status || order.refundStatus || "Not available"}</dd></div>
        <div><dt>Amount</dt><dd>{refund.amount != null ? formatCurrency(Number(refund.amount)) : "Not available"}</dd></div>
        <div><dt>Payment method</dt><dd>{refund.paymentMethod || order.paymentMethod || "Not available"}</dd></div>
        <div><dt>Reference</dt><dd>{refund.referenceId || refund.providerRef || "Not available"}</dd></div>
        <div><dt>Estimated completion</dt><dd>{formatDate(refund.estimatedCompletionAt)}</dd></div>
      </dl>
      <p>Refund progress is shown only when provided by a configured payment service.</p>
    </section>
  );
}

function RequestModal({ action, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [comments, setComments] = useState("");
  const [preferredSize, setPreferredSize] = useState("");
  const [preferredColour, setPreferredColour] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    setReason("");
    setComments("");
    setPreferredSize("");
    setPreferredColour("");
    setConfirmed(false);
  }, [action?.kind, action?.order.id]);
  if (!action) return null;

  const isReturn = action.kind === "return" || action.kind === "exchange";
  const reasons = isReturn ? RETURN_REASONS : CANCELLATION_REASONS;
  const isDemo = action.order.demoOrder === true;
  const submitLabel = isDemo
    ? `Confirm demo ${action.kind}`
    : `Confirm ${action.kind}`;

  function submit(event) {
    event.preventDefault();
    if (!reason || !confirmed) return;
    const preferences = action.kind === "exchange"
      ? [`Requested size: ${preferredSize}`, `Requested colour: ${preferredColour}`].filter((value) => !value.endsWith(": ")).join(" · ")
      : "";
    onSubmit({ action, reason, comments: [comments.trim(), preferences].filter(Boolean).join(" · ") });
  }

  return (
    <Modal open onClose={onClose} title={`${action.kind === "exchange" ? "Request an exchange" : action.kind === "return" ? "Request a return" : "Cancel order"} · ${action.order.orderNumber || action.order.id}`}>
      <form className="order-request-form" onSubmit={submit}>
        <p className="order-request-notice" role="note">
          {isDemo
            ? "Demo only: this request is saved in this browser. It does not contact a seller, arrange pickup, or issue a refund."
            : "Request submission is not connected yet. No cancellation or return will be submitted."}
        </p>
        <label htmlFor="order-request-reason">Reason
          <select id="order-request-reason" required value={reason} onChange={(event) => setReason(event.target.value)}>
            <option value="">Choose a reason</option>
            {reasons.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label htmlFor="order-request-comments">Additional comments (optional)
          <textarea id="order-request-comments" rows={3} maxLength={500} value={comments} onChange={(event) => setComments(event.target.value)} />
        </label>
        {action.kind === "exchange" && <>
          <label htmlFor="order-exchange-size">Preferred size
            <input id="order-exchange-size" value={preferredSize} onChange={(event) => setPreferredSize(event.target.value)} maxLength={40} placeholder="Enter requested size" />
          </label>
          <label htmlFor="order-exchange-colour">Preferred colour
            <input id="order-exchange-colour" value={preferredColour} onChange={(event) => setPreferredColour(event.target.value)} maxLength={50} placeholder="Enter requested colour" />
          </label>
          <small>Variant availability is not connected; the seller would need to confirm these preferences.</small>
        </>}
        {isReturn && <label className="order-evidence-unavailable">
          Product photos (not connected)
          <input type="file" accept="image/*" disabled />
          <small>Evidence uploads will be available when secure order support is configured.</small>
        </label>}
        <label className="order-request-confirm">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          <span>I have reviewed this {action.kind} request.</span>
        </label>
        <div className="order-request-actions">
          <button type="button" className="button secondary" onClick={onClose}>Go back</button>
          <button type="submit" className="button primary" disabled={!isDemo || !reason || !confirmed}>
            {isDemo ? submitLabel : "Unavailable"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function MyOrders({ orders = [], user, onAdd, embedded = false }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [request, setRequest] = useState(null);
  const [feedback, setFeedback] = useState("");
  const snapshot = useSyncExternalStore(
    orderTrackingService.subscribe,
    orderTrackingService.getSnapshot,
    orderTrackingService.getSnapshot,
  );

  const customerOrders = useMemo(() => {
    const merged = new Map(orders
      .filter((order) => order.customerId === user?.id)
      .map((order) => [order.id, order]));
    orderTrackingService.getOrders()
      .filter((order) => order.customerId === user?.id)
      .forEach((order) => merged.set(order.id, { ...merged.get(order.id), ...order }));
    return [...merged.values()].sort((left, right) => new Date(right.placedAt || 0) - new Date(left.placedAt || 0));
  }, [orders, snapshot, user?.id]);

  const filteredOrders = customerOrders.filter((order) => {
    const text = [
      order.orderNumber,
      order.id,
      ...(order.items || []).flatMap((item) => [item.name, item.seller, getVariantLabel(item)]),
    ].filter(Boolean).join(" ").toLowerCase();
    return (filter === "all" || getOrderFilter(order) === filter) && text.includes(query.trim().toLowerCase());
  });

  function submitDemoRequest({ action, reason, comments }) {
    try {
      orderTrackingService.storeDemoOrder(action.order);
      if (action.kind === "cancel") {
        orderTrackingService.updateOrderStatus(
          action.order.id,
          "cancelled",
          [reason, comments].filter(Boolean).join(" — "),
          user,
        );
        setFeedback(`Demo order ${action.order.orderNumber || ""} was cancelled in this browser. No refund was issued.`);
      } else {
        orderTrackingService.requestDemoReturn(action.order.id, action.kind, reason, comments, user);
        setFeedback(`Demo ${action.kind} request was saved in this browser. No pickup or refund was arranged.`);
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "The demo request could not be saved.");
    }
    setRequest(null);
  }

  if (user?.role !== "customer") {
    return <section className="order-history-login"><h2>Sign in to view your orders</h2><p>Order details are available to the customer account that placed them.</p><Link className="button primary" to="/login/customer" state={{ returnTo: "/orders" }}>Customer sign in</Link></section>;
  }

  return (
    <section className={`customer-orders${embedded ? " is-embedded" : ""}`}>
      <div className="customer-orders-heading">
        <div><span className="eyebrow">Purchase history</span><h2>{embedded ? "My Orders" : "Your orders"}</h2><p>Review order details and available delivery updates.</p></div>
      </div>
      <p className="order-demo-notice" role="note">Order history is currently read from this browser. Live cancellation and return requests, invoices, and carrier updates are not connected.</p>
      {customerOrders.some((order) => order.demoOrder) && <p className="order-demo-notice is-demo" role="note">Demo orders and any changes to them are stored in this browser only.</p>}
      {feedback && <p className="order-request-feedback" role="status">{feedback}</p>}
      {customerOrders.length > 0 && (
        <>
          <label className="customer-orders-search"><Search size={17} /><span className="sr-only">Search orders</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search order ID, product or seller" /></label>
          <div className="customer-orders-filters" role="tablist" aria-label="Filter orders">
            {ORDER_FILTERS.map(([key, label]) => (
              <button type="button" role="tab" aria-selected={filter === key} className={filter === key ? "is-active" : ""} key={key} onClick={() => setFilter(key)}>{label}</button>
            ))}
          </div>
          {filteredOrders.length ? (
            <div className="order-history-list">
              {filteredOrders.map((order) => {
                const status = getStatus(order);
                const statusGroup = getOrderFilter(order);
                const total = Number(order.summary?.total ?? order.summary?.grandTotal ?? order.totalAmount ?? order.total ?? 0);
                const canCancel = ["placed", "confirmed", "processing"].some((value) => status.includes(value));
                const delivered = statusGroup === "delivered";
                const canReturn = delivered && (order.demoOrder === true || order.returnEligible === true);
                const canExchange = canReturn && (order.demoOrder === true || order.exchangeEligible === true)
                  && (order.items || []).some((item) => /fashion|footwear|shoe|apparel|clothing/i.test(`${item.category || ""} ${item.name || ""}`));
                return (
                  <article className="order-history-card customer-order-card" key={order.id}>
                    <header>
                      <div><span className="eyebrow">Order {order.orderNumber || order.id}</span><p>Placed {formatDate(order.placedAt, true)}</p></div>
                      <span className={`order-status status-${statusGroup}`}>{formatStatus(order.status || order.fulfilmentStatus)}</span>
                    </header>
                    <div className="customer-order-items">
                      {(order.items || []).length ? order.items.map((item, index) => (
                        <article className="customer-order-item" key={`${item.id || item.name}-${item.variantId || item.selectedOption || index}`}>
                          <OrderProductImage item={item} />
                          <div className="customer-order-item-copy">
                            <strong>{item.name || "Product details unavailable"}</strong>
                            <span>{getVariantLabel(item) || "No variant recorded"}</span>
                            <small>{item.seller || "Seller unavailable"} · Qty {item.quantity || 0}</small>
                          </div>
                          <b>{formatCurrency(Number(item.price ?? item.unitPrice ?? 0) * Number(item.quantity || 0))}</b>
                        </article>
                      )) : <p className="order-data-unavailable">Product details are not available for this order.</p>}
                    </div>
                    <div className="customer-order-meta">
                      <span><b>Estimated delivery</b>{formatDate(order.estimatedDeliveryDate || order.deliveryDate)}</span>
                      <span><b>Payment status</b>{order.paymentStatus || "Not available"}</span>
                      <span><b>Order total</b>{total > 0 ? formatCurrency(total) : "Not available"}</span>
                    </div>
                    <div className="customer-order-actions">
                      <Link className="button secondary" to={`/order-confirmation/${encodeURIComponent(order.id)}`}>View Details</Link>
                      <Link className="button secondary" to={`/track-order/${encodeURIComponent(order.id)}`}><Truck size={15} />Track Order</Link>
                      {order.invoiceUrl
                        ? <a className="button secondary" href={order.invoiceUrl} download><ArrowDownToLine size={15} />Download Invoice</a>
                        : <button className="button secondary" type="button" disabled title="An invoice service is not connected.">Invoice unavailable</button>}
                      {onAdd && <button className="button primary" type="button" onClick={() => (order.items || []).forEach((item) => onAdd(item, item.quantity || 1))}>Buy Again</button>}
                      {canCancel && <button className="button order-action-cancel" type="button" onClick={() => setRequest({ kind: "cancel", order })}>Cancel Order</button>}
                      {canReturn && <><button className="button order-action-return" type="button" onClick={() => setRequest({ kind: "return", order })}><RotateCcw size={15} />Return</button><span className="order-action-unavailable">Eligibility window: {order.returnEligibilityPeriodDays ? `${order.returnEligibilityPeriodDays} days` : order.demoOrder ? "demo policy not specified" : "not provided"}</span></>}
                      {canExchange && <button className="button order-action-return" type="button" onClick={() => setRequest({ kind: "exchange", order })}>Exchange</button>}
                      {(order.returnStatus || order.returnRequestedAt) && <span className="order-action-status">Return: {order.returnStatus || "Requested"}</span>}
                      {!canReturn && delivered && <span className="order-action-unavailable"><CircleHelp size={14} />Return eligibility is not available for this order.</span>}
                    </div>
                    <RefundSummary order={order} />
                  </article>
                );
              })}
            </div>
          ) : <div className="order-history-empty"><Package size={28} /><h3>No matching orders</h3><p>Try another status or search term.</p></div>}
        </>
      )}
      {!customerOrders.length && <div className="order-history-empty"><Package size={28} /><h3>No orders yet</h3><p>Your purchases will appear here after an order is placed.</p><Link className="button primary" to="/shop">Start shopping</Link></div>}
      <RequestModal action={request} onClose={() => setRequest(null)} onSubmit={submitDemoRequest} />
    </section>
  );
}