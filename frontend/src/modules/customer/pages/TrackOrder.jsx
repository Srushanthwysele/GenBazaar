import { useMemo, useState, useSyncExternalStore } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Check, CircleHelp, MapPin, PackageCheck, Truck } from "lucide-react";
import { formatCurrency } from "../../../services/cartPricing.js";
import { orderTrackingService } from "../../../services/orderTrackingService.js";
import { SUPPORT_ROUTE, SUPPORT_CATEGORIES, createSupportState } from "../../../config/supportNavigation.js";
import "../../../styles/TrackOrder.css";
import "../../../styles/TrackOrderLight.css";

const deliveryStages = [
  { key: "placed", label: "Order Placed", description: "We received your order." },
  { key: "confirmed", label: "Order Confirmed", description: "The seller confirmed your order." },
  { key: "packed", label: "Packed by Seller", description: "Your items are packed and awaiting pickup." },
  { key: "picked_up", label: "Picked Up", description: "The delivery partner collected your parcel." },
  { key: "shipped", label: "Shipped", description: "Your parcel is moving through delivery." },
  { key: "out_for_delivery", label: "Out for Delivery", description: "Your order is on its way to you." },
  { key: "delivered", label: "Delivered", description: "Your order has been delivered." },
];

const pickupStages = [
  ...deliveryStages.slice(0, 3),
  { key: "ready", label: "Ready for Pickup", description: "Your order is ready at the seller's store." },
  { key: "collected", label: "Collected", description: "Your order has been collected." },
];

function formatDate(value, withTime = false) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", withTime
    ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" });
}

function ProductImage({ product }) {
  const [failed, setFailed] = useState(false);
  if (product?.image && !failed) {
    return <img src={product.image} alt={product.name || "Ordered product"} loading="lazy" onError={() => setFailed(true)} />;
  }
  return <span className="track-order-product-placeholder" role="img" aria-label={`${product?.name || "Product"} photo unavailable`}>DM</span>;
}

function getCurrentStageIndex(order, pickup) {
  const status = String(order.fulfilmentStatus || order.status || "placed").toLowerCase().replaceAll("_", " ");
  if (status.includes("cancel")) return -1;
  if (status.includes("collected") || status.includes("delivered")) return pickup ? 4 : 6;
  if (pickup && status.includes("ready")) return 3;
  if (status.includes("out for delivery") || status === "out") return 5;
  if (status.includes("ship")) return 4;
  if (status.includes("picked up")) return 3;
  if (status.includes("pack")) return pickup ? 2 : 2;
  if (status.includes("process") || status.includes("confirm")) return 1;
  return 0;
}

function stageHistoryItem(stage, history) {
  const keysByStage = {
    placed: ["placed", "order_placed"],
    confirmed: ["confirmed", "order_confirmed"],
    packed: ["packed"],
    picked_up: ["picked_up", "picked-up", "collected"],
    shipped: ["shipped"],
    out_for_delivery: ["out_for_delivery", "out-for-delivery", "out"],
    delivered: ["delivered"],
  };
  const keys = keysByStage[stage.key] || [stage.key];
  return history.find((item) => keys.includes(item.key));
}

