import { useEffect, useMemo, useSyncExternalStore } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { orderTrackingService } from "../../../services/orderTrackingService";
import { SUPPORT_ROUTE, SUPPORT_CATEGORIES, createSupportState } from "../../../config/supportNavigation";
import "../../../styles/TrackOrder.css";
import "../../../styles/TrackOrderLight.css";

function formatDate(value, withTime = false) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", withTime
    ? { day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" }
    : { day:"2-digit", month:"short", year:"numeric" });
}

function ProductImage({ product }) {
  if (product?.image) return <img src={product.image} alt={product.name || "Ordered product"} />;
  return <span className="track-order-product-placeholder" role="img" aria-label={`${product?.name || "Product"} photo unavailable`}>GB</span>;
}

function TrackingTimeline({ order }) {
  const pickup = order.deliveryOption === "pickup";
  const stages = pickup ? orderTrackingService.pickupStages : orderTrackingService.deliveryStages;
  const statusHistory = order.statusHistory || [];
  const statusIndexMap = stages.reduce((map, stage, index) => ({ ...map, [stage.key]: index }), {});
  let currentKey = String(order.fulfilmentStatus || "confirmed").toLowerCase();
  if (["placed", "confirmed", "preparing", "packed", "shipped", "out", "delivered", "ready", "collected"].includes(currentKey)) {}
  else currentKey = "confirmed";

  let currentIndex;
  if (order.fulfilmentStatus === "cancelled" || order.status === "Cancelled") {
    currentIndex = -1;
  } else {
    currentIndex = statusIndexMap[currentKey] ?? (currentKey === "packed" ? 2 : 1);
  }

  const cancelledHistory = statusHistory.find((item) => item.key === "cancelled");
  if (order.fulfilmentStatus === "cancelled" || order.status === "Cancelled") {
    return <section className="track-timeline-panel track-cancelled"><span className="track-cancelled-mark">×</span><div><span className="track-eyebrow">DEMO ORDER CANCELLED</span><h2>Order cancelled</h2><p>{cancelledHistory?.reason || order.cancellationReason || "Cancellation details are available only when recorded through the demo interface."}</p>{cancelledHistory?.at && <small>Cancelled {formatDate(cancelledHistory.at, true)}</small>}</div></section>;
  }

  return <section className="track-timeline-panel"><span className="track-eyebrow">{pickup ? "CUSTOMER PICKUP" : "DELIVERY TRACKING"}</span><h2>{pickup ? "Pickup progress" : "Order progress"}</h2><p className="track-demo-note">Demo fulfilment status only. No live carrier or GPS information is connected.</p><ol className="track-timeline" aria-label="Demo order tracking timeline">{stages.map((stage, index) => {
    const completed = index < currentIndex || (currentIndex === stages.length - 1 && index === stages.length - 1);
    const active = index === currentIndex;
    const historyItem = statusHistory.find((item) => item.key === stage.key);
    const packedHistory = stage.key === "preparing" ? statusHistory.find((item) => item.key === "packed") : null;
    const dateValue = historyItem?.at || (!pickup && stage.key === "shipped" ? null : null);
    return <li className={`${completed?"is-complete":""}${active?" is-current":""}`} key={stage.key}><div className="track-timeline-node" aria-hidden="true">{completed?"✓":""}</div><div className="track-timeline-copy"><h3>{stage.label}</h3><p>{stage.description}</p>{dateValue&&<time>{formatDate(dateValue,true)}</time>}{packedHistory&&stage.key=== "preparing"&&<time>Packed {formatDate(packedHistory.at,true)}</time>}</div></li>;
  })}</ol></section>;
}

