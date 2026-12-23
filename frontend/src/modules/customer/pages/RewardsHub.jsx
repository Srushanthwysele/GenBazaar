import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CART_COUPONS } from "../../../config/cartConfig.js";
import AccountLayout from "../../../layouts/AccountLayout.jsx";
import {
  addDemoReferral,
  claimDemoVoucher,
  completeDemoReferral,
  DEMO_REFERRAL_REWARD_COINS,
  getCustomerDemoVouchers,
  getCustomerGiftCardSummary,
  getCustomerReferralSummary,
  getCustomerRewardsHubSummary,
  getCustomerScratchVoucherRecords,
  recordDemoGiftCardPreview,
  redeemDemoGiftCard,
} from "../../../services/rewardsHub.js";
import { formatCurrency } from "../../../services/cartPricing.js";
import "./RewardsHub.css";

const giftCategories = ["Birthday", "Anniversary", "Wedding", "Congratulations", "Thank You", "Festival Wishes", "General Gift Card"];
const denominations = [250, 500, 1000, 2000, 5000];

function RewardArt({ kind, className = "" }) {
  const palettes = {
    coins: ["#c99c3b", "#fff1c9", "#4a5a3a"],
    scratch: ["#4a5a3a", "#fff1c9", "#c99c3b"],
    rewards: ["#c99c3b", "#fff9ee", "#4a5a3a"],
    vouchers: ["#4a5a3a", "#e7eadc", "#c99c3b"],
    gifts: ["#a26e43", "#f7e3ca", "#fff1c9"],
    referral: ["#b87a4b", "#fff1c9", "#4a5a3a"],
    history: ["#4a5a3a", "#c99c3b", "#fff9ee"],
    fashion: ["#65564a", "#f0e2d2", "#c99c3b"],
    grocery: ["#4a6b45", "#edf3dc", "#c99c3b"],
    beauty: ["#9b6c66", "#f7e7e0", "#c99c3b"],
    home: ["#59684b", "#e7ebdc", "#c99c3b"],
    electronics: ["#566771", "#e7edef", "#c99c3b"],
    general: ["#4a5a3a", "#fff1c9", "#c99c3b"],
  };
  const [main, light, accent] = palettes[kind] || palettes.rewards;
  return (
    <svg className={`rewards-art ${className}`} viewBox="0 0 120 96" fill="none" aria-hidden="true">
      <ellipse cx="60" cy="82" rx="43" ry="7" fill="#26331f" opacity=".1" />
      {kind === "coins" ? <>
        <ellipse cx="59" cy="69" rx="29" ry="10" fill={main} /><path d="M30 57v12c0 5 13 10 29 10s29-5 29-10V57" fill={main} />
        <ellipse cx="59" cy="57" rx="29" ry="10" fill={light} stroke={main} strokeWidth="3" /><circle cx="59" cy="57" r="6" stroke={accent} strokeWidth="2" />
        <circle cx="87" cy="33" r="15" fill={main} stroke={light} strokeWidth="3" /><path d="M91 25c-2-2-7-2-9 1-3 4 2 6 6 7 4 2 3 6-1 8-3 1-6 0-8-2m6-17v21" stroke={light} strokeWidth="2" strokeLinecap="round" />
      </> : kind === "fashion" ? <>
        <path d="M58 25c-7-8-17-4-17 2 0 5 6 7 11 4" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <path d="m52 34-22 13 9 10 5 24h34l5-24 9-10-22-13-10 12-8-12Z" fill={light} stroke={main} strokeWidth="3" strokeLinejoin="round" />
        <path d="M44 57h32m-16-11v35" stroke={main} strokeWidth="2" opacity=".7" />
      </> : kind === "grocery" ? <>
        <path d="m28 47 7 31h50l7-31H28Z" fill={light} stroke={main} strokeWidth="3" strokeLinejoin="round" />
        <path d="M36 57h48M43 49l5 27m14-27v27m14-27-5 27" stroke={main} strokeWidth="2" opacity=".65" />
        <circle cx="45" cy="39" r="13" fill="#d8794a" stroke={light} strokeWidth="2" /><circle cx="66" cy="36" r="14" fill={accent} stroke={light} strokeWidth="2" />
        <path d="M44 25c1-8 9-10 14-9-3 6-7 9-14 9Zm18-2c2-7 9-8 14-5-4 5-8 6-14 5Z" fill={main} />
      </> : kind === "beauty" ? <>
        <path d="M44 36h32l5 44H39l5-44Z" fill={light} stroke={main} strokeWidth="3" strokeLinejoin="round" />
        <path d="M50 36v-9h20v9m-15-9v-7h10v7m-5-7V14h18" stroke={main} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M49 58c8-9 16-9 24 0-8 10-16 10-24 0Z" fill={accent} opacity=".9" />
        <path d="M61 52v13" stroke={light} strokeWidth="2" />
      </> : kind === "home" ? <>
        <path d="m28 49 32-26 32 26" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M37 45v35h46V45L60 28 37 45Z" fill={light} stroke={main} strokeWidth="3" strokeLinejoin="round" />
        <path d="M53 80V59h15v21M43 53h8m20 0h8" stroke={main} strokeWidth="3" strokeLinecap="round" />
      </> : kind === "electronics" ? <>
        <rect x="37" y="13" width="46" height="70" rx="8" fill={main} />
        <rect x="42" y="20" width="36" height="49" rx="3" fill={light} />
        <path d="M55 75h10" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="44" r="10" fill={accent} opacity=".8" /><path d="M60 38v12m-5-6h10" stroke={light} strokeWidth="2" strokeLinecap="round" />
      </> : kind === "vouchers" ? <>
        <path d="M20 27a8 8 0 0 0 0 16v23a8 8 0 0 0 0 16h80a8 8 0 0 0 0-16V43a8 8 0 0 0 0-16H20Z" fill={light} stroke={main} strokeWidth="2" />
        <path d="M60 30v49" stroke={main} strokeWidth="2" strokeDasharray="4 5" /><path d="m43 52 5 5 11-13" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M71 51h16M71 59h12" stroke={main} strokeWidth="3" strokeLinecap="round" />
      </> : kind === "history" ? <>
        <circle cx="59" cy="50" r="31" fill={light} stroke={main} strokeWidth="3" />
        <path d="M59 32v20l14 9" stroke={main} strokeWidth="4" strokeLinecap="round" />
        <path d="M30 26v14h14M31 40a31 31 0 0 1 54-10" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </> : kind === "referral" ? <>
        <path d="M38 43c-8-9-17-12-22-6-5 5-1 13 8 21l18 15 13-13-17-17Z" fill={light} stroke={main} strokeWidth="3" />
        <path d="M82 43c8-9 17-12 22-6 5 5 1 13-8 21L78 73 65 60l17-17Z" fill={light} stroke={main} strokeWidth="3" />
        <path d="M60 23c-12 0-18 7-18 14 0 9 10 13 18 21 8-8 18-12 18-21 0-7-6-14-18-14Z" fill={accent} stroke={main} strokeWidth="2" />
        <path d="M60 28v18m-6-12c0-4 12-4 12 0s-12 4-12 8 12 4 12 0" stroke={light} strokeWidth="2" strokeLinecap="round" />
      </> : <>
        <path d="M28 43h64v39H28z" fill={main} /><path d="M22 34h76v14H22z" fill={accent} />
        <path d="M55 34h10v48H55z" fill={light} /><path d="M60 34c-13 0-23-3-23-12 0-7 7-10 13-7 6 3 9 12 10 19Zm0 0c13 0 23-3 23-12 0-7-7-10-13-7-6 3-9 12-10 19Z" fill={light} stroke={main} strokeWidth="2" />
      </>}
    </svg>
  );
}

