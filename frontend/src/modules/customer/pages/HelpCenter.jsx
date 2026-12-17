import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supportTicketService } from "../../../services/supportTicketService";
import "../../../styles/HelpCenter.css";

const NAV_ITEMS = [
  ["orders", "Order Related Queries", "01"],
  ["non-order", "Non-order Related Issues", "02"],
  ["recent", "Recent Issues", "03"],
  ["faq", "Frequently Asked Questions", "04"],
  ["contact", "Contact Support", "05"],
];

const ORDER_ISSUES = [
  "Where is my order?", "Cancel my order", "Return or exchange product",
  "Received damaged product", "Received wrong product", "Missing items",
  "Refund not received", "Complaint against seller", "Other issues",
];

const CATEGORY_CONTENT = {
  "My Account": ["How do I update my profile?", "How can I change my delivery address?", "How do I sign out safely?"],
  "Returns and Exchanges": ["How do I start a product return or exchange?", "Which information should I keep ready?", "Where can I track a submitted return issue?"],
  "Payments and Refunds": ["What payment methods are shown in checkout?", "Why has a refund not appeared?", "How do I report a payment issue?"],
  "Offers and Coupons": ["Where can I view available coupons?", "What does a coupon minimum amount mean?", "Why was a coupon not applied?"],
  "Cancellations and Charges": ["How do I request an order cancellation?", "What information is available before checkout?", "How do I report an unexpected charge?"],
  "Shipping and Delivery": ["How can I track an existing order?", "Where is the delivery location managed?", "How do I report a missing or damaged delivery?"],
  "Seller Related Issues": ["How do I report a seller concern?", "How can I find a local seller?", "What details help investigate a seller complaint?"],
  "Product Related Issues": ["How do I report a product mismatch?", "Where can I find product information?", "How do I submit an item quality concern?"],
  "Healthcare and Prescription Related Queries": ["How do prescription demo requests work?", "What should I check before a healthcare purchase?", "How do I report a prescription workflow issue?"],
  "Login and Registration": ["How do I create a customer account?", "What if I cannot sign in?", "How do I sign out or switch accounts?"],
};

const FAQ_CATEGORIES = [
  ["Top Queries", [
    ["How do I track my order?", "Open My Orders from the profile menu or Help Center. Order history is available after customer sign-in."],
    ["How do I raise a support issue?", "Choose Contact Support, complete the form and submit a demo ticket. It will be available under Recent Issues."],
  ]],
  ["Terms and Conditions", [["Where are the demo terms?", "The project currently identifies policies that are not configured. Confirmed company terms and timelines are not available in this demo."]]],
  ["Shipping and Order Tracking", [["How do I choose a delivery location?", "Use the delivery location control in the navigation bar and select a supported Hyderabad locality or PIN code."]]],
  ["Cancellation and Modification", [["Can I modify an order?", "Use an existing order and select a relevant support option. Approved cancellation or modification policies are awaiting project confirmation."]]],
  ["Returns and Exchanges", [["How do I raise a return or exchange?", "Select the purchase in Order Related Queries, then choose Return or exchange product and describe the issue."]]],
  ["Payments and Refunds", [["Are live payments available?", "No payment gateway is connected in this frontend demo. Payment and refund timelines are not configured."]]],
  ["Sign Up and Login", [["How do customer accounts work?", "Use Login / Signup to access a demo customer account. Authentication is handled through the project's existing demo authentication service."]]],
  ["Local Sellers", [["How do I discover local sellers?", "Use Local Businesses or Browse Categories to explore sellers and products in the marketplace."]]],
  ["Healthcare Products", [["Are healthcare requests reviewed by a pharmacist?", "The current project provides a frontend prescription workflow demo only. It does not provide genuine pharmacist review or medicine fulfillment."]]],
  ["Privacy and Security", [["Where is personal data stored?", "Demo support tickets are stored only in this browser's local storage and are clearly marked as demo records."]]],
];

function Accordion({ items, prefix }) {
  const [open, setOpen] = useState(0);
  return <div className="help-accordion">{items.map(([question, answer], index) => {
    const active = open === index;
    return <article className={`help-accordion-item${active ? " is-open" : ""}`} key={question}>
      <button type="button" aria-expanded={active} aria-controls={`${prefix}-${index}`} onClick={() => setOpen(active ? -1 : index)}>
        <span>{question}</span><span className="help-accordion-plus" aria-hidden="true">{active ? "−" : "+"}</span>
      </button>
      <div id={`${prefix}-${index}`} className="help-accordion-answer" hidden={!active}><p>{answer}</p></div>
    </article>;
  })}</div>;
}

