import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { supportTicketService } from "../../../services/supportTicketService";
import { formatCurrency } from "../../../utils/formatCurrency.js";
import "../../../styles/HelpCenterExperience.css";

const FAQ_SECTIONS = [
  { id:"top", label:"Top Queries", questions:[
    ["How can I track my order?","Open My Orders after signing in. Your order card shows the latest status available for that purchase. Contact us if you need help understanding an update."],
    ["How can I cancel my order?","Select the order in Order Related Queries and choose I want to cancel my order. Cancellation options depend on the order status."],
    ["How can I return a product?","Choose the purchase and select I want to return my product. Return eligibility and any applicable charges depend on the product and order."],
    ["How can I contact customer support?","Use Contact Customer Support or open the support chat to find the right next step."],
    ["How can I discover local sellers?","Use Local Businesses or Browse Categories to find neighbourhood businesses and their product listings."]]},
  { id:"terms", label:"Terms and Conditions", questions:[
    ["Where can I review terms?","Contact Customer Support for the latest information about DailyMrt terms and conditions."]]},
  { id:"shipping", label:"Shipping and Delivery", questions:[
    ["Where is my order?","Sign in and open the relevant order in Order Related Queries. The status shown is the status available for that order."],
    ["How can I track my delivery?","Use My Orders and select the relevant purchase for available tracking or fulfilment information."],
    ["What should I do if my order is delayed?","Keep your order number ready and contact Customer Support so we can help review the latest available update."],
    ["Can I change my delivery address?","Address changes may only be available before fulfilment. Use your order and account details to verify whether a modification is possible."],
    ["What should I do if my order is marked delivered but not received?","Select the order, choose My order has not arrived, and raise a ticket with the order number and details."]]},
  { id:"tracking", label:"Order Tracking", questions:[
    ["How do I open order details?","Sign in, go to My Orders and open the purchase you need help with."],
    ["Why is tracking not available?","Tracking information may not be available for every order. Check again from My Orders or contact Customer Support for help."]]},
  { id:"cancellation", label:"Cancellation and Modification", questions:[
    ["How can I cancel my order?","Open the order and choose I want to cancel my order. A cancellation is not confirmed until the relevant service validates it."],
    ["Can I modify my order after placing it?","Choose I want to modify my order and provide the requested change. Changes depend on the order status. Contact Customer Support for help with your request."],
    ["What happens after cancelling an order?","Refund timing depends on the payment method and processing provider. Contact Customer Support for an update."]]},
  { id:"returns", label:"Returns and Exchanges", questions:[
    ["How can I request a return?","Select the order and choose I want to return my product, then describe the issue."],
    ["How can I exchange a product?","Choose I want to exchange my product and include the desired replacement details."],
    ["What should I do if I receive a damaged product?","Choose I received a damaged product and upload an image if available. Do not include passwords or payment credentials."],
    ["What should I do if I receive the wrong product?","Raise a ticket with the order number and a description or photo of the item received."],
    ["How can I track my return request?","You can check for updates to your request under My Support Tickets."]]},
  { id:"payments", label:"Payments and Refunds", questions:[
    ["What should I do if my payment fails?","Confirm that the order is not placed, then use a payment-related support request for the details."],
    ["What should I do if money is deducted but my order is not placed?","Keep a screenshot of the payment confirmation and raise a support ticket. Do not include banking passwords or full payment credentials."],
    ["How can I check my refund status?","Open Recent Issues for submitted ticket status. Refund updates appear under My Support Tickets when available. Processing time can vary by payment method."],
    ["What should I do if I am charged twice?","Do not share card or UPI credentials. Raise a payment issue with the order and transaction reference available to you."]]},
  { id:"offers", label:"Offers and Coupons", questions:[
    ["Where can I find available coupons?","Open Coupons from your account menu to view available offers and the terms shown with each coupon."],
    ["Why was my coupon not applied?","Check the minimum purchase or usage conditions shown on the coupon. Confirm that the discount appears in your order summary before placing the order."]]},
  { id:"login", label:"Sign Up and Login", questions:[
    ["How can I create an account?","Choose Login / Signup and complete the customer registration flow."],
    ["How can I reset my password?","Choose Forgot Password from the sign-in page. If you need help accessing your account, contact Customer Support."],
    ["Why am I unable to log in?","Check your account role, email and password. If the issue continues, raise a login support request."],
    ["How can I update my account details?","Open My Profile from the account menu to update information supported by the existing account service."]]},
  { id:"account", label:"My Account", questions:[
    ["How can I update my profile?","Use My Profile in the account area."],
    ["How can I manage saved addresses?","Open Saved Addresses to add or update an existing delivery location within supported Hyderabad areas."],
    ["How do I sign out?","Use the Sign out option in your profile menu."]]},
  { id:"sellers", label:"Local Businesses and Sellers", questions:[
    ["How can I discover local businesses?","Browse Local Businesses or use the category navigation to find marketplace sellers."],
    ["How can I view seller information?","Open a business profile from a listing or the local-business catalogue."],
    ["How can I report a seller?","Select I have a complaint against the seller from an associated order or use Contact Customer Support."],
    ["How can I raise a complaint about a local business?","Provide the business name, order number and a factual description in a support ticket."]]},
  { id:"products", label:"Product Related Issues", questions:[
    ["What should I do if a product is unavailable?","Check the listing for availability and use an alternative product or seller."],
    ["How do I report incorrect product information?","Include the product name or link, the incorrect detail and the correct information you observed."]]},
  { id:"health-wellness", label:"Health & Wellness", questions:[
    ["What products are available in Health & Wellness?","Browse the Health & Wellness catalogue for eligible non-pharmaceutical wellness products."],
    ["Where can I check Health & Wellness product details?","Review the product listing and contact the seller through customer support if listing information is unclear."]]},
  { id:"privacy", label:"Privacy and Security", questions:[
    ["How can I protect my account?","Use a unique password and never share verification codes, passwords or payment credentials."],
    ["How can I report suspicious activity?","Raise a support ticket describing the activity without including passwords or payment secrets."],
    ["How can I manage my personal information?","Use My Profile and Saved Addresses. Share only the information needed to help with your request."]]},
  { id:"other", label:"Other Issues", questions:[
    ["My issue is not listed here", "Use Contact Customer Support to share the details of your question."]]},
];