export default function TrackOrder({ user, orders }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const snapshot = useSyncExternalStore(orderTrackingService.subscribe, orderTrackingService.getSnapshot, orderTrackingService.getSnapshot);
  const liveOrders = useMemo(() => {
    const merged = new Map((orders || []).map((order) => [order.id, order]));
    orderTrackingService.getOrders().forEach((order) => {
      merged.set(order.id, { ...merged.get(order.id), ...order });
    });
    return [...merged.values()];
  }, [snapshot, orders]);

  if (user?.role !== "customer") {
    return <main className="track-order-page"><section className="track-empty"><span className="track-eyebrow">TRACK ORDER</span><h1>Sign in to track your order</h1><p>Personal order and delivery information is available to signed-in customers.</p><Link className="track-primary" to="/login/customer" state={{ message:"Please sign in to track your order", returnTo:`/track-order/${orderId || ""}` }}>Login / Signup</Link></section></main>;
  }

  const order = liveOrders.find((item) => (item.id === orderId || item.orderNumber === orderId) && item.customerId === user.id);
  if (!orderId) {
    const ownOrders = liveOrders.filter((item) => item.customerId === user.id);
    return <main className="track-order-page"><section className="track-empty"><span className="track-eyebrow">TRACK ORDER</span><h1>{ownOrders.length ? "Choose an order" : "No orders to track yet"}</h1>{ownOrders.length?<div className="track-order-picker">{ownOrders.map((item)=><button type="button" key={item.id} onClick={()=>navigate(`/track-order/${item.id}`)}><span><b>{item.orderNumber}</b><small>Placed {formatDate(item.placedAt)}</small></span><span>{item.status || "Confirmed"} ›</span></button>)}</div>:<><p>There are no demo purchases available for this account yet.</p><Link className="track-primary" to="/shop">Start Shopping</Link></>}</section></main>;
  }

  if (!order) {
    return <main className="track-order-page"><section className="track-empty"><span className="track-eyebrow">ORDER UNAVAILABLE</span><h1>We could not find that order</h1><p>The order may belong to another customer or the demo order ID may be invalid.</p><Link className="track-primary" to="/orders">Back to My Orders</Link></section></main>;
  }

  const normalized = orderTrackingService.initialiseOrder(order);
  const firstItem = normalized.items?.[0];
  const pickup = normalized.deliveryOption === "pickup";
  const statusHistory = normalized.statusHistory || [];
  const placedItem = statusHistory.find((item) => item.key === "placed");
  const deliveredItem = statusHistory.find((item) => item.key === "delivered");
  const estimatedDate = normalized.estimatedDeliveryDate || (normalized.summary?.estimatedDeliveryDate) || "";

  return <main className="track-order-page"><header className="track-order-header"><div><span className="track-eyebrow">DEMO ORDER TRACKING</span><h1>Track Order</h1><p>{normalized.orderNumber}</p></div><Link className="track-secondary" to="/orders">My Orders</Link></header><div className="track-order-layout"><div className="track-order-main">{normalized.items?.map((item,index)=><article className="track-product-card" key={`${item.id}-${item.selectedOption || ""}-${index}`}><ProductImage product={item}/><div className="track-product-info"><span className="track-product-category">{item.category || item.categoryName || "Marketplace product"}</span><h2>{item.name}</h2><p>{item.seller || "GenBazaar marketplace seller"}</p><dl><div><dt>Price</dt><dd>₹{Number(item.price || item.originalPrice || 0).toLocaleString("en-IN")}</dd></div><div><dt>Quantity</dt><dd>{item.quantity || 1}</dd></div></dl></div></article>)}<TrackingTimeline order={normalized}/></div><aside className="track-order-aside"><section><span className="track-eyebrow">ORDER SUMMARY</span><dl><div><dt>Order ID</dt><dd>{normalized.orderNumber}</dd></div><div><dt>Placed</dt><dd>{formatDate(normalized.placedAt)}</dd></div><div><dt>Status</dt><dd><span className="track-status">{normalized.status || "Confirmed"}</span></dd></div><div><dt>Payment</dt><dd>{normalized.paymentStatus || "Demo payment not collected"}</dd></div><div><dt>{pickup?"Pickup":"Estimated delivery"}</dt><dd>{pickup?"Use the latest demo pickup status":"No live delivery date configured"}</dd></div></dl></section><section><span className="track-eyebrow">DELIVERY INFORMATION</span><h2>{pickup?"Pickup details":"Delivery details"}</h2><dl><div><dt>Customer</dt><dd>{normalized.customerName || "Customer name unavailable"}</dd></div><div><dt>Address</dt><dd>{pickup?"Pickup location managed by the seller":"No live"}{pickup?"":" address"}</dd></div>{!pickup&&<><div><dt>Address</dt><dd>{normalized.address || "Not provided"}</dd></div><div><dt>City / PIN</dt><dd>{[normalized.deliveryCity,normalized.pincode].filter(Boolean).join(" · ") || "Not provided"}</dd></div><div><dt>Method</dt><dd>{normalized.deliveryOption === "seller"?"Seller delivery":"Standard demo delivery"}</dd></div></>}<div><dt>Partner</dt><dd>Demo partner not configured</dd></div><div><dt>Shipment ID</dt><dd>Not available in demo</dd></div></dl></section><div className="track-actions"><Link className="track-primary" to={`/order-confirmation/${normalized.id}`}>View Order Details</Link><Link className="track-secondary" to={SUPPORT_ROUTE} state={createSupportState({ section:"orders", category:SUPPORT_CATEGORIES.delivery, orderId:normalized.id, orderNumber:normalized.orderNumber, subject:"Delivery assistance" })}>Need Help</Link></div></aside></div></main>;
}
