import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { supportTicketService } from "../../../services/supportTicketService";
import "../../../styles/HelpCenterExperience.css";

const FAQ_SECTIONS = [
  { id:"top", label:"Top Queries", questions:[
    ["How can I track my order?","Open My Orders after signing in. Your order card shows the current status; detailed fulfilment depends on the order data available in this demo."],
    ["How can I cancel my order?","Select the order in Order Related Queries and choose I want to cancel my order. Cancellation availability and policy confirmation must come from the live marketplace service."],
    ["How can I return a product?","Choose the purchase and select I want to return my product. The return policy is not configured in this project, so no fixed return period or charge is shown."],
    ["How can I contact customer support?","Use Contact Customer Support or open the demo chat, then raise a ticket if you need assistance."],
    ["How can I discover local sellers?","Use Local Businesses or Browse Categories to find neighbourhood businesses and their product listings."]]},
  { id:"terms", label:"Terms and Conditions", questions:[
    ["Where can I review terms?","Confirmed company terms are not configured in this frontend demo. The existing project identifies this policy as awaiting confirmation."]]},
  { id:"shipping", label:"Shipping and Delivery", questions:[
    ["Where is my order?","Sign in and open the relevant order in Order Related Queries. The status shown is the status available for that order."],
    ["How can I track my delivery?","Use My Orders and select the relevant purchase for available tracking or fulfilment information."],
    ["What should I do if my order is delayed?","Keep your order number ready and raise a support ticket. This demo does not provide a confirmed delivery commitment."],
    ["Can I change my delivery address?","Address changes may only be available before fulfilment. Use your order and account details to verify whether a modification is possible."],
    ["What should I do if my order is marked delivered but not received?","Select the order, choose My order has not arrived, and raise a ticket with the order number and details."]]},
  { id:"tracking", label:"Order Tracking", questions:[
    ["How do I open order details?","Sign in, go to My Orders and open the purchase you need help with."],
    ["Why is tracking not available?","Live carrier tracking is not configured in this project. Only order status data available in the local order record can be shown."]]},
  { id:"cancellation", label:"Cancellation and Modification", questions:[
    ["How can I cancel my order?","Open the order and choose I want to cancel my order. A cancellation is not confirmed until the relevant service validates it."],
    ["Can I modify my order after placing it?","Choose I want to modify my order and provide the requested change. Modification policies are awaiting confirmation."],
    ["What happens after cancelling an order?","The project does not currently define a live cancellation workflow or refund timeline."]]},
  { id:"returns", label:"Returns and Exchanges", questions:[
    ["How can I request a return?","Select the order and choose I want to return my product, then describe the issue."],
    ["How can I exchange a product?","Choose I want to exchange my product and include the desired replacement details."],
    ["What should I do if I receive a damaged product?","Choose I received a damaged product and upload an image if available; do not include prescription or payment documents."],
    ["What should I do if I receive the wrong product?","Raise a ticket with the order number and a description or photo of the item received."],
    ["How can I track my return request?","Return requests submitted here are visible in Recent Issues with their demo status."]]},
  { id:"payments", label:"Payments and Refunds", questions:[
    ["What should I do if my payment fails?","Confirm that the order is not placed, then use a payment-related support request for the details."],
    ["What should I do if money is deducted but my order is not placed?","Keep a screenshot of the payment confirmation and raise a support ticket. Do not include banking passwords or full payment credentials."],
    ["How can I check my refund status?","Open Recent Issues for submitted ticket status. The project has no live refund-service integration or confirmed refund timeline."],
    ["What should I do if I am charged twice?","Do not share card or UPI credentials. Raise a payment issue with the order and transaction reference available to you."]]},
  { id:"offers", label:"Offers and Coupons", questions:[
    ["Where can I find available coupons?","Open Coupons from your account menu to view demo offers and coupon rules available in the cart."],
    ["Why was my coupon not applied?","Check the coupon's configured minimum subtotal or usage rule. Final eligibility is determined by the cart calculation service."]]},
  { id:"login", label:"Sign Up and Login", questions:[
    ["How can I create an account?","Choose Login / Signup and complete the customer registration flow."],
    ["How can I reset my password?","Use the existing forgot-password flow when available. The project should not send password recovery links until email delivery is configured."],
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
  { id:"healthcare", label:"Healthcare and Prescription", questions:[
    ["Why do some healthcare products require prescriptions?","Prescription review is a safety workflow shown by the project. It is a frontend demo and not a real pharmacist review."],
    ["How can I upload a prescription?","Use the existing healthcare prescription workflow. Support tickets must not be used to store sensitive prescription documents locally."],
    ["What should I do if my prescription upload fails?","Check file validity and use the prescription workflow again. Raise a support ticket only for technical help, without attaching the prescription."]]},
  { id:"privacy", label:"Privacy and Security", questions:[
    ["How can I protect my account?","Use a unique password and never share verification codes, passwords or payment credentials."],
    ["How can I report suspicious activity?","Raise a support ticket describing the activity without including passwords or payment secrets."],
    ["How can I manage my personal information?","Use My Profile and Saved Addresses. Demo tickets remain in this browser and should only contain necessary support information."]]},
  { id:"other", label:"Other Issues", questions:[
    ["My issue is not listed here", "Use Contact Customer Support or raise a demo ticket from the selected order or general support form."]]},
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

function highlight(text, query) {
  const clean=query.trim(); if(!clean) return text;
  const escaped=clean.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const parts=text.split(new RegExp(`(${escaped})`,`gi`));
  return parts.map((part,index)=>part.toLowerCase()===clean.toLowerCase()?<mark key={index}>{part}</mark>:part);
}

function Accordion({section,openIds,setOpenIds,search,setActiveId}) {
  const [feedback,setFeedback]=useState({});
  function toggle(question){setOpenIds(old=>({...old,[`${section.id}:${question}`]:!old[`${section.id}:${question}`]}));}
  return <div className="hc-accordion">{section.questions.map(([question,answer])=>{
    const key=`${section.id}:${question}`; const open=Boolean(openIds[key]);
    return <article id={`${section.id}-${question.replace(/[^a-z0-9]+/gi,"-").toLowerCase()}`} className={`hc-faq-item${open?" is-open":""}`} key={question}>
      <button type="button" className="hc-faq-question" aria-expanded={open} onClick={()=>toggle(question)}><span>{highlight(question,search)}</span><span className="hc-chevron" aria-hidden="true">⌄</span></button>
      {open&&<div className="hc-faq-answer"><p>{highlight(answer,search)}</p><div className="hc-feedback"><span>Was this information helpful?</span>{feedback[key]==="yes"?<b role="status">Thank you for your feedback.</b>:<>{!feedback[key]&&<><button type="button" onClick={()=>setFeedback(old=>({...old,[key]:"yes"}))}>Yes</button><button type="button" onClick={()=>setFeedback(old=>({...old,[key]:"no"}))}>No</button></>}{feedback[key]==="no"&&<div className="hc-feedback-options"><span>Try these support options:</span><button type="button" onClick={()=>setActiveId("recent")}>View Recent Issues</button><button type="button" onClick={()=>window.dispatchEvent(new CustomEvent("gb:open-support"))}>Contact Customer Support</button><button type="button" onClick={()=>window.dispatchEvent(new CustomEvent("gb:open-support"))}>Raise Support Ticket</button></div>}</>}</div></div>}</article>;
  })}</div>;
}

function TicketForm({user,order,onClose,onSubmitted,initialCategory="Other Issues",initialOrder="",initialSubject=""}) {
  const [attachment,setAttachment]=useState(null); const [error,setError]=useState(""); const [loading,setLoading]=useState(false); const [ticket,setTicket]=useState(null);
  function submit(event){event.preventDefault(); const data=new FormData(event.currentTarget); const mobile=String(data.get("mobile")||"").trim(); const name=String(data.get("name")||"").trim(); const email=String(data.get("email")||"").trim(); const description=String(data.get("description")||"").trim();
    if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^\+?[0-9() -]{7,18}$/.test(mobile)||description.length<10||description.length>2000){setError("Please enter valid name, email, mobile number and a description between 10 and 2000 characters.");return;} if(attachment&&(!attachment.type.startsWith("image/")||attachment.size>5*1024*1024)){setError("Attachments must be images smaller than 5 MB.");return;}
    setLoading(true); setTimeout(()=>{const created=supportTicketService.createTicket({customerId:user?.id||"guest",name,email,mobile,orderId:String(data.get("orderId")||initialOrder||""),category:String(data.get("category")||initialCategory),subject:String(data.get("subject")||initialSubject||""),description,productName:order?.items?.[0]?.name||"",attachment:attachment?.name||"",updatedAt:new Date().toISOString()});setTicket(created);setLoading(false);onSubmitted?.(created);},350);
  }
  if(ticket)return <div className="hc-modal-success" role="status"><span>✓</span><h3>Demo ticket created</h3><p><b>{ticket.id}</b></p><p>This ticket was stored locally in this browser. It was not sent to a live support team.</p><button type="button" className="hc-primary" onClick={onClose}>Done</button></div>;
  return <form className="hc-ticket-form" onSubmit={submit}><div className="hc-form-grid"><label>Full name<input name="name" defaultValue={user?.name||""} required maxLength={100} /></label><label>Email address<input name="email" type="email" defaultValue={user?.email||""} required maxLength={320} /></label><label>Mobile number<input name="mobile" type="tel" required placeholder="Mobile number" /></label><label>Order ID (optional)<input name="orderId" defaultValue={order?.orderNumber||initialOrder||""} /></label><label>Issue category<select name="category" defaultValue={initialCategory} required><option>Order Related Queries</option><option>Account Management</option><option>Payments and Refunds</option><option>Returns and Exchanges</option><option>Shipping and Delivery</option><option>Seller Related Issues</option><option>Healthcare and Prescription</option><option>Website Technical Issues</option><option>Privacy and Security</option><option>Other Issues</option></select></label><label>Subject<input name="subject" defaultValue={initialSubject} required minLength={5} maxLength={120} /></label></div><label>Description<textarea name="description" required minLength={10} maxLength={2000} rows={5} placeholder="Describe the issue and include relevant details. Do not include passwords or payment credentials." /></label><div className="hc-upload"><label>Supporting images or screenshots<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>setAttachment(event.target.files?.[0]||null)} /></label>{attachment&&<div className="hc-upload-preview"><span>{attachment.name}</span><button type="button" onClick={()=>setAttachment(null)}>Remove</button></div>}</div>{error&&<p className="hc-form-error" role="alert">{error}</p>}<button className="hc-primary" type="submit" disabled={loading}>{loading?"Submitting…":"Submit Request"}</button></form>;
}

function Modal({open,onClose,title,children}){if(!open)return null;return <div className="hc-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}><section className="hc-modal" role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button type="button" aria-label="Close" onClick={onClose}>×</button></header>{children}</section></div>}

function LoginRequired(){return <div className="hc-login-required"><span>Sign in required</span><h2>View personal support details</h2><p>Guest users can browse FAQs, but order history and support tickets require a signed-in customer account.</p><div><Link className="hc-primary" to="/login/customer" state={{returnTo:"/help-center",message:"Sign in to access order and support help"}}>Login / Signup</Link><Link className="hc-secondary" to="/shop">Continue browsing</Link></div></div>}

function OrderSupport({user,orders,openTicket,initialOrderId=""}){const [order,setOrder]=useState(null);const [issue,setIssue]=useState("");
 useEffect(()=>{if(!initialOrderId||order)return;const match=orders.find((item)=>item.id===initialOrderId||item.orderNumber===initialOrderId);if(match)setOrder(match);},[initialOrderId,orders,order]);
 if(user?.role!=="customer")return <LoginRequired/>;const mine=orders.filter(item=>item.customerId===user.id);
 if(!mine.length)return <div className="hc-empty"><h2>No orders yet</h2><p>Your purchases will appear here after an order is placed.</p><Link className="hc-primary" to="/shop">Browse products</Link></div>;
 const issues=["Where is my order?","My order has not arrived.","I want to cancel my order.","I want to modify my order.","I received a damaged product.","I received the wrong product.","Items are missing from my order.","I want to return my product.","I want to exchange my product.","My refund has not been received.","I have a payment-related issue.","I have a complaint against the seller.","Other issues"];
 return <div className="hc-order-support"><div className="hc-order-list">{mine.map(item=>{const product=item.items?.[0];const selected=order?.id===item.id;return <button type="button" key={item.id} className={`hc-order-card${selected?" is-selected":""}`} onClick={()=>{setOrder(item);setIssue("");}}>{product?.image?<img src={product.image} alt=""/>:<span className="hc-order-placeholder">GB</span>}<span><strong>{product?.name||"GenBazaar order"}</strong><small>Seller: {product?.seller||item.seller||"Marketplace seller"}</small><small>Order: {item.orderNumber||item.id}</small><small>{new Date(item.placedAt).toLocaleDateString("en-IN")}</small><small>Quantity: {product?.quantity||1}</small></span><b>₹{Number(item.summary?.grandTotal||0).toLocaleString("en-IN")}</b></button>})}</div>{order?<div className="hc-order-issues"><span className="hc-label">SELECT AN ISSUE</span><h2>{order.orderNumber||order.id}</h2><div className="hc-issue-list">{issues.map(text=><button type="button" className={issue===text?"is-selected":""} key={text} onClick={()=>setIssue(text)}>{text}<span>›</span></button>)}</div>{issue&&<div className="hc-issue-assistance"><h3>{issue}</h3><p>{issue.includes("cancel")||issue.includes("modify")?"Review the order details before raising a request. Final approval depends on the fulfilment status.":issue.includes("damaged")||issue.includes("wrong")||issue.includes("missing")||issue.includes("return")||issue.includes("exchange")?"Keep the order number and clear item details ready. A product image can help describe the issue.":issue.includes("refund")||issue.includes("payment")?"Do not share card, UPI or account credentials. Keep only the order or transaction reference needed for support.":"You can review the FAQ or raise a demo support ticket associated with this order."}</p><button type="button" className="hc-primary" onClick={()=>openTicket({order,category:"Order Related Queries",subject:issue})}>Raise Support Ticket</button></div>}</div>:<div className="hc-order-placeholder-panel"><h2>Select an order</h2><p>Choose a purchase to see available support options.</p></div>}</div>;
}

function RecentIssues({user,openTicket,refreshKey}){const [status,setStatus]=useState("all");const [month,setMonth]=useState("all");const [category,setCategory]=useState("all");const [details,setDetails]=useState(null);const [tickets,setTickets]=useState(()=>supportTicketService.getTickets(user?.id));
 useEffect(()=>{setTickets(supportTicketService.getTickets(user?.id));},[user?.id,refreshKey]);
 if(user?.role!=="customer")return <LoginRequired/>;
 const mine=tickets.filter(ticket=>ticket.customerId===user.id);const filtered=mine.filter(ticket=>(status==="all"||ticket.status===status)&&(month==="all"||new Date(ticket.createdAt).toISOString().slice(0,7)===month)&&(category==="all"||ticket.category===category));
 const months=[...new Set(mine.map(ticket=>new Date(ticket.createdAt).toISOString().slice(0,7)))];
 return <div><div className="hc-ticket-toolbar"><label>Month<select value={month} onChange={e=>setMonth(e.target.value)}><option value="all">All months</option>{months.map(value=><option value={value} key={value}>{new Date(`${value}-01T00:00:00`).toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</option>)}</select></label><label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option>{["Open","In Progress","Awaiting Response","Resolved","Closed"].map(value=><option key={value}>{value}</option>)}</select></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{[...new Set(mine.map(ticket=>ticket.category))].map(value=><option key={value}>{value}</option>)}</select></label></div>{filtered.length?<div className="hc-ticket-list">{filtered.map(ticket=><article key={ticket.id} className="hc-ticket-card"><div><span className="hc-ticket-id">{ticket.id} · Demo ticket</span><h3>{ticket.subject}</h3><p>{ticket.description}</p></div><dl><div><dt>Submitted</dt><dd>{new Date(ticket.createdAt).toLocaleDateString("en-IN")}</dd></div><div><dt>Updated</dt><dd>{new Date(ticket.updatedAt||ticket.createdAt).toLocaleDateString("en-IN")}</dd></div><div><dt>Status</dt><dd><span className={`hc-status hc-status-${ticket.status.toLowerCase().replaceAll(" ","-")}`}>{ticket.status}</span></dd></div></dl><button type="button" className="hc-secondary" onClick={()=>setDetails(details?.id===ticket.id?null:ticket)}>View Details</button>{details?.id===ticket.id&&<div className="hc-ticket-detail"><p><b>Category:</b> {ticket.category}</p><p><b>Order:</b> {ticket.orderId||"Not applicable"}</p><p><b>Product:</b> {ticket.productName||"Not applicable"}</p><p><b>Attachment:</b> {ticket.attachment||"No attachment"}</p><p><b>Support activity:</b> {ticket.response||"No response has been added yet. This is a local demo ticket."}</p></div>}</article>)}</div>:<div className="hc-empty"><h2>No recent issues found</h2><p>No matching support tickets exist for this account.</p><button type="button" className="hc-primary" onClick={openTicket}>Raise Support Ticket</button></div>}</div>;
}

const CHAT_START_SUGGESTIONS = ["An order I placed", "Not about an order", "Track my order", "Cancel my order", "Returns and exchanges", "Refund status", "Account assistance", "Contact customer support"];

function Chat({open,closing,onClose,openTicket,user,orders=[]}){
 const navigate=useNavigate();
 const [messages,setMessages]=useState(()=>[{id:crypto.randomUUID(),role:"bot",text:"Welcome to GenBazaar Support. This is a predefined demo assistant, not a live agent.",at:new Date().toISOString()}]);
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
  pushBotReply(`Order ${order.orderNumber} is marked ${order.status||"Confirmed"}. This is the latest status saved in the GenBazaar demo; no live carrier or GPS updates are connected.`,{actions:[{label:"Track Order",to:`/track-order/${order.id}`},{label:"Cancel my order",section:"cancellation"}],product:item?.name||""});
  setSuggestionHistory(previous=>[...previous,suggestions]);
  setSuggestions(["Track this order", "Cancel this order", "Returns and exchanges", "Go Back"]);
 }
 function getReply(value){
  const mine=user?.role==="customer"?(orders||[]).filter(order=>order.customerId===user.id):[];
  if(/go back/i.test(value))return{text:"What would you like help with?",nextSuggestions:suggestionHistory[suggestionHistory.length-1]||CHAT_START_SUGGESTIONS,goBack:true};
  if(/an order i placed|track.*order|where is my order|order status|when.*arrive|has.*shipped|track this order/i.test(value)){
   if(user?.role!=="customer")return{text:"Sign in to view your personal orders and demo tracking information.",actions:[{label:"Login / Signup",to:"/login/customer"}],nextSuggestions:["Go Back"]};
   if(!mine.length)return{text:"There are no orders saved for this customer yet. Start shopping to create an order in this demo.",actions:[{label:"Start Shopping",to:"/shop"}],nextSuggestions:["Go Back"]};
   if(/an order i placed|track my order|where is my order|order status|when.*arrive|has.*shipped|track this order/i.test(value))return{text:mine.length===1?"Select your order to view its saved demo status.":"Select which order you need help with. These are your existing orders in this browser.",orders:mine,nextSuggestions:["Go Back"]};
  }
  if(/not about an order/i.test(value))return{text:"Choose a topic and I’ll point you to the relevant Help Center information.",nextSuggestions:["Account assistance","Refund status","Returns and exchanges","Contact customer support","Go Back"]};
  if(/cancel/i.test(value))return{text:"Cancellation availability depends on the order fulfilment status. Open the order support section and submit a ticket if you need help; no cancellation policy is assumed here.",actions:[{label:"Cancellation Help",section:"cancellation"},{label:"Raise Support Ticket",ticket:true}],nextSuggestions:["Go Back"]};
  if(/returns|exchange|damaged|wrong product|missing items/i.test(value))return{text:"Return and exchange eligibility is not configured in this demo. For an order-specific issue, select the order and raise a support ticket.",actions:[{label:"Returns and Exchanges FAQ",section:"returns"},{label:"Raise Support Ticket",ticket:true}],nextSuggestions:["Go Back"]};
  if(/refund|charged twice|payment/i.test(value))return{text:"No live payment or refund service is connected, and refund timelines are not configured. Review the FAQ or raise a demo ticket.",actions:[{label:"Payments and Refunds FAQ",section:"payments"},{label:"Raise Support Ticket",ticket:true}],nextSuggestions:["Go Back"]};
  if(/account assistance|forgot.*password|password reset|reset.*password/i.test(value))return{text:"Use the existing account and Forgot Password pages. Password recovery requires configured email delivery.",actions:[{label:"Forgot Password",to:"/forgot-password"},{label:"My Account",to:"/account"}],nextSuggestions:["Go Back"]};
  if(/contact customer support/i.test(value))return{text:"You can submit a demo support ticket. It will be stored in this browser and will not reach a live support team.",actions:[{label:"Contact Customer Support",ticket:true}],nextSuggestions:["Go Back"]};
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

 return <aside className={`hc-chat${open?" is-open":""}${closing?" is-closing":""}`} aria-label="Customer support demo chat" aria-hidden={!open} inert={!open}>
  <header><div className="hc-chat-brand-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-5.5 4v-4H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><path d="M7.5 11.5h9"/></svg></div><div><b>GenBazaar Support</b><small>Demo assistant · not live support</small></div><button type="button" aria-label="Minimise chat" onClick={onClose}>−</button></header>
  <div className="hc-chat-messages" ref={conversationRef} onScroll={handleConversationScroll} aria-live="polite">
   {messages.map(item=><div className={`hc-chat-row ${item.role}`} key={item.id}>
    {item.role==="bot"&&<span className="hc-chat-avatar" aria-hidden="true">G</span>}
    <div className="hc-chat-bubble">
     {item.typing?<span className="hc-chat-typing" role="status" aria-label="GenBazaar Support is typing"><i/><i/><i/></span>:<><p>{item.text}</p>{item.orders?.length>0&&<div className="hc-chat-order-cards">{item.orders.map(order=>{const product=order.items?.[0];return <button type="button" className="hc-chat-order-card" key={order.id} onClick={()=>chooseOrder(order)}>{product?.image?<img src={product.image} alt=""/>:<span className="hc-chat-order-placeholder">GB</span>}<span><b>{product?.name||"GenBazaar order"}</b><small>{order.orderNumber}</small><small>{order.status||"Confirmed"}</small></span><b>›</b></button>})}</div>}{item.actions?.length>0&&<div className="hc-chat-message-actions">{item.actions.map((action,index)=><button type="button" key={`${item.id}-${index}`} onClick={()=>runAction(action)}>{action.label}</button>)}</div>}</>}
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
 const location=useLocation(); const initialOrderId=location.state?.orderId||"";
 const [active,setActive]=useState("faq"); const [activeFaq,setActiveFaq]=useState("top"); const [openIds,setOpenIds]=useState({"top:How can I track my order?":true}); const [query,setQuery]=useState(""); const [searchOpen,setSearchOpen]=useState(false); const [ticketModal,setTicketModal]=useState(false); const [ticketOptions,setTicketOptions]=useState({}); const [chatOpen,setChatOpen]=useState(false); const [chatMinimized,setChatMinimized]=useState(true); const [chatClosing,setChatClosing]=useState(false); const [ticketRefresh,setTicketRefresh]=useState(0); const sectionRefs=useRef({}); const sidebarRefs=useRef({}); const sidebarNavRef=useRef(null); const activeIndicatorRef=useRef(null); const movingStarRef=useRef(null); const programmaticScroll=useRef(false); const scrollFrame=useRef(0);
 const chatCloseTimer=useRef(null);
 useEffect(()=>()=>window.clearTimeout(chatCloseTimer.current),[]);
 useEffect(()=>{if(initialOrderId)setActive("orders");},[initialOrderId]);
 useEffect(()=>{function open(){setTicketModal(true)}window.addEventListener("gb:open-support",open);return()=>window.removeEventListener("gb:open-support",open)},[]);
 useEffect(()=>{function selectFaq(event){chooseFaq(event.detail?.id)}window.addEventListener("gb:select-faq",selectFaq);return()=>window.removeEventListener("gb:select-faq",selectFaq)},[]);
 useEffect(()=>{
   if(active!=="faq") return undefined;
   const updateActiveSection=()=>{
     if(programmaticScroll.current) return;
     if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-12){setActiveFaq(FAQ_SECTIONS[FAQ_SECTIONS.length-1].id);return;}
     const marker=window.scrollY+Math.max(110,window.innerHeight*.18);
     let current=FAQ_SECTIONS[0].id;
     for(const section of FAQ_SECTIONS){
       const element=sectionRefs.current[section.id];
       if(element && element.offsetTop<=marker) current=section.id;
     }
     setActiveFaq(current);
   };
   const handleScroll=()=>{
     window.cancelAnimationFrame(scrollFrame.current);
     scrollFrame.current=window.requestAnimationFrame(updateActiveSection);
   };
   updateActiveSection();
   window.addEventListener("scroll",handleScroll,{passive:true});
   window.addEventListener("resize",handleScroll);
   return()=>{
     window.cancelAnimationFrame(scrollFrame.current);
     window.removeEventListener("scroll",handleScroll);
     window.removeEventListener("resize",handleScroll);
   };
 },[active]);
 useEffect(()=>{
   const button=sidebarRefs.current[activeFaq];
   const indicator=activeIndicatorRef.current;
   const movingStar=movingStarRef.current;
   const nav=sidebarNavRef.current;
   if(!button||!indicator||!movingStar||!nav||active!=="faq") return;
   const positionMovingStar=()=>{
     const targetStar=button.querySelector(".hc-star");
     if(!targetStar) return;
     const navRect=nav.getBoundingClientRect();
     const targetRect=targetStar.getBoundingClientRect();
     const left=targetRect.left-navRect.left;
     const top=targetRect.top-navRect.top+nav.scrollTop;
     movingStar.style.transform=`translate(${left}px, ${top}px)`;
   };
   const frame=window.requestAnimationFrame(positionMovingStar);
   const reposition=()=>positionMovingStar();
   nav.addEventListener("scroll",reposition,{passive:true});
   window.addEventListener("resize",reposition);
   const buttonRect=button.getBoundingClientRect();
   const navRect=nav.getBoundingClientRect();
   const visibleTop=navRect.top;
   const visibleBottom=navRect.bottom;
   if(buttonRect.bottom>visibleBottom) nav.scrollTo({top:nav.scrollTop+buttonRect.bottom-visibleBottom+12,behavior:"smooth"});
   else if(buttonRect.top<visibleTop) nav.scrollTo({top:Math.max(0,nav.scrollTop+buttonRect.top-visibleTop-12),behavior:"smooth"});
   return()=>{window.cancelAnimationFrame(frame);nav.removeEventListener("scroll",reposition);window.removeEventListener("resize",reposition)};
 },[activeFaq,active]);
 const results=useMemo(()=>{const clean=query.trim().toLowerCase();if(!clean)return[];return FAQ_SECTIONS.flatMap(section=>section.questions.map(([question,answer])=>({section,question,answer}))).filter(item=>`${item.section.label} ${item.question} ${item.answer}`.toLowerCase().includes(clean)).slice(0,12)},[query]);
 function chooseFaq(id,question){
   setActive("faq");
   programmaticScroll.current=true;
   setActiveFaq(id);
   setSearchOpen(false);
   if(question)setOpenIds(old=>({...old,[`${id}:${question}`]:true}));
   window.requestAnimationFrame(()=>{
     const target=sectionRefs.current[id];
     if(target){
       const top=target.getBoundingClientRect().top+window.scrollY-90;
       window.scrollTo({top:Math.max(0,top),behavior:"smooth"});
     }
     window.setTimeout(()=>{programmaticScroll.current=false;},650);
   });
 }
 function openTicket(options={}){setTicketOptions(options);setTicketModal(true)}
 function closeChat(){window.clearTimeout(chatCloseTimer.current);setChatClosing(true);chatCloseTimer.current=window.setTimeout(()=>{setChatMinimized(true);setChatClosing(false);chatCloseTimer.current=null},180)}
 return <main className="hc-page"><header className="hc-header"><div className="hc-header-inner"><div className="hc-header-copy"><span>GENBAZAAR CUSTOMER SUPPORT</span><h1>Help Center</h1><p>How can we help you?</p><small>Find answers, manage your orders and get customer support.</small></div><form className="hc-search" onSubmit={event=>{event.preventEvent?.();event.preventDefault();if(results[0])chooseFaq(results[0].section.id,results[0].question)}}><input value={query} onChange={event=>{setQuery(event.target.value);setSearchOpen(true)}} onFocus={()=>setSearchOpen(true)} placeholder="Search support topics and questions" aria-label="Search support topics and questions"/><button type="submit">Search</button>{searchOpen&&query.trim()&&<div className="hc-search-results">{results.length?results.map((item,index)=><button type="button" key={`${item.section.id}-${item.question}`} onClick={()=>chooseFaq(item.section.id,item.question)}><span>{highlight(item.section.label,query)}</span><strong>{highlight(item.question,query)}</strong></button>):<div className="hc-search-empty">No matching support topics found.</div>}</div>}</form></div></header>
 <div className="hc-layout"><aside className="hc-sidebar"><div className="hc-mobile-select"><label>Support category<select value={active} onChange={e=>setActive(e.target.value)}><option value="orders">Order Related Queries</option><option value="non-order">Non-order Related Issues</option><option value="recent">Recent Issues</option><option value="faq">Frequently Asked Questions</option><option value="contact">Contact Customer Support</option></select></label></div><nav ref={sidebarNavRef} aria-label="Support sections"><span className="hc-moving-indicator" ref={activeIndicatorRef} aria-hidden="true"/><span className="hc-moving-star" ref={movingStarRef} aria-hidden="true"><MovingStar/></span><span className="hc-sidebar-label">SELECT QUERY TYPE</span><button type="button" className={active=== "orders"?"is-active":""} onClick={()=>setActive("orders")}>Order Related Queries</button><button type="button" className={active=== "non-order"?"is-active":""} onClick={()=>setActive("non-order")}>Non-order Related Issues</button><button type="button" className={active=== "recent"?"is-active":""} onClick={()=>setActive("recent")}>Recent Issues</button><span className="hc-sidebar-label hc-faq-label">FREQUENTLY ASKED QUESTIONS</span>{FAQ_SECTIONS.map(section=>{const activeFaqItem=active==="faq"&&activeFaq===section.id;return <button ref={element=>{sidebarRefs.current[section.id]=element}} type="button" className={activeFaqItem?"is-faq-active":""} onClick={()=>chooseFaq(section.id)} key={section.id}><StarIcon hidden={activeFaqItem}/><span>{section.label}</span></button>})}<button type="button" className={active==="contact"?"is-active":""} onClick={()=>setActive("contact")}>Contact Customer Support</button></nav></aside>
 <section className="hc-main"><div className="hc-breadcrumb"><Link to="/">Home</Link><span>›</span><span>Help Center</span>{active!=="faq"&&<><span>›</span><b>{active=== "orders"?"Order Related Queries":active=== "recent"?"Recent Issues":active=== "non-order"?"Non-order Related Issues":"Contact Customer Support"}</b></>}</div>{active=== "orders"&&<><h1>Order Related Queries</h1><OrderSupport user={user} orders={orders} openTicket={openTicket} initialOrderId={initialOrderId}/></>}{active=== "recent"&&<><h1>Recent Issues</h1><RecentIssues user={user} openTicket={()=>openTicket()} refreshKey={ticketRefresh}/></>}{active=== "non-order"&&<><h1>Non-order Related Issues</h1><div className="hc-topic-grid">{["Account management","Login and registration issues","Password reset","Address management","Payment failures","Refund-related queries","Offers and coupons","Product availability","Seller-related complaints","Local business enquiries","Healthcare-related queries","Prescription upload issues","Website technical problems","Privacy and security","Other general enquiries"].map(topic=><button type="button" key={topic} onClick={()=>chooseFaq(topic.includes("Healthcare")||topic.includes("Prescription")?"healthcare":"privacy")}><b>{topic}</b><span>View relevant answers ›</span></button>)}</div></>}{active=== "contact"&&<><h1>Contact Customer Support</h1><TicketForm user={user} onClose={()=>setTicketModal(false)} onSubmitted={()=>setTicketRefresh(value=>value+1)}/></>}{active=== "faq"&&<><h1>Frequently Asked Questions</h1>{FAQ_SECTIONS.map(section=><section ref={element=>{sectionRefs.current[section.id]=element}} data-section={section.id} className="hc-faq-section" id={`faq-${section.id}`} key={section.id}><h2>{section.label}</h2><Accordion section={section} openIds={openIds} setOpenIds={setOpenIds} search={query} setActiveId={setActive}/></section>)}</>}</section></div>
 <Modal open={ticketModal} onClose={()=>setTicketModal(false)} title="Contact Customer Support"><TicketForm user={user} order={ticketOptions.order} initialCategory={ticketOptions.category||"Other Issues"} initialSubject={ticketOptions.subject||""} onClose={()=>setTicketModal(false)} onSubmitted={()=>setTicketRefresh(value=>value+1)}/></Modal>
 {createPortal(<button type="button" className={`hc-chat-launcher${chatOpen&&!chatMinimized&&!chatClosing?" is-open":""}`} aria-label={chatOpen&&!chatMinimized&&!chatClosing?"Close support demo chat":"Open support demo chat"} onClick={()=>{if(chatOpen&&!chatMinimized&&!chatClosing)closeChat();else{window.clearTimeout(chatCloseTimer.current);chatCloseTimer.current=null;setChatClosing(false);setChatMinimized(false);setChatOpen(true);}}}><svg viewBox="0 0 24 24" aria-hidden="true">{chatOpen&&!chatMinimized&&!chatClosing?<><path d="M5 5l14 14M19 5L5 19"/></>:<><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-5.5 4v-4H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><path d="M7.5 11.5h9"/></>}</svg><span className="hc-chat-tooltip" role="tooltip">Need Help?</span></button>,document.body)}
 {chatOpen&&createPortal(<Chat open={!chatMinimized} closing={chatClosing} onClose={closeChat} openTicket={()=>openTicket()} user={user} orders={orders}/>,document.body)}
 </main>;
}