function StarIcon({hidden}) {
  return <svg className={`hc-star${hidden?" is-active-hidden":""}`} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.2l2.93 5.94 6.56.95-4.75 4.63 1.12 6.54L12 17.19l-5.86 3.07 1.12-6.54-4.75-4.63 6.56-.95z" />
  </svg>;
}

function MovingStar() {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.2l2.93 5.94 6.56.95-4.75 4.63 1.12 6.54L12 17.19l-5.86 3.07 1.12-6.54-4.75-4.63 6.56-.95z" />
  </svg>;
}

const TOPIC_DETAILS = {
  orders:["Help with an existing purchase", "package"], "non-order":["Help with your account and other questions", "help"], recent:["Check updates on support requests", "clock"],
  top:["Quick answers to common questions", "star"], terms:["Information about DailyMrt terms", "document"], shipping:["Delivery options and order arrivals", "truck"], tracking:["Find the latest status for an order", "pin"],
  cancellation:["Changes and cancellations for orders", "close"], returns:["Help with returns and exchanges", "return"], payments:["Payments, charges and refunds", "wallet"], offers:["Coupons and offer questions", "tag"],
  login:["Sign in and account access help", "user"], account:["Profile and saved address help", "user"], sellers:["Local businesses and marketplace sellers", "store"], products:["Product details and availability", "box"],
  "health-wellness":["Questions about eligible wellness products", "heart"], privacy:["Keep your account information secure", "shield"], other:["Find help for another question", "chat"],
};
const TOPIC_ICON_PATHS = {
  package:<><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.5 7.5 4 7.5-4M12 12v9"/></>,
  help:<><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1.1 1-2 1.3-2 3M12 17h.01"/></>, clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  star:<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
  document:<><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></>, truck:<><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
  pin:<><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/></>, close:<><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/></>,
  return:<><path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 1 1 0 14h-2"/></>, wallet:<><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/></>,
  tag:<><path d="M3 12V4h8l10 10-7 7L3 12Z"/><circle cx="8" cy="8" r="1"/></>, user:<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  store:<><path d="M4 10v10h16V10M3 10l2-6h14l2 6"/><path d="M9 20v-6h6v6"/></>, box:<><path d="m12 3 9 5v9l-9 5-9-5V8l9-5Z"/><path d="m3.5 8.5 8.5 5 8.5-5M12 13.5V22"/></>,
  heart:<path d="M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11a4.8 4.8 0 0 1 8.8-2.5 4.8 4.8 0 0 1 8.8 2.5Z"/>,
  shield:<><path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></>, chat:<><path d="M4 5h16v12H9l-5 4V5Z"/><path d="M8 10h8M8 13h5"/></>,
};
function TopicIcon({name}) { return <svg className="hc-topic-icon" viewBox="0 0 24 24" aria-hidden="true">{TOPIC_ICON_PATHS[name]||TOPIC_ICON_PATHS.help}</svg>; }

function highlight(text, query) {
  const clean=query.trim(); if(!clean) return text;
  const escaped=clean.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const parts=text.split(new RegExp(`(${escaped})`,`gi`));
  return parts.map((part,index)=>part.toLowerCase()===clean.toLowerCase()?<mark key={index}>{part}</mark>:part);
}

function Accordion({section,openIds,setOpenIds,search,setActiveId}) {
  const [feedback,setFeedback]=useState({});
  function toggle(question){const key=`${section.id}:${question}`;setOpenIds(old=>old[key]?{}:{[key]:true});}
  return <div className="hc-accordion">{section.questions.map(([question,answer])=>{
    const key=`${section.id}:${question}`; const open=Boolean(openIds[key]);
    return <article id={`${section.id}-${question.replace(/[^a-z0-9]+/gi,"-").toLowerCase()}`} className={`hc-faq-item${open?" is-open":""}`} key={question}>
      <button type="button" className="hc-faq-question" aria-expanded={open} onClick={()=>toggle(question)}><span>{highlight(question,search)}</span><span className="hc-chevron" aria-hidden="true">{open?"\u2212":"+"}</span></button>
      {open&&<div className="hc-faq-answer"><p>{highlight(answer,search)}</p><div className="hc-feedback"><span>Was this information helpful?</span>{feedback[key]==="yes"?<b role="status">Thank you for your feedback.</b>:<>{!feedback[key]&&<><button type="button" onClick={()=>setFeedback(old=>({...old,[key]:"yes"}))}>Yes</button><button type="button" onClick={()=>setFeedback(old=>({...old,[key]:"no"}))}>No</button></>}{feedback[key]==="no"&&<div className="hc-feedback-options"><span>Try these support options:</span><button type="button" onClick={()=>setActiveId("recent")}>View Recent Issues</button><button type="button" onClick={()=>window.dispatchEvent(new CustomEvent("gb:open-support"))}>Contact Customer Support</button><button type="button" onClick={()=>window.dispatchEvent(new CustomEvent("gb:open-support"))}>Raise Support Ticket</button></div>}</>}</div></div>}</article>;
  })}</div>;
}