function PageHeading({ eyebrow, title, description, backTo = "/rewards" }) {
  return (
    <header className="rewards-page-heading">
      <Link to={backTo} className="rewards-back-link">← Rewards Hub</Link>
      <span className="rewards-eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}

function copyText(text) {
  if (!navigator.clipboard?.writeText) return Promise.reject(new Error("Clipboard access is unavailable in this browser."));
  return navigator.clipboard.writeText(text);
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function RewardsHubPage({ user, onSignOut, AccountIcon }) {
  const [summary, setSummary] = useState(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    try {
      setSummary(getCustomerRewardsHubSummary(user.id));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not load your rewards.");
    }
  }, [user.id]);

  const cards = [
    { title: "My Vouchers & Coupons", text: "Browse saved offers and earned coupons.", href: "/vouchers", kind: "vouchers", label: "Your savings" },
    { title: "Gift Cards", text: "Create a thoughtful gift card preview.", href: "/gift-cards", kind: "gifts", label: "A little something" },
    { title: "Refer & Earn", text: "Share DailyMrt and track demo referrals.", href: "/refer-and-earn", kind: "referral", label: "Share the good stuff" },
    { title: "Exclusive Offers", text: "Explore curated deals from DailyMrt sellers.", href: "/exclusive-offers", kind: "rewards", label: "Picked for you" },
  ];

  return (
    <AccountLayout user={user} onSignOut={onSignOut} IconComponent={AccountIcon}>
    <main className="rewards-hub-page">
      <header className="rewards-hub-heading">
        <span className="rewards-eyebrow">DailyMrt · Little perks, big smiles</span>
        <h1>Your Rewards Hub</h1>
        <p>Coins, thoughtful gifts and member treats for shopping your way.</p>
      </header>
      {feedback && <p className="rewards-feedback" role="alert">{feedback}</p>}
      <section className="rewards-balance-card" aria-label="DailyMrt coin balance">
        <span className="rewards-balance-icon" aria-hidden="true">◉</span>
        <div className="rewards-balance-copy"><span>DailyMrt Coins</span><strong>{summary?.coinBalance ?? "—"}</strong><small>Demo balance · no cash value</small></div>
        <Link to="/reward-history">View Reward History <span aria-hidden="true">→</span></Link>
      </section>
      <Link className="rewards-scratch-promo" to="/scratch-and-win">
        <span className="rewards-scratch-promo-art"><RewardArt kind="scratch" /></span>
        <span className="rewards-scratch-promo-copy"><small>Daily surprise</small><strong>Scratch &amp; Win</strong><span>Reveal today’s card and collect your reward.</span></span>
        <span className="rewards-scratch-promo-action">Explore <span aria-hidden="true">→</span></span>
      </Link>
      <div className="rewards-hub-section-title"><div><span className="rewards-eyebrow">Your little extras</span><h2>Explore Rewards</h2></div></div>
      <section className="rewards-hub-grid" aria-label="Rewards sections">
        {cards.map((card) => (
          <Link key={card.title} className={`rewards-hub-card rewards-hub-card--${card.kind}`} to={card.href}>
            <span className="rewards-card-label">{card.label}</span>
            <RewardArt kind={card.kind} />
            <span className="rewards-card-copy"><strong>{card.title}</strong><small>{card.text}</small></span>
            <span className="rewards-card-arrow" aria-hidden="true">↗</span>
          </Link>
        ))}
      </section>
      <section className="rewards-hub-note"><span>✦</span><p>All rewards shown here are frontend demos saved in this browser. They have no cash value and are not verified or issued by a production rewards service.</p></section>
    </main>
    </AccountLayout>
  );
}

const exclusiveOfferFilters = [
  { id: "all", label: "All Offers" },
  { id: "fashion", label: "Fashion" },
  { id: "grocery", label: "Grocery" },
  { id: "beauty", label: "Beauty" },
  { id: "health", label: "Health & Wellness" },
  { id: "home", label: "Home & Kitchen" },
  { id: "electronics", label: "Electronics" },
  { id: "local", label: "Local Sellers" },
];

const exclusiveOfferDefinitions = [
  {
    id: "men-fashion",
    title: "Men’s everyday style",
    category: "Men’s Fashion",
    categoryId: "fashion-men",
    productPattern: /^Cotton Casual Shirt$/i,
    image: "/images/products/fashion-men/cotton-casual-shirt.webp",
    art: "fashion",
    filter: "fashion",
    fallbackCategory: "Fashion - Men",
    voucherId: "fashion-15",
  },
  {
    id: "women-fashion",
    title: "Women’s ethnic favourites",
    category: "Women’s Fashion",
    categoryId: "fashion-women",
    productPattern: /^Silk Saree$/i,
    image: "/images/products/fashion-women/silk-saree.webp",
    art: "fashion",
    filter: "fashion",
    fallbackCategory: "Fashion - Women",
    voucherId: "fashion-15",
  },
  {
    id: "kids-fashion",
    title: "Little ones’ style picks",
    category: "Kids’ Fashion",
    categoryId: "kids-baby",
    productPattern: /^Kids' T-Shirt$/i,
    image: "/images/products/kids-baby/kids-t-shirt.webp",
    art: "fashion",
    filter: "fashion",
    campaignCategory: "Kids & Baby",
    fallbackCategory: "Kids & Baby",
  },
  {
    id: "home",
    title: "A considered home refresh",
    category: "Home & Furniture",
    categoryId: "home-furniture",
    productPattern: /^Coffee Table$/i,
    image: "/images/products/home-furniture/coffee-table.webp",
    art: "home",
    filter: "home",
    fallbackCategory: "Home & Furniture",
    voucherId: "home-100",
  },
  {
    id: "kitchen",
    title: "Kitchen & cookware",
    category: "Kitchen",
    categoryId: "kitchen",
    productPattern: /^Pressure Cooker$/i,
    image: "/images/products/kitchen/pressure-cooker.webp",
    art: "home",
    filter: "home",
    campaignCategory: "Kitchen",
    fallbackCategory: "Kitchen",
  },
  {
    id: "beauty",
    title: "Beauty & personal care",
    category: "Beauty & Personal Care",
    categoryId: "beauty-personal-care",
    productPattern: /^Aloe Vera Face Wash$/i,
    image: "/images/products/beauty-personal-care/aloe-vera-face-wash.webp",
    art: "beauty",
    filter: "beauty",
    fallbackCategory: "Beauty & Personal Care",
    voucherId: "beauty-10",
  },
  {
    id: "grocery",
    title: "Everyday grocery savings",
    category: "Groceries",
    categoryId: "grocery-essentials",
    productPattern: /^Basmati Rice$/i,
    image: "/images/products/organic-rice.jpg",
    art: "grocery",
    filter: "grocery",
    fallbackCategory: "Grocery & Essentials",
    voucherId: "grocery-50",
  },
  {
    id: "food",
    title: "Food & snack picks",
    category: "Food & Snacks",
    categoryId: "grocery-essentials",
    productPattern: /^Homemade Murukku$/i,
    image: "/images/products/local-handmade-products/traditional-snacks.webp",
    art: "grocery",
    filter: "grocery",
    fallbackCategory: "Grocery & Essentials",
    voucherId: "grocery-50",
  },
  {
    id: "electronics",
    title: "Everyday electronics",
    category: "Electronics",
    categoryId: "electronics",
    productPattern: /^Wireless Earbuds$/i,
    image: "/images/products/electronics/wireless-earbuds.webp",
    art: "electronics",
    filter: "electronics",
    fallbackCategory: "Electronics",
    voucherId: "electronics-200",
  },
  {
    id: "health",
    title: "Health & wellness essentials",
    category: "Health & Wellness",
    categoryId: "health-wellness",
    productPattern: /^Yoga & Stretching Mat$/i,
    image: "/images/products/sports-fitness/yoga-mat.webp",
    art: "health",
    filter: "health",
    fallbackCategory: "Health & Wellness",
    voucherId: "general-5",
  },
  {
    id: "local-seller",
    title: "Local maker favourites",
    category: "Local Sellers",
    categoryId: "local-handmade-products",
    productPattern: /^Homemade Scented Candles$/i,
    image: "/images/products/local-handmade-products/handmade-candles.webp",
    art: "general",
    filter: "local",
    fallbackCategory: "Local & Handmade Products",
    sellerStorefront: true,
    voucherId: "general-5",
  },
];

function offerProductMatches(product, definition) {
  return product.categoryId === definition.categoryId && definition.productPattern.test(product.name || "");
}

function offerDestination(product, definition, businesses) {
  if (definition.sellerStorefront && product?.sellerSlug) return `/business/${product.sellerSlug}`;
  if (product?.id != null) return `/product/${encodeURIComponent(product.id)}`;
  const category = definition.fallbackCategory;
  const business = definition.sellerStorefront
    ? businesses.find((item) => /local|handmade|craft/i.test(`${item.category || ""} ${item.categoryId || ""}`))
    : null;
  if (business?.slug) return `/business/${business.slug}`;
  return `/shop?category=${encodeURIComponent(category)}`;
}

function ExclusiveOfferCard({ offer, onClaim, onShop }) {
  const voucher = offer.voucher;
  const claimable = Boolean(voucher);
  const claimed = voucher?.status === "claimed";
  const unavailable = voucher?.status === "used" || voucher?.status === "expired";
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <article className="exclusive-offer-card">
      <div className="exclusive-offer-image">
        {!imageFailed
          ? <img src={offer.image} alt={offer.product.name} loading="lazy" onError={() => setImageFailed(true)} />
          : <RewardArt kind={offer.art} />}
        <span>{offer.category}</span>
      </div>
      <div className="exclusive-offer-body">
        <div className="exclusive-offer-seller"><span>From</span><strong>{offer.seller}</strong></div>
        <h2>{offer.title}</h2>
        <div className="exclusive-offer-discount-wrap">
          <strong className="exclusive-offer-discount">{offer.discount}</strong>
          <span>{claimable ? "Claimable voucher" : "Sample campaign"}</span>
        </div>
        <div className="exclusive-offer-product">
          <span>Featured product</span>
          <strong>{offer.product.name}</strong>
          {offer.price != null && <small>{formatCurrency(offer.price)} · {offer.product.category}</small>}
        </div>
        <p className="exclusive-offer-terms">{offer.terms}</p>
        <div className={`exclusive-offer-actions${claimable ? "" : " exclusive-offer-actions--single"}`}>
          {claimable && <button type="button" className="rewards-button rewards-button--outline" disabled={claimed || unavailable} onClick={() => onClaim(voucher.id)}>{claimed ? "Offer Claimed" : unavailable ? "Unavailable" : "Claim Offer"}</button>}
          <button type="button" className="rewards-button rewards-button--olive" onClick={() => onShop(offer.href, claimed ? voucher.code : "")}>Shop Now</button>
        </div>
      </div>
    </article>
  );
}

export function ExclusiveOffersPage({ user, products = [], businesses = [], salesSlides = [], setCouponCode }) {
  const navigate = useNavigate();
  const [vouchers, setVouchers] = useState([]);
  const [feedback, setFeedback] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  function refreshVouchers() {
    setVouchers(getCustomerDemoVouchers(user.id));
  }

  useEffect(() => {
    try {
      refreshVouchers();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not load your offer vouchers.");
    }
  }, [user.id]);

  const offers = useMemo(() => exclusiveOfferDefinitions.map((definition) => {
    const product = products.find((item) => offerProductMatches(item, definition));
    if (!product) return null;
    const campaign = definition.campaignCategory
      ? salesSlides.find((item) => item.category === definition.campaignCategory)
      : null;
    const voucher = definition.voucherId ? vouchers.find((item) => item.id === definition.voucherId) : null;
    return {
      ...definition,
      product,
      seller: product.seller,
      price: Number.isFinite(Number(product.price)) ? Number(product.price) : null,
      discount: voucher?.title || campaign?.discount || "Curated picks",
      voucher,
      href: offerDestination(product, definition, businesses),
      terms: voucher
        ? `Eligible: ${voucher.eligibleCategoryLabel} · minimum order ${formatCurrency(voucher.minimumSubtotal)}`
        : "Sample campaign · seller terms may vary.",
    };
  }).filter(Boolean), [products, businesses, salesSlides, vouchers]);

  const visibleOffers = useMemo(
    () => activeFilter === "all" ? offers : offers.filter((offer) => offer.filter === activeFilter),
    [offers, activeFilter],
  );

  function claim(voucherId) {
    try {
      const result = claimDemoVoucher(user.id, voucherId);
      refreshVouchers();
      setFeedback(result.claimed ? `${result.voucher.title} saved to My Vouchers & Coupons.` : "This voucher is already saved to My Vouchers & Coupons.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not claim this demo voucher.");
    }
  }

  function shop(href, code) {
    if (code) setCouponCode(code);
    navigate(href);
  }

  return (
    <main className="rewards-content-page exclusive-offers-page">
      <PageHeading eyebrow="DailyMrt · Curated for you" title="Exclusive Offers" description="Discover catalogue picks and claimable savings from local sellers." />
      {feedback && <p className="rewards-feedback" role="status">{feedback}</p>}
      <aside className="exclusive-offers-notice">
        Sample offers use the current demo catalogue. Claimed vouchers are saved to My Vouchers &amp; Coupons; seller campaign discounts are illustrative and are not applied automatically at checkout.
      </aside>
      <div className="exclusive-offer-filters" role="group" aria-label="Filter offers by category">
        {exclusiveOfferFilters.map((filter) => (
          <button key={filter.id} type="button" className={activeFilter === filter.id ? "is-active" : ""} aria-pressed={activeFilter === filter.id} onClick={() => setActiveFilter(filter.id)}>{filter.label}</button>
        ))}
      </div>
      {visibleOffers.length
        ? <section className="exclusive-offers-grid" aria-label="Exclusive offers">
          {visibleOffers.map((offer) => <ExclusiveOfferCard key={offer.id} offer={offer} onClaim={claim} onShop={shop} />)}
        </section>
        : <p className="exclusive-offers-empty">No offers are available in this category right now.</p>}
    </main>
  );
}

export function RewardHistoryPage({ user }) {
  const [history, setHistory] = useState([]);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    try {
      setHistory(getCustomerRewardsHubSummary(user.id).history);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not load your reward history.");
    }
  }, [user.id]);

  return (
    <main className="rewards-content-page reward-history-page">
      <PageHeading eyebrow="Every little win" title="Reward History" description="A single timeline of your demo coins, vouchers, gift card previews and referral activity." />
      {feedback && <p className="rewards-feedback" role="alert">{feedback}</p>}
      {history.length ? <ol className="reward-history-list">
        {history.map((item) => (
          <li key={item.id}>
            <span className={`reward-history-icon reward-history-icon--${item.kind}`} aria-hidden="true">{item.kind === "coins" ? "◉" : item.kind === "voucher" || item.kind === "coupon" ? "▤" : item.kind === "gift" ? "✦" : "↗"}</span>
            <div className="reward-history-copy"><small>{item.source} · {formatDate(item.createdAt)}</small><strong>{item.title}</strong>{item.code && <code>{item.code}</code>}</div>
            <span className={`reward-history-status reward-history-status--${item.status.replaceAll(" ", "-")}`}>{item.status}</span>
            {item.coins > 0 ? <b className="reward-history-value">+{item.coins} coins</b> : item.amount ? <b className="reward-history-value">{formatCurrency(item.amount)}</b> : null}
          </li>
        ))}
      </ol> : <div className="rewards-empty-state"><RewardArt kind="history" /><h2>Your rewards story starts here</h2><p>Earn coins, claim vouchers or create a gift card preview to see activity in your history.</p><Link className="rewards-button rewards-button--olive" to="/rewards">Explore Rewards Hub</Link></div>}
      <p className="rewards-demo-disclaimer">Demo activity is stored locally for this customer account. Codes, balances and statuses are not production-verified.</p>
    </main>
  );
}

