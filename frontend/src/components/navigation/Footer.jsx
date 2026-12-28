import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Logo from "../Logo";
import { SUPPORT_ROUTE, createSupportState } from "../../config/supportNavigation";
import "./Footer.css";

const socialLinks = [];
const supportChannels = [];
const supportHours = null;
const demoPaymentMethods = ["UPI", "Visa", "Mastercard", "RuPay", "Net Banking", "Cash on Delivery"];

const categoryLinks = [
  { label: "Mobiles & Electronics", to: "/categories" },
  { label: "Men's Fashion", to: `/shop?category=${encodeURIComponent("Fashion - Men")}` },
  { label: "Women's Fashion", to: `/shop?category=${encodeURIComponent("Fashion - Women")}` },
  { label: "Home & Furniture", to: `/shop?category=${encodeURIComponent("Home & Furniture")}` },
  { label: "Grocery & Essentials", to: `/shop?category=${encodeURIComponent("Grocery & Essentials")}` },
  { label: "Beauty & Personal Care", to: `/shop?category=${encodeURIComponent("Beauty & Personal Care")}` },
  { label: "Local & Handmade Products", to: `/shop?category=${encodeURIComponent("Local & Handmade Products")}` },
  { label: "View All Categories", to: "/categories" },
];

const linkGroups = [
  {
    title: "Get to Know Us",
    links: [
      { label: "Local Businesses", to: "/businesses" },
      { label: "Browse Categories", to: "/categories" },
    ],
  },
  {
    title: "Customer Support",
    links: [
      { label: "My Account", to: "/account" },
      { label: "Your Orders", to: "/orders" },
      { label: "Track Order", to: "/track-order" },
      { label: "Help Center", to: SUPPORT_ROUTE, state: createSupportState({ section: "faq" }) },
    ],
  },
  {
    title: "Grow Your Business",
    links: [
      { label: "Become a Seller", to: "/register/seller" },
      { label: "Seller Dashboard (Preview)", to: "/seller" },
      { label: "Seller Sign In", to: "/login/seller" },
    ],
  },
  { title: "Shop by Category", links: categoryLinks },
];

const services = [
  {
    icon: "truck",
    title: "Free shipping",
    description: "Demo benefit · shipping terms are not configured.",
  },
  {
    icon: "return",
    title: "7-day returns",
    description: "Demo policy · return terms need confirmation.",
  },
  {
    icon: "payment",
    title: "Cash on delivery",
    description: "Available only where configured during checkout.",
  },
  {
    icon: "verified",
    title: "Verified sellers",
    description: "Demo concept · seller reviews are not configured.",
  },
];