function OrderSupportForm({ order, issue, user, onSubmitted }) {
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  function submit(event) {
    event.preventDefault();
    if (!description.trim()) return;
    const ticket = supportTicketService.createTicket({
      name: user?.name || "Guest Customer",
      email: user?.email || "",
      mobile: "",
      orderId: order?.orderNumber || order?.id || "",
      category: "Order Related Queries",
      subject: issue,
      description: description.trim(),
      attachment,
    });
    setConfirmation(ticket);
    setDescription("");
    setAttachment("");
    onSubmitted?.(ticket);
  }
  return <form className="help-support-form help-inline-form" onSubmit={submit}>
    <label>Issue description<textarea required minLength={10} rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe what happened, including any useful order details." /></label>
    <label>Optional image attachment<input type="file" accept="image/*" onChange={(event) => setAttachment(event.target.files?.[0]?.name || "")} /></label>
    <button className="help-primary-button" type="submit">Submit demo ticket</button>
    {confirmation && <p className="help-confirmation" role="status"><strong>Demo ticket created:</strong> {confirmation.id}. This record is stored locally and does not create a live support request.</p>}
  </form>;
}

function OrderQueries({ user, orders }) {
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState("");
  const customerOrders = useMemo(() => user?.role === "customer"
    ? orders.filter((order) => order.customerId === user.id)
    : orders.slice(0, 8), [orders, user]);
  if (!customerOrders.length) return <div className="help-empty"><span className="help-empty-icon" aria-hidden="true">▱</span><h2>No orders to review</h2><p>{user?.role === "customer" ? "Your purchases will appear here once an order is placed." : "Sign in to view your existing orders and connect an order to a support issue."}</p>{user?.role !== "customer" && <Link className="help-primary-button" to="/login/customer" state={{ returnTo: "/help-center", message: "Please sign in to view order support" }}>Customer sign in</Link>}</div>;
  return <div className="help-order-layout">
    <div className="help-order-list">
      {customerOrders.map((order) => {
        const item = order.items?.[0];
        const active = selectedOrder?.id === order.id;
        return <button type="button" className={`help-order-card${active ? " is-selected" : ""}`} key={order.id} onClick={() => { setSelectedOrder(order); setSelectedIssue(""); }}>
          {item?.image ? <img src={item.image} alt="" /> : <span className="help-order-placeholder">GB</span>}
          <span className="help-order-info"><strong>{item?.name || "GenBazaar order"}</strong><small>{item?.seller || order.seller || "GenBazaar marketplace seller"}</small><small>Order ID: {order.orderNumber || order.id}</small><small>{new Date(order.placedAt).toLocaleDateString("en-IN")}</small></span>
          <span className="help-order-meta"><b>{order.summary?.grandTotal ? `₹${order.summary.grandTotal.toLocaleString("en-IN")}` : "View order"}</b><span>{order.status || "Confirmed"}</span></span>
        </button>;
      })}
    </div>
    {selectedOrder ? <section className="help-issue-panel"><span className="help-eyebrow">SELECT AN ISSUE</span><h2>{selectedOrder.orderNumber || selectedOrder.id}</h2><div className="help-issue-grid">{ORDER_ISSUES.map((issue) => <button type="button" className={selectedIssue === issue ? "is-selected" : ""} key={issue} onClick={() => setSelectedIssue(issue)}>{issue}<span aria-hidden="true">›</span></button>)}</div>{selectedIssue && <><h3>Tell us more</h3><OrderSupportForm order={selectedOrder} issue={selectedIssue} user={user} /></>}</section> : <section className="help-issue-panel help-issue-placeholder"><span aria-hidden="true">←</span><h2>Select an order</h2><p>Choose an order to see relevant support options.</p></section>}
  </div>;
}