function VoucherCard({ voucher, onClaim, onCopy, onShop }) {
  const claimable = voucher.source === "Demo voucher";
  const available = voucher.status === "available" || voucher.status === "claimed";
  const scratch = voucher.source === "Scratch & Win";
  const catalogue = voucher.source === "Catalogue coupon";
  const canShop = catalogue || scratch && voucher.status === "available" || voucher.status === "claimed";
  const statusLabel = available ? "Available" : voucher.status;
  return (
    <article className={`voucher-card voucher-card--${voucher.art || "general"}`}>
      <div className="voucher-art">
        <span className="voucher-art-stamp">{voucher.category || "DailyMrt"}</span>
        <RewardArt kind={voucher.art || "vouchers"} />
        <span className="voucher-cutout" aria-hidden="true" />
      </div>
      <div className="voucher-card-body">
        <div className="voucher-title-row"><span className={`voucher-status voucher-status--${voucher.status}`}>{statusLabel}</span><small>{voucher.category || "Earned reward"}</small></div>
        <h2>{voucher.title}</h2>
        <p>{voucher.description || voucher.demoRuleDescription || "A little DailyMrt extra for your next order."}</p>
        <dl className="voucher-terms">
          <div><dt>Eligible</dt><dd>{voucher.eligibleCategoryLabel || "All eligible products"}</dd></div>
          <div><dt>Minimum</dt><dd>{voucher.minimumSubtotal > 0 ? formatCurrency(voucher.minimumSubtotal) : "No minimum"}</dd></div>
          <div><dt>Expiry</dt><dd>{voucher.expiresAt ? formatDate(voucher.expiresAt) : voucher.validityDays ? `${voucher.validityDays} days after claim` : "No expiry set"}</dd></div>
        </dl>
        <div className="voucher-code-line"><span>Demo code</span><code>{voucher.code}</code></div>
        <div className="voucher-card-actions">
          <button type="button" className="rewards-button rewards-button--olive" disabled={!claimable || voucher.status !== "available"} onClick={() => onClaim(voucher.id)}>{claimable ? voucher.status === "available" ? "Claim Voucher" : available ? "Claimed" : statusLabel : scratch ? "Earned reward" : "Ready to use"}</button>
          <button type="button" className="rewards-button rewards-button--outline" onClick={() => onCopy(voucher.code)}>Copy Code</button>
          <button type="button" className="rewards-button rewards-button--outline" disabled={!canShop} onClick={() => onShop(voucher.code)}>Shop Now</button>
        </div>
        <small className="voucher-demo-label">{scratch ? "Earned from Scratch & Win · demo only" : catalogue ? "Existing catalogue coupon · checkout rules apply" : "Demo offer · no production promotion is connected"}</small>
      </div>
    </article>
  );
}