function FooterIcon({ name, size = 22 }) {
  const paths = {
    truck: <><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="18" r="1.8" /><circle cx="17.5" cy="18" r="1.8" /><path d="M16 10v4h5M5 10h5" /></>,
    return: <><path d="M4 10V5l4 4" /><path d="M4.5 9A8 8 0 1 1 4 15" /><path d="M10 12h7v7h-7zM10 14l3.5 2 3.5-2" /></>,
    payment: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /><text x="15.7" y="17" fontSize="7" fontWeight="700" fill="currentColor" stroke="none">₹</text></>,
    verified: <><path d="M12 3 19 6v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6z" /><path d="m9 12 2 2 4-4" /></>,
    up: <><path d="M12 19V5M6 11l6-6 6 6" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
    email: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    phone: <path d="M7 3h3l2 5-2 2a15 15 0 0 0 4 4l2-2 5 2v3c0 1.1-.9 2-2 2A16 16 0 0 1 5 5c0-1.1.9-2 2-2Z" />,
    whatsapp: <><path d="M20 11.5a8 8 0 0 1-11.7 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z" /><path d="M9 8c.3 2.4 2.1 4.2 4.5 4.8" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function IndiaFlag() {
  return (
    <svg className="footer-india-flag" viewBox="0 0 24 16" role="img" aria-label="India">
      <rect width="24" height="5.34" fill="#FF9933" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.66" width="24" height="5.34" fill="#138808" />
      <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth=".55" />
      <circle cx="12" cy="8" r=".35" fill="#000080" />
    </svg>
  );
}

export function ServiceBenefits() {
  return (
    <section className="footer-service-benefits" aria-labelledby="footer-service-title">
      <div className="footer-service-inner">
        <div className="footer-service-heading">
          <span className="footer-eyebrow">Marketplace promises</span>
          <h2 id="footer-service-title">Shopping, made closer to home</h2>
          <p>Illustrative service concepts only; these policies are not live yet.</p>
        </div>
        <div className="footer-service-grid">
          {services.map((service) => (
            <article className="footer-service-item" key={service.title}>
              <span className={`footer-service-icon footer-service-icon-${service.icon}`}><FooterIcon name={service.icon} size={29} /></span>
              <span className="footer-service-copy"><strong>{service.title}</strong><small>{service.description}</small></span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BackToTop() {
  function scrollToTop() {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    window.scrollTo({ top: 0, behavior });
  }

  return (
    <button type="button" className="footer-back-to-top" onClick={scrollToTop}>
      <FooterIcon name="up" size={18} />
      <span>Back to top</span>
    </button>
  );
}

export function PaymentMethods() {
  return (
    <section className="footer-payments" aria-labelledby="footer-payment-heading">
      <div>
        <h2 id="footer-payment-heading">Payment options</h2>
        <p>Payment methods shown here are informational; checkout displays only configured options.</p>
      </div>
      <ul>{demoPaymentMethods.map((method) => <li key={method}>{method}</li>)}</ul>
    </section>
  );
}

function FooterLinkGroup({ title, links }) {
  return (
    <details className="footer-link-group" open>
      <summary>{title}<span className="footer-accordion-icon" aria-hidden="true" /></summary>
      <nav aria-label={title}>
        {links.map((link) => <Link key={link.label} to={link.to} state={link.state}>{link.label}</Link>)}
      </nav>
    </details>
  );
}

function SupportInformation() {
  return (
    <section className="footer-support" id="customer-support" aria-labelledby="footer-support-heading">
      <div>
        <span className="footer-eyebrow">Here to help</span>
        <h2 id="footer-support-heading">Customer support</h2>
      </div>
      {supportChannels.length > 0 || supportHours ? (
        <div className="footer-support-details">
          {supportChannels.map(({ type, value, href }) => (
            <a key={type} href={href}><FooterIcon name={type} size={18} /><span>{value}</span></a>
          ))}
          {supportHours && <p>{supportHours}</p>}
        </div>
      ) : (
        <div className="footer-support-details">
          <p className="footer-unavailable">Support contacts and working hours are not configured.</p>
          <Link to={SUPPORT_ROUTE} state={createSupportState({ section: "faq" })}>Open customer support</Link>
        </div>
      )}
    </section>
  );
}

function FooterLocale() {
  return (
    <div className="footer-locale">
      <Logo className="footer-locale-logo" />
      <span className="footer-locale-item"><FooterIcon name="globe" size={18} /><span>English</span><small>only language configured</small></span>
      <span className="footer-locale-item"><IndiaFlag /><span>India</span></span>
    </div>
  );
}

export default function Footer() {
  const footerRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = footerRef.current;
    if (!element || !("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.02 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={footerRef} className={`genbazaar-footer ${visible ? "is-visible" : ""}`}>
      <ServiceBenefits />
      <footer className="footer" id="contact">
        <BackToTop />
        <div className="footer-main">
          <section className="footer-brand" aria-label="About DailyMrt">
            <Logo className="footer-brand-logo" />
            <p className="footer-tagline">Shop Local. Shop Trusted.</p>
            <p>DailyMrt connects local businesses across Hyderabad and Greater Hyderabad with nearby customers. Discover quality products and support independent neighbourhood stores.</p>
            {socialLinks.length > 0 && (
              <nav className="footer-socials" aria-label="DailyMrt social media">
                {socialLinks.map(({ label, href, icon }) => <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}><FooterIcon name={icon} /></a>)}
              </nav>
            )}
          </section>
          {linkGroups.map((group) => <FooterLinkGroup {...group} key={group.title} />)}
        </div>
        <SupportInformation />
        <PaymentMethods />
        <FooterLocale />
        <div className="footer-legal-bar">
          <p>Privacy, terms, shipping, returns, seller and cookie policies are not configured in this demo.</p>
          <p>© {new Date().getFullYear()} Wyse Bazaar. All rights reserved.</p>
          <strong>Made for India. Built for Local Businesses.</strong>
        </div>
      </footer>
    </div>
  );
}