function TicketForm({user,order,onClose,onSubmitted,initialCategory="Other Issues",initialOrder="",initialSubject="",productId="",productName=""}){
  const [attachment,setAttachment]=useState(null); const [error,setError]=useState(""); const [loading,setLoading]=useState(false); const [ticket,setTicket]=useState(null);
  function submit(event){event.preventDefault(); const data=new FormData(event.currentTarget); const mobile=String(data.get("mobile")||"").trim(); const name=String(data.get("name")||"").trim(); const email=String(data.get("email")||"").trim(); const description=String(data.get("description")||"").trim();
    if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^\+?[0-9() -]{7,18}$/.test(mobile)||description.length<10||description.length>2000){setError("Please enter valid name, email, mobile number and a description between 10 and 2000 characters.");return;} if(attachment&&(!attachment.type.startsWith("image/")||attachment.size>5*1024*1024)){setError("Attachments must be images smaller than 5 MB.");return;}
    setLoading(true); setTimeout(()=>{const created=supportTicketService.createTicket({customerId:user?.id||"guest",name,email,mobile,orderId:String(data.get("orderId")||initialOrder||""),category:String(data.get("category")||initialCategory),subject:String(data.get("subject")||initialSubject||""),description,productId:String(productId||""),productName:order?.items?.[0]?.name||productName||"",attachment:attachment?.name||"",updatedAt:new Date().toISOString()});setTicket(created);setLoading(false);onSubmitted?.(created);},350);
  }
  if(ticket)return <div className="hc-modal-success" role="status"><span>✓</span><h3>Request saved</h3><p><b>{ticket.id}</b></p><p>Your request is saved on this device and appears under My Support Tickets.</p><button type="button" className="hc-primary" onClick={onClose}>Done</button></div>;
  return <form className="hc-ticket-form" onSubmit={submit}><div className="hc-form-grid"><label>Full name<input name="name" defaultValue={user?.name||""} required maxLength={100} /></label><label>Email address<input name="email" type="email" defaultValue={user?.email||""} required maxLength={320} /></label><label>Mobile number<input name="mobile" type="tel" required placeholder="Mobile number" /></label><label>Order ID (optional)<input name="orderId" defaultValue={order?.orderNumber||initialOrder||""} /></label><label>Issue category<select name="category" defaultValue={initialCategory} required><option>Order Related Queries</option><option>Account Management</option><option>Payments and Refunds</option><option>Returns and Exchanges</option><option>Shipping and Delivery</option><option>Seller Related Issues</option><option>Health & Wellness Products</option><option>Website Technical Issues</option><option>Privacy and Security</option><option>Other Issues</option></select></label><label>Subject<input name="subject" defaultValue={initialSubject} required minLength={5} maxLength={120} /></label></div>{(productName||productId)&&<div className="hc-context-summary"><span>Product context</span><b>{productName||productId}</b>{productName&&productId&&<small>Product ID: {productId}</small>}</div>}<label>Description<textarea name="description" required minLength={10} maxLength={2000} rows={5} placeholder="Describe the issue and include relevant details. Do not include passwords or payment credentials." /></label><div className="hc-upload"><label>Supporting images or screenshots<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>setAttachment(event.target.files?.[0]||null)} /></label>{attachment&&<div className="hc-upload-preview"><span>{attachment.name}</span><button type="button" onClick={()=>setAttachment(null)}>Remove</button></div>}</div>{error&&<p className="hc-form-error" role="alert">{error}</p>}<button className="hc-primary" type="submit" disabled={loading}>{loading?"Submitting…":"Submit Request"}</button></form>;
}

