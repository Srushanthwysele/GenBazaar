import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";

const ACCOUNT_NAV_GROUPS = [
  { label: "My Orders", items: [["orders", "All Orders", "package"], ["track-order", "Track Order", "navigation"], ["returns", "Returns & Refunds", "refund"]] },
  { label: "Account Settings", items: [["profile", "Profile Information", "user"], ["addresses", "Manage Addresses", "pin"], ["security", "Security Settings", "shield"], ["shopping-preferences", "Shopping Preferences", "sliders"], ["preferences", "Notification Preferences", "bell"]] },
  { label: "Payments", items: [["payments-upi", "Saved UPI", "wallet"], ["payments-cards", "Saved Cards", "wallet"], ["refund-history", "Refund History", "refund"]] },
  { label: "My Stuff", items: [["rewards-hub", "Rewards Hub", "gift"], ["rewards", "My Rewards & Coins", "gift"], ["reward-history", "Reward History", "clock"], ["vouchers", "My Vouchers & Coupons", "coupon"], ["gift-cards", "Gift Cards", "gift"], ["referrals", "Refer & Earn", "gift"], ["savings", "My Savings", "spark"], ["shop-again", "Shop Again", "refresh"], ["reviews", "My Reviews & Ratings", "review"], ["notifications", "All Notifications", "bell"], ["wishlist", "My Wishlist", "heart"], ["recently-viewed", "Recently Viewed", "clock"], ["local-stores", "My Favourite Stores", "store"], ["impact", "My Local Impact", "store"], ["journey", "Shopping Journey", "timeline"]] },
  { label: "Help & Support", items: [["help-center", "Help Centre", "headset"], ["support", "Customer Support", "message"], ["tickets", "My Support Tickets", "message"], ["faqs", "FAQs", "document"]] },
];

function getAccountTarget(id) {
  if (id === "overview") return "/account";
  if (id === "rewards-hub") return "/rewards";
  if (id === "vouchers" || id === "coupons") return "/vouchers";
  if (id === "gift-cards") return "/gift-cards";
  if (id === "referrals") return "/refer-and-earn";
  if (id === "reward-history") return "/reward-history";
  if (id === "track-order") return "/track-order";
  if (id === "help-center" || id === "faqs") return { pathname: "/help-center", state: { section: "faq" } };
  if (id === "tickets") return { pathname: "/help-center", state: { section: "recent" } };
  return `/account#${id}`;
}

function getActiveId(pathname, hash) {
  if (pathname === "/vouchers") return "vouchers";
  if (pathname === "/rewards") return "rewards-hub";
  if (pathname === "/gift-cards") return "gift-cards";
  if (pathname === "/refer-and-earn") return "referrals";
  if (pathname === "/reward-history") return "reward-history";
  if (pathname === "/track-order") return "track-order";
  if (pathname === "/help-center") return hash.slice(1) || "";
  if (pathname === "/account") return hash.slice(1) || "overview";
  return "";
}

function AccountSidebar({ user, name, email, profilePhoto, onSignOut, IconComponent }) {
  const { pathname, hash } = useLocation();
  const menuRef = useRef(null);
  const activeId = getActiveId(pathname, hash);
  const activeLabel = ACCOUNT_NAV_GROUPS.flatMap((group) => group.items).find(([id]) => id === activeId)?.[1]
    || (activeId === "overview" ? "Account Overview" : "Account menu");

  useEffect(() => {
    if (window.matchMedia("(max-width: 820px)").matches && menuRef.current) {
      menuRef.current.open = false;
    }
  }, [pathname, hash]);

  function isActive(id) {
    return activeId === id;
  }

  useEffect(() => {
    let wasDesktop = window.matchMedia("(min-width: 821px)").matches;
    const menu = menuRef.current;
    if (menu) menu.open = wasDesktop;
    function syncMenuForViewport() {
      const isDesktop = window.matchMedia("(min-width: 821px)").matches;
      if (isDesktop === wasDesktop) return;
      wasDesktop = isDesktop;
      if (menu) menu.open = isDesktop;
    }
    window.addEventListener("resize", syncMenuForViewport);
    return () => window.removeEventListener("resize", syncMenuForViewport);
  }, []);

  return (
    <aside className="account-sidebar">
      <section className="account-greeting-card" aria-label="Customer greeting">
        {profilePhoto ? <img src={profilePhoto} alt="" /> : <span>{(name || "C").slice(0, 1).toUpperCase()}</span>}
        <div><small>Welcome back</small><strong>{name || user?.name || "Customer"}</strong><span>{email || user?.email || ""}</span></div>
      </section>
      <details className="account-sidebar-menu" ref={menuRef}>
        <summary className="account-menu-toggle"><span>Account menu</span><strong>{activeLabel}</strong><span className="account-menu-chevron" aria-hidden="true">⌄</span></summary>
        <nav className="account-hub-nav" aria-label="Personal Shopping Hub navigation">
          <Link to={getAccountTarget("overview")} className={`account-nav-overview${isActive("overview") ? " is-active" : ""}`} aria-current={isActive("overview") ? "page" : undefined}><IconComponent name="home" size={17} />Account Overview</Link>
          {ACCOUNT_NAV_GROUPS.map((group) => <section className="account-nav-group" key={group.label} aria-label={group.label}>
            <h2>{group.label}</h2>
            {group.items.map(([id, label, icon]) => <Link to={getAccountTarget(id)} key={id} className={isActive(id) ? "is-active" : ""} aria-current={isActive(id) ? "page" : undefined}><IconComponent name={icon} size={17} />{label}</Link>)}
          </section>)}
          <button type="button" className="account-hub-logout" onClick={onSignOut}><IconComponent name="logout" size={17} />Logout</button>
        </nav>
      </details>
    </aside>
  );
}

export default function AccountLayout({ user, name, email, profilePhoto, onSignOut, IconComponent, children }) {
  return (
    <main className="account-page">
      <div className="account-hub">
        <AccountSidebar user={user} name={name} email={email} profilePhoto={profilePhoto} onSignOut={onSignOut} IconComponent={IconComponent} />
        <section className="account-hub-content">{children}</section>
      </div>
    </main>
  );
}