export function VouchersPage({ user, setCouponCode, onSignOut, AccountIcon }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("available");
  const [vouchers, setVouchers] = useState([]);
  const [scratchVouchers, setScratchVouchers] = useState([]);
  const [feedback, setFeedback] = useState("");

  function refresh() {
    setVouchers(getCustomerDemoVouchers(user.id).map((item) => ({ ...item, source: "Demo voucher" })));
    setScratchVouchers(getCustomerScratchVoucherRecords(user.id).map((item) => ({
      ...item,
      source: "Scratch & Win",
    })));
  }

  useEffect(() => {
    try {
      refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not load your vouchers.");
    }
  }, [user.id]);

  const catalogueCoupons = useMemo(() => Object.entries(CART_COUPONS).map(([code, coupon]) => ({
    id: `catalogue-${code}`,
    code,
    category: "Catalogue",
    title: coupon.kind === "percent" ? `${coupon.value}% off your order` : `${formatCurrency(coupon.value)} off your order`,
    description: coupon.kind === "percent"
      ? `Save ${coupon.value}% (up to ${formatCurrency(coupon.maximumDiscount)}) on orders of ${formatCurrency(coupon.minimumSubtotal)} or more.`
      : `Save ${formatCurrency(coupon.value)} on orders of ${formatCurrency(coupon.minimumSubtotal)} or more.`,
    eligibleCategoryLabel: "Cart eligibility rules apply",
    minimumSubtotal: coupon.minimumSubtotal,
    status: "available",
    source: "Catalogue coupon",
    art: "general",
  })), []);

  const voucherGroups = useMemo(() => ({
    available: [
      ...vouchers.filter((voucher) => voucher.status === "available" || voucher.status === "claimed"),
      ...scratchVouchers.filter((voucher) => voucher.status === "available"),
      ...catalogueCoupons,
    ],
    used: [...vouchers.filter((voucher) => voucher.status === "used"), ...scratchVouchers.filter((voucher) => voucher.status === "used")],
    expired: [...vouchers.filter((voucher) => voucher.status === "expired"), ...scratchVouchers.filter((voucher) => voucher.status === "expired")],
  }), [vouchers, scratchVouchers, catalogueCoupons]);

  function claim(voucherId) {
    try {
      const result = claimDemoVoucher(user.id, voucherId);
      setFeedback(result.claimed ? `${result.voucher.title} has been added to your claimed vouchers.` : "This voucher is already in your account.");
      refresh();
      setTab(result.voucher.status === "expired" ? "expired" : "available");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not claim this voucher.");
    }
  }

  async function copy(code) {
    try {
      await copyText(code);
      setFeedback(`${code} copied. Checkout will validate its eligibility and status.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not copy this code.");
    }
  }

  function shop(code) {
    setCouponCode(code);
    navigate("/shop");
  }

  const tabLabels = [["available", "Available"], ["used", "Used"], ["expired", "Expired"]];
  return (
    <AccountLayout user={user} onSignOut={onSignOut} IconComponent={AccountIcon}>
    <main className="rewards-content-page">
      <PageHeading eyebrow="Offers picked for you" title="My Vouchers & Coupons" description="Browse your earned rewards, claimed offers and existing catalogue coupons in one place." />
      <section className="voucher-intro"><div><span className="rewards-eyebrow">A better basket</span><h2>Little savings for every kind of shop.</h2><p>Fashion, groceries, beauty, home, electronics and everyday offers — all clearly marked as demos.</p></div><RewardArt kind="vouchers" /></section>
      <nav className="rewards-tabs" aria-label="Voucher status">
        {tabLabels.map(([id, label]) => <button key={id} type="button" className={tab === id ? "is-active" : ""} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}<span>{voucherGroups[id].length}</span></button>)}
      </nav>
      {feedback && <p className="rewards-feedback" role="status">{feedback}</p>}
      {voucherGroups[tab].length ? <section className="voucher-grid" aria-label={`${tab} vouchers and coupons`}>
        {voucherGroups[tab].map((voucher) => <VoucherCard key={`${voucher.source}-${voucher.code}`} voucher={voucher} onClaim={claim} onCopy={copy} onShop={shop} />)}
      </section> : <div className="rewards-empty-state"><RewardArt kind="vouchers" /><h2>No {tab} vouchers yet</h2><p>{tab === "available" ? "New demo vouchers will appear here when available." : "Claim a voucher or earn a Scratch & Win coupon to see it here."}</p>{tab !== "available" && <button type="button" className="rewards-button rewards-button--outline" onClick={() => setTab("available")}>Browse available vouchers</button>}</div>}
      <p className="rewards-demo-disclaimer">Demo only: claim and usage state is stored in this browser. Production eligibility and redemption require secure backend validation.</p>
    </main>
    </AccountLayout>
  );
}

function GiftCardPreview({ category, amount, recipient, sender, message }) {
  return (
    <article className="gift-preview-card">
      <div className="gift-preview-top"><span>DAILYMRT</span><span>GIFT CARD · DEMO</span></div>
      <div className="gift-preview-art"><RewardArt kind="gifts" /><span className="gift-preview-spark">✦</span></div>
      <div className="gift-preview-copy"><span>{category}</span><strong>{formatCurrency(amount)}</strong><p>{message || "A little something, chosen just for you."}</p></div>
      <div className="gift-preview-footer"><span>To {recipient || "someone special"}</span><span>From {sender || "you"}</span></div>
    </article>
  );
}

export function GiftCardsPage({ user, onAdd }) {
  const [category, setCategory] = useState(giftCategories[0]);
  const [amount, setAmount] = useState(500);
  const [recipient, setRecipient] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [sender, setSender] = useState(user.name || "");
  const [message, setMessage] = useState("");
  const [previewVisible, setPreviewVisible] = useState(false);
  const [summary, setSummary] = useState({ received: [], sent: [], history: [], availableDemoBalance: 0 });
  const [redeemCode, setRedeemCode] = useState("");
  const [feedback, setFeedback] = useState("");

  function refresh() {
    setSummary(getCustomerGiftCardSummary(user.id));
  }

  useEffect(() => {
    try {
      refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not load your demo gift cards.");
    }
  }, [user.id]);

  function makePreview() {
    setPreviewVisible(true);
    setFeedback("Preview only. Recipient details stay on this page and are not saved to browser storage.");
  }

  function addToCart() {
    if (!recipient.trim() || !recipientEmail.trim() || !sender.trim()) {
      setFeedback("Enter the recipient name, recipient email and sender name before adding a preview to your cart.");
      return;
    }
    try {
      const preview = recordDemoGiftCardPreview(user.id, category, amount);
      const image = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240" viewBox="0 0 360 240"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#4a5a3a"/><stop offset="1" stop-color="#263520"/></linearGradient></defs><rect width="360" height="240" rx="24" fill="url(#g)"/><circle cx="300" cy="36" r="90" fill="none" stroke="#fff1c9" stroke-opacity=".22"/><rect x="28" y="28" width="304" height="184" rx="18" fill="none" stroke="#fff1c9" stroke-opacity=".65"/><text x="50" y="78" fill="#fff1c9" font-family="Georgia,serif" font-size="24">DAILYMRT</text><text x="50" y="126" fill="#fff" font-family="Georgia,serif" font-size="21">${category}</text><text x="50" y="177" fill="#fff1c9" font-family="Georgia,serif" font-size="36">${formatCurrency(amount)}</text><text x="276" y="190" fill="#fff1c9" font-family="Arial,sans-serif" font-size="11">DEMO</text></svg>`)}`;
      onAdd({
        id: `dailymrt-gift-preview-${preview.id}`,
        name: `DailyMrt ${category} Gift Card · Demo Preview`,
        category: "Gift Cards",
        categoryId: "gift-cards",
        productType: "gift-card",
        seller: "DailyMrt",
        price: amount,
        originalPrice: amount,
        stock: 1,
        isDemoGiftCard: true,
        image,
      });
      refresh();
      setFeedback("Demo preview added to cart. Gift card checkout and delivery are not enabled.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not add the demo preview.");
    }
  }

  function redeem(event) {
    event.preventDefault();
    try {
      const card = redeemDemoGiftCard(user.id, redeemCode);
      setRedeemCode("");
      refresh();
      setFeedback(`${card.code} added ${formatCurrency(card.amount)} to your demo-only balance.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not redeem this demo gift card.");
    }
  }

  return (
    <main className="rewards-content-page gift-cards-page">
      <PageHeading eyebrow="A thoughtful little gesture" title="Gift Cards" description="Choose a design and build a gift card preview for someone special." />
      <section className="gift-card-hero"><div><span className="rewards-eyebrow">Give them the joy of choosing</span><h2>A lovely gift, in their own style.</h2><p>Pick an occasion, choose an amount and create a private preview. No payment or gift card is issued.</p></div><div className="gift-card-hero-art"><RewardArt kind="gifts" /></div></section>
      <section className="gift-builder">
        <div className="gift-builder-form">
          <div className="rewards-section-title"><span className="rewards-eyebrow">01 · Choose a design</span><h2>Pick your occasion</h2></div>
          <div className="gift-category-grid">{giftCategories.map((item, index) => <button key={item} type="button" className={category === item ? "is-selected" : ""} onClick={() => { setCategory(item); setPreviewVisible(false); }}><span aria-hidden="true">{["🎂", "🌿", "💍", "✨", "💛", "🪔", "🎁"][index]}</span>{item}</button>)}</div>
          <div className="rewards-section-title"><span className="rewards-eyebrow">02 · Pick an amount</span><h2>Choose a demo denomination</h2></div>
          <div className="gift-amount-grid">{denominations.map((value) => <button key={value} type="button" className={amount === value ? "is-selected" : ""} aria-pressed={amount === value} onClick={() => { setAmount(value); setPreviewVisible(false); }}>{formatCurrency(value)}</button>)}</div>
          <div className="rewards-section-title"><span className="rewards-eyebrow">03 · Make it personal</span><h2>Add your message</h2></div>
          <div className="gift-fields">
            <label>Recipient name<input value={recipient} onChange={(event) => setRecipient(event.target.value)} maxLength={70} autoComplete="off" placeholder="Their name" /></label>
            <label>Recipient email<input type="email" value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} autoComplete="off" placeholder="friend@example.com" /></label>
            <label>Sender name<input value={sender} onChange={(event) => setSender(event.target.value)} maxLength={70} autoComplete="off" placeholder="Your name" /></label>
            <label className="gift-message-field">Personal message<textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={180} placeholder="Write a little note..." rows={3} /></label>
          </div>
          <div className="gift-builder-actions"><button type="button" className="rewards-button rewards-button--outline" onClick={makePreview}>Preview Gift Card</button><button type="button" className="rewards-button rewards-button--olive" onClick={addToCart}>Add Demo Preview to Cart</button></div>
          <small className="gift-private-note">Preview fields stay in this page only and are not stored. Adding to cart creates a demo preview, not a purchase or issued gift card.</small>
        </div>
        <div className="gift-preview-column">
          <span className="rewards-eyebrow">{previewVisible ? "Your preview" : "Gift card preview"}</span>
          <GiftCardPreview category={category} amount={amount} recipient={previewVisible ? recipient : ""} sender={previewVisible ? sender : ""} message={previewVisible ? message : ""} />
          {!previewVisible && <p>Choose your details and select “Preview Gift Card” to see your personal message.</p>}
        </div>
      </section>
      {feedback && <p className="rewards-feedback" role="status">{feedback}</p>}
      <section className="gift-account-section">
        <div className="gift-account-heading"><div><span className="rewards-eyebrow">Demo wallet</span><h2>My Gift Cards</h2><p>Local previews and demo-only balances. No monetary value is created.</p></div><div className="gift-balance"><small>Available demo balance</small><strong>{formatCurrency(summary.availableDemoBalance)}</strong></div></div>
        <div className="gift-history-grid">
          <section><h3>Received gift cards</h3>{summary.received.length ? summary.received.map((card) => <article className="gift-history-card" key={card.id}><span>✦</span><div><strong>{card.occasion}</strong><small><code>{card.code}</code> · {formatDate(card.createdAt)}</small></div><b>{formatCurrency(card.remainingBalance)}</b></article>) : <p className="gift-empty-copy">No received demo gift cards yet.</p>}</section>
          <section><h3>Sent gift cards</h3>{summary.sent.length ? summary.sent.map((card) => <article className="gift-history-card" key={card.id}><span>↗</span><div><strong>{card.occasion} · Preview</strong><small>Not purchased or sent · {formatDate(card.createdAt)}</small></div><b>{formatCurrency(card.amount)}</b></article>) : <p className="gift-empty-copy">Gift card previews you add to cart will appear here.</p>}</section>
        </div>
        <form className="gift-redeem-form" onSubmit={redeem}><div><span className="rewards-eyebrow">Try a demo code</span><h3>Redeem Gift Card</h3><p>Use a sample code to see a demo balance update. This cannot be spent as real money.</p><small>Try DMGC-DEMO-500 or DMGC-DEMO-1000 · once per account</small></div><div><label htmlFor="gift-redeem-code">Demo gift card code</label><div><input id="gift-redeem-code" value={redeemCode} onChange={(event) => setRedeemCode(event.target.value)} placeholder="DMGC-DEMO-500" /><button className="rewards-button rewards-button--olive" type="submit">Redeem demo code</button></div></div></form>
        <div className="gift-history-list"><h3>Gift card history</h3>{summary.history.length ? summary.history.map((card) => <div key={card.id}><span>{card.occasion}</span><span>{card.status === "demo-balance" ? `Received · ${card.code}` : "Preview only · not issued"}</span><span>{formatCurrency(card.amount || card.remainingBalance)}</span><span>{formatDate(card.createdAt)}</span></div>) : <p className="gift-empty-copy">Your demo gift card history will appear here.</p>}</div>
      </section>
      <p className="rewards-demo-disclaimer">Demo only: no actual gift card purchase, payment, delivery, redemption or monetary balance is processed.</p>
    </main>
  );
}