function Modal({open,onClose,title,children}){if(!open)return null;return <div className="hc-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}><section className="hc-modal" role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button type="button" aria-label="Close" onClick={onClose}>×</button></header>{children}</section></div>}

function LoginRequired(){return <div className="hc-login-required"><span>Sign in required</span><h2>View personal support details</h2><p>You can browse help topics without signing in. Sign in to view personal orders or submit a support request.</p><div><Link className="hc-primary" to="/login/customer" state={{returnTo:"/help-center",message:"Sign in to access order and support help"}}>Login / Signup</Link><Link className="hc-secondary" to="/shop">Continue browsing</Link></div></div>}

function OrderSupport({user,orders,openTicket,initialOrderId=""}){const [order,setOrder]=useState(null);const [issue,setIssue]=useState("");
 useEffect(()=>{if(!initialOrderId||order||user?.role!=="customer")return;const match=orders.find((item)=>item.customerId===user.id&&(item.id===initialOrderId||item.orderNumber===initialOrderId));if(match)setOrder(match);},[initialOrderId,orders,order,user]);
 if(user?.role!=="customer")return <LoginRequired/>;const mine=orders.filter(item=>item.customerId===user.id);
 if(!mine.length)return <div className="hc-empty"><h2>No orders yet</h2><p>Your purchases will appear here after an order is placed.</p><Link className="hc-primary" to="/shop">Browse products</Link></div>;
 const issues=["Where is my order?","My order has not arrived.","I want to cancel my order.","I want to modify my order.","I received a damaged product.","I received the wrong product.","Items are missing from my order.","I want to return my product.","I want to exchange my product.","My refund has not been received.","I have a payment-related issue.","I have a complaint against the seller.","Other issues"];
 return <div className="hc-order-support"><div className="hc-order-list">{mine.map(item=>{const product=item.items?.[0];const selected=order?.id===item.id;return <button type="button" key={item.id} className={`hc-order-card${selected?" is-selected":""}`} onClick={()=>{setOrder(item);setIssue("");}}>{product?.image?<img src={product.image} alt=""/>:<span className="hc-order-placeholder">GB</span>}<span><strong>{product?.name||"DailyMrt order"}</strong><small>Seller: {product?.seller||item.seller||"Marketplace seller"}</small><small>Order: {item.orderNumber||item.id}</small><small>{new Date(item.placedAt).toLocaleDateString("en-IN")}</small><small>Quantity: {product?.quantity||1}</small></span><b>{formatCurrency(Number(item.summary?.grandTotal||0))}</b></button>})}</div>{order?<div className="hc-order-issues"><span className="hc-label">SELECT AN ISSUE</span><h2>{order.orderNumber||order.id}</h2><div className="hc-issue-list">{issues.map(text=><button type="button" className={issue===text?"is-selected":""} key={text} onClick={()=>setIssue(text)}>{text}<span>›</span></button>)}</div>{issue&&<div className="hc-issue-assistance"><h3>{issue}</h3><p>{issue.includes("cancel")||issue.includes("modify")?"Review the order details before raising a request. Final approval depends on the fulfilment status.":issue.includes("damaged")||issue.includes("wrong")||issue.includes("missing")||issue.includes("return")||issue.includes("exchange")?"Keep the order number and clear item details ready. A product image can help describe the issue.":issue.includes("refund")||issue.includes("payment")?"Do not share card, UPI or account credentials. Keep only the order or transaction reference needed for support.":"You can review the FAQ or contact Customer Support about this order."}</p><button type="button" className="hc-primary" onClick={()=>openTicket({order,category:"Order Related Queries",subject:issue})}>Raise Support Ticket</button></div>}</div>:<div className="hc-order-placeholder-panel"><h2>Select an order</h2><p>Choose a purchase to see available support options.</p></div>}</div>;
}

function RecentIssues({user,openTicket,refreshKey}){const [status,setStatus]=useState("all");const [month,setMonth]=useState("all");const [category,setCategory]=useState("all");const [details,setDetails]=useState(null);const [tickets,setTickets]=useState(()=>supportTicketService.getTickets(user?.id));
 useEffect(()=>{setTickets(supportTicketService.getTickets(user?.id));},[user?.id,refreshKey]);
 if(user?.role!=="customer")return <LoginRequired/>;
 const mine=tickets.filter(ticket=>ticket.customerId===user.id);const filtered=mine.filter(ticket=>(status==="all"||ticket.status===status)&&(month==="all"||new Date(ticket.createdAt).toISOString().slice(0,7)===month)&&(category==="all"||ticket.category===category));
 const months=[...new Set(mine.map(ticket=>new Date(ticket.createdAt).toISOString().slice(0,7)))];
 return <div><div className="hc-ticket-toolbar"><label>Month<select value={month} onChange={e=>setMonth(e.target.value)}><option value="all">All months</option>{months.map(value=><option value={value} key={value}>{new Date(`${value}-01T00:00:00`).toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</option>)}</select></label><label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option>{["Open","In Progress","Awaiting Response","Resolved","Closed"].map(value=><option key={value}>{value}</option>)}</select></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{[...new Set(mine.map(ticket=>ticket.category))].map(value=><option key={value}>{value}</option>)}</select></label></div>{filtered.length?<div className="hc-ticket-list">{filtered.map(ticket=><article key={ticket.id} className="hc-ticket-card"><div><span className="hc-ticket-id">{ticket.id}</span><h3>{ticket.subject}</h3><p>{ticket.description}</p></div><dl><div><dt>Submitted</dt><dd>{new Date(ticket.createdAt).toLocaleDateString("en-IN")}</dd></div><div><dt>Updated</dt><dd>{new Date(ticket.updatedAt||ticket.createdAt).toLocaleDateString("en-IN")}</dd></div><div><dt>Status</dt><dd><span className={`hc-status hc-status-${ticket.status.toLowerCase().replaceAll(" ","-")}`}>{ticket.status}</span></dd></div></dl><button type="button" className="hc-secondary" onClick={()=>setDetails(details?.id===ticket.id?null:ticket)}>View Details</button>{details?.id===ticket.id&&<div className="hc-ticket-detail"><p><b>Category:</b> {ticket.category}</p><p><b>Order:</b> {ticket.orderId||"Not applicable"}</p><p><b>Product:</b> {ticket.productName||"Not applicable"}</p><p><b>Attachment:</b> {ticket.attachment||"No attachment"}</p><p><b>Support activity:</b> {ticket.response||"No response has been added to this request yet."}</p></div>}</article>)}</div>:<div className="hc-empty"><h2>No recent issues found</h2><p>There are no support requests to show yet.</p><button type="button" className="hc-primary" onClick={openTicket}>Raise Support Ticket</button></div>}</div>;
}

const CHAT_START_SUGGESTIONS = ["An order I placed", "Not about an order", "Track my order", "Cancel my order", "Returns and exchanges", "Refund status", "Account assistance", "Contact customer support"];

function Chat({open,closing,onClose,openTicket,user,orders=[]}){
 const navigate=useNavigate();
 const [messages,setMessages]=useState(()=>[{id:crypto.randomUUID(),role:"bot",text:"Welcome to DailyMrt Support. I can help you find answers and choose the right next step.",at:new Date().toISOString()}]);
 const [input,setInput]=useState("");
 const [suggestions,setSuggestions]=useState(CHAT_START_SUGGESTIONS);
 const [suggestionHistory,setSuggestionHistory]=useState([]);
 const [showLatest,setShowLatest]=useState(false);
 const conversationRef=useRef(null);
 const followLatest=useRef(true);
 const timers=useRef(new Set());

 useEffect(()=>()=>timers.current.forEach(window.clearTimeout),[]);
 function scrollToLatest(behavior="smooth"){
  const container=conversationRef.current;
  if(container)container.scrollTo({top:container.scrollHeight,behavior});
 }
 useLayoutEffect(()=>{
  if(open&&followLatest.current){scrollToLatest();setShowLatest(false);}
 },[messages,open]);
 useEffect(()=>{
  if(!open)return;
  followLatest.current=true;
  const timer=window.setTimeout(()=>{if(followLatest.current)scrollToLatest();},80);
  return()=>window.clearTimeout(timer);
 },[open]);
 useEffect(()=>{if(open&&!followLatest.current)setShowLatest(true);},[messages,open]);

 function message(role,text,extra={}){return{id:crypto.randomUUID(),role,text,at:new Date().toISOString(),...extra};}
 function handleConversationScroll(){
  const element=conversationRef.current;
  if(!element)return;
  const atBottom=element.scrollHeight-element.scrollTop-element.clientHeight<90;
  followLatest.current=atBottom;
  if(atBottom)setShowLatest(false);
 }
 function pushBotReply(text,extra={}){
  const typingId=crypto.randomUUID();
  setMessages(previous=>[...previous,message("bot","",{id:typingId,typing:true})]);
  const timer=window.setTimeout(()=>{
   timers.current.delete(timer);
   setMessages(previous=>previous.map(item=>item.id===typingId?message("bot",text,extra):item));
  },320);
  timers.current.add(timer);
 }
 function chooseOrder(order){
  const item=order.items?.[0];
  setMessages(previous=>[...previous,message("user",`Order ${order.orderNumber}`)]);
  followLatest.current=true;
  pushBotReply(`Order ${order.orderNumber} is marked ${order.status||"Confirmed"}. This is the latest order status currently shown in your account.`,{actions:[{label:"Track Order",to:`/track-order/${order.id}`},{label:"Cancel my order",section:"cancellation"}],product:item?.name||""});
  setSuggestionHistory(previous=>[...previous,suggestions]);
  setSuggestions(["Track this order", "Cancel this order", "Returns and exchanges", "Go Back"]);
 }
 function getReply(value){
  const mine=user?.role==="customer"?(orders||[]).filter(order=>order.customerId===user.id):[];
  if(/go back/i.test(value))return{text:"What would you like help with?",nextSuggestions:suggestionHistory[suggestionHistory.length-1]||CHAT_START_SUGGESTIONS,goBack:true};
  if(/an order i placed|track.*order|where is my order|order status|when.*arrive|has.*shipped|track this order/i.test(value)){
   if(user?.role!=="customer")return{text:"Sign in to view your personal orders and order updates.",actions:[{label:"Login / Signup",to:"/login/customer"}],nextSuggestions:["Go Back"]};
   if(!mine.length)return{text:"There are no orders to track yet. Start shopping to place your first order.",actions:[{label:"Start Shopping",to:"/shop"}],nextSuggestions:["Go Back"]};
   if(/an order i placed|track my order|where is my order|order status|when.*arrive|has.*shipped|track this order/i.test(value))return{text:mine.length===1?"Select your order to view its latest status.":"Select which order you need help with. These are your recent orders.",orders:mine,nextSuggestions:["Go Back"]};
  }
  if(/not about an order/i.test(value))return{text:"Choose a topic and I’ll point you to the relevant Help Center information.",nextSuggestions:["Account assistance","Refund status","Returns and exchanges","Contact customer support","Go Back"]};
  if(/cancel/i.test(value))return{text:"Cancellation availability depends on the order fulfilment status. Open the order support section and submit a ticket if you need help; no cancellation policy is assumed here.",actions:[{label:"Cancellation Help",section:"cancellation"},{label:"Raise Support Ticket",ticket:true}],nextSuggestions:["Go Back"]};
  if(/returns|exchange|damaged|wrong product|missing items/i.test(value))return{text:"Return and exchange options depend on the product and order. Select the order or contact Customer Support for help.",actions:[{label:"Returns and Exchanges FAQ",section:"returns"},{label:"Raise Support Ticket",ticket:true}],nextSuggestions:["Go Back"]};
  if(/refund|charged twice|payment/i.test(value))return{text:"Refund options depend on the order and payment method. Review the FAQs or contact Customer Support for guidance.",actions:[{label:"Payments and Refunds FAQ",section:"payments"},{label:"Raise Support Ticket",ticket:true}],nextSuggestions:["Go Back"]};
  if(/account assistance|forgot.*password|password reset|reset.*password/i.test(value))return{text:"Choose Forgot Password on the sign-in page. Contact Customer Support if you need help accessing your account.",actions:[{label:"Forgot Password",to:"/forgot-password"},{label:"My Account",to:"/account"}],nextSuggestions:["Go Back"]};
  if(/contact customer support/i.test(value))return{text:"Share your question with Customer Support and follow your request under My Support Tickets.",actions:[{label:"Contact Customer Support",ticket:true}],nextSuggestions:["Go Back"]};
  return{text:"I can help with orders, returns, payments, account access or support tickets. Choose a suggestion below to continue.",nextSuggestions:CHAT_START_SUGGESTIONS};
 }
 function send(text=input){
  const value=String(text||"").trim();if(!value)return;
  followLatest.current=true;
  setMessages(previous=>[...previous,message("user",value)]);
  setInput("");
  const reply=getReply(value);
  if(reply.goBack){setSuggestionHistory(previous=>previous.slice(0,-1));setSuggestions(reply.nextSuggestions);pushBotReply(reply.text);return;}
  if(reply.nextSuggestions){setSuggestionHistory(previous=>[...previous,suggestions]);setSuggestions(reply.nextSuggestions);}
  pushBotReply(reply.text,{actions:reply.actions||[],orders:reply.orders||[]});
 }
 function runAction(action){
  if(action.to){navigate(action.to);return;}
  if(action.ticket){openTicket();return;}
  if(action.section)window.dispatchEvent(new CustomEvent("gb:select-faq",{detail:{id:action.section}}));
 }
 function formatTime(value){return new Date(value).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});}

 return <aside className={`hc-chat${open?" is-open":""}${closing?" is-closing":""}`} aria-label="Customer support chat" aria-hidden={!open} inert={!open}>
  <header><div className="hc-chat-brand-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-5.5 4v-4H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><path d="M7.5 11.5h9"/></svg></div><div><b>DailyMrt Support</b><small>Automated help assistant</small></div><button type="button" aria-label="Minimise chat" onClick={onClose}>−</button></header>
  <div className="hc-chat-messages" ref={conversationRef} onScroll={handleConversationScroll} aria-live="polite">
   {messages.map(item=><div className={`hc-chat-row ${item.role}`} key={item.id}>
    {item.role==="bot"&&<span className="hc-chat-avatar" aria-hidden="true">G</span>}
    <div className="hc-chat-bubble">
     {item.typing?<span className="hc-chat-typing" role="status" aria-label="DailyMrt Support is typing"><i/><i/><i/></span>:<><p>{item.text}</p>{item.orders?.length>0&&<div className="hc-chat-order-cards">{item.orders.map(order=>{const product=order.items?.[0];return <button type="button" className="hc-chat-order-card" key={order.id} onClick={()=>chooseOrder(order)}>{product?.image?<img src={product.image} alt=""/>:<span className="hc-chat-order-placeholder">GB</span>}<span><b>{product?.name||"DailyMrt order"}</b><small>{order.orderNumber}</small><small>{order.status||"Confirmed"}</small></span><b>›</b></button>})}</div>}{item.actions?.length>0&&<div className="hc-chat-message-actions">{item.actions.map((action,index)=><button type="button" key={`${item.id}-${index}`} onClick={()=>runAction(action)}>{action.label}</button>)}</div>}</>}
     {!item.typing&&<small className="hc-chat-time">{formatTime(item.at)}{item.role==="user"&&<span aria-label="Sent"> · ✓</span>}</small>}
    </div>
   </div>)}
  </div>
  {showLatest&&<button type="button" className="hc-chat-latest" onClick={()=>{followLatest.current=true;scrollToLatest();setShowLatest(false);}}>Scroll to latest ↓</button>}
  <div className="hc-chat-suggestions" aria-label="Suggested support topics">{suggestions.map((suggestion,index)=><button type="button" key={`${suggestion}-${index}`} onClick={()=>send(suggestion)}>{suggestion}</button>)}</div>
  <form onSubmit={event=>{event.preventDefault();send(input);}}><input value={input} onChange={event=>setInput(event.target.value)} aria-label="Chat message" placeholder="Type a message"/><button type="submit" disabled={!input.trim()}>Send</button></form>
  <footer><button type="button" onClick={()=>openTicket()}>Raise Support Ticket</button><button type="button" onClick={()=>openTicket()}>Request Human Assistance</button></footer>
 </aside>;
}