function TrackingTimeline({ order }) {
  const pickup = order.deliveryOption === "pickup";
  const stages = pickup ? pickupStages : deliveryStages;
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const currentIndex = getCurrentStageIndex(order, pickup);
  const isComplete = currentIndex === stages.length - 1
    && (String(order.fulfilmentStatus || order.status || "").toLowerCase().includes("deliver")
      || String(order.fulfilmentStatus || order.status || "").toLowerCase().includes("collect"));
  const cancelled = currentIndex === -1;
  const cancelledHistory = history.find((item) => item.key === "cancelled");
  const returnHistory = Array.isArray(order.returnHistory) ? order.returnHistory : [];

  if (cancelled) {
    return (
      <section className="track-timeline-panel track-cancelled">
        <span className="track-cancelled-mark" aria-hidden="true"><CircleHelp size={22} /></span>
        <div>
          <span className="track-eyebrow">ORDER STATUS</span>
          <h2>Order cancelled</h2>
          <p>{cancelledHistory?.reason || order.cancellationReason || "This order has been cancelled."}</p>
          {cancelledHistory?.at && <small>Cancelled {formatDate(cancelledHistory.at, true)}</small>}
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="track-timeline-panel">
        <span className="track-eyebrow">{pickup ? "PICKUP PROGRESS" : "DELIVERY PROGRESS"}</span>
        <h2>{pickup ? "Pickup timeline" : "Order timeline"}</h2>
        <ol className="track-timeline" aria-label={pickup ? "Order pickup progress" : "Order delivery progress"}>
          {stages.map((stage, index) => {
            const completed = isComplete || index < currentIndex;
            const active = !isComplete && index === currentIndex;
            const historyItem = stageHistoryItem(stage, history);
            return (
              <li
                className={`${completed ? "is-complete" : ""}${active ? " is-current" : ""}`}
                key={stage.key}
                aria-current={active ? "step" : undefined}
              >
                <span className="track-timeline-node" aria-hidden="true">
                  {completed ? <Check size={15} /> : active ? <span className="track-current-dot" /> : null}
                </span>
                <div className="track-timeline-copy">
                  <h3>{stage.label}</h3>
                  <p>{stage.description}</p>
                  {historyItem?.at && <time>{formatDate(historyItem.at, true)}</time>}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      {order.returnStatus && <section className="track-timeline-panel track-return-panel">
        <span className="track-eyebrow">RETURN STATUS</span>
        <h2>{order.returnStatus}</h2>
        {order.returnReason && <p>{order.returnReason}</p>}
        {returnHistory.map((entry, index) => <p key={`${entry.at || index}-${entry.status || entry.type}`}>{entry.status || entry.type}{entry.at && ` · ${formatDate(entry.at, true)}`}</p>)}
      </section>}
    </>
  );
}

function DetailList({ rows }) {
  return (
    <dl className="track-detail-list">
      {rows.map(({ label, value, sample }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <span>{value}</span>
            {sample && <small className="track-sample-tag">Sample</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function TrackOrder({ user, orders }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const snapshot = useSyncExternalStore(
    orderTrackingService.subscribe,
    orderTrackingService.getSnapshot,
    orderTrackingService.getSnapshot,
  );
  const liveOrders = useMemo(() => {
    const merged = new Map((orders || []).map((order) => [order.id, order]));
    orderTrackingService.getOrders().forEach((order) => {
      merged.set(order.id, { ...merged.get(order.id), ...order });
    });
    return [...merged.values()];
  }, [snapshot, orders]);

  if (user?.role !== "customer") {
    return (
      <main className="track-order-page">
        <section className="track-empty">
          <span className="track-eyebrow">TRACK ORDER</span>
          <h1>Sign in to track your order</h1>
          <p>Personal order and delivery information is available to signed-in customers.</p>
          <Link className="track-primary" to="/login/customer" state={{ message: "Please sign in to track your order", returnTo: `/track-order/${orderId || ""}` }}>
            Login / Signup
          </Link>
        </section>
      </main>
    );
  }

  const order = liveOrders.find((item) => (item.id === orderId || item.orderNumber === orderId) && item.customerId === user.id);
  if (!orderId) {
    const ownOrders = liveOrders.filter((item) => item.customerId === user.id);
    return (
      <main className="track-order-page">
        <section className="track-empty">
          <span className="track-eyebrow">TRACK ORDER</span>
          <h1>{ownOrders.length ? "Choose an order" : "No orders to track yet"}</h1>
          {ownOrders.length ? (
            <div className="track-order-picker">
              {ownOrders.map((item) => (
                <button type="button" key={item.id} onClick={() => navigate(`/track-order/${item.id}`)}>
                  <span><b>{item.orderNumber}</b><small>Placed {formatDate(item.placedAt)}</small></span>
                  <span>{item.status || "Confirmed"} ›</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              <p>You do not have any orders to track yet.</p>
              <Link className="track-primary" to="/shop">Start Shopping</Link>
            </>
          )}
        </section>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="track-order-page">
        <section className="track-empty">
          <span className="track-eyebrow">ORDER UNAVAILABLE</span>
          <h1>We could not find that order</h1>
          <p>The order may belong to another customer or the order ID may be invalid.</p>
          <Link className="track-primary" to="/orders">Back to My Orders</Link>
        </section>
      </main>
    );
  }

  const normalized = orderTrackingService.initialiseOrder(order);
  const pickup = normalized.deliveryOption === "pickup";
  const statusHistory = normalized.statusHistory || [];
  const estimatedDate = normalized.estimatedDeliveryDate
    || normalized.deliveryDate
    || normalized.summary?.estimatedDeliveryDate
    || "";
  const estimatedDateLabel = formatDate(estimatedDate);
  const trackingReference = normalized.trackingReference || normalized.trackingId || normalized.shipmentId || "";
  const address = pickup
    ? normalized.pickupLocation
    : normalized.address;
  const cityAndPin = [normalized.deliveryCity, normalized.pincode].filter(Boolean).join(" · ");
  const paymentStatus = normalized.paymentStatus === "Demo payment not collected"
    ? "Not collected"
    : normalized.paymentStatus || "Not recorded";
  const orderTotal = normalized.summary?.grandTotal
    ?? normalized.summary?.total
    ?? normalized.totalAmount
    ?? null;
  const deliveryRows = [
    { label: pickup ? "Customer" : "Recipient", value: normalized.customerName || "Not available", sample: normalized.demoOrder === true },
    { label: pickup ? "Pickup location" : "Address", value: address || "Not available", sample: normalized.demoOrder === true },
    { label: "City / PIN", value: cityAndPin || "Not available", sample: normalized.demoOrder === true },
    { label: pickup ? "Collection method" : "Delivery method", value: pickup ? "Store pickup" : normalized.deliveryOption === "seller" ? "Seller delivery" : normalized.deliveryOption || "Not available", sample: normalized.demoOrder === true },
    { label: pickup ? "Pickup reference" : "Delivery partner", value: pickup ? normalized.pickupReference || "Not available" : normalized.deliveryPartner || "Not available", sample: normalized.demoOrder === true },
    { label: pickup ? "Order reference" : "Tracking reference", value: trackingReference || "Not available", sample: normalized.demoOrder === true },
  ];

  return (
    <main className="track-order-page">
      <header className="track-order-header">
        <div>
          <span className="track-eyebrow">ORDER TRACKING</span>
          <h1>Track Order</h1>
          <p>{normalized.orderNumber}</p>
        </div>
        <Link className="track-secondary" to="/orders">My Orders</Link>
      </header>
      <div className="track-order-shell">
        <p className="track-sample-notice" role="note">{normalized.demoOrder
          ? "Demo order: details and status changes are stored in this browser only. No live carrier, map or refund service is connected."
          : "Carrier updates, delivery-partner information and map tracking appear only when supplied by a configured delivery service."}</p>
        {estimatedDateLabel && (
          <section className="track-estimated-delivery" aria-label="Estimated delivery date">
            <span className="track-estimated-icon" aria-hidden="true">✓</span>
            <div><small>{pickup ? "ESTIMATED PICKUP" : "ESTIMATED DELIVERY"}</small><strong>{estimatedDateLabel}</strong></div>
          </section>
        )}
        <div className="track-order-layout">
          <div className="track-order-main">
            {normalized.items?.length ? normalized.items.map((item, index) => {
              const quantity = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
              const unitPrice = Number(item.price ?? item.originalPrice ?? 0);
              return (
                <article className="track-product-card" key={`${item.id}-${item.selectedOption || ""}-${index}`}>
                  <ProductImage product={item} />
                  <div className="track-product-info">
                    <span className="track-product-category">{item.category || item.categoryName || "Marketplace product"}</span>
                    <h2>{item.name}</h2>
                    {(item.variantName || item.selectedOption || item.selectedSize || item.selectedColor) && <p>{[item.variantName, item.selectedOption && `${item.options?.label || "Size"}: ${item.selectedOption}`, item.selectedSize && `Size: ${item.selectedSize}`, item.selectedColor && `Colour: ${item.selectedColor}`].filter(Boolean).join(" · ")}</p>}
                    <p>{item.seller || "Seller unavailable"}</p>
                    <dl>
                      <div><dt>Price</dt><dd>{formatCurrency(unitPrice)}</dd></div>
                      <div><dt>Quantity</dt><dd>{quantity}</dd></div>
                      <div><dt>Item total</dt><dd>{formatCurrency(unitPrice * quantity)}</dd></div>
                    </dl>
                  </div>
                </article>
              );
            }) : (
              <article className="track-product-card track-no-items">No product details are available for this order.</article>
            )}
            <TrackingTimeline order={normalized} />
          </div>
          <aside className="track-order-aside">
            <section>
              <span className="track-eyebrow">ORDER SUMMARY</span>
              <DetailList rows={[
                { label: "Order ID", value: normalized.orderNumber || normalized.id || "Not available" },
                { label: "Placed", value: formatDate(normalized.placedAt) || "Not recorded" },
                { label: "Status", value: normalized.status || normalized.fulfilmentStatus || "Not available" },
                { label: "Payment method", value: normalized.paymentMethod || "Not available", sample: normalized.demoOrder === true },
                { label: "Payment status", value: paymentStatus, sample: normalized.demoOrder === true },
                ...(orderTotal !== null ? [{ label: "Order total", value: formatCurrency(Number(orderTotal) || 0) }] : []),
              ]} />
            </section>
            <section>
              <div className="track-section-heading">
                <div><span className="track-eyebrow">{pickup ? "PICKUP INFORMATION" : "DELIVERY INFORMATION"}</span><h2>{pickup ? "Pickup details" : "Delivery details"}</h2></div>
                {deliveryRows.some((row) => row.sample) && <span className="track-sample-badge">Sample details</span>}
              </div>
              <DetailList rows={deliveryRows} />
            </section>
            <div className="track-actions">
              <Link className="track-primary" to={`/order-confirmation/${normalized.id}`}>View Order Details</Link>
              <Link
                className="track-secondary"
                to={SUPPORT_ROUTE}
                state={createSupportState({
                  section: "orders",
                  category: SUPPORT_CATEGORIES.delivery,
                  orderId: normalized.id,
                  orderNumber: normalized.orderNumber,
                  subject: "Delivery assistance",
                })}
              >
                Need Help
              </Link>
            </div>
            <section className="track-service-note">
              <h2><PackageCheck size={18} />Delivery services</h2>
              <p>{normalized.trackingReference || normalized.trackingId ? `Tracking ID: ${trackingReference}` : "Shipment tracking ID is not available yet."}</p>
              <p>{normalized.deliveryPartner ? `Delivery partner: ${normalized.deliveryPartner}` : "Delivery partner details are not available yet."}</p>
              <p><MapPin size={15} />Live map tracking is not available unless a delivery partner provides it.</p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
