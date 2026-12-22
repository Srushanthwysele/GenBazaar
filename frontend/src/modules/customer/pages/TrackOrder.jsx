import { useMemo, useSyncExternalStore } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { formatCurrency } from "../../../services/cartPricing.js";
import { orderTrackingService } from "../../../services/orderTrackingService.js";
import { SUPPORT_ROUTE, SUPPORT_CATEGORIES, createSupportState } from "../../../config/supportNavigation.js";
import "../../../styles/TrackOrder.css";
import "../../../styles/TrackOrderLight.css";

const deliveryStages = [
  { key: "placed", label: "Order Placed", description: "We received your order." },
  { key: "confirmed", label: "Confirmed", description: "The seller confirmed your order." },
  { key: "packed", label: "Packed", description: "Your items are being prepared for dispatch." },
  { key: "out", label: "Out for Delivery", description: "Your order is on its way to you." },
  { key: "delivered", label: "Delivered", description: "Your order has been delivered." },
];

const pickupStages = [
  ...deliveryStages.slice(0, 3),
  { key: "ready", label: "Ready for Pickup", description: "Your order is ready at the seller's store." },
  { key: "collected", label: "Collected", description: "Your order has been collected." },
];

const sampleDeliveryDetails = {
  customerName: "Aarav Sharma",
  address: "Flat 302, Green View Apartments, Road No. 12, Banjara Hills",
  deliveryCity: "Hyderabad, Telangana",
  pincode: "500034",
  paymentMethod: "Cash on delivery",
  deliveryPartner: "DailyMrt Local Delivery",
};

function formatDate(value, withTime = false) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", withTime
    ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" });
}

function ProductImage({ product }) {
  if (product?.image) {
    return <img src={product.image} alt={product.name || "Ordered product"} loading="lazy" />;
  }
  return <span className="track-order-product-placeholder" role="img" aria-label={`${product?.name || "Product"} photo unavailable`}>DM</span>;
}

function getCurrentStageIndex(order, pickup) {
  const status = String(order.fulfilmentStatus || order.status || "confirmed").toLowerCase();
  if (status.includes("cancel")) return -1;
  if (status.includes("collected") || status.includes("delivered")) return 4;
  if (status.includes("out")) return 3;
  if (status.includes("ready")) return pickup ? 3 : 2;
  if (status.includes("ship")) return 3;
  if (status.includes("pack") || status.includes("prepar")) return 2;
  if (status.includes("place")) return 0;
  return 1;
}

function stageHistoryItem(stage, history) {
  const keys = stage.key === "packed"
    ? ["packed", "preparing"]
    : stage.key === "out"
      ? ["out", "shipped"]
      : [stage.key];
  return history.find((item) => keys.includes(item.key));
}

function TrackingTimeline({ order }) {
  const pickup = order.deliveryOption === "pickup";
  const stages = pickup ? pickupStages : deliveryStages;
  const history = order.statusHistory || [];
  const currentIndex = getCurrentStageIndex(order, pickup);
  const isComplete = currentIndex === stages.length - 1
    && (String(order.fulfilmentStatus || order.status || "").toLowerCase().includes("deliver")
      || String(order.fulfilmentStatus || order.status || "").toLowerCase().includes("collect"));
  const cancelled = currentIndex === -1;
  const cancelledHistory = history.find((item) => item.key === "cancelled");

  if (cancelled) {
    return (
      <section className="track-timeline-panel track-cancelled">
        <span className="track-cancelled-mark" aria-hidden="true">×</span>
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
                {completed ? "✓" : active ? <span className="track-current-dot" /> : null}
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

function sampleTrackingReference(order) {
  const suffix = String(order.orderNumber || order.id || "24018")
    .replace(/[^a-z0-9]/gi, "")
    .slice(-8)
    .toUpperCase();
  return `DMRT-SAMPLE-${suffix || "24018"}`;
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
  const hasSavedAddress = Boolean(normalized.address && !/demo delivery address/i.test(normalized.address));
  const hasSavedCustomerName = Boolean(normalized.customerName);
  const hasSavedCity = Boolean(normalized.deliveryCity);
  const hasSavedPin = Boolean(normalized.pincode);
  const hasSavedPaymentMethod = Boolean(normalized.paymentMethod);
  const hasSavedPartner = Boolean(normalized.deliveryPartner);
  const trackingReference = normalized.trackingReference || normalized.trackingId || normalized.shipmentId || "";
  const hasTrackingReference = Boolean(trackingReference);
  const sampleLocation = pickup
    ? "DailyMrt seller storefront, Banjara Hills"
    : sampleDeliveryDetails.address;
  const usesSampleLocation = pickup ? !normalized.pickupLocation : !hasSavedAddress;
  const address = pickup
    ? normalized.pickupLocation || sampleLocation
    : hasSavedAddress ? normalized.address : sampleDeliveryDetails.address;
  const displayCity = usesSampleLocation ? sampleDeliveryDetails.deliveryCity : normalized.deliveryCity || sampleDeliveryDetails.deliveryCity;
  const displayPin = usesSampleLocation ? sampleDeliveryDetails.pincode : normalized.pincode || sampleDeliveryDetails.pincode;
  const paymentStatus = normalized.paymentStatus === "Demo payment not collected"
    ? "Not collected"
    : normalized.paymentStatus || "Not recorded";
  const orderTotal = normalized.summary?.grandTotal
    ?? normalized.summary?.total
    ?? normalized.totalAmount
    ?? null;
  const deliveryRows = [
    { label: pickup ? "Customer" : "Recipient", value: normalized.customerName || sampleDeliveryDetails.customerName, sample: !hasSavedCustomerName },
    { label: pickup ? "Pickup location" : "Address", value: address, sample: usesSampleLocation },
    { label: "City / PIN", value: `${displayCity} · ${displayPin}`, sample: normalized.demoOrder === true || usesSampleLocation || !hasSavedCity || !hasSavedPin },
    { label: pickup ? "Collection method" : "Delivery method", value: pickup ? "Store pickup" : normalized.deliveryOption === "seller" ? "Seller delivery" : "Standard delivery", sample: normalized.demoOrder === true || !normalized.deliveryOption },
    { label: pickup ? "Pickup reference" : "Delivery partner", value: pickup ? sampleTrackingReference(normalized) : normalized.deliveryPartner || sampleDeliveryDetails.deliveryPartner, sample: pickup || !hasSavedPartner },
    { label: pickup ? "Order reference" : "Tracking reference", value: trackingReference || sampleTrackingReference(normalized), sample: !hasTrackingReference },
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
        <p className="track-sample-notice" role="note">
          Sample order and fallback delivery details are illustrative; live carrier and GPS tracking are not connected.
        </p>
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
                    {item.selectedOption && <p>{item.options?.label || "Size"}: {item.selectedOption}</p>}
                    <p>{item.seller || "DailyMrt marketplace seller"}</p>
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
                { label: "Status", value: normalized.status || normalized.fulfilmentStatus || "Confirmed" },
                { label: "Payment method", value: normalized.paymentMethod || (normalized.demoOrder ? sampleDeliveryDetails.paymentMethod : "Not provided"), sample: !hasSavedPaymentMethod && normalized.demoOrder === true },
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
          </aside>
        </div>
      </div>
    </main>
  );
}
