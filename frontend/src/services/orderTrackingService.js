import { isOrderOwnedBySeller } from "../modules/seller/sellerDashboardData.js";

const STORAGE_KEY = "genbazaar:customer-orders";

const listeners = new Set();

function readOrders() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const orders = stored ? JSON.parse(stored) : [];
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  listeners.forEach((listener) => listener());
  window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, storageArea: localStorage }));
}

const deliveryStages = [
  { key: "placed", label: "Order Placed", description: "Your demo order was created." },
  { key: "confirmed", label: "Order Confirmed", description: "The seller demo has confirmed the order." },
  { key: "preparing", label: "Preparing and Packing", description: "The seller demo is preparing the items." },
  { key: "shipped", label: "Shipped", description: "The shipment is in the demo fulfilment stage." },
  { key: "out", label: "Out for Delivery", description: "The delivery demo is marked out for delivery." },
  { key: "delivered", label: "Delivered", description: "The delivery demo has been completed." },
];

const pickupStages = [
  { key: "placed", label: "Order Placed", description: "Your demo pickup order was created." },
  { key: "confirmed", label: "Order Confirmed", description: "The seller demo has confirmed the pickup." },
  { key: "preparing", label: "Preparing Order", description: "The seller demo is preparing the items." },
  { key: "ready", label: "Ready for Pickup", description: "The items are ready for demo pickup." },
  { key: "collected", label: "Collected", description: "The customer demo has collected the order." },
];

const transitions = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["out", "cancelled"],
  out: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
  ready: ["collected", "cancelled"],
  collected: [],
};

function normalizeStatus(order) {
  const status = String(order.status || order.fulfilmentStatus || "Confirmed").toLowerCase();
  if (status.includes("cancel")) return "cancelled";
  if (status.includes("collect")) return "collected";
  if (status.includes("ready")) return "ready";
  if (status.includes("deliver")) return "delivered";
  if (status.includes("out")) return "out";
  if (status.includes("ship")) return "shipped";
  if (status.includes("pack")) return "packed";
  if (status.includes("process") || status.includes("prepar")) return "preparing";
  if (status.includes("place")) return "placed";
  if (status.includes("confirm")) return "confirmed";
  return "confirmed";
}