export default function HelpCenterExperience({user,orders}){
 const location=useLocation(); const navigate=useNavigate(); const supportContext=location.state||{}; const initialOrderId=supportContext.orderId||""; const initialCategory=supportContext.category||"Other Issues"; const initialSubject=supportContext.subject||""; const initialProductId=supportContext.productId||""; const initialProductName=supportContext.productName||""; const contextOrder=user?.role==="customer"?orders.find(item=>item.customerId===user.id&&(item.id===initialOrderId||item.orderNumber===initialOrderId)):null;
 const [active,setActive]=useState("topics"); const [activeFaq,setActiveFaq]=useState("top"); const [openIds,setOpenIds]=useState({}); const [query,setQuery]=useState(""); const [searchOpen,setSearchOpen]=useState(false); const [ticketModal,setTicketModal]=useState(false); const [ticketOptions,setTicketOptions]=useState({}); const [chatOpen,setChatOpen]=useState(false); const [chatMinimized,setChatMinimized]=useState(true); const [chatClosing,setChatClosing]=useState(false); const [ticketRefresh,setTicketRefresh]=useState(0);
 const chatCloseTimer=useRef(null);
 useEffect(()=>()=>window.clearTimeout(chatCloseTimer.current),[]);
 useEffect(()=>{const view=location.hash.replace(/^#/,"");if(view.startsWith("faq-")){const id=view.slice(4);if(FAQ_SECTIONS.some(section=>section.id===id)){setActive("faq");setActiveFaq(id);const question=location.state?.faqQuestion;setOpenIds(question?{[`${id}:${question}`]:true}:{});return;}}if(["orders","non-order","recent","contact"].includes(view)){setActive(view);return;}const section=location.state?.section;setActive(["orders","recent","contact","non-order"].includes(section)?section:initialOrderId?"orders":"topics");},[location.hash,location.state,initialOrderId]);
 useEffect(()=>{function open(){setTicketModal(true)}window.addEventListener("gb:open-support",open);return()=>window.removeEventListener("gb:open-support",open)},[]);
 useEffect(()=>{function selectFaq(event){chooseFaq(event.detail?.id)}window.addEventListener("gb:select-faq",selectFaq);return()=>window.removeEventListener("gb:select-faq",selectFaq)},[]);
 const results=useMemo(()=>{const clean=query.trim().toLowerCase();if(!clean)return[];return FAQ_SECTIONS.flatMap(section=>section.questions.map(([question,answer])=>({section,question,answer}))).filter(item=>`${item.section.label} ${item.question} ${item.answer}`.toLowerCase().includes(clean)).slice(0,12)},[query]);
 function chooseFaq(id,question){
   setActive("faq");
   setActiveFaq(id);
   setSearchOpen(false);
   setOpenIds(question?{[`${id}:${question}`]:true}:{});
   setQuery("");
   navigate({pathname:location.pathname,hash:`#faq-${id}`,state:{...location.state,faqQuestion:question||""}});
 }
 function openView(view){setActive(view);let nextState=location.state;if(view==="topics"){const {section,...context}=location.state||{};nextState={...context,orderId:""};}navigate({pathname:location.pathname,hash:view==="topics"?"":`#${view}`,state:nextState});}
 function openTicket(options={}){setTicketOptions({...supportContext,...options});setTicketModal(true)}
 function closeChat(){window.clearTimeout(chatCloseTimer.current);setChatClosing(true);chatCloseTimer.current=window.setTimeout(()=>{setChatMinimized(true);setChatClosing(false);chatCloseTimer.current=null},180)}
 const topicCards=[{id:"orders",label:"Order Related Queries"},{id:"non-order",label:"Non-order Related Issues"},{id:"recent",label:"Recent Issues"},...FAQ_SECTIONS.map(section=>({id:section.id,label:section.label}))];
 function handleTopicSelect(id){if(FAQ_SECTIONS.some(section=>section.id===id))chooseFaq(id);else openView(id);}
 const selectedFaq=FAQ_SECTIONS.find(section=>section.id===activeFaq);
 const activeLabel=active==="faq"?selectedFaq?.label:active==="orders"?"Order Related Queries":active==="recent"?"Recent Issues":active==="non-order"?"Non-order Related Issues":"Contact Customer Support";
 return <main className="hc-page">
  <header className="hc-header hc-welcome-banner"><div className="hc-header-copy"><span>DailyMrt CUSTOMER SUPPORT</span><h1>We&apos;re here for you.</h1><p>Tell us what you need help with.</p></div><div className="hc-header-illustration" aria-hidden="true"><svg viewBox="0 0 180 140"><path d="M31 110h118"/><path d="M46 98V48a8 8 0 0 1 8-8h60a8 8 0 0 1 8 8v50"/><path d="M62 58h44M62 72h34"/><circle cx="127" cy="95" r="18"/><path d="m119 95 6 6 11-13"/><path d="M23 116h134"/></svg></div><form className="hc-search" onSubmit={event=>{event.preventDefault();if(results[0])chooseFaq(results[0].section.id,results[0].question)}}><input value={query} onChange={event=>{setQuery(event.target.value);setSearchOpen(true)}} onFocus={()=>setSearchOpen(true)} placeholder="Search questions, orders and more" aria-label="Search help topics and questions"/><button type="submit">Search</button>{searchOpen&&query.trim()&&<div className="hc-search-results">{results.length?results.map(item=><button type="button" key={`${item.section.id}-${item.question}`} onClick={()=>chooseFaq(item.section.id,item.question)}><span>{highlight(item.section.label,query)}</span><strong>{highlight(item.question,query)}</strong></button>):<div className="hc-search-empty">No matching help topics found.</div>}</div>}</form></header>
  <div className="hc-content-wrap"><div className="hc-quick-actions" aria-label="Quick assistance"><Link to="/orders" className="hc-quick-card"><span className="hc-quick-icon"><TopicIcon name="package"/></span><span><b>My Orders</b><small>View your purchases</small></span><span className="hc-card-arrow" aria-hidden="true">&rarr;</span></Link><Link to="/track-order" className="hc-quick-card"><span className="hc-quick-icon"><TopicIcon name="pin"/></span><span><b>Track Order</b><small>Check delivery progress</small></span><span className="hc-card-arrow" aria-hidden="true">&rarr;</span></Link><Link to="/account#refund-history" className="hc-quick-card"><span className="hc-quick-icon"><TopicIcon name="return"/></span><span><b>Refund Status</b><small>Review a refund request</small></span><span className="hc-card-arrow" aria-hidden="true">&rarr;</span></Link></div>
   {active==="topics"&&<section className="hc-topic-home"><div className="hc-section-heading"><span>HELP CENTRE</span><h2>Browse help topics</h2><p>Choose a topic to find answers and next steps.</p></div><div className="hc-topic-grid">{topicCards.map(card=>{const detail=TOPIC_DETAILS[card.id]||TOPIC_DETAILS.help;return <button type="button" className="hc-topic-card" key={card.id} onClick={()=>handleTopicSelect(card.id)}><span className="hc-topic-icon-wrap"><TopicIcon name={detail[1]}/></span><span className="hc-topic-card-copy"><b>{card.label}</b><small>{detail[0]}</small></span><span className="hc-card-arrow" aria-hidden="true">&rarr;</span></button>})}</div><section className="hc-assistance"><div className="hc-section-heading"><span>NEED MORE HELP?</span><h2>Customer support</h2><p>Choose the support option that works for you.</p></div><div className="hc-assistance-grid"><button type="button" onClick={()=>{window.clearTimeout(chatCloseTimer.current);chatCloseTimer.current=null;setChatClosing(false);setChatMinimized(false);setChatOpen(true);}}><span className="hc-assistance-icon"><TopicIcon name="chat"/></span><b>Chat with us</b><small>Get help from our support assistant</small><span className="hc-assistance-link">Start a chat</span></button><button type="button" onClick={()=>openView("recent")}><span className="hc-assistance-icon"><TopicIcon name="clock"/></span><b>My Support Tickets</b><small>Review your submitted support requests</small><span className="hc-assistance-link">View tickets</span></button><button type="button" onClick={()=>openView("contact")}><span className="hc-assistance-icon"><TopicIcon name="help"/></span><b>Contact Customer Support</b><small>Send a request about your question</small><span className="hc-assistance-link">Contact support</span></button></div></section></section>}
   {active!=="topics"&&<section className="hc-detail-view"><div className="hc-detail-top"><button type="button" className="hc-back-topics" onClick={()=>openView("topics")}>Back to all topics</button><div className="hc-breadcrumb"><Link to="/">Home</Link><span>›</span><button type="button" onClick={()=>openView("topics")}>Help Centre</button><span>›</span><b>{activeLabel}</b></div></div>
    {active==="faq"&&selectedFaq&&<><div className="hc-detail-heading"><span className="hc-topic-icon-wrap"><TopicIcon name={TOPIC_DETAILS[selectedFaq.id]?.[1]}/></span><div><span>HELP TOPIC</span><h1>{selectedFaq.label}</h1><p>{TOPIC_DETAILS[selectedFaq.id]?.[0]}</p></div></div><section className="hc-faq-section"><Accordion section={selectedFaq} openIds={openIds} setOpenIds={setOpenIds} search={query} setActiveId={openView}/></section></>}
    {active==="orders"&&<><div className="hc-detail-heading"><span className="hc-topic-icon-wrap"><TopicIcon name="package"/></span><div><span>GET SUPPORT</span><h1>Order Related Queries</h1><p>Choose an order to see the support options available.</p></div></div><OrderSupport user={user} orders={orders} openTicket={openTicket} initialOrderId={initialOrderId}/></>}
    {active==="recent"&&<><div className="hc-detail-heading"><span className="hc-topic-icon-wrap"><TopicIcon name="clock"/></span><div><span>GET SUPPORT</span><h1>My Support Tickets</h1><p>Review the status and details of your support requests.</p></div></div><RecentIssues user={user} openTicket={()=>openTicket()} refreshKey={ticketRefresh}/></>}
    {active==="non-order"&&<><div className="hc-detail-heading"><span className="hc-topic-icon-wrap"><TopicIcon name="help"/></span><div><span>GET SUPPORT</span><h1>Non-order Related Issues</h1><p>Select a topic to see helpful information.</p></div></div><div className="hc-topic-grid hc-topic-grid-compact">{FAQ_SECTIONS.filter(section=>section.id!=="top").map(section=>{const detail=TOPIC_DETAILS[section.id]||TOPIC_DETAILS.help;return <button type="button" className="hc-topic-card" key={section.id} onClick={()=>chooseFaq(section.id)}><span className="hc-topic-icon-wrap"><TopicIcon name={detail[1]}/></span><span className="hc-topic-card-copy"><b>{section.label}</b><small>{detail[0]}</small></span><span className="hc-card-arrow" aria-hidden="true">&rarr;</span></button>})}</div></>}
    {active==="contact"&&<><div className="hc-detail-heading"><span className="hc-topic-icon-wrap"><TopicIcon name="chat"/></span><div><span>GET SUPPORT</span><h1>Contact Customer Support</h1><p>Tell us how we can help and include the details relevant to your request.</p></div></div>{user?.role==="customer"?<TicketForm user={user} order={contextOrder} initialCategory={initialCategory} initialOrder={initialOrderId} initialSubject={initialSubject} productId={initialProductId} productName={initialProductName} onClose={()=>setTicketModal(false)} onSubmitted={()=>setTicketRefresh(value=>value+1)}/>:<LoginRequired/>}</>}
   </section>}
  </div>
 <Modal open={ticketModal} onClose={()=>setTicketModal(false)} title="Contact Customer Support">{user?.role==="customer"?<TicketForm user={user} order={ticketOptions.order||contextOrder} initialCategory={ticketOptions.category||initialCategory} initialOrder={ticketOptions.orderId||ticketOptions.order?.orderNumber||initialOrderId} initialSubject={ticketOptions.subject||initialSubject} productId={ticketOptions.productId||initialProductId} productName={ticketOptions.productName||initialProductName} onClose={()=>setTicketModal(false)} onSubmitted={()=>setTicketRefresh(value=>value+1)}/>:<LoginRequired/>}</Modal>
 {createPortal(<button type="button" className={`hc-chat-launcher${chatOpen&&!chatMinimized&&!chatClosing?" is-open":""}`} aria-label={chatOpen&&!chatMinimized&&!chatClosing?"Close support chat":"Open support chat"} onClick={()=>{if(chatOpen&&!chatMinimized&&!chatClosing)closeChat();else{window.clearTimeout(chatCloseTimer.current);chatCloseTimer.current=null;setChatClosing(false);setChatMinimized(false);setChatOpen(true);}}}><svg viewBox="0 0 24 24" aria-hidden="true">{chatOpen&&!chatMinimized&&!chatClosing?<><path d="M5 5l14 14M19 5L5 19"/></>:<><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-5.5 4v-4H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><path d="M7.5 11.5h9"/></>}</svg><span className="hc-chat-tooltip" role="tooltip">Need Help?</span></button>,document.body)}
 {chatOpen&&createPortal(<Chat open={!chatMinimized} closing={chatClosing} onClose={closeChat} openTicket={()=>openTicket()} user={user} orders={orders}/>,document.body)}
 </main>;
}