export function ReferAndEarnPage({ user }) {
  const [summary, setSummary] = useState(null);
  const [friendEmail, setFriendEmail] = useState("");
  const [feedback, setFeedback] = useState("");

  function refresh() {
    setSummary(getCustomerReferralSummary(user.id));
  }

  useEffect(() => {
    try {
      refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not load your referral details.");
    }
  }, [user.id]);

  const shareUrl = useMemo(() => summary
    ? new URL(summary.link, typeof window === "undefined" ? "https://dailymrt.invalid" : window.location.origin).toString()
    : "", [summary]);

  async function copy(value, label) {
    try {
      await copyText(value);
      setFeedback(`${label} copied.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : `Could not copy the ${label.toLowerCase()}.`);
    }
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: "Join me on DailyMrt", text: "Explore local shopping and member rewards on DailyMrt.", url: shareUrl });
      else await copyText(shareUrl);
      setFeedback("Referral link ready to share.");
    } catch (error) {
      if (error?.name === "AbortError") return;
      setFeedback(error instanceof Error ? error.message : "Could not share the referral link.");
    }
  }

  async function addInvite(event) {
    event.preventDefault();
    try {
      await addDemoReferral(user.id, user.email, friendEmail);
      setFriendEmail("");
      refresh();
      setFeedback("Demo invite added as pending. No reward is given for a link click.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not add this demo invite.");
    }
  }

  function completeReferral(id) {
    try {
      completeDemoReferral(user.id, id);
      refresh();
      setFeedback(`Eligible demo condition simulated. ${DEMO_REFERRAL_REWARD_COINS} demo coins added once.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not complete this demo referral.");
    }
  }

  return (
    <main className="rewards-content-page referral-page">
      <PageHeading eyebrow="Good things are better shared" title="Refer & Earn" description="Invite a friend to explore DailyMrt. Track local demo referrals and sample coin rewards." />
      <section className="referral-hero">
        <div className="referral-hero-copy"><span className="rewards-eyebrow">Share a little joy</span><h2>Good finds deserve good company.</h2><p>Send your personal demo link. Rewards are only shown after you explicitly simulate eligible completion.</p><div className="referral-code-box"><div><small>Your unique demo referral code</small><strong>{summary?.code || "—"}</strong></div><button type="button" className="rewards-button rewards-button--gold" disabled={!summary} onClick={() => copy(summary.code, "Referral code")}>Copy Code</button></div><div className="referral-share-actions"><button type="button" className="rewards-button rewards-button--olive" disabled={!shareUrl} onClick={share}>Share Referral Link</button><a className="rewards-button rewards-button--whatsapp" href={shareUrl ? `https://wa.me/?text=${encodeURIComponent(`Join me on DailyMrt: ${shareUrl}`)}` : undefined} target="_blank" rel="noreferrer" aria-disabled={!shareUrl}>Share on WhatsApp</a></div></div>
        <div className="referral-hero-art"><RewardArt kind="referral" /><span aria-hidden="true">✦</span></div>
      </section>
      <section className="referral-steps"><div className="rewards-section-title"><span className="rewards-eyebrow">Three little steps</span><h2>How Refer & Earn works</h2></div><div className="referral-step-grid">{[["01", "Share your referral code", "Send your unique demo link to a friend."], ["02", "Invite a friend to DailyMrt", "They can explore the marketplace and sign up."], ["03", "Earn after eligible conditions", `For this demo, ${DEMO_REFERRAL_REWARD_COINS} sample coins are shown only after you manually simulate completion.`]].map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="referral-stats" aria-label="Referral tracking summary"><article><span>Total referrals</span><strong>{summary?.totalReferrals ?? 0}</strong></article><article><span>Pending referrals</span><strong>{summary?.pendingReferrals ?? 0}</strong></article><article><span>Successful referrals</span><strong>{summary?.successfulReferrals ?? 0}</strong></article><article><span>Demo rewards earned</span><strong>{summary?.rewardsEarned ?? 0} coins</strong></article></section>
      <section className="referral-tracking">
        <div className="referral-invite-panel"><span className="rewards-eyebrow">Local demo tracker</span><h2>Add an invite to track</h2><p>Enter a friend's email to create a pending record. A SHA-256 duplicate-check token, not the email, is saved locally. This demo cannot verify a friend across devices.</p><form onSubmit={addInvite}><label htmlFor="referral-friend-email">Friend's email address</label><div><input id="referral-friend-email" type="email" required value={friendEmail} onChange={(event) => setFriendEmail(event.target.value)} placeholder="friend@example.com" autoComplete="off" /><button className="rewards-button rewards-button--olive" type="submit">Add pending invite</button></div></form></div>
        <div className="referral-history-panel"><div className="rewards-section-title"><div><span className="rewards-eyebrow">Saved in this browser</span><h2>Referral history</h2></div></div>{summary?.referrals.length ? <div className="referral-list">{summary.referrals.map((item) => <article key={item.id}><span className="referral-history-icon">{item.status === "successful" ? "✓" : "↗"}</span><div><strong>{item.friendLabel}</strong><small>{item.status === "successful" ? `Demo condition simulated · ${formatDate(item.completedAt)}` : `Pending · added ${formatDate(item.createdAt)}`}</small></div><span className={`referral-state referral-state--${item.status}`}>{item.status}</span>{item.status === "pending" ? <button type="button" className="rewards-button rewards-button--outline" onClick={() => completeReferral(item.id)}>Simulate eligible signup</button> : <b>+{item.awardedCoins} demo coins</b>}</article>)}</div> : <div className="rewards-empty-state compact"><p>No demo referrals yet. Add an invite above to create a pending entry.</p></div>}</div>
      </section>
      {summary?.rewards.length > 0 && <section className="referral-rewards-history"><h2>Reward history</h2>{summary.rewards.map((reward) => <article key={reward.id}><span>◉</span><div><strong>{reward.title}</strong><small>{formatDate(reward.earnedAt)} · demo only</small></div><b>+{reward.coins} coins</b></article>)}</section>}
      {feedback && <p className="rewards-feedback" role="status">{feedback}</p>}
      <p className="rewards-demo-disclaimer">Demo only: referral links do not verify signups or award coins by themselves. Duplicate and self-referrals are blocked in this browser only. Production eligibility requires backend validation.</p>
    </main>
  );
}
