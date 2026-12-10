import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Drawer as UiDrawer, Input, Modal, Select } from "./components/Ui";
import SellerVerificationForm from "./modules/seller/SellerVerificationForm";
import { FSSAI_DOCUMENT_ID, PRODUCT_TYPES, SELLER_TYPES, VERIFICATION_STATUSES } from "./modules/seller/verificationConfig";
import { sellerService } from "./services/sellerService";
import { clearDemoSession, getDemoSession, registerDemoUser, signInDemoUser, updateDemoSellerVerificationStatus } from "./services/demoAuth";
import FeaturedProducts, { createDemoFeaturedProducts, createDemoSellerProfiles } from "./modules/customer/components/FeaturedProducts";
import Footer from "./components/navigation/Footer";

const MarketplaceDemoContext = createContext(null);
const DELIVERY_LOCATION_STORAGE_KEY = "genbazaar:delivery-location";

function isValidDeliveryLocation(location) {
  return Boolean(
    location
    && typeof location.city === "string"
    && location.city.trim().length >= 2
    && typeof location.pinCode === "string"
    && /^[1-9]\d{5}$/.test(location.pinCode)
  );
}

function readDeliveryLocation() {
  try {
    const storedLocation = localStorage.getItem(DELIVERY_LOCATION_STORAGE_KEY);
    if (!storedLocation) return { location: null, error: "" };

    const location = JSON.parse(storedLocation);
    if (!isValidDeliveryLocation(location)) {
      return { location: null, error: "Your saved delivery location is invalid. Please enter it again." };
    }

    return {
      location: { city: location.city.trim(), pinCode: location.pinCode },
      error: "",
    };
  } catch (error) {
    return {
      location: null,
      error: `Could not restore your saved delivery location: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function validateDeliveryEntry(city, pinCode) {
  if (city.trim().length < 2) return "Enter a city name with at least 2 characters.";
  if (!/^[1-9]\d{5}$/.test(pinCode)) return "Enter a valid 6-digit Indian PIN code.";
  return "";
}

const categories = [
  { id: "mobiles", name: "Mobiles", image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "electronics", name: "Electronics", image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "fashion-men", name: "Fashion – Men", image: "https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "fashion-women", name: "Fashion – Women", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "kids-baby", name: "Kids & Baby", image: "https://images.unsplash.com/photo-1503919005314-30d93d07d823?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "home-furniture", name: "Home & Furniture", image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "kitchen", name: "Kitchen", image: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "beauty-personal-care", name: "Beauty & Personal Care", image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "grocery-essentials", name: "Grocery & Essentials", image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=85", requiresFssai: true },
  { id: "footwear", name: "Footwear", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "sports-fitness", name: "Sports & Fitness", image: "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "books-stationery", name: "Books & Stationery", image: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "toys-games", name: "Toys & Games", image: "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "automotive", name: "Automotive", image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "jewellery-accessories", name: "Jewellery & Accessories", image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "local-handmade-products", name: "Local & Handmade Products", image: "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
];

const products = [
  { id: 1, name: "Hand-thrown ceramic cup", price: 890, seller: "Sri Venkateswara Handicrafts", category: "Kitchen", image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=85", hoverImage: "https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?auto=format&fit=crop&w=800&q=85" },
  { id: 2, name: "Woven market tote", price: 1250, seller: "Sri Venkateswara Handicrafts", category: "Local & Handmade Products", image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=85", hoverImage: "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=800&q=85" },
  { id: 3, name: "Small-batch granola", price: 640, seller: "Lakshmi Enterprises", category: "Grocery & Essentials", image: null, hoverImage: null },
  { id: 4, name: "Botanical soy candle", price: 980, seller: "Sri Venkateswara Handicrafts", category: "Home & Furniture", image: "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=85", hoverImage: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=85" },
];

const businesses = [
  { name: "Sri Sai Mobiles", seller: "Sai", location: "Smartphones and everyday mobile accessories", category: "Mobiles", image: "/images/business-categories/mobiles.jpg", verified: false },
  { name: "Krishna Electronics", seller: "Krishna", location: "Electronics, appliances and useful gadgets", category: "Electronics", image: "/images/business-categories/electronics.jpg", verified: false },
  { name: "Raghava Menswear", seller: "Raghava", location: "Everyday menswear and occasion styles", category: "Fashion – Men", image: "/images/business-categories/fashion-men.jpg", verified: false },
  { name: "Bhanu Fashion Stores", seller: "Bhanu", location: "Sarees, ethnic wear and local styles", category: "Fashion – Women", image: "/images/business-categories/fashion-women.jpg", verified: false },
  { name: "Chinni Kids Corner", seller: "Chinni", location: "Clothing, toys and essentials for children", category: "Kids & Baby", image: "/images/business-categories/kids-baby.jpg", verified: false },
  { name: "Anu Home Furnishings", seller: "Anu", location: "Furniture, decor and home accents", category: "Home & Furniture", image: "/images/business-categories/home-furniture.jpg", verified: false },
  { name: "Annapurna Kitchenware", seller: "Annapurna", location: "Cookware, utensils and kitchen essentials", category: "Kitchen", image: "/images/business-categories/kitchen.jpg", verified: false },
  { name: "Siri Beauty Store", seller: "Siri", location: "Beauty, skincare and personal care", category: "Beauty & Personal Care", image: "/images/business-categories/beauty-personal-care.jpg", verified: false },
  { name: "Lakshmi Enterprises", seller: "Lakshmi", location: "Groceries, pantry staples and everyday essentials", category: "Grocery & Essentials", image: "/images/business-categories/grocery-essentials.jpg", verified: false },
  { name: "Padmavathi Footwear", seller: "Padmavathi", location: "Traditional styles and everyday footwear", category: "Footwear", image: "/images/business-categories/footwear.jpg", verified: false },
  { name: "Arjun Sports House", seller: "Arjun", location: "Sports equipment and fitness essentials", category: "Sports & Fitness", image: "/images/business-categories/sports-fitness.jpg", verified: false },
  { name: "Vani Books and Stationery", seller: "Vani", location: "Books, notebooks and school supplies", category: "Books & Stationery", image: "/images/business-categories/books-stationery.jpg", verified: false },
  { name: "Bala Toys Corner", seller: "Bala", location: "Games, toys and creative play", category: "Toys & Games", image: "/images/business-categories/toys-games.jpg", verified: false },
  { name: "Surya Auto Accessories", seller: "Surya", location: "Vehicle accessories and motoring essentials", category: "Automotive", image: "/images/business-categories/automotive.jpg", verified: false },
  { name: "Kanaka Durga Jewellers", seller: "Durga", location: "Traditional jewellery and local accessories", category: "Jewellery & Accessories", image: "/images/business-categories/jewellery-accessories.jpg", verified: false },
  { name: "Sri Venkateswara Handicrafts", seller: "Srinivas", location: "Handmade crafts, pottery and home accents", category: "Local & Handmade Products", image: "/images/business-categories/local-handmade-products.jpg", verified: false },
];

const demoFeaturedSellers = createDemoSellerProfiles(categories);
const demoFeaturedProducts = createDemoFeaturedProducts(categories, demoFeaturedSellers);
const allProducts = [...products, ...demoFeaturedProducts];

const homeCampaigns = [
  {
    eyebrow: "Made for everyday",
    title: "Everyday essentials, closer to home.",
    description: "Find the useful things you need from stores in your community.",
    image: "/images/business-categories/grocery-essentials.jpg",
    alt: "An Indian shopkeeper among shelves of grocery goods.",
    category: "Grocery & Essentials",
    action: "Shop essentials",
  },
  {
    eyebrow: "Style with a story",
    title: "Discover independent local style.",
    description: "Explore clothing and thoughtful finds from neighbourhood sellers.",
    image: "/images/business-categories/fashion-women.jpg",
    alt: "Colorful clothing displayed at an Indian market.",
    category: "Fashion – Women",
    action: "Explore fashion",
  },
  {
    eyebrow: "Made by hand",
    title: "Meet the makers behind your finds.",
    description: "Discover craft, care and character from independent creators.",
    image: "/images/business-categories/local-handmade-products.jpg",
    alt: "An Indian potter shaping a traditional clay vessel.",
    category: "Local & Handmade Products",
    action: "Shop handmade",
  },
  {
    eyebrow: "Neighbourhood finds",
    title: "Your next favourite is closer than you think.",
    description: "Browse useful products from stores and sellers around you.",
    image: "/images/business-categories/electronics.jpg",
    alt: "Vintage electronics and radios displayed in an Indian shop.",
    category: "Electronics",
    action: "Browse electronics",
  },
];

function HomepageCategoryCard({ category, duplicate = false }) {
  return (
    <Link
      className="category-marquee-card"
      to={`/shop?category=${encodeURIComponent(category.name)}`}
      aria-label={`Explore ${category.name}`}
      tabIndex={duplicate ? -1 : undefined}
      draggable={false}
    >
      <img src={category.image} alt="" loading="eager" decoding="async" draggable={false} />
      <span>{category.name}</span>
    </Link>
  );
}

function HomepageCategoryLane({ categories: laneCategories, direction, label }) {
  function renderCards(duplicate) {
    return laneCategories.map((category) => (
      <HomepageCategoryCard category={category} duplicate={duplicate} key={`${category.id}-${duplicate ? "copy" : "main"}`} />
    ));
  }

  return (
    <div className={`category-lane ${direction}`} role="region" aria-label={label}>
      <div className="category-track">
        <div className="category-group">{renderCards(false)}</div>
        <div className="category-group" aria-hidden="true">{renderCards(true)}</div>
      </div>
    </div>
  );
}

function HomepageCategoryMarquee() {
  const firstRow = categories.slice(0, 8);
  const secondRow = categories.slice(8);

  return (
    <div className="category-marquee" aria-label="Browse product categories">
      <HomepageCategoryLane categories={firstRow} direction="category-lane-rtl" label="Categories scrolling right to left" />
      <HomepageCategoryLane categories={secondRow} direction="category-lane-ltr" label="Categories scrolling left to right" />
    </div>
  );
}

function ServiceHighlights() {
  const services = [
    { icon: "store", title: "Local store discovery", description: "Explore businesses and categories.", to: "/businesses" },
    { icon: "search", title: "Easy product discovery", description: "Search the marketplace or browse categories.", to: "/categories" },
    { icon: "cart", title: "Simple checkout", description: "Review your basket before placing an order.", to: "/cart" },
    { icon: "package", title: "Order access", description: "View order information from your account.", to: "/orders" },
    { icon: "user", title: "Seller onboarding", description: "Create a seller profile to get started.", to: "/register/seller" },
  ];

  return (
    <section className="service-highlights" aria-label="Marketplace services">
      {services.map((service) => (
        <Link className="service-highlight" to={service.to} key={service.title}>
          <span className="service-highlight-icon"><Icon name={service.icon} size={20} /></span>
          <span><strong>{service.title}</strong><small>{service.description}</small></span>
        </Link>
      ))}
    </section>
  );
}

function PromoCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartRef = useRef(null);
  const campaign = homeCampaigns[activeIndex];

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % homeCampaigns.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused]);

  function showCampaign(direction) {
    setActiveIndex((current) => (current + direction + homeCampaigns.length) % homeCampaigns.length);
  }

  function handleTouchEnd(event) {
    if (touchStartRef.current !== null) {
      const distance = event.changedTouches[0].clientX - touchStartRef.current;
      if (Math.abs(distance) > 45) showCampaign(distance < 0 ? 1 : -1);
    }
    touchStartRef.current = null;
    setPaused(false);
  }

  return (
    <section
      className="promo-carousel"
      aria-label="Discover local businesses"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onTouchStart={(event) => {
        touchStartRef.current = event.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={handleTouchEnd}
    > 
      <div className="promo-carousel-copy" key={`campaign-${activeIndex}`}>
        <span className="eyebrow">{campaign.eyebrow}</span>
        <h2>{campaign.title}</h2>
        <p>{campaign.description}</p>
        <Link className="button primary" to={`/shop?category=${encodeURIComponent(campaign.category)}`}>
          {campaign.action}<Icon name="arrow" size={18} />
        </Link>
      </div>
      <div className="promo-carousel-image" key={`image-${activeIndex}`}>
        <img src={campaign.image} alt={campaign.alt} loading="lazy" decoding="async" />
      </div>
      <div className="promo-carousel-controls">
        <div className="promo-carousel-pagination" aria-label="Choose a campaign">
          {homeCampaigns.map((item, index) => (
            <button
              type="button"
              className={index === activeIndex ? "is-active" : ""}
              aria-label={`Show ${item.eyebrow}`}
              aria-current={index === activeIndex ? "true" : undefined}
              key={item.eyebrow}
              onClick={() => setActiveIndex(index)}
            />
          ))}
        </div>
        <div className="promo-carousel-arrows">
          <button type="button" aria-label="Previous campaign" onClick={() => showCampaign(-1)}><Icon name="arrow" size={18} className="arrow-back" /></button>
          <button type="button" aria-label="Next campaign" onClick={() => showCampaign(1)}><Icon name="arrow" size={18} /></button>
        </div>
      </div>
    </section>
  );
}

function FeaturedSellers() {
  function renderSellerCards(duplicate) {
    return businesses.map((business) => (
      <Link
        className="seller-spotlight-card"
        key={`${business.name}-${duplicate ? "copy" : "main"}`}
        to={`/business/${business.name.toLowerCase().replaceAll(" ", "-")}`}
        tabIndex={duplicate ? -1 : undefined}
        draggable={false}
      >
        <img src={business.image} alt="" loading="eager" decoding="async" draggable={false} />
        <span className="seller-spotlight-copy">
          <small>{business.category}</small>
          <strong>{business.name}</strong>
          <span className="seller-spotlight-owner">Seller: {business.seller}</span>
          <span className="seller-spotlight-description">{business.location}</span>
          <span className="seller-spotlight-link">Visit shop <Icon name="arrow" size={16} /></span>
        </span>
      </Link>
    ));
  }

  return (
    <section className="section seller-spotlight-section">
      <div className="section-head">
        <div><span className="eyebrow">People behind the products</span><h2>Featured local sellers</h2></div>
        <Link to="/businesses" className="text-link">Meet the sellers <Icon name="arrow" size={17} /></Link>
      </div>
      <div className="category-lane category-lane-rtl seller-spotlight-lane" role="region" aria-label="Featured local sellers scrolling right to left">
        <div className="category-track seller-spotlight-track">
          <div className="category-group">{renderSellerCards(false)}</div>
          <div className="category-group" aria-hidden="true">{renderSellerCards(true)}</div>
        </div>
      </div>
    </section>
  );
}

function Icon({ name, size = 20, className = "" }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></>,
    cart: <><path d="M3 3h2l2.2 10h9.9l2-7H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.5 3.5-7 8-7s7.2 2.5 8 7"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    package: <><path d="m3 7 9-4 9 4v10l-9 4-9-4Z"/><path d="m3 7 9 4 9-4M12 11v10M7.5 5l9 4"/></>,
    store: <><path d="M3 10h18l-1.6-6H4.6L3 10Z"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
    shirt: <><path d="m8 4 4 2 4-2 5 4-3 4-2-2v10H8V10l-2 2-3-4 5-4Z"/></>,
    device: <><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 5h4M11 18.5h2"/></>,
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v12h14V9M9 21v-7h6v7"/></>,
    handmade: <><path d="M12 3 14.6 9.4 21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6L12 3Z"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>,
    headset: <><path d="M4 13v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4" height="7" rx="2"/><rect x="17" y="12" width="4" height="7" rx="2"/><path d="M17 20h-5"/></>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    check: <path d="m5 12 4 4L19 6"/>,
  };
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function AnimatedMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 120 120" aria-hidden="true">
      <g className="mark-awning">
        <path className="awning-left" d="M26 10H48.67L44.67 32A15.33 15.33 0 0 1 14 32Z" />
        <path className="awning-middle" d="M48.67 10H71.33L75.33 32A15.33 15.33 0 0 1 44.67 32Z" />
        <path className="awning-right" d="M71.33 10H94L106 32A15.33 15.33 0 0 1 75.33 32Z" />
      </g>
      <g className="mark-cart">
        <path d="M22 54H33L42 90H86" />
        <path d="M37 64H100L91 84H43Z" />
        <circle cx="50" cy="102" r="6" />
        <circle cx="78" cy="102" r="6" />
      </g>
      <g className="cart-smoke">
        <circle cx="39" cy="98" r="2.5" />
        <circle cx="35" cy="94" r="1.8" />
        <circle cx="41" cy="90" r="1.3" />
      </g>
      <path className="mark-spark" d="m68 67 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
    </svg>
  );
}

function Logo({ reversed = false, splash = false }) {
  return (
    <Link className={`brand ${reversed ? "brand-reversed" : ""} ${splash ? "brand-splash" : ""}`} to="/" aria-label="GenBazaar home">
      <AnimatedMark />
      <span className="brand-word"><b>Gen</b><span>Bazaar</span></span>
    </Link>
  );
}

function IntroSplash() {
  const [visible, setVisible] = useState(() => {
    try {
      return !sessionStorage.getItem("genbazaar-intro-seen");
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!visible) return undefined;
    try {
      sessionStorage.setItem("genbazaar-intro-seen", "true");
    } catch {
      // The intro still works when browser storage is unavailable.
    }
    const timer = window.setTimeout(() => setVisible(false), 2350);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="intro-splash" aria-label="GenBazaar loading" role="status">
      <div className="intro-content">
        <Logo splash />
        <span className="intro-tagline">Discover local. Shop trusted.</span>
        <span className="intro-progress"><i /></span>
      </div>
    </div>
  );
}

function Reveal({ children, className = "", style }) {
  const [revealed, setRevealed] = useState(false);
  const revealRef = useRef(null);

  useEffect(() => {
    const element = revealRef.current;
    if (!element || !("IntersectionObserver" in window)) {
      setRevealed(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setRevealed(true);
        observer.disconnect();
      }
    }, { threshold: 0.14 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={revealRef} className={`reveal ${revealed ? "is-visible" : ""} ${className}`} style={style}>{children}</div>;
}

function Navbar({ cartCount, wishlistCount, onMenu, user }) {
  const [query, setQuery] = useState("");
  const { deliveryLocation, deliveryLocationError, persistDeliveryLocation } = useContext(MarketplaceDemoContext);
  const [city, setCity] = useState(deliveryLocation?.city ?? "");
  const [pinCode, setPinCode] = useState(deliveryLocation?.pinCode ?? "");
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryError, setDeliveryError] = useState(deliveryLocationError);
  const [deliveryInfo, setDeliveryInfo] = useState("");
  const [searchedLocation, setSearchedLocation] = useState(null);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [deliveryNotice, setDeliveryNotice] = useState("");
  const deliveryRef = useRef(null);
  const deliveryTriggerRef = useRef(null);
  const deliveryCityInputRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!deliveryOpen) return undefined;
    function handlePointerDown(event) {
      if (!deliveryRef.current?.contains(event.target)) setDeliveryOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setDeliveryOpen(false);
        deliveryTriggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [deliveryOpen]);

  useEffect(() => {
    if (!deliveryOpen) return undefined;
    const frame = window.requestAnimationFrame(() => deliveryCityInputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [deliveryOpen]);

  useEffect(() => {
    if (!deliveryNotice) return undefined;
    const timer = window.setTimeout(() => setDeliveryNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [deliveryNotice]);

  function submit(e) {
    e.preventDefault();
    navigate(`/shop${query ? `?q=${encodeURIComponent(query)}` : ""}`);
  }

  function toggleDeliveryPicker() {
    const shouldOpen = !deliveryOpen;
    setDeliveryOpen(shouldOpen);
    if (shouldOpen) {
      setCity(deliveryLocation?.city ?? "");
      setPinCode(deliveryLocation?.pinCode ?? "");
      setDeliveryError(deliveryLocationError);
      setDeliveryInfo("");
      setSearchedLocation(null);
      setDeliveryNotice("");
    }
  }

  function updateCity(event) {
    setCity(event.target.value);
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
  }

  function updatePinCode(event) {
    setPinCode(event.target.value.replace(/\D/g, "").slice(0, 6));
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
  }

  function searchLocation() {
    const error = validateDeliveryEntry(city, pinCode);
    if (error) {
      setDeliveryError(error);
      setSearchedLocation(null);
      return;
    }
    const location = { city: city.trim(), pinCode };
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(location);
  }

  function detectMyLocation() {
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
    if (!navigator.geolocation) {
      setDeliveryInfo("Location detection is unavailable. Enter your city and PIN code manually.");
      return;
    }

    setDetectingLocation(true);
    try {
      navigator.geolocation.getCurrentPosition(
        () => {
          setDetectingLocation(false);
          setDeliveryInfo("GPS location was detected, but this site cannot convert it to a city or PIN code yet. Enter them manually.");
        },
        (error) => {
          setDetectingLocation(false);
          setDeliveryInfo(error.code === 1
            ? "Location permission was denied. You can still enter your city and PIN code manually."
            : "We could not detect your location. Enter your city and PIN code manually.");
        },
        { timeout: 10000, maximumAge: 60000 }
      );
    } catch (error) {
      setDetectingLocation(false);
      setDeliveryInfo(`Could not detect your location: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  function saveLocation(event) {
    event.preventDefault();
    const error = validateDeliveryEntry(city, pinCode);
    if (error) {
      setDeliveryError(error);
      return;
    }
    const location = { city: city.trim(), pinCode };
    const saveError = persistDeliveryLocation(location);
    if (saveError) {
      setDeliveryError(saveError);
      return;
    }
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
    setDeliveryOpen(false);
    setDeliveryNotice(`Delivery location saved: ${location.city} - ${location.pinCode}`);
    deliveryTriggerRef.current?.focus();
  }

  const selectedCategory = new URLSearchParams(location.search).get("category");

  return (
    <>
    <div className="announcement">
      <p>Discover Amazing Deals <span aria-hidden="true">|</span> Supporting India's Local Businesses</p>
      <nav aria-label="Quick links">
        <Link to="/register/seller">Become a Seller</Link>
        <Link to="/orders">Track Order</Link>
        <a href="#contact">Customer Support</a>
        <label className="announcement-language">
          <span className="visually-hidden">Language</span>
          <select aria-label="Language">
            <option value="en">EN</option>
            <option value="hi" disabled>हिन्दी (coming soon)</option>
          </select>
          <Icon name="chevron" size={12} />
        </label>
      </nav>
    </div>
    <header className={`navbar ${location.pathname === "/" ? "is-home" : ""}`}>
      <div className="nav-inner">
        <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Open menu"><Icon name="menu" /></button>
        <Logo />
        <form className="nav-search" onSubmit={submit}>
          <Icon name="search" size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for products, brands and local stores..." aria-label="Search products, brands and local stores" />
          <button className="search-submit" type="submit" aria-label="Search"><Icon name="arrow" size={18} /></button>
        </form>
        <div className="delivery-location" ref={deliveryRef}>
          <button
            ref={deliveryTriggerRef}
            className={`delivery-location-trigger ${deliveryLocation ? "has-location" : ""}`}
            type="button"
            onClick={toggleDeliveryPicker}
            aria-expanded={deliveryOpen}
            aria-controls="delivery-location-form"
            aria-haspopup="dialog"
            aria-label={deliveryLocation ? `Deliver to ${deliveryLocation.city}, ${deliveryLocation.pinCode}` : "Choose your delivery location"}
          >
            <Icon name="pin" size={18} />
            <span>
              <small>Deliver to</small>
              <strong>{deliveryLocation ? `${deliveryLocation.city} - ${deliveryLocation.pinCode}` : "Choose your location"}</strong>
            </span>
            {deliveryLocation && <small className="delivery-change-label">Change</small>}
            <Icon name="chevron" size={14} />
          </button>
          <form
            className={`delivery-popover ${deliveryOpen ? "is-open" : ""}`}
            id="delivery-location-form"
            role="dialog"
            aria-hidden={!deliveryOpen}
            aria-labelledby="delivery-location-title"
            inert={!deliveryOpen}
            noValidate
            onSubmit={saveLocation}
          >
            <div className="delivery-popover-heading">
              <span className="delivery-popover-icon"><Icon name="pin" size={18} /></span>
              <span>
                <strong id="delivery-location-title">Choose your delivery location</strong>
                <small>Enter your location to see products and offers available near you.</small>
              </span>
            </div>
            <div className="delivery-fields">
              <div>
                <label htmlFor="delivery-city-input">District / City</label>
                <input
                  ref={deliveryCityInputRef}
                  autoComplete="address-level2"
                  id="delivery-city-input"
                  onChange={updateCity}
                  placeholder="Enter district or city"
                  value={city}
                  aria-invalid={Boolean(deliveryError)}
                  aria-describedby={deliveryError ? "delivery-location-error" : undefined}
                />
              </div>
              <div>
                <label htmlFor="delivery-pin-input">PIN code</label>
                <input
                  autoComplete="postal-code"
                  id="delivery-pin-input"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={updatePinCode}
                  pattern="[1-9][0-9]{5}"
                  placeholder="6-digit PIN"
                  value={pinCode}
                  aria-invalid={Boolean(deliveryError)}
                  aria-describedby={deliveryError ? "delivery-location-error" : undefined}
                />
              </div>
            </div>
            <p className="delivery-manual-note">Automatic location suggestions are not configured. Enter your city and PIN code manually.</p>
            <div className="delivery-popover-actions">
              <button className="delivery-tool-button" type="button" onClick={detectMyLocation} disabled={detectingLocation}>
                <Icon name="pin" size={16} />{detectingLocation ? "Detecting..." : "Detect My Location"}
              </button>
              <button className="delivery-tool-button" type="button" onClick={searchLocation}>
                <Icon name="search" size={16} />Search location
              </button>
            </div>
            {searchedLocation && (
              <div className="delivery-search-result" role="status">
                <span className="delivery-search-result-icon"><Icon name="pin" size={16} /></span>
                <span><strong>{searchedLocation.city} - {searchedLocation.pinCode}</strong><small>Entered manually</small></span>
                <Icon name="check" size={17} />
              </div>
            )}
            {deliveryInfo && <p className="delivery-info" role="status">{deliveryInfo}</p>}
            {deliveryError && <p className="delivery-error" id="delivery-location-error" role="alert">{deliveryError}</p>}
            <button className="button primary delivery-save-button" type="submit">Save Location</button>
          </form>
          {deliveryNotice && <div className="delivery-success" role="status"><Icon name="check" size={16} />{deliveryNotice}</div>}
        </div>
        <nav className="nav-actions" aria-label="Your account and shopping">
          <Link className="nav-action" to={user ? `/${user.role === "customer" ? "account" : user.role}` : "/login/customer"} aria-label={user ? `${user.name}'s account` : "Account"}>
            <Icon name="user" /><span>Account</span>
          </Link>
          <Link className="nav-action" to="/wishlist" aria-label={`Wishlist with ${wishlistCount} items`}>
            <span className="nav-action-icon"><Icon name="heart" /><i key={`wishlist-${wishlistCount}`}>{wishlistCount}</i></span><span>Wishlist</span>
          </Link>
          <Link className="nav-action" to="/orders" aria-label="Orders">
            <Icon name="package" /><span>Orders</span>
          </Link>
          <Link className="nav-action" to="/cart" aria-label={`Cart with ${cartCount} items`}>
            <span className="nav-action-icon cart-icon-bounce" key={`icon-${cartCount}`}><Icon name="cart" /><i key={`count-${cartCount}`}>{cartCount}</i></span><span>Cart</span>
          </Link>
        </nav>
      </div>
    </header>
    <nav className="category-navigation" aria-label="Shop categories">
      <div className="category-navigation-inner">
        <Link className={`category-navigation-link ${location.pathname === "/categories" ? "is-active" : ""}`} to="/categories">All Categories</Link>
        {categories.map((category) => {
          const isActive = location.pathname === "/shop" && selectedCategory === category.name;
          const label = category.id === "jewellery-accessories" ? "Jewellery" : category.name;
          return (
            <Link
              className={`category-navigation-link ${isActive ? "is-active" : ""}`}
              to={`/shop?category=${encodeURIComponent(category.name)}`}
              key={category.id}
              aria-current={isActive ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
    </>
  );
}

function Drawer({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Mobile navigation">
        <div className="drawer-head"><Logo /><button className="icon-btn" onClick={onClose} aria-label="Close menu">×</button></div>
        <nav>
          <NavLink to="/" onClick={onClose}>Home</NavLink>
          <NavLink to="/shop" onClick={onClose}>Shop</NavLink>
          <NavLink to="/categories" onClick={onClose}>Categories</NavLink>
          <NavLink to="/businesses" onClick={onClose}>Local businesses</NavLink>
          <NavLink to="/seller" onClick={onClose}>Preview seller workspace</NavLink>
          <NavLink to="/admin" onClick={onClose}>Preview admin workspace</NavLink>
        </nav>
      </aside>
    </div>
  );
}

function ProductCard({ product, onAdd, isWishlisted, onToggleWishlist, index = 0 }) {
  const [added, setAdded] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(!product.image);
  const addTimer = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => () => window.clearTimeout(addTimer.current), []);

  function handleAdd() {
    onAdd(product, 1, cardRef.current?.querySelector(".product-image-primary"));
    setAdded(true);
    window.clearTimeout(addTimer.current);
    addTimer.current = window.setTimeout(() => setAdded(false), 1100);
  }

  function tiltCard(event) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--tilt-x", `${-y * 9}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${x * 11}deg`);
  }

  function resetTilt(event) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <Reveal className="product-reveal" style={{ "--reveal-delay": `${(index % 4) * 70}ms` }}>
      <article ref={cardRef} className="product-card" onPointerMove={tiltCard} onPointerLeave={resetTilt}>
        <div className={`product-image ${imageLoaded ? "is-loaded" : "is-loading"} ${product.hoverImage ? "has-hover-image" : ""}`}>
          {product.image ? (
            <Link className="product-photo" to={`/product/${product.id}`} viewTransition style={{ viewTransitionName: `product-image-${product.id}` }} aria-label={`View ${product.name}`}>
              <img className="product-image-primary" src={product.image} alt={product.name} loading="lazy" onLoad={() => setImageLoaded(true)} onError={() => setImageLoaded(true)} />
              {product.hoverImage && <img className="product-image-alternate" src={product.hoverImage} alt="" aria-hidden="true" loading="lazy" />}
            </Link>
          ) : (
            <div className="product-photo product-photo-placeholder">Product photo unavailable</div>
          )}
          <button type="button" className={`wish ${isWishlisted ? "is-active" : ""}`} aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${isWishlisted ? "from" : "to"} wishlist`} aria-pressed={isWishlisted} onClick={() => onToggleWishlist(product.id)}>
            <Icon name="heart" size={18} />
          </button>
        </div>
        <div className="product-info">
          <span className="seller-name">{product.seller}</span>
          <Link to={`/product/${product.id}`} viewTransition><h3>{product.name}</h3></Link>
          <div className="product-row"><strong>₹{product.price.toLocaleString("en-IN")}</strong><button className={`add-to-cart ${added ? "is-added" : ""}`} onClick={handleAdd}>{added ? "Added ✓" : "Add to cart"}</button></div>
        </div>
      </article>
    </Reveal>
  );
}

function CategoryCard({ category }) {
  return (
    <Link className="category-card" to={`/shop?category=${encodeURIComponent(category.name)}`}>
      <span className="category-photo-wrap"><img src={category.image} alt="" loading="lazy" /></span>
      <h3>{category.name}</h3>
    </Link>
  );
}

function Home({ onAdd, wishlist, onToggleWishlist }) {
  return (
    <main>
      <section className="hero">
        <div className="hero-art">
          <img className="hero-lifestyle-image" src="/images/business-categories/grocery-essentials.jpg" alt="An Indian shopkeeper serving customers from a local grocery store." fetchPriority="high" />
          <span className="hero-caption">Local finds, a little closer to home.</span>
          <span className="hero-photo-tag"><Icon name="store" size={15} /> Local stores, thoughtfully connected</span>
        </div>
        <div className="hero-copy">
          <div className="hero-brand-lockup"><Logo /></div>
          <span className="eyebrow">Your community, all in one place</span>
          <h1>Your Neighbourhood.<br /><em>Your Marketplace.</em></h1>
          <h2 className="hero-supporting-heading">Discover Local. Shop Smart.</h2>
          <p>Explore trusted local stores, discover amazing products and support the small businesses around you. Everything you need, closer to home.</p>
          <nav className="hero-category-shortcuts" aria-label="Popular categories">
            <Link to={`/shop?category=${encodeURIComponent("Grocery & Essentials")}`}><Icon name="store" size={18} /><span>Grocery</span></Link>
            <Link to={`/shop?category=${encodeURIComponent("Fashion – Women")}`}><Icon name="shirt" size={18} /><span>Fashion</span></Link>
            <Link to={`/shop?category=${encodeURIComponent("Electronics")}`}><Icon name="device" size={18} /><span>Electronics</span></Link>
            <Link to={`/shop?category=${encodeURIComponent("Home & Furniture")}`}><Icon name="home" size={18} /><span>Home essentials</span></Link>
            <Link to={`/shop?category=${encodeURIComponent("Local & Handmade Products")}`}><Icon name="handmade" size={18} /><span>Local products</span></Link>
          </nav>
          <p className="hero-brand-statement">Empowering Local Businesses <span aria-hidden="true">|</span> Connecting Communities <span aria-hidden="true">|</span> Delivering Happiness</p>
          <div className="hero-actions">
            <Link className="button primary" to="/shop">Start Shopping <Icon name="arrow" /></Link>
            <Link className="button secondary" to="/categories">Explore Categories</Link>
          </div>
        </div>
      </section>

      <ServiceHighlights />

      <Reveal><section className="section categories-section">
        <div className="section-head">
          <div><span className="eyebrow">Find your next favourite</span><h2>Shop by category</h2><p>Explore the stores and products that make your neighbourhood unique.</p></div>
          <Link to="/categories" className="text-link">All categories <Icon name="arrow" size={17} /></Link>
        </div>
        <HomepageCategoryMarquee />
      </section></Reveal>

      <Reveal><FeaturedSellers /></Reveal>

      <Reveal><FeaturedProducts categories={categories} products={products} demoProducts={demoFeaturedProducts} businesses={businesses} onAdd={onAdd} wishlist={wishlist} onToggleWishlist={onToggleWishlist} /></Reveal>

    </main>
  );
}

function Shop({ onAdd, wishlist, onToggleWishlist }) {
  const { search } = useLocation();
  const searchParams = new URLSearchParams(search);
  const [category, setCategory] = useState(() => {
    const requestedCategory = searchParams.get("category");
    return categories.some((item) => item.name === requestedCategory) ? requestedCategory : "All";
  });
  const searchTerm = (searchParams.get("q") ?? "").trim().toLocaleLowerCase();

  useEffect(() => {
    const requestedCategory = searchParams.get("category");
    setCategory(categories.some((item) => item.name === requestedCategory) ? requestedCategory : "All");
  }, [search]);

  const visible = products.filter((product) => {
    const matchesCategory = category === "All" || product.category === category;
    const matchesSearch = !searchTerm || `${product.name} ${product.seller} ${product.category}`.toLocaleLowerCase().includes(searchTerm);
    return matchesCategory && matchesSearch;
  });
  return (
    <main className="inner-page">
      <div className="page-heading"><div><span className="eyebrow">Marketplace</span><h1>Shop local</h1></div><span>{visible.length} products</span></div>
      <div className="shop-layout">
        <aside className="filters"><h2>Categories</h2>{["All", ...categories.map((item) => item.name)].map((item) => <button className={category === item ? "active" : ""} key={item} onClick={() => setCategory(item)}>{item}</button>)}</aside>
        <section><div className="sort-bar"><span>{visible.length} results</span><select aria-label="Sort products"><option>Recommended</option><option>Price: low to high</option><option>Price: high to low</option></select></div>{visible.length > 0 ? <div className="product-grid listing">{visible.map((product, index) => <ProductCard key={product.id} product={product} onAdd={onAdd} index={index} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />)}</div> : <div className="empty-state compact"><h2>No matching products found</h2><p>Try a different product, seller or category name.</p><Link className="button primary" to="/shop">Browse all products</Link></div>}</section>
      </div>
    </main>
  );
}

function Categories() {
  return (
    <main className="inner-page"><div className="page-heading"><div><span className="eyebrow">Find your next favourite</span><h1>Shop by category</h1></div><span>{categories.length} categories</span></div><div className="category-grid page-categories">{categories.map((category) => <CategoryCard category={category} key={category.id} />)}</div></main>
  );
}

function Businesses() {
  return (
    <main className="inner-page"><div className="page-heading"><div><span className="eyebrow">Community</span><h1>Local businesses</h1></div><span>{businesses.length} businesses</span></div><div className="business-grid">{businesses.map((business) => <Link className="business-card" key={business.name} to={`/business/${business.name.toLowerCase().replaceAll(" ", "-")}`}><div className="business-cover"><img src={business.image} alt="" /></div><div className="business-info"><span className="business-mark">{business.name[0]}</span><h3>{business.name} {business.verified && <i>✓</i>}</h3><p>{business.location}</p><span className="business-category">{business.category}</span></div></Link>)}</div></main>
  );
}

function ProductDetails({ onAdd, wishlist, onToggleWishlist }) {
  const { id } = useParams();
  const product = allProducts.find((item) => item.id === Number(id)) || products[0];
  const sellerProfile = businesses.find((business) => business.name === product.seller);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const addTimer = useRef(null);
  const galleryRef = useRef(null);

  useEffect(() => () => window.clearTimeout(addTimer.current), []);

  function handleAdd() {
    onAdd(product, quantity, galleryRef.current?.querySelector("img"));
    setAdded(true);
    window.clearTimeout(addTimer.current);
    addTimer.current = window.setTimeout(() => setAdded(false), 1100);
  }

  return (
    <main className="inner-page product-detail">
      <div ref={galleryRef} className="detail-gallery" style={{ viewTransitionName: `product-image-${product.id}` }}>
        {product.image ? <img src={product.image} alt={product.name} /> : <div className="detail-image-placeholder">Product photo unavailable</div>}
        <button type="button" className={`wish ${wishlist.includes(product.id) ? "is-active" : ""}`} aria-label={`${wishlist.includes(product.id) ? "Remove" : "Add"} ${product.name} ${wishlist.includes(product.id) ? "from" : "to"} wishlist`} aria-pressed={wishlist.includes(product.id)} onClick={() => onToggleWishlist(product.id)}><Icon name="heart" size={18} /></button>
      </div>
      <div className="detail-info">
        <span className="eyebrow">{product.category}</span>
        <h1>{product.name}</h1>
        <p className="detail-seller">{product.seller} {sellerProfile?.verified && <i>✓</i>}</p>
        <strong className="detail-price">₹{product.price.toLocaleString("en-IN")}</strong>
        <span key={quantity} className="quantity-price" aria-live="polite">Total for {quantity}: ₹{(product.price * quantity).toLocaleString("en-IN")}</span>
        <p className="detail-description">Thoughtfully selected from an independent local business. Availability and delivery details can be confirmed directly with the seller.</p>
        <div className="quantity-row"><span>Quantity</span><div><button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button><b>{quantity}</b><button onClick={() => setQuantity(quantity + 1)}>+</button></div></div>
        <button className={`button primary wide ${added ? "is-added" : ""}`} onClick={handleAdd}>{added ? "Added to cart ✓" : "Add to cart"}</button>
        <Link className="store-link" to={`/business/${product.sellerSlug || product.seller.toLowerCase().replaceAll(" ", "-")}`}>View {product.seller} store <Icon name="arrow" /></Link>
      </div>
    </main>
  );
}

function Cart({ cart, setCart }) {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  function change(id, delta) { setCart((items) => items.map((item) => item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item)); }
  return (
    <main className="inner-page cart-page"><div className="page-heading"><div><span className="eyebrow">Your basket</span><h1>Shopping cart</h1></div></div>{cart.length === 0 ? <section className="empty-cart" aria-labelledby="cart-empty-title"><div className="empty-cart-illustration" aria-hidden="true"><span className="empty-cart-orbit" /><span className="empty-cart-package empty-cart-package-one" /><span className="empty-cart-package empty-cart-package-two" /><span className="empty-cart-spark">✦</span><span className="empty-cart-symbol"><Icon name="cart" size={62} /></span></div><span className="eyebrow">Room for a local find</span><h2 id="cart-empty-title">Your cart is ready for something lovely.</h2><p>Discover thoughtful products from independent makers and nearby businesses.</p><Link className="button primary" to="/shop">Start shopping <Icon name="arrow" /></Link></section> : <div className="cart-layout"><div className="cart-items">{cart.map((item) => <article className="cart-item" key={item.id}>{item.image ? <img src={item.image} alt={item.name} /> : <div className="cart-item-image-placeholder" role="img" aria-label={`Product photo not available for ${item.name}`}>Photo coming soon</div>}<div><span>{item.seller}</span><h2>{item.name}</h2><div className="quantity-row compact"><button onClick={() => change(item.id, -1)}>−</button><b>{item.quantity}</b><button onClick={() => change(item.id, 1)}>+</button></div></div><strong className="cart-item-price" key={item.price * item.quantity}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</strong><button className="remove" onClick={() => setCart((items) => items.filter((entry) => entry.id !== item.id))}>Remove</button></article>)}</div><aside className="order-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong key={total} className="cart-item-price">₹{total.toLocaleString("en-IN")}</strong></div><div><span>Delivery</span><span>Calculated at checkout</span></div><Link className="button primary wide" to="/checkout">Proceed to checkout</Link></aside></div>}</main>
  );
}

function Wishlist({ wishlist, onAdd, onToggleWishlist }) {
  const savedProducts = allProducts.filter((product) => wishlist.includes(product.id));

  return (
    <main className="inner-page wishlist-page">
      <div className="page-heading"><div><span className="eyebrow">Saved for later</span><h1>Your wishlist</h1></div><span>{savedProducts.length} {savedProducts.length === 1 ? "item" : "items"}</span></div>
      {savedProducts.length ? (
        <div className="product-grid">
          {savedProducts.map((product, index) => <ProductCard key={product.id} product={product} onAdd={onAdd} index={index} isWishlisted onToggleWishlist={onToggleWishlist} />)}
        </div>
      ) : (
        <section className="empty-wishlist" aria-labelledby="wishlist-empty-title">
          <div className="wishlist-illustration" aria-hidden="true">
            <span className="wishlist-orbit" />
            <span className="wishlist-spark wishlist-spark-one">✦</span>
            <span className="wishlist-spark wishlist-spark-two">✧</span>
            <span className="wishlist-floating-heart"><Icon name="heart" size={28} /></span>
            <span className="wishlist-heart"><Icon name="heart" size={68} /></span>
          </div>
          <span className="eyebrow">A little space for lovely things</span>
          <h2 id="wishlist-empty-title">Your wishlist is waiting.</h2>
          <p>Save the local finds you love and they’ll be here when you’re ready.</p>
          <Link className="button primary" to="/shop">Explore the marketplace <Icon name="arrow" /></Link>
        </section>
      )}
    </main>
  );
}

function Checkout({ cart }) {
  const [placed, setPlaced] = useState(false);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (placed) return <main className="inner-page"><div className="empty-state success"><span>✓</span><h1>Order confirmed</h1><p>Your order placement flow has been completed. Payment is not collected by this demo.</p><Link className="button primary" to="/shop">Continue shopping</Link></div></main>;
  return (
    <main className="inner-page checkout"><div className="page-heading"><div><span className="eyebrow">Checkout</span><h1>Delivery details</h1></div></div><div className="checkout-layout"><form onSubmit={(e) => { e.preventDefault(); setPlaced(true); }}><label>Full name<input required placeholder="Your name" /></label><label>Mobile number<input required type="tel" placeholder="+91" /></label><label>Delivery address<textarea required placeholder="House, street and area" /></label><fieldset><legend>Delivery option</legend><label><input type="radio" name="delivery" defaultChecked /> Seller delivery</label><label><input type="radio" name="delivery" /> Customer pickup</label></fieldset><button className="button primary wide" type="submit">Place order</button><p className="payment-note">Payment gateway not configured. This order flow uses a confirmation placeholder.</p></form><aside className="order-summary"><h2>Your order</h2>{cart.map((item) => <div key={item.id}><span>{item.name} × {item.quantity}</span><strong>₹{(item.price * item.quantity).toLocaleString("en-IN")}</strong></div>)}<hr/><div><span>Total</span><strong>₹{total.toLocaleString("en-IN")}</strong></div></aside></div></main>
  );
}

function BusinessProfile({ onAdd, wishlist, onToggleWishlist }) {
  const { slug } = useParams();
  const demoBusiness = demoFeaturedSellers.find((item) => item.name.toLowerCase().replaceAll(" ", "-") === slug);
  const business = businesses.find((item) => item.name.toLowerCase().replaceAll(" ", "-") === slug) || demoBusiness || businesses[0];
  const storeProducts = demoBusiness
    ? demoFeaturedProducts.filter((product) => product.seller === demoBusiness.name)
    : products;
  return (
    <main>
      <section className="store-hero"><img src={business.image} alt="" /><div className="store-overlay"><span className="business-mark">{business.name[0]}</span><h1>{business.name} {business.verified && <i>✓</i>}</h1><p>{business.location} · {business.category}</p>{demoBusiness && <small className="demo-store-label">Demo seller profile · sample location</small>}</div></section>
      <div className="inner-page store-page"><div className="store-about"><div><span className="eyebrow">About the business</span><h2>A local maker with a distinct point of view</h2><p>Explore available products and learn more about this independent local business.</p></div><aside><h3>Store details</h3><p><b>Location</b><br />{business.location}</p><p><b>Verification</b><br />{business.verified ? "Verified business" : "Verification pending"}</p></aside></div><div className="section-head"><div><span className="eyebrow">Collection</span><h2>Available products</h2></div></div><div className="product-grid">{storeProducts.map((product, index) => <ProductCard key={product.id} product={product} onAdd={onAdd} index={index} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />)}</div></div>
    </main>
  );
}

function AuthPage({ mode, onAuthenticated }) {
  const { role: routeRole = "customer" } = useParams();
  const role = ["customer", "seller", "admin"].includes(routeRole) ? routeRole : "customer";
  const register = mode === "register";
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  let sellerDraft = null;
  let sellerDraftError = "";
  if (register && role === "seller") {
    try {
      sellerDraft = sellerService.getDraft();
    } catch (error) {
      sellerDraftError = error instanceof Error ? error.message : "Could not read the seller draft.";
    }
  }
  const roleInfo = {
    customer: { title: "Welcome back", subtitle: "Sign in to find your local favourites and manage your orders.", icon: "01" },
    seller: { title: "Welcome back, seller", subtitle: "Sign in to manage your business, products and orders.", icon: "02" },
    admin: { title: "Administrator sign in", subtitle: "Secure access for GenBazaar marketplace operations.", icon: "03" },
  }[role];
  const roleNames = { customer: "Customer", seller: "Seller", admin: "Admin" };

  async function submitSellerRegistration(payload) {
    if (!sellerService.isDemoEmailVerified(payload.account.email)) {
      throw new Error("Verify your account email with an OTP before creating your seller account.");
    }
    const account = await registerDemoUser({
      name: payload.account.name,
      email: payload.account.email,
      password: payload.account.password,
      role: "seller",
      sellerType: payload.sellerType,
      selectedProductTypes: payload.selectedProductTypes,
      sellerChecklistAcknowledged: payload.sellerChecklistAcknowledged,
      sellerDeclarationAccepted: payload.sellerDeclarationAccepted,
      agreementAcceptance: payload.agreementAcceptance,
    });
    const submission = await sellerService.submitVerification({
      sellerId: account.id,
      sellerName: account.name,
      email: account.email,
      sellerType: payload.sellerType,
      selectedProductTypes: payload.selectedProductTypes,
      conditionalIds: payload.conditionalIds,
      uploadedFiles: payload.uploadedFiles,
      optionalDocuments: payload.optionalDocuments,
      agreementAcceptance: payload.agreementAcceptance,
      emailVerified: payload.emailVerified,
    });
    const updatedAccount = updateDemoSellerVerificationStatus(account.id, submission.status);
    let draftWarning = "";
    try {
      sellerService.clearDraft();
    } catch (error) {
      draftWarning = error instanceof Error ? `The saved draft could not be cleared: ${error.message}` : "The saved draft could not be cleared.";
    }
    onAuthenticated({ ...updatedAccount, selectedProductTypes: payload.selectedProductTypes, draftWarning });
    navigate("/seller/verification");
    return { message: "Demo submission received. Documents are pending review; files are not uploaded or stored." };
  }

  return (
    <main className="auth-page">
      <div className={`auth-showcase auth-showcase-${role}`}>
        <Logo reversed />
        <span className="eyebrow">One marketplace, your workspace</span>
        <h1>{role === "customer" ? <>Find your<br /><em>local favourite.</em></> : role === "seller" ? <>Grow your<br /><em>local business.</em></> : <>Keep local<br /><em>commerce thriving.</em></>}</h1>
        <p>{role === "customer" ? "Discover thoughtful products and the independent people behind them." : role === "seller" ? "Everything you need to bring your products to the GenBazaar community." : "A clear view of marketplace operations, seller verification and customer care."}</p>
        <div className="showcase-orbit"><AnimatedMark /><span>{roleInfo.icon}</span></div>
      </div>
      <section className="auth-panel">
        <span className="eyebrow">{register ? "Join GenBazaar" : "Your GenBazaar account"}</span>
        <h2>{register ? role === "seller" ? "Create your seller account" : "Create your account" : roleInfo.title}</h2>
        <p>{register ? "Choose how you would like to get started." : roleInfo.subtitle}</p>
        <p className="demo-auth-warning">Demo authentication: accounts stay in this browser only. Do not use a real password. This is not secure for production.</p>
        <div className="role-picker" aria-label="Choose account type">
          {Object.entries(roleNames).map(([key, label]) => (
            <Link key={key} className={role === key ? "selected" : ""} to={`/${register ? "register" : "login"}/${key}`} aria-current={role === key ? "page" : undefined}>
              <span>{label}</span><small>{key === "customer" ? "Shop local" : key === "seller" ? "Manage a store" : "Operations"}</small>
            </Link>
          ))}
        </div>
        {register && role === "seller" ? (
          <>
            {sellerDraftError && <p className="auth-feedback" role="alert">{sellerDraftError}</p>}
            <SellerVerificationForm initialDraft={sellerDraft} submitLabel="Create seller account and submit" onSubmit={submitSellerRegistration}>
            <label>Full name<input name="name" required autoComplete="name" placeholder="Your name" defaultValue={sellerDraft?.account?.name || ""} /></label>
            <label>Email address<input name="email" required type="email" autoComplete="email" placeholder="you@example.com" defaultValue={sellerDraft?.account?.email || ""} /></label>
            <label>Password<input name="password" required minLength={8} type="password" autoComplete="new-password" placeholder="At least 8 characters" /></label>
            </SellerVerificationForm>
          </>
        ) : (
          <form onSubmit={async (event) => {
            event.preventDefault();
            setFeedback("");
            setSubmitting(true);
            try {
              const formData = new FormData(event.currentTarget);
              const account = register
                ? await registerDemoUser({
                  name: String(formData.get("name") || ""),
                  email: String(formData.get("email") || ""),
                  password: String(formData.get("password") || ""),
                  role,
                })
                : await signInDemoUser({
                  email: String(formData.get("email") || ""),
                  password: String(formData.get("password") || ""),
                  role,
                });
              onAuthenticated(account);
              navigate(role === "customer" ? "/account" : `/${role}`);
            } catch (error) {
              setFeedback(error instanceof Error ? error.message : "Could not complete the account request.");
            } finally {
              setSubmitting(false);
            }
          }}>
            {register && <label>Full name<input name="name" required autoComplete="name" placeholder="Your name" /></label>}
            <label>Email address<input name="email" required type="email" autoComplete="email" placeholder="you@example.com" /></label>
            <label>Password<input name="password" required minLength={8} type="password" autoComplete={register ? "new-password" : "current-password"} placeholder={register ? "At least 8 characters" : "Enter your password"} /></label>
            {!register && <div className="auth-extra"><Link to="/forgot-password">Forgot password?</Link></div>}
            <button className="button primary wide" type="submit" disabled={submitting}>{submitting ? "Please wait…" : register ? "Create account" : `Sign in as ${roleNames[role].toLowerCase()}`}</button>
            {feedback && <p className="auth-feedback" role="alert">{feedback}</p>}
          </form>
        )}
        {role !== "customer" && <Link className="auth-preview-link" to={`/${role}`}><span>Just looking around?</span><b>Preview {role} workspace without signing in <Icon name="arrow" size={16} /></b></Link>}
        <div className="auth-switch">{register ? "Already have an account?" : "New to GenBazaar?"} <Link to={`/${register ? "login" : "register"}/${role}`}>{register ? "Sign in" : "Create an account"}</Link></div>
        <Link className="back-market" to="/">← Back to marketplace</Link>
      </section>
    </main>
  );
}

function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <main className="forgot-page">
      <section className="auth-panel">
        <Logo />
        <span className="eyebrow">Account support</span>
        <h2>Reset your password</h2>
        <p>Enter your email address and we’ll help you get back into your account.</p>
        {submitted ? (
          <p className="auth-feedback" role="status">Password reset is not connected to an authentication service yet.</p>
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
            <label>Email address<input required type="email" autoComplete="email" placeholder="you@example.com" /></label>
            <button className="button primary wide" type="submit">Continue</button>
          </form>
        )}
        <Link className="back-market" to="/login/customer">← Back to sign in</Link>
      </section>
    </main>
  );
}

function Account({ user, onSignOut }) {
  return <Workspace title="My account" subtitle="Profile, addresses and order history" role="customer" nav={[["My profile","/account"],["My addresses","/account"],["My orders","/orders"],["My reviews","/account"]]} user={user} onSignOut={onSignOut}><div className="account-grid"><section className="panel"><h2>Profile details</h2><label>Full name<input defaultValue={user?.name || ""} readOnly /></label><label>Email<input type="email" defaultValue={user?.email || ""} readOnly /></label><button className="button primary" onClick={onSignOut}>Sign out</button></section><section className="panel"><h2>Recent orders</h2><div className="empty-state compact"><p>No orders are available for this account.</p></div></section></div></Workspace>;
}

function Workspace({ title, subtitle, role, nav, children, user, onSignOut }) {
  const activeUser = user?.role === role ? user : null;
  return (
    <main className={`workspace ${role}`}><aside className="workspace-sidebar"><Link className="workspace-brand" to="/">← Marketplace</Link><h2>{role === "seller" ? "Seller portal" : role === "admin" ? "Admin portal" : "My account"}</h2><nav>{nav.map(([label, path]) => <NavLink key={label} to={path}>{label}</NavLink>)}</nav></aside><section className="workspace-main"><header><div><span className="eyebrow">{role} workspace</span><h1>{title}</h1><p>{subtitle}</p></div><div className="workspace-session">{activeUser ? <><span>Signed in as <b>{activeUser.name}</b></span><button className="button secondary" onClick={onSignOut}>Sign out</button></> : <><span>Preview mode · no sign-in required</span><Link to={`/login/${role}`}>Sign in</Link></>}</div></header>{children}</section></main>
  );
}

function SellerDashboard({ user, onSignOut }) {
  const nav = [["Overview","/seller"],["Business profile","/seller/profile"],["Verification","/seller/verification"],["Products","/seller/products"],["Inventory","/seller/inventory"],["Orders","/seller/orders"],["Subscription","/seller/subscription"]];
  const metrics = [["Products","—"],["Active products","—"],["Orders","—"],["Pending","—"]];
  return <Workspace title="Good morning" subtitle="Manage your local business" role="seller" nav={nav} user={user} onSignOut={onSignOut}><div className="stat-grid">{metrics.map(([label, value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong><small>Available after data is connected</small></article>)}</div><div className="workspace-grid"><section className="panel"><h2>Recent orders</h2><div className="empty-state compact"><p>No orders yet.</p></div></section><section className="panel"><h2>Store readiness</h2><div className="progress"><span style={{width:"25%"}} /></div><p>Complete your business profile and verification to prepare your store.</p><Link className="text-link" to="/seller/profile">Continue setup <Icon name="arrow" /></Link></section></div></Workspace>;
}

function SellerPage({ view, user, onSignOut }) {
  const titles = { profile:["Business profile","Keep store information accurate"], verification:["Seller verification","Review or submit verification information"], products:["Product management","Create and manage your catalogue"], inventory:["Inventory","Track available stock"], orders:["Orders","Manage received orders"], subscription:["Subscription","Review the available subscription status"] };
  const [title, subtitle] = titles[view] || ["Seller portal","Manage your business"];
  const nav = [["Overview","/seller"],["Business profile","/seller/profile"],["Verification","/seller/verification"],["Products","/seller/products"],["Inventory","/seller/inventory"],["Orders","/seller/orders"],["Subscription","/seller/subscription"]];
  const content = view === "products"
    ? <SellerProductManagement user={user} />
    : view === "verification"
      ? <SellerVerificationStatusPage user={user} />
      : <section className="panel"><h2>{title}</h2><div className="empty-state compact"><p>Backend data is required to manage this section.</p></div></section>;
  return <Workspace title={title} subtitle={subtitle} role="seller" nav={nav} user={user} onSignOut={onSignOut}>{content}</Workspace>;
}

function useSellerSubmissions() {
  return useSyncExternalStore(sellerService.subscribe, sellerService.getSubmissions, sellerService.getSubmissions);
}

function VerificationStatusBadge({ status }) {
  const label = VERIFICATION_STATUSES[status] || VERIFICATION_STATUSES.not_submitted;
  const tone = status === "approved" ? "approved" : status === "rejected" ? "rejected" : status === "changes_requested" ? "changes" : "pending";
  return <Badge tone={tone}>{status === "approved" ? `${label} (demo)` : label}</Badge>;
}

function SellerVerificationStatusPage({ user }) {
  const submissions = useSellerSubmissions();
  const [showResubmission, setShowResubmission] = useState(false);
  const submission = submissions.find((item) => item.sellerId === user?.id);
  const status = submission?.status || user?.verificationStatus || "not_submitted";

  if (user?.role !== "seller") {
    return <section className="panel"><h2>Seller verification</h2><p>Sign in as a seller to view or submit your verification documents.</p><Link className="button primary" to="/login/seller">Seller sign in</Link></section>;
  }

  async function submitResubmission(payload) {
    const updated = await sellerService.submitVerification({
      sellerId: user.id,
      sellerName: user.name,
      email: user.email,
      sellerType: payload.sellerType,
      selectedProductTypes: payload.selectedProductTypes,
      conditionalIds: payload.conditionalIds,
      uploadedFiles: payload.uploadedFiles,
      optionalDocuments: payload.optionalDocuments,
      agreementAcceptance: payload.agreementAcceptance,
      email: payload.email,
      emailVerified: payload.emailVerified,
    });
    updateDemoSellerVerificationStatus(user.id, updated.status, updated.reviewReason, {
      sellerType: updated.sellerType,
      selectedProductTypes: updated.selectedProductTypes,
      sellerAgreementAcceptance: updated.agreementAcceptance,
    });
    return { message: "Demo submission received. Files are not uploaded or stored." };
  }

  return (
    <div className="seller-verification-page">
      <section className="panel verification">
        <div className="panel-head"><h2>Verification status</h2><VerificationStatusBadge status={status} /></div>
        <p>Seller profile: {SELLER_TYPES[submission?.sellerType || user.sellerType]?.label || "Seller"}.</p>
        <p className="demo-notice">Demo: files are not uploaded or stored. Status and any admin decision are simulated; no documents have been verified.</p>
        {user.draftWarning && <p className="seller-form-error" role="alert">{user.draftWarning}</p>}
        {(submission?.reviewReason || user.verificationReason) && (
          <div className="review-reason" role="status">
            <strong>{status === "rejected" ? "Admin rejection reason" : "Admin requested changes"}</strong>
            <p>{submission?.reviewReason || user.verificationReason}</p>
          </div>
        )}
        {status === "pending" && <p>Your demo submission is pending review. You can return here if changes are requested.</p>}
        {status === "approved" && <p>The demo review status is approved. This does not mean any document was actually verified.</p>}
        {status === "approved" && (
          <Button variant="secondary" onClick={() => setShowResubmission(true)}>Update verification details</Button>
        )}
      </section>
      {status !== "pending" && (status !== "approved" || showResubmission) && (
        <SellerVerificationForm
          key={submission?.id || user.id}
          initialSubmission={submission || {
            email: user.email,
            emailVerified: false,
            sellerType: user.sellerType,
            selectedProductTypes: user.selectedProductTypes || [],
            conditionalIds: [],
            documents: [],
          }}
          submitLabel={status === "not_submitted" ? "Submit for verification" : "Resubmit documents"}
          onSubmit={submitResubmission}
        />
      )}
      {status === "pending" && (!submission || submission.documents.length === 0) && <p className="panel">This demo keeps submission metadata only for the current browser session.</p>}
    </div>
  );
}

function AdminSellerVerification({ user }) {
  const submissions = useSellerSubmissions();
  const [selectedId, setSelectedId] = useState("");
  const [reviewAction, setReviewAction] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selected = submissions.find((submission) => submission.id === selectedId);

  if (user?.role !== "admin") {
    return <section className="panel"><h2>Seller verification</h2><p>Sign in as an administrator to review verification submissions.</p><Link className="button primary" to="/login/admin">Admin sign in</Link></section>;
  }

  async function confirmReview(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const updated = await sellerService.reviewSubmission(selected.id, reviewAction, reason);
      updateDemoSellerVerificationStatus(updated.sellerId, updated.status, updated.reviewReason);
      setReviewAction("");
      setReason("");
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Could not update the demo review status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel table-panel">
      <div className="demo-notice" role="note">Demo review only: uploaded files are not available here. File names/metadata are temporary; never approve real sellers using this mock screen. Frontend route guards are UX only; the backend must enforce permissions.</div>
      <h2>Seller verification submissions</h2>
      {submissions.length === 0 ? (
        <div className="empty-state compact"><p>No demo submissions are available in this browser session.</p></div>
      ) : (
        <div className="responsive-table">
          <table>
            <thead><tr><th>Seller</th><th>Profile</th><th>Product types</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {submissions.map((submission) => (
                <tr key={submission.id}>
                  <td>{submission.sellerName}<small>{submission.email}</small></td>
                  <td>{SELLER_TYPES[submission.sellerType]?.label || "Seller"}</td>
                  <td>{submission.selectedProductTypes.map((id) => PRODUCT_TYPES[id]?.label || id).join(", ")}</td>
                  <td><VerificationStatusBadge status={submission.status} /></td>
                  <td><Button variant="secondary" onClick={() => setSelectedId(submission.id)}>View details</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <UiDrawer open={Boolean(selected)} onClose={() => setSelectedId("")} title="Seller submission details">
        {selected && (
          <div className="verification-drawer-content">
            <p><strong>{selected.sellerName}</strong><br />{selected.email}</p>
            <p>Seller type: {SELLER_TYPES[selected.sellerType]?.label || "Seller"}</p>
            <p>Selected product types: {selected.selectedProductTypes.map((id) => PRODUCT_TYPES[id]?.label || id).join(", ") || "None listed"}</p>
            <VerificationStatusBadge status={selected.status} />
            <p className="demo-notice">This is mock metadata only. File contents are not uploaded, stored or available for verification.</p>
            {selected.reviewReason && <div className="review-reason"><strong>Latest admin reason</strong><p>{selected.reviewReason}</p></div>}
            <h3>Documents</h3>
            {selected.documents.length === 0 ? <p>No document metadata is available.</p> : (
              <ul className="verification-document-list">
                {selected.documents.map((document) => (
                  <li key={document.id}>
                    <strong>{document.label}</strong>
                    <VerificationStatusBadge status={document.status === "approved" ? "approved" : "pending"} />
                    {document.files.length > 0
                      ? <small>{document.files.map((file) => `${file.name} (${Math.ceil(file.size / 1024)} KB)`).join(", ")}</small>
                      : <small>No uploaded file in this demo.</small>}
                  </li>
                ))}
              </ul>
            )}
            {selected.status !== "approved" && (
              <div className="admin-review-actions">
                <Button onClick={() => { setReviewAction("approved"); setReason(""); setError(""); }}>Approve (demo)</Button>
                <Button variant="secondary" onClick={() => { setReviewAction("rejected"); setReason(""); setError(""); }}>Reject</Button>
                <Button variant="secondary" onClick={() => { setReviewAction("changes_requested"); setReason(""); setError(""); }}>Request changes</Button>
              </div>
            )}
          </div>
        )}
      </UiDrawer>
      <Modal
        open={Boolean(reviewAction)}
        onClose={() => { setReviewAction(""); setError(""); }}
        title={reviewAction === "approved" ? "Confirm demo approval" : reviewAction === "rejected" ? "Confirm rejection" : "Request changes"}
      >
        <form className="admin-review-form" onSubmit={confirmReview}>
          <p>Confirm this demo-only review action. It does not verify or store any document.</p>
          {reviewAction !== "approved" && (
            <label htmlFor="review-reason">Reason (required)<textarea id="review-reason" value={reason} onChange={(event) => setReason(event.target.value)} required rows={4} /></label>
          )}
          {error && <p className="seller-form-error" role="alert">{error}</p>}
          <div className="admin-review-actions">
            <Button type="submit" disabled={saving || (reviewAction !== "approved" && !reason.trim())}>{saving ? "Saving…" : "Confirm"}</Button>
            <Button variant="secondary" onClick={() => setReviewAction("")}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

function AdminCategoryManagement({ user }) {
  const marketplace = useContext(MarketplaceDemoContext);
  if (user?.role !== "admin") {
    return <section className="panel"><h2>Manage Categories</h2><p>Sign in as an administrator to manage category requirements.</p><Link className="button primary" to="/login/admin">Admin sign in</Link></section>;
  }
  return (
    <section className="panel table-panel">
      <div className="demo-notice" role="note">Category changes are demo-only and apply in this browser session.</div>
      <h2>Manage Categories</h2>
      <div className="responsive-table">
        <table>
          <thead><tr><th>Category</th><th>Requires FSSAI</th></tr></thead>
          <tbody>
            {marketplace.categories.map((category) => (
              <tr key={category.id}>
                <td>{category.name}</td>
                <td>
                  <label className="seller-choice">
                    <input
                      type="checkbox"
                      checked={category.requiresFssai}
                      onChange={(event) => marketplace.setCategories((current) => current.map((item) => item.id === category.id ? { ...item, requiresFssai: event.target.checked } : item))}
                    />
                    <span>Requires FSSAI</span>
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AdminProductModeration({ user }) {
  const marketplace = useContext(MarketplaceDemoContext);
  useSellerSubmissions();
  if (user?.role !== "admin") {
    return <section className="panel"><h2>Product moderation</h2><p>Sign in as an administrator to view product moderation details.</p><Link className="button primary" to="/login/admin">Admin sign in</Link></section>;
  }
  return (
    <section className="panel table-panel">
      <h2>Product moderation</h2>
      {marketplace.sellerProducts.length === 0 ? (
        <div className="empty-state compact"><p>No seller products are waiting for moderation.</p></div>
      ) : (
        <div className="responsive-table">
          <table>
            <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>FSSAI on file</th><th>Status</th></tr></thead>
            <tbody>
              {marketplace.sellerProducts.map((product) => {
                const category = marketplace.categories.find((item) => item.id === product.categoryId);
                const submission = sellerService.getSubmissionBySellerId(product.sellerId);
                const fssai = submission?.documents.find((document) => document.id === FSSAI_DOCUMENT_ID);
                const fssaiLabel = !category?.requiresFssai
                  ? "Not required"
                  : fssai?.status === "approved"
                    ? "Approved (demo)"
                    : fssai?.files.length
                      ? "On file — pending"
                      : "Not on file";
                return <tr key={product.id}><td>{product.name}</td><td>{product.sellerName}</td><td>{category?.name || "Category unavailable"}</td><td>{fssaiLabel}</td><td><Badge tone="pending">{product.status}</Badge></td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function SellerProductManagement({ user }) {
  const marketplace = useContext(MarketplaceDemoContext);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [productMessage, setProductMessage] = useState("");
  const [productError, setProductError] = useState("");
  const productsForSeller = marketplace.sellerProducts.filter((product) => product.sellerId === user?.id);
  const ownsSellerAccount = user?.role === "seller";

  function saveProduct(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("productName") || "").trim();
    const description = String(formData.get("productDescription") || "").trim();
    const categoryId = String(formData.get("productCategory") || "");
    const category = marketplace.categories.find((item) => item.id === categoryId);
    if (!category) {
      setProductError("Choose a valid category.");
      return;
    }
    const hasApprovedFssai = sellerService.hasApprovedDocument(user.id, FSSAI_DOCUMENT_ID);
    const missingFssai = category.requiresFssai && !hasApprovedFssai;
    const product = {
      id: editingProduct?.id || crypto.randomUUID(),
      sellerId: user.id,
      sellerName: user.name,
      name,
      description,
      categoryId,
      status: missingFssai ? "Pending" : "Pending moderation",
    };
    marketplace.setSellerProducts((current) => editingProduct
      ? current.map((item) => item.id === editingProduct.id ? product : item)
      : [...current, product]);
    setProductMessage(missingFssai ? "Upload your FSSAI to publish food products." : "Product saved and queued for moderation.");
    setProductError("");
    setEditingProduct(null);
    setSelectedCategoryId("");
  }

  if (!ownsSellerAccount) {
    return <section className="panel"><h2>Your products</h2><p>Sign in as a seller to create or edit products.</p><Link className="button primary" to="/login/seller">Seller sign in</Link></section>;
  }

  return (
    <section className="panel table-panel">
      <div className="panel-head"><h2>Your products</h2><Button onClick={() => { setProductError(""); setSelectedCategoryId(""); setEditingProduct({}); }}>Add product</Button></div>
      {productMessage && <p className="seller-form-success" role="status">{productMessage}</p>}
      {productError && <p className="seller-form-error" role="alert">{productError}</p>}
      {productsForSeller.length === 0 ? (
        <div className="empty-state compact"><p>No products have been added.</p></div>
      ) : (
        <div className="responsive-table">
          <table>
            <thead><tr><th>Product</th><th>Category</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {productsForSeller.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{marketplace.categories.find((item) => item.id === product.categoryId)?.name}</td>
                  <td><Badge tone="pending">{product.status}</Badge></td>
                  <td><Button variant="secondary" onClick={() => { setProductError(""); setSelectedCategoryId(product.categoryId); setEditingProduct(product); }}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(editingProduct)} onClose={() => setEditingProduct(null)} title={editingProduct?.id ? "Edit product" : "Create product"}>
        {editingProduct && (
          <form className="seller-product-form" onSubmit={saveProduct}>
            <Input id="product-name" name="productName" label="Product name" defaultValue={editingProduct.name || ""} required />
            <label className="ui-field" htmlFor="product-description">Description<textarea id="product-description" name="productDescription" defaultValue={editingProduct.description || ""} rows={4} required /></label>
            <Select
              id="product-category"
              name="productCategory"
              label="Category"
              required
              value={selectedCategoryId}
              onChange={(event) => setSelectedCategoryId(event.target.value)}
              options={[
                { value: "", label: "Choose a category" },
                ...marketplace.categories.map((category) => ({ value: category.id, label: `${category.name}${category.requiresFssai ? " — Requires FSSAI" : ""}` })),
              ]}
            />
            {marketplace.categories.find((category) => category.id === selectedCategoryId)?.requiresFssai && !sellerService.hasApprovedDocument(user.id, FSSAI_DOCUMENT_ID) && (
              <p className="seller-form-error" role="alert">Upload your FSSAI to publish food products.</p>
            )}
            <Button type="submit">{editingProduct.id ? "Save changes" : "Save product"}</Button>
          </form>
        )}
      </Modal>
    </section>
  );
}

function AdminDashboard({ user, onSignOut }) {
  const nav = [["Overview","/admin"],["Users","/admin/users"],["Sellers","/admin/sellers"],["Verification","/admin/verification"],["Products","/admin/products"],["Categories","/admin/categories"],["Orders","/admin/orders"],["Complaints","/admin/complaints"],["Subscriptions","/admin/subscriptions"]];
  const metrics = [["Customers","—"],["Sellers","—"],["Pending verification","—"],["Open complaints","—"]];
  return <Workspace title="Marketplace overview" subtitle="Operational summary" role="admin" nav={nav} user={user} onSignOut={onSignOut}><div className="stat-grid">{metrics.map(([label, value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong><small>Awaiting marketplace data</small></article>)}</div><section className="panel"><h2>Marketplace activity</h2><div className="empty-table">No activity is available.</div></section></Workspace>;
}

function AdminPage({ view, user, onSignOut }) {
  const names = { users:"User management", sellers:"Seller management", verification:"Seller verification", products:"Product moderation", categories:"Category management", orders:"Order management", complaints:"Complaint management", subscriptions:"Subscription management" };
  const title = names[view] || "Admin management";
  const nav = [["Overview","/admin"],["Users","/admin/users"],["Sellers","/admin/sellers"],["Verification","/admin/verification"],["Products","/admin/products"],["Categories","/admin/categories"],["Orders","/admin/orders"],["Complaints","/admin/complaints"],["Subscriptions","/admin/subscriptions"]];
  const content = view === "verification"
    ? <AdminSellerVerification user={user} />
    : view === "categories"
      ? <AdminCategoryManagement user={user} />
      : view === "products"
        ? <AdminProductModeration user={user} />
        : <section className="panel table-panel"><div className="panel-head"><h2>{title}</h2><Button variant="secondary">Refresh</Button></div><div className="table-toolbar"><input placeholder="Search records" aria-label="Search records" /><select aria-label="Status filter"><option>All statuses</option></select></div><div className="empty-table">No records available.</div></section>;
  return <Workspace title={title} subtitle="Marketplace operations" role="admin" nav={nav} user={user} onSignOut={onSignOut}>{content}</Workspace>;
}

function NotFound() {
  return <main className="inner-page"><div className="empty-state"><span className="eyebrow">404</span><h1>Page not found</h1><p>The page you requested is not available.</p><Link className="button primary" to="/">Return home</Link></div></main>;
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [actionToast, setActionToast] = useState("");
  const [deliveryState, setDeliveryState] = useState(readDeliveryLocation);
  const [managedCategories, setManagedCategories] = useState(categories);
  const [sellerProducts, setSellerProducts] = useState([]);
  const actionToastTimer = useRef(null);
  const [authState, setAuthState] = useState(() => {
    try {
      return { user: getDemoSession(), error: "" };
    } catch (error) {
      return { user: null, error: error instanceof Error ? error.message : "Could not restore the demo session." };
    }
  });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => () => window.clearTimeout(actionToastTimer.current), []);

  function showActionToast(message) {
    window.clearTimeout(actionToastTimer.current);
    setActionToast(message);
    actionToastTimer.current = window.setTimeout(() => setActionToast(""), 2600);
  }

  function persistDeliveryLocation(deliveryLocation) {
    const savedLocation = { city: deliveryLocation.city.trim(), pinCode: deliveryLocation.pinCode };
    try {
      localStorage.setItem(DELIVERY_LOCATION_STORAGE_KEY, JSON.stringify(savedLocation));
    } catch (error) {
      return `Could not save your delivery location: ${error instanceof Error ? error.message : String(error)}`;
    }
    setDeliveryState({ location: savedLocation, error: "" });
    return "";
  }

  useEffect(() => {
    function magnetButtons(event) {
      if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const button = event.target instanceof Element ? event.target.closest(".button:not(:disabled)") : null;
      if (!button) return;
      const bounds = button.getBoundingClientRect();
      const x = (event.clientX - bounds.left - bounds.width / 2) * 0.12;
      const y = (event.clientY - bounds.top - bounds.height / 2) * 0.12;
      button.style.setProperty("--magnetic-x", `${Math.max(-7, Math.min(7, x))}px`);
      button.style.setProperty("--magnetic-y", `${Math.max(-5, Math.min(5, y))}px`);
    }

    function resetMagnet(event) {
      const button = event.target instanceof Element ? event.target.closest(".button") : null;
      if (!button || (event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) return;
      button.style.removeProperty("--magnetic-x");
      button.style.removeProperty("--magnetic-y");
    }

    document.addEventListener("pointermove", magnetButtons, { passive: true });
    document.addEventListener("pointerout", resetMagnet);
    return () => {
      document.removeEventListener("pointermove", magnetButtons);
      document.removeEventListener("pointerout", resetMagnet);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  function signOut() {
    try {
      clearDemoSession();
      setAuthState({ user: null, error: "" });
      navigate("/");
    } catch (error) {
      setAuthState((current) => ({ ...current, error: error instanceof Error ? error.message : "Could not sign out." }));
    }
  }

  function addToCart(product, quantity = 1, sourceElement) {
    setCart((items) => {
      const existing = items.find((item) => item.id === product.id);
      return existing
        ? items.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item)
        : [...items, { ...product, quantity }];
    });
    showActionToast(`${product.name} added to cart.`);

    const cartButton = document.querySelector(".cart-btn");
    if (!sourceElement || !cartButton || typeof sourceElement.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const source = sourceElement.getBoundingClientRect();
    const target = cartButton.getBoundingClientRect();
    const flyer = document.createElement("img");
    flyer.className = "cart-flyer";
    flyer.src = sourceElement.currentSrc || sourceElement.src;
    flyer.alt = "";
    Object.assign(flyer.style, {
      position: "fixed",
      left: `${source.left}px`,
      top: `${source.top}px`,
      width: `${Math.min(source.width, 96)}px`,
      height: `${Math.min(source.height, 96)}px`,
      objectFit: "cover",
      borderRadius: "8px",
      boxShadow: "0 10px 28px rgba(18,18,18,.2)",
      pointerEvents: "none",
      zIndex: "1000",
    });
    document.body.appendChild(flyer);
    const offsetX = target.left + target.width / 2 - (source.left + source.width / 2);
    const offsetY = target.top + target.height / 2 - (source.top + source.height / 2);
    const flight = flyer.animate([
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${offsetX * 0.78}px, ${offsetY * 0.78}px) scale(.38)`, opacity: 0.95, offset: 0.72 },
      { transform: `translate(${offsetX}px, ${offsetY}px) scale(.12)`, opacity: 0.1 },
    ], { duration: 720, easing: "cubic-bezier(.2,.7,.25,1)" });
    flight.onfinish = () => flyer.remove();
    flight.oncancel = () => flyer.remove();
  }

  function toggleWishlist(productId) {
    const isAdding = !wishlist.includes(productId);
    setWishlist((items) => items.includes(productId)
      ? items.filter((id) => id !== productId)
      : [...items, productId]);
    showActionToast(isAdding ? "Added to your wishlist." : "Removed from your wishlist.");
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlist.length;
  const isMarketplacePortal = !/^\/(seller|admin)(\/|$)/.test(location.pathname);
  return (
    <MarketplaceDemoContext.Provider value={{
      categories: managedCategories,
      setCategories: setManagedCategories,
      sellerProducts,
      setSellerProducts,
      deliveryLocation: deliveryState.location,
      deliveryLocationError: deliveryState.error,
      persistDeliveryLocation,
    }}>
    <>
      {authState.error && <div className="session-error" role="alert">{authState.error}</div>}
      <Navbar cartCount={cartCount} wishlistCount={wishlistCount} onMenu={() => setMenuOpen(true)} user={authState.user} />
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <IntroSplash />
      {actionToast && <div className="action-toast" role="status" aria-live="polite"><span aria-hidden="true">✓</span>{actionToast}</div>}
      <div key={location.pathname} className="route-transition">
        <Routes location={location}>
          <Route path="/" element={<Home onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
          <Route path="/shop" element={<Shop onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/businesses" element={<Businesses />} />
          <Route path="/business/:slug" element={<BusinessProfile onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
          <Route path="/product/:id" element={<ProductDetails onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
          <Route path="/cart" element={<Cart cart={cart} setCart={setCart} />} />
          <Route path="/wishlist" element={<Wishlist wishlist={wishlist} onAdd={addToCart} onToggleWishlist={toggleWishlist} />} />
          <Route path="/checkout" element={<Checkout cart={cart} />} />
          <Route path="/login" element={<Navigate to="/login/customer" replace />} />
          <Route path="/login/:role" element={<AuthPage mode="login" onAuthenticated={(user) => setAuthState({ user, error: "" })} />} />
          <Route path="/register" element={<Navigate to="/register/customer" replace />} />
          <Route path="/register/:role" element={<AuthPage mode="register" onAuthenticated={(user) => setAuthState({ user, error: "" })} />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/account" element={<Account user={authState.user} onSignOut={signOut} />} />
          <Route path="/orders" element={<Account user={authState.user} onSignOut={signOut} />} />
          <Route path="/seller" element={<SellerDashboard user={authState.user} onSignOut={signOut} />} />
          <Route path="/seller/:view" element={<SellerRoute user={authState.user} onSignOut={signOut} />} />
          <Route path="/admin" element={<AdminDashboard user={authState.user} onSignOut={signOut} />} />
          <Route path="/admin/:view" element={<AdminRoute user={authState.user} onSignOut={signOut} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {isMarketplacePortal && <Footer />}
    </>
    </MarketplaceDemoContext.Provider>
  );
}

function SellerRoute({ user, onSignOut }) {
  const { view } = useParams();
  return <SellerPage view={view} user={user} onSignOut={onSignOut} />;
}

function AdminRoute({ user, onSignOut }) {
  const { view } = useParams();
  return <AdminPage view={view} user={user} onSignOut={onSignOut} />;
}