export const orderTrackingService = {
  deliveryStages,
  pickupStages,
  getOrders() {
    return readOrders();
  },
  getOrder(orderId) {
    return readOrders().find((order) => order.id === orderId || order.orderNumber === orderId) || null;
  },
  storeDemoOrder(order) {
    if (!order?.id || order.demoOrder !== true) {
      throw new Error("Only a clearly marked demo order can be stored in this browser.");
    }
    const orders = readOrders();
    const existing = orders.find((entry) => entry.id === order.id);
    if (existing) return existing;
    writeOrders([order, ...orders]);
    return order;
  },
  subscribe(listener) {
    listeners.add(listener);
    const handleStorage = (event) => {
      if (!event.key || event.key === STORAGE_KEY) listener();
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    };
  },
  getSnapshot() {
    return JSON.stringify(readOrders());
  },
  ensureDemoOrder(customer) {
    if (!customer?.id) return null;
    const orders = readOrders();
    if (orders.some((order) => order.customerId === customer.id)) return null;
    const now = new Date().toISOString();
    const demoOrder = {
      id: "demo-order-" + customer.id,
      orderNumber: "GB-DEMO-24018",
      placedAt: now,
      customerId: customer.id,
      customerName: customer.name || "Demo Customer",
      address: "Demo delivery address · Hyderabad",
      deliveryCity: "Hyderabad",
      pincode: "500001",
      deliveryOption: "seller",
      paymentStatus: "Demo payment not collected",
      status: "Confirmed",
      fulfilmentStatus: "confirmed",
      statusHistory: [
        { key: "placed", label: "Order Placed", at: now },
        { key: "confirmed", label: "Order Confirmed", at: now },
      ],
      items: [{ id: 1, name: "Hand-thrown ceramic cup", category: "Kitchen", seller: "Telugu Handicrafts", price: 890, quantity: 1, image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=85" }],
      summary: { grandTotal: 890 },
      demoOrder: true,
    };
    writeOrders([demoOrder, ...orders]);
    return demoOrder;
  },
  initialiseOrder(order) {
    if (Array.isArray(order.statusHistory)) return order;
    return {
      ...order,
      status: order.status || "Order placed",
      fulfilmentStatus: order.fulfilmentStatus || order.status || "placed",
      statusHistory: [],
    };
  },
  updateOrderStatus(orderId, nextKey, reason = "", actor) {
    const orders = readOrders();
    const index = orders.findIndex((order) => order.id === orderId || order.orderNumber === orderId);
    if (index === -1 || orders[index].demoOrder !== true) {
      throw new Error("Only a clearly marked demo order can be changed in this browser.");
    }
    const order = orders[index];
    const isCustomerOwner = actor?.role === "customer" && order.customerId === actor.id;
    const isOwningSeller = actor?.role === "seller" && isOrderOwnedBySeller(order, actor);
    if (!isCustomerOwner && !isOwningSeller) {
      throw new Error("You are not authorized to update this demo order.");
    }
    if (isCustomerOwner && nextKey !== "cancelled") {
      throw new Error("Customers can only cancel eligible demo orders.");
    }
    const sellerCanReject = isOwningSeller && nextKey === "cancelled"
      && ["placed", "confirmed", "preparing"].includes(normalizeStatus(order));
    if (isOwningSeller && !["confirmed", "preparing", "packed", "ready"].includes(nextKey) && !sellerCanReject) {
      throw new Error("This status cannot be set by a demo seller.");
    }
    const current = normalizeStatus(order);
    if (current === "cancelled" || current === "delivered" || current === "collected") throw new Error("A delivered, collected or cancelled demo order cannot move backwards.");
    if (nextKey === "cancelled" && current === "cancelled") throw new Error("This demo order is already cancelled.");
    const pickupReady = nextKey === "ready" && current === "preparing" && order.deliveryOption === "pickup";
    if (!transitions[current]?.includes(nextKey) && !pickupReady && nextKey !== "cancelled") {
      throw new Error(`Invalid demo status transition: ${current} → ${nextKey}.`);
    }

    const labels = {
      confirmed: "Order Confirmed",
      preparing: "Preparing and Packing",
      packed: "Packed",
      shipped: "Shipped",
      out: "Out for Delivery",
      delivered: "Delivered",
      cancelled: "Cancelled",
      ready: "Ready for Pickup",
      collected: "Collected",
    };
    const at = new Date().toISOString();
    const history = [...(Array.isArray(order.statusHistory) ? order.statusHistory : [])];
    history.push({ key: nextKey, label: labels[nextKey] || nextKey, at, ...(reason ? { reason } : {}) });

    orders[index] = {
      ...order,
      status: labels[nextKey] || nextKey,
      fulfilmentStatus: nextKey,
      statusHistory: history,
      ...(nextKey === "cancelled" ? { cancellationReason: reason || "Cancelled through the demo seller interface." } : {}),
    };
    writeOrders(orders);
    return orders[index];
  },
  requestDemoReturn(orderId, requestType, reason, comments = "", actor) {
    const orders = readOrders();
    const index = orders.findIndex((order) => order.id === orderId);
    if (index === -1 || orders[index].demoOrder !== true || actor?.role !== "customer" || orders[index].customerId !== actor.id) {
      throw new Error("Only a clearly marked demo order can be changed in this browser.");
    }
    if (normalizeStatus(orders[index]) !== "delivered") {
      throw new Error("A demo return or exchange can only be requested for a delivered order.");
    }
    if (!["return", "exchange"].includes(requestType) || typeof reason !== "string" || !reason.trim()) {
      throw new Error("Choose a request type and reason.");
    }
    const at = new Date().toISOString();
    const entry = {
      type: requestType,
      status: "Demo request recorded",
      reason: reason.trim(),
      comments: comments.trim(),
      at,
    };
    const history = [...(Array.isArray(orders[index].returnHistory) ? orders[index].returnHistory : []), entry];
    orders[index] = {
      ...orders[index],
      returnStatus: "Demo request recorded",
      returnReason: reason.trim(),
      returnComments: comments.trim(),
      returnRequestedAt: at,
      returnHistory: history,
    };
    writeOrders(orders);
    return orders[index];
  },
};

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) listeners.forEach((listener) => listener());
});
