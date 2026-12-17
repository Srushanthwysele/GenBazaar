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
  if (status.includes("confirm") || status.includes("placed")) return "confirmed";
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
    if (order.statusHistory || order.status) return order;
    const now = order.placedAt || new Date().toISOString();
    return {
      ...order,
      status: "Confirmed",
      fulfilmentStatus: "confirmed",
      statusHistory: [{ key: "placed", label: "Order Placed", at: now }, { key: "confirmed", label: "Order Confirmed", at: now }],
    };
  },
  updateOrderStatus(orderId, nextKey, reason = "") {
    const orders = readOrders();
    const index = orders.findIndex((order) => order.id === orderId || order.orderNumber === orderId);
    if (index === -1) throw new Error("Demo order not found.");
    const order = orders[index];
    const current = normalizeStatus(order);
    if (current === "cancelled" || current === "delivered" || current === "collected") throw new Error("A delivered, collected or cancelled demo order cannot move backwards.");
    if (nextKey === "cancelled" && current === "cancelled") throw new Error("This demo order is already cancelled.");
    if (!transitions[current]?.includes(nextKey) && nextKey !== "cancelled") throw new Error(`Invalid demo status transition: ${current} → ${nextKey}.`);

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
    const history = [...(order.statusHistory || [])];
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
};

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) listeners.forEach((listener) => listener());
});