function NonOrderIssues() {
  const [selected, setSelected] = useState("My Account");
  const faqs = (CATEGORY_CONTENT[selected] || []).map((question) => [
    question,
    `This topic is covered as part of ${selected}. Policy-specific details may require confirmation from the project team.`,
  ]);
  return <div>
    <div className="help-category-grid">
      {Object.keys(CATEGORY_CONTENT).map((category) => <button type="button" key={category} className={selected === category ? "is-selected" : ""} onClick={() => setSelected(category)}><span>{category}</span><b aria-hidden="true">›</b></button>)}
    </div>
    <section className="help-category-detail"><span className="help-eyebrow">POPULAR QUESTIONS</span><h2>{selected}</h2><Accordion items={faqs} prefix="non-order" /></section>
  </div>;
}

function RecentIssues() {
  const [tickets, setTickets] = useState(() => supportTicketService.getTickets());
  const [month, setMonth] = useState("all");
  const [status, setStatus] = useState("all");
  const [details, setDetails] = useState(null);
  const filtered = tickets.filter((ticket) => {
    const monthMatch = month === "all" || new Date(ticket.createdAt).toISOString().slice(0, 7) === month;
    const statusMatch = status === "all" || ticket.status === status;
    return monthMatch && statusMatch;
  });
  const months = [...new Set(tickets.map((ticket) => new Date(ticket.createdAt).toISOString().slice(0, 7)))];
  function refresh() { setTickets(supportTicketService.getTickets()); }
  return <div><div className="help-filter-row"><label>Month<select value={month} onChange={(event) => setMonth(event.target.value)}><option value="all">All months</option>{months.map((value) => <option value={value} key={value}>{new Date(`${value}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</option>)}</select></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{["Open", "In Progress", "Awaiting Response", "Resolved", "Closed"].map((value) => <option key={value}>{value}</option>)}</select></label><button type="button" className="help-secondary-button" onClick={refresh}>Refresh</button></div>{filtered.length ? <div className="help-ticket-list">{filtered.map((ticket) => <article className="help-ticket-card" key={ticket.id}><div><span className="help-ticket-id">{ticket.id}{ticket.demo && <small> Demo ticket</small>}</span><h2>{ticket.subject}</h2><p>{ticket.description}</p></div><dl><div><dt>Created</dt><dd>{new Date(ticket.createdAt).toLocaleDateString("en-IN")}</dd></div><div><dt>Order</dt><dd>{ticket.orderId || "Not applicable"}</dd></div><div><dt>Status</dt><dd><span className={`help-status status-${ticket.status.toLowerCase().replaceAll(" ", "-")}`}>{ticket.status}</span></dd></div></dl><button type="button" className="help-secondary-button" onClick={() => setDetails(details?.id === ticket.id ? null : ticket)}>View details</button>{details?.id === ticket.id && <div className="help-ticket-response"><b>{ticket.demo ? "Demo support note" : "Support response"}</b><p>{ticket.response || "No response has been added yet."}</p></div>}</article>)}</div> : <div className="help-empty"><h2>No recent issues found</h2><p>Try another month or status, or submit a support request.</p></div>}</div>;
}

function FAQSection() {
  const [category, setCategory] = useState(FAQ_CATEGORIES[0][0]);
  const [search, setSearch] = useState("");
  const active = FAQ_CATEGORIES.find(([name]) => name === category)?.[1] || [];
  const items = active.filter(([question, answer]) => `${question} ${answer}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="help-faq-layout"><aside className="help-faq-categories" aria-label="FAQ categories">{FAQ_CATEGORIES.map(([name]) => <button type="button" className={category === name ? "is-selected" : ""} key={name} onClick={() => setCategory(name)}>{name}</button>)}</aside><section><label className="help-search"><span>Search frequently asked questions</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this Help Center" /></label><div className="help-faq-heading"><span className="help-eyebrow">HELP TOPICS</span><h2>{category}</h2></div>{items.length ? <Accordion items={items} prefix="faq" /> : <div className="help-empty compact"><h2>No matching answer</h2><p>Try a broader search or choose another category.</p></div>}</section></div>;
}

function ContactSupport({ user }) {
  const [confirmation, setConfirmation] = useState(null);
  const [errors, setErrors] = useState("");
  const [attachmentName, setAttachmentName] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const mobile = String(data.get("mobile") || "").trim();
    if (!/^[+()\d\s-]{7,18}$/.test(mobile)) {
      setErrors("Enter a valid mobile number using 7 to 18 digits or phone characters.");
      return;
    }
    const ticket = supportTicketService.createTicket({
      name: String(data.get("name") || ""),
      email: String(data.get("email") || ""),
      mobile,
      orderId: String(data.get("orderId") || ""),
      category: String(data.get("category") || ""),
      subject: String(data.get("subject") || ""),
      description: String(data.get("description") || ""),
      attachment: attachmentName,
    });
    setErrors("");
    setAttachmentName("");
    setConfirmation(ticket);
    event.currentTarget.reset();
  }

  return <div className="help-contact-layout">
    <section>
      <span className="help-eyebrow">SEND A REQUEST</span>
      <h2>How can we help?</h2>
      {confirmation ? <div className="help-confirmation large" role="status"><strong>Demo ticket created: {confirmation.id}</strong><p>This is a locally stored demonstration ticket. It was not sent to a live customer support team.</p><button type="button" className="help-secondary-button" onClick={() => setConfirmation(null)}>Create another request</button></div> :
      <form className="help-support-form" onSubmit={handleSubmit}>
        <div className="help-form-grid">
          <label>Customer name<input name="name" required defaultValue={user?.name || ""} placeholder="Your name" /></label>
          <label>Email address<input name="email" type="email" required defaultValue={user?.email || ""} placeholder="you@example.com" /></label>
          <label>Mobile number<input name="mobile" type="tel" required placeholder="Mobile number" /></label>
          <label>Order ID (if applicable)<input name="orderId" placeholder="Optional order number" /></label>
          <label>Issue category<select name="category" required defaultValue=""><option value="" disabled>Select a category</option>{Object.keys(CATEGORY_CONTENT).map((category) => <option key={category}>{category}</option>)}</select></label>
          <label>Subject<input name="subject" required minLength={5} placeholder="Brief summary of the issue" /></label>
        </div>
        <label>Description<textarea name="description" required minLength={10} rows={6} placeholder="Describe the issue and include relevant details." /></label>
        <label>Optional image attachment<input name="attachment" type="file" accept="image/*" onChange={(event) => setAttachmentName(event.target.files?.[0]?.name || "")} /></label>
        {errors && <p className="help-form-error" role="alert">{errors}</p>}
        <button className="help-primary-button" type="submit">Submit demo ticket</button>
      </form>}
    </section>
    <aside className="help-contact-aside"><h3>Before submitting</h3><p>Keep your order number and a clear description ready. Policy timelines and live support channels are awaiting confirmation.</p><Link className="help-secondary-button" to="/orders">View my orders</Link></aside>
  </div>;
}

export default function HelpCenter({ user, orders }) {
  const [active, setActive] = useState("orders");
  return <main className="help-center-page"><header className="help-center-header"><div><span className="help-eyebrow">GENBAZAAR ASSISTANCE</span><h1>HELP CENTER</h1><p>We are here to help you.</p><p className="help-header-subtitle">Track, Cancel, Return or Exchange.</p></div><Link className="help-my-orders" to="/orders"><span aria-hidden="true">▣</span>My Orders</Link></header><div className="help-center-shell"><nav className="help-center-mobile-tabs" aria-label="Help Center sections">{NAV_ITEMS.map(([key, label]) => <button type="button" key={key} className={active === key ? "is-selected" : ""} onClick={() => setActive(key)}>{label}</button>)}</nav><aside className="help-center-sidebar" aria-label="Help Center sections">{NAV_ITEMS.map(([key, label, number]) => <button type="button" key={key} className={active === key ? "is-selected" : ""} onClick={() => setActive(key)}><span>{number}</span>{label}<b aria-hidden="true">›</b></button>)}</aside><section className="help-center-content" key={active}>{active === "orders" && <><div className="help-section-heading"><span className="help-eyebrow">ORDER ASSISTANCE</span><h2>Order Related Queries</h2></div><OrderQueries user={user} orders={orders} /></>}{active === "non-order" && <><div className="help-section-heading"><span className="help-eyebrow">OTHER HELP</span><h2>Non-order Related Issues</h2></div><NonOrderIssues /></>}{active === "recent" && <><div className="help-section-heading"><span className="help-eyebrow">YOUR REQUESTS</span><h2>Recent Issues</h2></div><RecentIssues /></>}{active === "faq" && <><div className="help-section-heading"><span className="help-eyebrow">QUICK ANSWERS</span><h2>Frequently Asked Questions</h2></div><FAQSection /></>}{active === "contact" && <><div className="help-section-heading"><span className="help-eyebrow">CUSTOMER SUPPORT</span><h2>Contact Support</h2></div><ContactSupport user={user} /></>}</section></div></main>;
}
