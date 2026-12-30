import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Menu,
  Pause,
  Play,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { formatCurrency } from "../../utils/formatCurrency";
import { getCatalogue, getProducts } from "../../services/productService.js";
import { filterProductsForAccess } from "../customer/shoppingPreferences.js";
import { filterEliteProducts } from "./eliteCatalog";
import EliteCategorySlideshow from "./EliteCategorySlideshow.jsx";
import EliteMembershipCard from "./EliteMembershipCard.jsx";
import EliteMembershipBenefitSlideshow from "./EliteMembershipBenefitSlideshow.jsx";

const RECENT_STORAGE_KEY = "dailymrt-elite-recently-viewed";

const categories = [
  ["Men's Designer Fashion", "fashion-men", "ATELIER / M", "ink"],
  ["Women's Designer Fashion", "fashion-women", "ATELIER / F", "wine"],
  ["Indian Couture", "indian-couture", "COUTURE", "stone"],
  ["Bridal Luxury", "bridal-luxury", "MAISON / BRIDAL", "rose"],
  ["Luxury Watches", "luxury-watches", "HOROLOGY", "ink"],
  ["Fine Jewellery", "fine-jewellery", "OBJECTS OF DESIRE", "wine"],
  ["Designer Handbags", "designer-handbags", "THE BAG EDIT", "stone"],
  ["Designer Eyewear", "designer-eyewear", "THE FRAME", "wine"],
  ["Premium Footwear", "premium-footwear", "MADE TO MOVE", "rose"],
  ["Luxury Fragrances", "luxury-fragrances", "SCENT / MEMORY", "ink"],
  ["Luxury Accessories", "luxury-accessories", "FINISHING TOUCHES", "stone"],
  ["Exclusive Gifts", "exclusive-gifts", "GIFTED", "rose"],
];
const categoryTabs = [
  {
    id: "fashion-couture",
    label: "Fashion & Couture",
    categoryIds: ["fashion-men", "fashion-women", "indian-couture", "bridal-luxury"],
  },
  {
    id: "jewellery-accessories",
    label: "Jewellery & Accessories",
    categoryIds: ["luxury-watches", "fine-jewellery", "designer-handbags", "designer-eyewear"],
  },
  {
    id: "lifestyle-gifts",
    label: "Lifestyle & Gifts",
    categoryIds: ["premium-footwear", "luxury-fragrances", "luxury-accessories", "exclusive-gifts"],
  },
];

const categoryImageRoot = "/images/elite/DailyMrt_Elite_Category_Images/categories";
const categoryImageFolders = {
  "fashion-men": "mens-designer-fashion",
  "fashion-women": "womens-designer-fashion",
  "indian-couture": "indian-couture",
  "bridal-luxury": "bridal-luxury",
  "luxury-watches": "luxury-watches",
  "fine-jewellery": "fine-jewellery",
  "designer-handbags": "designer-handbags",
  "premium-footwear": "premium-footwear",
  "luxury-fragrances": "luxury-fragrances",
  "designer-eyewear": "designer-eyewear",
  "luxury-accessories": "luxury-accessories",
  "exclusive-gifts": "exclusive-gifts",
};
const categoryImageExtensions = {
  "indian-couture": ["jpg", "jpg", "png"],
};
const categoryImagePositions = {
  "fashion-men": "center 12%",
  "fashion-women": "center 4%",
  "indian-couture": "center 10%",
  "bridal-luxury": "center 8%",
  "luxury-watches": "center 50%",
  "fine-jewellery": "center 40%",
  "designer-handbags": "center 50%",
  "premium-footwear": "center 52%",
  "luxury-fragrances": "center 50%",
  "designer-eyewear": "center 28%",
  "luxury-accessories": "center 48%",
  "exclusive-gifts": "center 50%",
};
const categoryImagePaths = Object.fromEntries(
  Object.entries(categoryImageFolders).map(([categoryId, folder]) => [
    categoryId,
    [1, 2, 3].map((number, imageIndex) => (
      `${categoryImageRoot}/${folder}/${String(number).padStart(2, "0")}.${categoryImageExtensions[categoryId]?.[imageIndex] || "jpg"}`
    )),
  ]),
);

const bridalDetails = /\b(?:bridal|brides?|weddings?|grooms?|sherwanis?|lehengas?|shaadi|baraat)\b/i;

const collections = [
  {
    id: "the-modern-gentleman",
    title: "The Gentleman",
    note: "Discover refined tailoring, sophisticated accessories and timeless menswear.",
    label: "TAILORING / FORM",
    image: "/images/elite/collections/elite-menswear.webp",
    imageAlt: "A portrait of a man in refined evening tailoring",
    imagePosition: "center 16%",
    categoryIds: ["fashion-men", "luxury-watches", "premium-footwear", "luxury-accessories", "luxury-fragrances"],
    refine: {
      "premium-footwear": /\b(?:leather|loafers?|oxfords?|brogues?|derby)\b/i,
      "luxury-accessories": /\b(?:cufflinks?|ties?|pocket squares?|belts?)\b/i,
      "fashion-men": /\b(?:suits?|blazers?|shirts?|trousers?|tuxedos?|tailored)\b/i,
    },
    tone: "ink",
  },
  {
    id: "the-art-of-elegance",
    title: "The Muse",
    note: "Express individuality through elegant silhouettes, designer fashion and refined accessories.",
    label: "SILHOUETTE / MOVEMENT",
    image: "/images/elite/campaigns/elite-accessories.webp",
    imageAlt: "A woman in an ivory gown with a refined handbag and jewellery",
    imagePosition: "center 42%",
    categoryIds: ["fashion-women", "designer-handbags", "premium-footwear", "fine-jewellery", "luxury-accessories"],
    refine: {
      "fashion-women": /\b(?:dresses|dress|gowns?|skirts?|silk|couture|blouses?|jumpsuits?)\b/i,
      "premium-footwear": /\b(?:heels?|pumps?|stilettos?)\b/i,
    },
    tone: "wine",
  },
  {
    id: "royal-heritage",
    title: "Royal Heritage",
    note: "Celebrate Indian craftsmanship through traditional luxury and contemporary couture.",
    label: "COUTURE / INDIA",
    image: "/images/elite/campaigns/elite-royal-couture.webp",
    imageAlt: "An embroidered ivory and gold couture ensemble in a palace setting",
    imagePosition: "center 48%",
    categoryIds: ["indian-couture", "fashion-women", "fashion-men", "fine-jewellery"],
    refine: {
      "fashion-women": /\b(?:sarees?|saris?|lehengas?|embroidered|anarkalis?)\b/i,
      "fashion-men": /\b(?:sherwanis?|bandhgalas?|embroidered|kurtas?)\b/i,
      "fine-jewellery": /\b(?:kundan|polki|temple|meenakari|handcrafted|jadau)\b/i,
    },
    tone: "saffron",
  },
  {
    id: "the-bridal-edit",
    title: "The Bridal Edit",
    note: "Discover exceptional ensembles and treasured details for unforgettable wedding celebrations.",
    label: "BRIDAL / HEIRLOOM",
    image: "/images/elite/DailyMrt_Elite_Category_Images/categories/bridal-luxury/02.jpg",
    imageAlt: "An ornate bridal necklace and matching earrings on dark velvet",
    imagePosition: "center center",
    categoryIds: ["bridal-luxury", "indian-couture", "fashion-men", "fine-jewellery", "premium-footwear", "luxury-accessories", "exclusive-gifts"],
    refine: {
      "indian-couture": bridalDetails,
      "fashion-men": bridalDetails,
      "fine-jewellery": bridalDetails,
      "premium-footwear": bridalDetails,
      "luxury-accessories": bridalDetails,
      "exclusive-gifts": bridalDetails,
    },
    tone: "rose",
  },
  {
    id: "timeless-treasures",
    title: "Timeless Treasures",
    note: "Discover enduring pieces defined by precision, craftsmanship and elegance.",
    label: "HOROLOGY / JEWELS",
    image: "/images/elite/campaigns/elite-timepieces.webp",
    imageAlt: "A tailored evening look with a classic wristwatch",
    imagePosition: "center 48%",
    categoryIds: ["luxury-watches", "fine-jewellery", "luxury-accessories"],
    refine: {
      "luxury-accessories": /\b(?:collectible|heirloom|bracelets?|necklaces?|watches|timepieces?)\b/i,
    },
    tone: "stone",
  },
  {
    id: "after-dark",
    title: "After Dark",
    note: "Discover sophisticated eveningwear and statement accessories for extraordinary occasions.",
    label: "EVENING / RITUAL",
    image: "/images/elite/campaigns/elite-fragrances.webp",
    imageAlt: "An eveningwear look with a perfume bottle and statement jewellery",
    imagePosition: "center 42%",
    categoryIds: ["fashion-women", "fashion-men", "fine-jewellery", "designer-handbags", "premium-footwear", "luxury-fragrances", "luxury-accessories"],
    refine: {
      "fashion-women": /\b(?:evening|cocktail|gowns?|sequins?|sequined)\b/i,
      "fashion-men": /\b(?:tuxedos?|evening|dinner jacket|black tie)\b/i,
      "fine-jewellery": /\b(?:statement|chandelier|cocktail)\b/i,
      "designer-handbags": /\b(?:clutches|clutch|evening)\b/i,
      "premium-footwear": /\b(?:heels?|stilettos?|pumps?)\b/i,
      "luxury-accessories": /\b(?:clutch|evening|bow tie)\b/i,
    },
    tone: "midnight",
  },
];

const illustrativeBrands = [
  "GUCCI", "PRADA", "DIOR", "LOUIS VUITTON", "CHANEL", "HERMÈS",
  "VERSACE", "ARMANI", "TOM FORD", "SAINT LAURENT", "BALENCIAGA",
  "ROLEX", "OMEGA", "CARTIER", "TIFFANY & CO.", "SABYASACHI",
  "MANISH MALHOTRA", "TARUN TAHILIANI",
];

const brandShowcaseRows = [
  {
    id: "premium-lifestyle",
    label: "PREMIUM LIFESTYLE",
    direction: "left",
    brands: [
      { name: "Nike", logo: "nike.svg" },
      { name: "Puma", logo: "puma.svg" },
      { name: "Adidas", logo: "adidas.svg" },
      { name: "Levi's", wordmark: "levis" },
      { name: "Zara", logo: "zara.svg" },
      { name: "Tommy Hilfiger", wordmark: "tommy" },
      { name: "Calvin Klein", wordmark: "calvin" },
      { name: "Lacoste", wordmark: "lacoste" },
      { name: "New Balance", logo: "newbalance.svg" },
      { name: "Ralph Lauren", wordmark: "ralph-lauren" },
      { name: "H&M", wordmark: "hm" },
      { name: "Under Armour", wordmark: "under-armour" },
    ],
  },
  {
    id: "luxury-designer-houses",
    label: "LUXURY DESIGNER HOUSES",
    direction: "right",
    brands: [
      { name: "Gucci", wordmark: "gucci" },
      { name: "Prada", wordmark: "prada" },
      { name: "Dior", logo: "dior.svg" },
      { name: "Louis Vuitton", wordmark: "louis-vuitton" },
      { name: "Chanel", wordmark: "chanel" },
      { name: "Armani", wordmark: "armani" },
      { name: "Versace", wordmark: "versace" },
      { name: "Rolex", wordmark: "rolex" },
      { name: "Cartier", wordmark: "cartier" },
      { name: "Burberry", wordmark: "burberry" },
      { name: "Tom Ford", wordmark: "tom-ford" },
      { name: "Hermès", wordmark: "hermes" },
    ],
  },
];

const looks = [
  {
    title: "The evening silhouette",
    label: "LOOK 01 / FORMAL",
    tone: "wine",
    collectionId: "after-dark",
    images: [
      { src: "/images/elite/shop-the-look/formal 13.jpg", position: "50% 43%", alt: "Couple in matching beige and navy formal evening coats" },
      { src: "/images/elite/shop-the-look/formal 12.jpg", position: "50% 48%", alt: "Couple in coordinated black formal evening outfits" },
      { src: "/images/elite/shop-the-look/formal 3.jpg", position: "50% 38%", alt: "Couple in dark tailored eveningwear" },
    ],
  },
  {
    title: "A study in ivory",
    label: "LOOK 02 / COUTURE",
    tone: "stone",
    collectionId: "the-art-of-elegance",
    images: [
      { src: "/images/elite/shop-the-look/couture 2.jpg", position: "50% 24%", alt: "Couple in a luxury evening couture setting" },
      { src: "/images/elite/shop-the-look/coture.jpg", position: "50% 22%", alt: "Couple in sculpted black and ivory couture" },
      { src: "/images/elite/shop-the-look/couture additional.jpg", position: "50% 20%", alt: "Couple in burgundy and midnight couture eveningwear" },
    ],
  },
  {
    title: "Heritage, reimagined",
    label: "LOOK 03 / INDIA",
    tone: "saffron",
    collectionId: "royal-heritage",
    images: [
      { src: "/images/elite/shop-the-look/indain 2.jpg", position: "50% 42%", alt: "Indian couple in a sherwani and embroidered red bridal lehenga" },
      { src: "/images/elite/shop-the-look/indian additional.jpg", position: "50% 43%", alt: "Indian bride and groom in ivory and red wedding couture" },
      { src: "/images/elite/shop-the-look/indian 4.avif", position: "50% 36%", alt: "Indian bride in a richly embroidered red lehenga beside her groom in an ivory sherwani" },
    ],
  },
];

const films = [
  ["The Gentleman", "01 / TAILORING", "ink"],
  ["The Muse", "02 / EVENING", "wine"],
  ["Royal Indian Heritage", "03 / COUTURE", "saffron"],
  ["The Bridal Edit", "04 / CEREMONY", "rose"],
  ["Timeless Treasures", "05 / HEIRLOOM", "stone"],
  ["The Signature Collection", "06 / ATELIER", "midnight"],
].map(([title, label, tone]) => ({ title, label, tone, src: null, poster: null }));

const availableFilms = films.filter((film) => Boolean(film.src));
const campaignSlides = [
  {
    id: "timepieces",
    campaign: "TIMELESS TREASURES",
    image: "/images/elite/campaigns/elite-timepieces.webp",
    alt: "Male model in a black tuxedo wearing a gold wristwatch",
    headline: "Time Is a Statement.",
    headlineLines: ["Time Is a", "Statement."],
    description: "Discover timepieces that embody precision, character and enduring sophistication.",
    action: "Explore Timepieces",
    href: "/elite/products?category=luxury-watches",
    position: "52% top",
    tabletPosition: "50% 38%",
    mobilePosition: "52% 35%",
  },
  {
    id: "accessories",
    campaign: "THE SIGNATURE ACCESSORIES",
    image: "/images/elite/campaigns/elite-accessories.webp",
    alt: "Model in an ivory sari with a luxury handbag and fine jewellery",
    headline: "Exceptional in Every Detail.",
    headlineLines: ["Exceptional in", "Every Detail."],
    description: "The finishing touches that transform personal style into an unforgettable statement.",
    action: "Discover Accessories",
    href: "/elite/products?category=designer-handbags",
    position: "35% top",
    tabletPosition: "35% 45%",
    mobilePosition: "35% 50%",
  },
  {
    id: "fragrances",
    campaign: "THE ESSENCE OF LUXURY",
    image: "/images/elite/campaigns/elite-fragrances.webp",
    alt: "Model in a black evening gown holding a perfume bottle",
    headline: "Leave an Unforgettable Impression.",
    headlineLines: ["Leave an", "Unforgettable", "Impression."],
    description: "Discover captivating fragrances that express individuality and timeless elegance.",
    action: "Explore Fragrances",
    href: "/elite/products?category=luxury-fragrances",
    position: "48% top",
    tabletPosition: "45% 36%",
    mobilePosition: "50% 40%",
  },
];

function getBrands(products = []) {
  return [...new Set(products.map((product) => String(product.brand || "").trim()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
}

function findCatalogueBrand(products, brand) {
  const normalizedBrand = normalizeBrandName(brand);
  return getBrands(products).find((candidate) => normalizeBrandName(candidate) === normalizedBrand) || "";
}

function normalizeBrandName(brand) {
  return String(brand ?? "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u02bc\uff07]/g, "'")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function getRecentProductIds() {
  const saved = localStorage.getItem(RECENT_STORAGE_KEY);
  if (!saved) return [];
  const parsed = JSON.parse(saved);
  return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string" || typeof id === "number") : [];
}

function recordRecentProduct(productId) {
  const ids = getRecentProductIds();
  localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify([
    String(productId),
    ...ids.filter((id) => String(id) !== String(productId)),
  ].slice(0, 10)));
}

function collectionProducts(collection, products) {
  return products.filter((product) => {
    if (!collection.categoryIds.includes(product.categoryId)) return false;
    const rule = collection.refine?.[product.categoryId];
    return !rule || rule.test([product.name, product.subcategory, product.productType].join(" "));
  });
}

function getProductAvailabilityLabel(product) {
  const stock = product?.stock;
  if (product?.availability === "unavailable") return "Unavailable";
  if (product?.availability === "out_of_stock" || product?.inStock === false
      || (Number.isFinite(stock) && stock <= 0)) return "Out of stock";
  if (product?.availability === "in_stock" || product?.inStock === true
      || Number.isFinite(stock)) {
    return Number.isFinite(stock) && stock <= 2 ? `Only ${stock} left` : "In stock";
  }
  return "Availability not confirmed";
}

function isProductUnavailable(product) {
  return product?.availability === "unavailable"
    || product?.availability === "out_of_stock"
    || product?.inStock === false
    || (Number.isFinite(product?.stock) && product.stock <= 0);
}

export default function EliteExperience({
  catalogueProducts = [],
  onAdd,
  wishlist = [],
  onToggleWishlist,
  user,
  cartCount = 0,
  canAccessEliteCollections = true,
  eliteAccessLoading = false,
}) {
  const location = useLocation();
  const isBrandPage = location.pathname.startsWith("/elite/brands/");
  const isMembershipPage = location.pathname.replace(/\/+$/, "") === "/elite/membership";
  const products = useMemo(() => filterEliteProducts(catalogueProducts), [catalogueProducts]);
  const [introVisible, setIntroVisible] = useState(() => (
    sessionStorage.getItem("dailymrt-elite-intro-seen") !== "1"
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!introVisible) return undefined;
    sessionStorage.setItem("dailymrt-elite-intro-seen", "1");
    const timer = window.setTimeout(() => setIntroVisible(false), 1800);
    return () => window.clearTimeout(timer);
  }, [introVisible]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  useEffect(() => {
    if (introVisible) return undefined;
    const root = document.querySelector(".elite-shell");
    const lowPerformance = Boolean(
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
      || (navigator.connection && navigator.connection.saveData),
    );
    if (lowPerformance) root?.setAttribute("data-motion-budget", "low");

    const nodes = document.querySelectorAll(".elite-reveal");
    const ambientNodes = document.querySelectorAll(".elite-ambient");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || lowPerformance || !("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    const ambientObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle("is-in-view", entry.isIntersecting));
    }, { threshold: 0.08 });
    nodes.forEach((node) => observer.observe(node));
    ambientNodes.forEach((node) => ambientObserver.observe(node));
    return () => {
      observer.disconnect();
      ambientObserver.disconnect();
    };
  }, [introVisible, location.pathname]);

  useEffect(() => {
    const root = document.querySelector(".elite-shell");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowPerformance = Boolean(
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
      || (navigator.connection && navigator.connection.saveData),
    );
    if (!root || reducedMotion || lowPerformance || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return undefined;

    function handlePointerMove(event) {
      const target = event.target instanceof Element
        ? event.target.closest(".elite-button, .elite-membership-card")
        : null;
      if (!target || !root.contains(target)) return;
      const bounds = target.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      if (target.matches(".elite-button")) {
        target.style.setProperty("--elite-magnetic-x", `${Math.max(-5, Math.min(5, x * 10))}px`);
        target.style.setProperty("--elite-magnetic-y", `${Math.max(-4, Math.min(4, y * 8))}px`);
      } else {
        target.style.setProperty("--elite-tilt-x", `${Math.max(-3, Math.min(3, -y * 6))}deg`);
        target.style.setProperty("--elite-tilt-y", `${Math.max(-4, Math.min(4, x * 8))}deg`);
      }
    }

    function handlePointerOut(event) {
      const target = event.target instanceof Element
        ? event.target.closest(".elite-button, .elite-membership-card")
        : null;
      if (!target || (event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) return;
      target.style.removeProperty("--elite-magnetic-x");
      target.style.removeProperty("--elite-magnetic-y");
      target.style.removeProperty("--elite-tilt-x");
      target.style.removeProperty("--elite-tilt-y");
    }

    root.addEventListener("pointermove", handlePointerMove, { passive: true });
    root.addEventListener("pointerout", handlePointerOut);
    return () => {
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerout", handlePointerOut);
    };
  }, [introVisible]);

  if (introVisible) {
    return (
      <div className="elite-intro" role="dialog" aria-label="DailyMrt Elite introduction">
        <button type="button" className="elite-intro-skip" onClick={() => setIntroVisible(false)}>Skip</button>
        <div className="elite-intro-mark">
          <span className="elite-intro-word">DailyMrt</span>
          <span className="elite-intro-line" />
          <span className="elite-intro-name">ELITE</span>
          <span className="elite-intro-tagline">Luxury, Without Compromise.</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`elite-shell${isBrandPage ? " is-brand-page" : ""}${isMembershipPage ? " is-membership-page" : ""}`}>
      <EliteHeader
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
        scrolled={scrolled}
        user={user}
      />
      <div className="elite-route-transition" key={location.pathname}>
        <EliteRouteContent
          products={products}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAdd={onAdd}
          canAccessEliteCollections={canAccessEliteCollections}
          eliteAccessLoading={eliteAccessLoading}
        />
      </div>
      <EliteFooter />
      <Link className="elite-concierge-float" to="/elite/concierge" aria-label="Open the Elite concierge">
        <Sparkles size={19} />
        <span>Concierge</span>
      </Link>
    </div>
  );
}

function EliteHeader({ cartCount, wishlistCount, drawerOpen, setDrawerOpen, scrolled, user }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [drawerClosing, setDrawerClosing] = useState(false);
  const drawerCloseTimer = useRef(null);
  const navigate = useNavigate();

  useEffect(() => () => window.clearTimeout(drawerCloseTimer.current), []);

  function openDrawer() {
    window.clearTimeout(drawerCloseTimer.current);
    setDrawerClosing(false);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    window.clearTimeout(drawerCloseTimer.current);
    setDrawerClosing(true);
    drawerCloseTimer.current = window.setTimeout(() => {
      setDrawerOpen(false);
      setDrawerClosing(false);
    }, 300);
  }

  function submitSearch(event) {
    event.preventDefault();
    navigate(`/elite/products${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
    setSearchOpen(false);
  }

  const links = [
    ["Men", "/elite/products?category=fashion-men"],
    ["Women", "/elite/products?category=fashion-women"],
    ["Couture", "/elite/collections/royal-heritage"],
    ["Bridal", "/elite/collections/the-bridal-edit"],
    ["Watches", "/elite/products?category=luxury-watches"],
    ["Jewellery", "/elite/products?category=fine-jewellery"],
    ["Collections", "/elite/collections"],
  ];

  return (
    <header className={`elite-header${scrolled ? " is-scrolled" : ""}`}>
      <Link className="elite-wordmark" to="/elite" aria-label="DailyMrt Elite home">
        <span>DailyMrt</span><b>ELITE</b>
      </Link>
      <nav className="elite-desktop-nav" aria-label="Elite fashion">
        {links.map(([label, to]) => label === "Collections" ? (
          <div className="elite-nav-mega-trigger" key={label}>
            <Link to={to}>Collections</Link>
            <div className="elite-mega-menu" role="group" aria-label="Featured Elite collections">
              {collections.map((collection) => (
                <Link to={`/elite/collections/${collection.id}`} key={collection.id}>
                  <small>{collection.label}</small>
                  <b>{collection.title}</b>
                  <ArrowUpRight size={15} />
                </Link>
              ))}
            </div>
          </div>
        ) : <Link key={label} to={to}>{label}</Link>)}
      </nav>
      <div className="elite-header-actions">
        <button type="button" className="elite-icon-action" aria-label="Search Elite" onClick={() => setSearchOpen(true)}><Search size={19} /></button>
        <Link className="elite-icon-action" to="/wishlist" aria-label={`Wishlist, ${wishlistCount} items`}>
          <Heart size={19} />{wishlistCount > 0 && <span className="elite-action-count">{wishlistCount}</span>}
        </Link>
        <Link className="elite-icon-action elite-profile-action" to={user ? "/account" : "/login/customer"} aria-label="Profile"><UserRound size={19} /></Link>
        <Link className="elite-icon-action" to="/cart" aria-label={`Shopping bag, ${cartCount} items`}>
          <ShoppingBag size={19} />{cartCount > 0 && <span className="elite-action-count">{cartCount}</span>}
        </Link>
        <button type="button" className="elite-menu-button" aria-label="Open Elite menu" aria-expanded={drawerOpen} onClick={openDrawer}><Menu size={22} /></button>
      </div>
      {searchOpen && (
        <div className="elite-search-panel" role="dialog" aria-modal="true" aria-label="Search Elite">
          <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={21} /></button>
          <form onSubmit={submitSearch}>
            <Search size={22} />
            <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search designers, pieces and collections" aria-label="Search Elite" />
            <button type="submit">Search</button>
          </form>
        </div>
      )}
      {drawerOpen && (
        <div className={`elite-drawer-backdrop${drawerClosing ? " is-closing" : ""}`} onMouseDown={(event) => event.target === event.currentTarget && closeDrawer()}>
          <aside className="elite-drawer" aria-label="Elite mobile navigation">
            <div className="elite-drawer-head">
              <b>DailyMrt ELITE</b>
              <button type="button" onClick={closeDrawer} aria-label="Close menu"><X size={21} /></button>
            </div>
            {links.map(([label, to]) => <Link key={label} to={to} onClick={closeDrawer}>{label}</Link>)}
            <Link to="/elite/brands" onClick={closeDrawer}>The Houses of Luxury</Link>
            <Link to="/elite/membership" onClick={closeDrawer}>Membership</Link>
            <Link to="/elite/concierge" onClick={closeDrawer}>Concierge</Link>
            <Link to="/" onClick={closeDrawer}>Back to DailyMrt</Link>
          </aside>
        </div>
      )}
    </header>
  );
}

function EliteRouteContent({
  products,
  wishlist,
  onToggleWishlist,
  onAdd,
  canAccessEliteCollections,
  eliteAccessLoading,
}) {
  const location = useLocation();
  const path = location.pathname.replace(/^\/elite\/?/, "");
  const [section, rawId] = path.split("/");
  const id = rawId ? decodeURIComponent(rawId) : "";

  if (!section) return <EliteHome products={products} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAdd={onAdd} />;
  if (section === "collections") {
    const collection = collections.find((item) => item.id === id);
    return collection
      ? <EliteCollectionPage
          collection={collection}
          products={products}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAdd={onAdd}
          canAccessEliteCollections={canAccessEliteCollections}
          eliteAccessLoading={eliteAccessLoading}
        />
      : <CollectionsIndex />;
  }
  if (section === "brands") {
    return id
      ? <BrandPage
          brand={id}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAdd={onAdd}
          canAccessEliteCollections={canAccessEliteCollections}
          eliteAccessLoading={eliteAccessLoading}
        />
      : <BrandsPage products={products} />;
  }
  if (section === "products") {
    return id
      ? <EliteProductDetail productId={id} products={products} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAdd={onAdd} />
      : <EliteProductIndex products={products} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAdd={onAdd} />;
  }
  if (section === "membership") return <MembershipPage />;
  if (section === "concierge") return <ConciergePage />;
  return <EliteHome products={products} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAdd={onAdd} />;
}

function EliteHome({ products, wishlist, onToggleWishlist, onAdd }) {
  const recentIds = getRecentProductIds();
  const recentlyViewed = recentIds
    .map((id) => products.find((product) => String(product.id) === String(id)))
    .filter(Boolean);

  return (
    <main className="elite-home">
      <FashionHero />
      <BrandsSection />
      <CampaignPair />
      <CategoriesSection />
      <ShopTheLook products={products} />
      {products.length > 0 && (
        <ProductSection
          eyebrow="THE DESIGNER EDIT"
          title="Chosen for the extraordinary."
          products={products.slice(0, 8)}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAdd={onAdd}
        />
      )}
      <FashionFilms />
      <EditorialCollection collection={collections[2]} />
      <WatchAndJewellery />
      <CollectionsIndex compact />
      {products.length > 0 && (
        <ProductSection
          eyebrow="JUST ARRIVED"
          title="New, with intention."
          products={[...products].reverse().slice(0, 8)}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAdd={onAdd}
          light
        />
      )}
      {recentlyViewed.length > 0 && (
        <ProductSection
          eyebrow="RETURN TO YOUR EDIT"
          title="Rediscover your favourites."
          products={recentlyViewed}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAdd={onAdd}
          light
        />
      )}
      <MembershipBanner />
      <ConciergeBanner />
    </main>
  );
}

function FashionHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const swipeStart = useRef(null);
  const activeSlide = campaignSlides[activeIndex];
  const nextIndex = (activeIndex + 1) % campaignSlides.length;
  const isPlaying = !isPaused && !isHovered && !hasFocus && pageVisible;

  useEffect(() => {
    const handleVisibilityChange = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (!isPlaying || campaignSlides.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % campaignSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    const image = new Image();
    image.src = campaignSlides[nextIndex].image;
  }, [nextIndex]);

  function moveSlide(direction) {
    setIsPaused(true);
    setActiveIndex((index) => (index + direction + campaignSlides.length) % campaignSlides.length);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveSlide(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveSlide(1);
    }
  }

  function handleTouchStart(event) {
    swipeStart.current = event.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event) {
    if (swipeStart.current === null) return;
    const distance = event.changedTouches[0].clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(distance) > 48) moveSlide(distance < 0 ? 1 : -1);
  }

  return (
    <section className="elite-hero" aria-label="DailyMrt Elite campaign">
      <div
        className={`elite-hero-stage${activeSlide.id === "royal-couture" ? " is-royal-heritage" : ""}`}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${activeSlide.campaign}, slide ${activeIndex + 1} of ${campaignSlides.length}`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocusCapture={() => setHasFocus(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
        }}
      >
        <div className="elite-hero-media">
          {campaignSlides.map((slide, index) => {
            const isActive = index === activeIndex;
            const shouldLoad = isActive || index === nextIndex;
            return (
              <article
                className={`elite-hero-slide${isActive ? " is-active" : ""}`}
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${campaignSlides.length}: ${slide.campaign}`}
                aria-hidden={!isActive}
                style={{
                  "--elite-image-position": slide.position,
                  "--elite-image-position-tablet": slide.tabletPosition,
                  "--elite-image-position-mobile": slide.mobilePosition,
                }}
              >
                <img
                  className="elite-hero-image"
                  src={shouldLoad ? slide.image : undefined}
                  alt={slide.alt}
                  loading={isActive ? "eager" : "lazy"}
                  fetchPriority={isActive ? "high" : "auto"}
                />
                <div className="elite-hero-image-shade" aria-hidden="true" />
              </article>
            );
          })}
          <button type="button" className="elite-hero-arrow is-previous" onClick={() => moveSlide(-1)} aria-label="Previous campaign">
            <ChevronLeft size={23} />
          </button>
          <button type="button" className="elite-hero-arrow is-next" onClick={() => moveSlide(1)} aria-label="Next campaign">
            <ChevronRight size={23} />
          </button>
        </div>
        <div className={`elite-hero-copy${activeSlide.id === "accessories" ? " is-upper-left" : ""}`} key={activeSlide.id}>
          <span className="elite-eyebrow">{activeSlide.campaign}</span>
          <h1 id="elite-hero-title" aria-label={activeSlide.headline}>
            {activeSlide.headlineLines.map((line, index) => (
              <span className="elite-hero-line" key={line} style={{ "--elite-line-index": index }}>
                <span>{line}</span>
              </span>
            ))}
          </h1>
          <p>{activeSlide.description}</p>
          <Link className={`elite-button ${activeSlide.id === "royal-couture" ? "elite-button-royal" : "elite-button-gold"}`} to={activeSlide.href}>
            {activeSlide.action}<ArrowRight size={16} />
          </Link>
          <button
            type="button"
            className="elite-sr-only"
            onClick={() => setIsPaused((paused) => !paused)}
            aria-label={isPaused ? "Start automatic campaign rotation" : "Stop automatic campaign rotation"}
            aria-pressed={isPaused}
          >
            {isPaused ? "Start automatic rotation" : "Stop automatic rotation"}
          </button>
        </div>
      </div>
    </section>
  );
}

function BrandsSection() {
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);
  const [isMarqueeInView, setIsMarqueeInView] = useState(false);
  const marqueesRef = useRef(null);
  const motionAllowed = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    && !(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
    && !(navigator.connection && navigator.connection.saveData);

  useEffect(() => {
    const node = marqueesRef.current;
    if (!motionAllowed || !node) return undefined;
    if (!("IntersectionObserver" in window)) {
      setIsMarqueeInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsMarqueeInView(entry.isIntersecting);
    }, { threshold: 0.08 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [motionAllowed]);

  function renderBrand(brand, duplicate = false) {
    const mark = brand.logo
      ? <img className="elite-brand-logo" src={`/images/elite/brands/${brand.logo}`} alt={brand.name} loading="lazy" decoding="async" />
      : <span className={`elite-brand-wordmark is-${brand.wordmark}`}>{brand.name}</span>;
    const key = `${brand.name}${duplicate ? "-duplicate" : ""}`;

    return (
      <Link
        className="elite-marquee-item is-shoppable"
        key={key}
        to={`/elite/brands/${encodeURIComponent(brand.name)}`}
        aria-label={`Browse ${brand.name} Elite products`}
        tabIndex={duplicate ? -1 : undefined}
      >
        {mark}
      </Link>
    );
  }

  return (
    <section id="elite-houses" className="elite-brand-section" aria-labelledby="elite-brand-heading">
      <div className="elite-brand-heading">
        <span className="elite-eyebrow">THE WORLD'S ICONIC BRANDS</span>
        <h2 id="elite-brand-heading">Legends of Luxury.</h2>
        <p>From iconic streetwear to timeless luxury.</p>
      </div>
      <div className="elite-brand-marquees" ref={marqueesRef}>
        {brandShowcaseRows.map((row) => (
          <div className={`elite-brand-row is-${row.direction}`} key={row.id}>
            <span className="elite-brand-row-label">{row.label}</span>
            <div className={`elite-brand-marquee${isMarqueeInView ? " is-in-view" : ""}${isMarqueePaused ? " is-paused" : ""}${motionAllowed ? "" : " is-static"}`} role="group" aria-label={`${row.label} brand logos`} tabIndex={0}>
              <div className={`elite-brand-track is-${row.direction}`}>
                <div className="elite-brand-set">{row.brands.map((brand) => renderBrand(brand))}</div>
                <div className="elite-brand-set" aria-hidden="true">{row.brands.map((brand) => renderBrand(brand, true))}</div>
              </div>
            </div>
          </div>
      ))}
      </div>
      <button
        type="button"
        className="elite-brand-motion-control elite-sr-only"
        onClick={() => setIsMarqueePaused((paused) => !paused)}
        aria-label={isMarqueePaused ? "Resume brand marquee" : "Pause brand marquee"}
        aria-pressed={isMarqueePaused}
      >
        {isMarqueePaused ? "Resume brand marquee" : "Pause brand marquee"}
      </button>
      <p className="elite-brand-disclaimer">Illustrative showcase · no official brand partnerships implied.</p>
    </section>
  );
}

function CampaignPair() {
  return (
    <section className="elite-signature-edit elite-reveal" aria-labelledby="elite-signature-edit-title">
      <div className="elite-section-heading elite-signature-heading">
        <span className="elite-eyebrow">THE SIGNATURE EDIT</span>
        <h2 id="elite-signature-edit-title">Two Expressions of Luxury.</h2>
        <p>Distinctive style. Timeless elegance.</p>
      </div>
      <div className="elite-campaign-pair">
        <CampaignPanel
          className="is-menswear"
          label="THE SIGNATURE MENSWEAR EDIT"
          title="Power in Every Detail."
          text="Command attention without saying a word. Discover refined tailoring, bold silhouettes and timeless sophistication."
          action="Explore Menswear"
          to="/elite/collections/the-modern-gentleman"
          image="/images/elite/collections/elite-menswear.webp"
          imageAlt="Male model in a black suit before a dramatic red circular background"
          photoWidth="297px"
          photoRatio="736 / 1313"
          imagePosition="50% 24%"
        />
        <CampaignPanel
          className="is-womenswear"
          label="THE SIGNATURE WOMENSWEAR EDIT"
          title="Elegance On Her Terms."
          text="Unapologetically confident. Effortlessly refined. Discover fashion that celebrates individuality and modern femininity."
          action="Explore Womenswear"
          to="/elite/collections/the-art-of-elegance"
          image="/images/elite/collections/elite-womenswear.webp"
          imageAlt="Female model in a white suit against a soft pink background"
          photoWidth="353px"
          photoRatio="736 / 1104"
          imagePosition="50% 30%"
        />
      </div>
    </section>
  );
}

function CampaignPanel({ className, label, title, text, action, to, image, imageAlt, photoWidth, photoRatio, imagePosition }) {
  return (
    <Link
      className={`elite-campaign-panel ${className}`}
      to={to}
      style={{
        "--elite-campaign-photo-width": photoWidth,
        "--elite-campaign-photo-ratio": photoRatio,
        "--elite-campaign-position": imagePosition,
      }}
    >
      <div className="elite-campaign-photo">
        <img className="elite-campaign-image" src={image} alt={imageAlt} loading="lazy" decoding="async" />
      </div>
      <div className="elite-campaign-copy">
        <span className="elite-campaign-label">{label}</span>
        <h3>{title}</h3>
        <p>{text}</p>
        <span className="elite-campaign-cta">
          {action}<ArrowRight size={16} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function CategoriesSection() {
  const [selectedTabId, setSelectedTabId] = useState(categoryTabs[0].id);
  const tabButtonsRef = useRef([]);
  const selectedTabIndex = categoryTabs.findIndex(({ id }) => id === selectedTabId);
  const selectedTab = categoryTabs[selectedTabIndex] || categoryTabs[0];
  const visibleCategories = categories.filter(([, id]) => selectedTab.categoryIds.includes(id));

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % categoryTabs.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + categoryTabs.length) % categoryTabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = categoryTabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    tabButtonsRef.current[nextIndex]?.focus();
    setSelectedTabId(categoryTabs[nextIndex].id);
  }

  return (
    <section className="elite-categories-section elite-reveal elite-ambient">
      <div className="elite-section-heading">
        <span className="elite-eyebrow">A FINER POINT OF VIEW</span>
        <h2>Enter your world.</h2>
        <p>Twelve considered expressions of personal style.</p>
      </div>
      <div className="elite-category-tabs" role="tablist" aria-label="Elite product categories">
        {categoryTabs.map(({ id, label }, index) => (
          <button
            className={`elite-category-tab${id === selectedTab.id ? " is-active" : ""}`}
            id={`elite-category-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={id === selectedTab.id}
            aria-controls="elite-category-panel"
            tabIndex={id === selectedTab.id ? 0 : -1}
            key={id}
            ref={(element) => { tabButtonsRef.current[index] = element; }}
            onClick={() => setSelectedTabId(id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className="elite-category-grid"
        id="elite-category-panel"
        role="tabpanel"
        aria-labelledby={`elite-category-tab-${selectedTab.id}`}
        tabIndex={0}
      >
        {visibleCategories.map(([name, id, label, tone], cardIndex) => (
          <EliteCategoryCard
            key={id}
            name={name}
            id={id}
            label={label}
            tone={tone}
            cardIndex={cardIndex}
          />
        ))}
      </div>
    </section>
  );
}

function EliteCategoryCard({ name, id, label, tone, cardIndex }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [hasSlideshowImage, setHasSlideshowImage] = useState(false);

  return (
    <Link
      className="elite-category-card"
      to={`/elite/products?category=${encodeURIComponent(id)}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
    >
      <div className={`elite-category-media tone-${tone}${id === "luxury-fragrances" ? " is-fragrance" : ""}${id === "exclusive-gifts" ? " is-gift" : ""}${hasSlideshowImage ? " has-slideshow-image" : ""}`}>
        <EliteCategorySlideshow
          images={categoryImagePaths[id] || []}
          paused={isHovered || isFocused}
          staggerMs={cardIndex * 120}
          objectPosition={categoryImagePositions[id]}
          onImageVisibilityChange={setHasSlideshowImage}
        />
        {id === "luxury-fragrances" && (
          <span className="elite-fragrance-petals" aria-hidden="true"><i /><i /><i /></span>
        )}
        {id === "exclusive-gifts" && <span className="elite-gift-ribbon" aria-hidden="true" />}
        <span className="elite-category-artword">{label}</span>
      </div>
      <div className="elite-category-caption">
        <span className="elite-category-name">
          <span className="elite-category-title">{name}</span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function ShopTheLookCard({ look, index, products }) {
  const [activeImage, setActiveImage] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const artRef = useRef(null);
  const intervalRef = useRef(null);
  const collection = collections.find((item) => item.id === look.collectionId);
  const hasProducts = collectionProducts(collection, products).length > 0;
  const isThirdCard = index === 2;

  useEffect(() => {
    look.images.forEach(({ src }) => {
      const image = new Image();
      image.src = src;
    });
  }, [look.images]);

  useEffect(() => () => {
    if (artRef.current?.__lookRaf) {
      cancelAnimationFrame(artRef.current.__lookRaf);
    }
  }, []);

  useEffect(() => {
    const art = artRef.current;
    if (!art || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    }, { threshold: 0.15 });

    observer.observe(art);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !isVisible || (isThirdCard && isPaused)) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
      return undefined;
    }

    intervalRef.current = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % look.images.length);
    }, 2000);

    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [isThirdCard, isPaused, isVisible, look.images.length]);

  const moveThirdImage = (direction) => {
    if (!isThirdCard) return;
    setActiveImage((current) => (
      (current + direction + look.images.length) % look.images.length
    ));
  };

  const handleLookPointerMove = (event) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const art = event.currentTarget;
    const rect = art.getBoundingClientRect();
    const isDesktop = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const isTablet = window.matchMedia("(hover: none) and (pointer: coarse) and (min-width: 761px)").matches;

    if (!isDesktop && !isTablet) return;
    if (event.pointerType === "touch" && !isTablet) return;

    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    const limit = isDesktop ? 1 : 0.42;

    if (art.__lookRaf) cancelAnimationFrame(art.__lookRaf);
    art.__lookRaf = requestAnimationFrame(() => {
      art.style.setProperty("--look-rx", `${(-y * 8 * limit).toFixed(2)}deg`);
      art.style.setProperty("--look-ry", `${(x * 10 * limit).toFixed(2)}deg`);
      art.style.setProperty("--look-x", `${(x * 5 * limit).toFixed(2)}px`);
      art.style.setProperty("--look-y", `${(y * 4 * limit).toFixed(2)}px`);
      art.style.setProperty("--look-z", isDesktop ? "14px" : "6px");
      art.style.setProperty("--look-scale", isDesktop ? "1.025" : "1.012");
      art.style.setProperty("--look-light-x", `${((x + 1) * 50).toFixed(2)}%`);
      art.style.setProperty("--look-light-y", `${((y + 1) * 50).toFixed(2)}%`);
      art.classList.add("is-tracking");
    });
  };

  const resetLook = (event) => {
    const art = event.currentTarget;
    if (art.__lookRaf) cancelAnimationFrame(art.__lookRaf);
    art.classList.remove("is-tracking");
    art.style.setProperty("--look-rx", "0deg");
    art.style.setProperty("--look-ry", "0deg");
    art.style.setProperty("--look-x", "0px");
    art.style.setProperty("--look-y", "0px");
    art.style.setProperty("--look-z", "0px");
    art.style.setProperty("--look-scale", "1");
    art.style.setProperty("--look-light-x", "50%");
    art.style.setProperty("--look-light-y", "50%");
  };

  return (
    <article className={`elite-look-card tone-${look.tone}`} key={look.title}>
      <div
        ref={artRef}
        className="elite-look-art"
        onPointerMove={handleLookPointerMove}
        onPointerLeave={resetLook}
        onPointerCancel={resetLook}
        onMouseEnter={isThirdCard ? () => setIsPaused(true) : undefined}
        onMouseLeave={isThirdCard ? () => setIsPaused(false) : undefined}
      >
        <div className="elite-look-image-wrap">
          {look.images.map((image, imageIndex) => (
            <img
              key={image.src}
              src={image.src}
              alt={imageIndex === activeImage ? image.alt : ""}
              aria-hidden={imageIndex === activeImage ? undefined : "true"}
              className={imageIndex === activeImage ? "is-active" : ""}
              style={{ objectPosition: image.position }}
              loading="eager"
              decoding="async"
            />
          ))}
        </div>
        {isThirdCard && (
          <>
            <button
              type="button"
              className="elite-look-slider-arrow elite-look-slider-arrow--previous"
              onClick={(event) => {
                event.stopPropagation();
                moveThirdImage(-1);
              }}
              aria-label="Previous India look"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="elite-look-slider-arrow elite-look-slider-arrow--next"
              onClick={(event) => {
                event.stopPropagation();
                moveThirdImage(1);
              }}
              aria-label="Next India look"
            >
              <ChevronRight size={18} />
            </button>
            <div className="elite-look-slider-indicators" aria-label="India look slides">
              {look.images.map((image, imageIndex) => (
                <button
                  type="button"
                  key={image.src}
                  className={imageIndex === activeImage ? "is-active" : ""}
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveImage(imageIndex);
                  }}
                  aria-label={`Show India look ${imageIndex + 1}`}
                  aria-current={imageIndex === activeImage ? "true" : undefined}
                />
              ))}
            </div>
          </>
        )}
        <span className="elite-look-reflection" aria-hidden="true" />
        <span>{look.label}</span>
        <b>{String(index + 1).padStart(2, "0")}</b>
        <i>THE<br />LOOK</i>
      </div>
      <div className="elite-look-caption">
        <div><small>{look.label}</small><h3>{look.title}</h3></div>
        <Link className="elite-look-cta" to={`/elite/collections/${collection.id}`}>
          {hasProducts ? "Explore the Look" : "Style inspiration"} <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
}

function ShopTheLook({ products }) {
  return (
    <section className="elite-look-section elite-reveal">
      <div className="elite-look-heading">
        <div><span className="elite-eyebrow">EDITORIAL / WARDROBE</span><h2>Shop the Look</h2></div>
        <p>A considered composition of pieces chosen for presence, balance and detail.</p>
      </div>
      <div className="elite-look-grid">
        {looks.map((look, index) => (
          <ShopTheLookCard look={look} products={products} index={index} key={look.title} />
        ))}
      </div>
    </section>
  );
}

function FashionFilms() {
  if (!availableFilms.length) return null;

  return (
    <section className="elite-film-section elite-reveal">
      <div className="elite-section-heading">
        <span className="elite-eyebrow">A SERIES OF FASHION FILMS</span>
        <h2>Elite in Motion</h2>
        <p>Fashion is more than what you wear. It is how you express yourself.</p>
      </div>
      <div className="elite-film-grid">
        {availableFilms.map((film) => <FilmCard film={film} key={film.title} />)}
      </div>
    </section>
  );
}

function FilmCard({ film }) {
  const [modalOpen, setModalOpen] = useState(false);
  const previewRef = useRef(null);

  useEffect(() => {
    const video = previewRef.current;
    if (!video) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
    }, { threshold: 0.1 });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  function preview() {
    const video = previewRef.current;
    if (video) video.play().catch(() => {});
  }

  function stopPreview() {
    const video = previewRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
  }

  return (
    <>
      <article className={`elite-film-card tone-${film.tone}`} onPointerEnter={preview} onPointerLeave={stopPreview}>
        <video ref={previewRef} src={film.src} poster={film.poster || undefined} muted loop playsInline preload="none" />
        <button type="button" className="elite-film-open" onClick={() => setModalOpen(true)} aria-label={`Open ${film.title} film`}><Play size={18} /></button>
        <div className="elite-film-title"><small>{film.label}</small><h3>{film.title}</h3></div>
      </article>
      {modalOpen && film.src && (
        <div className="elite-video-modal" role="dialog" aria-modal="true" aria-label={film.title} onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}>
          <button type="button" onClick={() => setModalOpen(false)} aria-label="Close fashion film"><X size={24} /></button>
          <video src={film.src} poster={film.poster || undefined} controls autoPlay playsInline />
        </div>
      )}
    </>
  );
}

function EditorialCollection({ collection, photographic = false }) {
  return (
    <section className={`elite-feature-collection tone-${collection.tone} elite-reveal`}>
      {!photographic && collection.id === "royal-heritage" ? (
        <div className="elite-feature-art elite-feature-art--royal">
          <img
            src="/images/elite/campaigns/royal-heritage-couture-editorial.png"
            alt="Indian male model in a black embroidered outfit and female model in a burgundy couture gown"
            loading="eager"
            decoding="async"
          />
        </div>
      ) : (
        <div className="elite-feature-art has-photography">
          <img
            src={collection.image}
            alt={collection.imageAlt}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            style={{ objectPosition: collection.imagePosition }}
          />
        </div>
      )}
      <div className="elite-feature-copy">
        <span className="elite-eyebrow">{collection.label}</span>
        {photographic ? <h1>{collection.title}</h1> : <h2>{collection.title}</h2>}
        <p>{collection.note}</p>
        {photographic ? (
          <a className="elite-button elite-button-light" href="#collection-products">Explore this edit <ArrowRight size={16} /></a>
        ) : (
          <>
            <span className="elite-concept-label">A STUDY IN INDIAN COUTURE</span>
            <Link className={`elite-button ${collection.id === "royal-heritage" ? "elite-button-royal" : "elite-button-light"}`} to={`/elite/collections/${collection.id}`}>Explore the collection <ArrowRight size={16} /></Link>
          </>
        )}
      </div>
    </section>
  );
}

function WatchAndJewellery() {
  return (
    <section className="elite-object-section elite-reveal">
      <div className="elite-section-heading">
        <span className="elite-eyebrow">OBJECTS WITH A POINT OF VIEW</span>
        <h2>Time. Light. Legacy.</h2>
      </div>
      <div className="elite-object-grid">
        <article className="elite-object-card tone-stone">
          <img
            className="elite-object-image"
            src="/images/elite/DailyMrt_Elite_Category_Images/categories/luxury-watches/01.jpg"
            alt="A gold-toned designer timepiece presented in a watch case"
            loading="lazy"
            decoding="async"
          />
          <div className="elite-object-copy">
            <span>HOROLOGY</span>
            <h3>Timeless Treasures</h3>
            <p>Fine watches and designer timepieces, selected for precision and enduring craft.</p>
            <Link className="elite-object-cta" to="/elite/products?category=luxury-watches">Explore Watches <ArrowUpRight size={17} /></Link>
          </div>
        </article>
        <article className="elite-object-card tone-wine">
          <img
            className="elite-object-image"
            src="/images/elite/DailyMrt_Elite_Category_Images/categories/fine-jewellery/01.jpg"
            alt="Layered gold necklaces, rings and earrings"
            loading="lazy"
            decoding="async"
          />
          <div className="elite-object-copy">
            <span>FINE JEWELLERY</span>
            <h3>Light, Held Close</h3>
            <p>Necklaces, bracelets, rings and earrings shaped by considered detail.</p>
            <Link className="elite-object-cta" to="/elite/products?category=fine-jewellery">Explore Jewellery <ArrowUpRight size={17} /></Link>
          </div>
        </article>
      </div>
    </section>
  );
}

function CollectionsIndex({ compact = false }) {
  return (
    <section className={`elite-collections-section elite-reveal${compact ? " is-home" : ""}`}>
      <div className="elite-section-heading">
        <span className="elite-eyebrow">THE ELITE EDITIONS / CONCEPT COLLECTIONS</span>
        <h2>{compact ? "A wardrobe of worlds." : "Collections, considered."}</h2>
      </div>
      <div className="elite-collection-list">
        {collections.map((collection, index) => (
          <Link className={`elite-collection-row tone-${collection.tone}${index % 2 ? " is-reversed" : ""}`} to={`/elite/collections/${collection.id}`} key={collection.id}>
            <div className="elite-collection-art">
              <img
                src={collection.image}
                alt={collection.imageAlt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: collection.imagePosition }}
              />
            </div>
            <div className="elite-collection-copy">
              <span>{collection.label}</span>
              <h3>{collection.title}</h3>
              <p>{collection.note}</p>
              <b>Discover the Story <ArrowRight size={16} /></b>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function EliteCollectionPage({
  collection,
  products,
  wishlist,
  onToggleWishlist,
  onAdd,
  canAccessEliteCollections,
  eliteAccessLoading,
}) {
  const availableProducts = useMemo(
    () => collectionProducts(collection, products),
    [collection, products],
  );
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("featured");
  const availableCategoryIds = collection.categoryIds.filter((categoryId) => (
    availableProducts.some((product) => product.categoryId === categoryId)
  ));
  const visibleProducts = useMemo(() => {
    const filtered = categoryFilter === "all"
      ? [...availableProducts]
      : availableProducts.filter((product) => product.categoryId === categoryFilter);
    if (sortOrder === "price-low-high") filtered.sort((left, right) => left.price - right.price);
    if (sortOrder === "price-high-low") filtered.sort((left, right) => right.price - left.price);
    if (sortOrder === "name") filtered.sort((left, right) => left.name.localeCompare(right.name));
    return filtered;
  }, [availableProducts, categoryFilter, sortOrder]);
  const relatedCollections = collections
    .filter((other) => other.id !== collection.id
      && other.categoryIds.some((categoryId) => collection.categoryIds.includes(categoryId)))
    .slice(0, 3);

  useEffect(() => {
    setCategoryFilter("all");
    setSortOrder("featured");
  }, [collection.id]);

  return (
    <main className="elite-inner-page elite-collection-page">
      <nav className="elite-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link to="/elite">Elite</Link></li>
          <li><Link to="/elite/collections">Collections</Link></li>
          <li aria-current="page">{collection.title}</li>
        </ol>
      </nav>
      <EditorialCollection collection={collection} photographic />
      <section className="elite-collection-catalog" id="collection-products" aria-labelledby="collection-products-title">
        <div className="elite-collection-catalog-heading">
          <span className="elite-eyebrow">VERIFIED ELITE CATALOGUE</span>
          <h2 id="collection-products-title">Pieces within this edit.</h2>
        </div>
        {availableProducts.length > 0 ? (
          <>
            <div className="elite-collection-controls">
              <label>
                <span>Category</span>
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option value="all">All categories</option>
                  {availableCategoryIds.map((categoryId) => (
                    <option value={categoryId} key={categoryId}>
                      {categories.find(([, id]) => id === categoryId)?.[0] || categoryId}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Sort by</span>
                <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="name">Name A–Z</option>
                  <option value="price-low-high">Price: Low to High</option>
                  <option value="price-high-low">Price: High to Low</option>
                </select>
              </label>
            </div>
            {visibleProducts.length > 0 ? (
              <ProductSection
                eyebrow="VERIFIED ELITE CATALOGUE"
                title="Pieces within this edit."
                products={visibleProducts}
                wishlist={wishlist}
                onToggleWishlist={onToggleWishlist}
                onAdd={onAdd}
                light
                collectionEdit
                showAvailability
              />
            ) : (
              <p className="elite-no-results">No eligible pieces are currently available in this category.</p>
            )}
          </>
        ) : (
          <div className="elite-collection-empty" role={eliteAccessLoading ? "status" : "note"}>
            <p>{eliteAccessLoading
              ? "Checking catalogue eligibility…"
              : "No eligible catalogue pieces are currently available in this edit."}</p>
            {!eliteAccessLoading && !canAccessEliteCollections && (
              <small>Some luxury catalogue pieces require active DailyMrt Elite access.</small>
            )}
            {!eliteAccessLoading && <Link to="/elite/collections">Explore other collections <ArrowRight size={15} /></Link>}
          </div>
        )}
      </section>
      {relatedCollections.length > 0 && (
        <section className="elite-related-collections" aria-labelledby="related-collections-title">
          <span className="elite-eyebrow">CONTINUE EXPLORING</span>
          <h2 id="related-collections-title">Related collections.</h2>
          <div>
            {relatedCollections.map((related) => (
              <Link to={`/elite/collections/${related.id}`} key={related.id}>
                <span>{related.label}</span>
                <b>{related.title}<ArrowRight size={16} /></b>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function BrandsPage({ products }) {
  return (
    <main className="elite-inner-page">
      <div className="elite-inner-heading">
        <span className="elite-eyebrow">THE HOUSES OF LUXURY</span>
        <h1>Legends of Luxury.</h1>
        <p>Illustrative names only. Shoppable links appear only when verified Elite catalogue products exist.</p>
      </div>
      <div className="elite-brand-grid elite-brand-grid-page">
        {illustrativeBrands.map((brand) => {
          const catalogueBrand = findCatalogueBrand(products, brand);
          const routeBrand = catalogueBrand || brand;
          return (
            <Link
              className="elite-brand-name is-shoppable"
              key={brand}
              to={`/elite/brands/${encodeURIComponent(routeBrand)}`}
            >
              {brand}<small>{catalogueBrand ? "VIEW CATALOGUE" : "ILLUSTRATIVE / NOT PARTNERED"}</small>
            </Link>
          );
        })}
      </div>
    </main>
  );
}

function BrandPage({
  brand,
  wishlist,
  onToggleWishlist,
  onAdd,
  canAccessEliteCollections,
  eliteAccessLoading,
}) {
  const [catalogueState, setCatalogueState] = useState({ status: "loading", products: [], error: null });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setCatalogueState({ status: "loading", products: [], error: null });
    const normalizedBrand = normalizeBrandName(brand);

    getCatalogue(({ page, limit }) => getProducts(
      { page, limit, search: brand },
      { authenticated: true },
    ))
      .then((catalogueProducts) => {
        if (!active) return;
        const matchingProducts = catalogueProducts.filter(
          (product) => normalizeBrandName(product.brand) === normalizedBrand,
        );
        setCatalogueState({
          status: "success",
          products: filterProductsForAccess(matchingProducts, canAccessEliteCollections),
          error: null,
        });
      })
      .catch((error) => {
        if (!active) return;
        setCatalogueState({ status: "error", products: [], error });
      });

    return () => { active = false; };
  }, [brand, canAccessEliteCollections, retryCount]);

  const availableProducts = useMemo(
    () => filterEliteProducts(
      filterProductsForAccess(catalogueState.products, canAccessEliteCollections),
    ),
    [catalogueState.products, canAccessEliteCollections],
  );
  const isAccessError = catalogueState.error?.status === 401 || catalogueState.error?.status === 403;
  const accessLimited = !eliteAccessLoading && !canAccessEliteCollections;

  return (
    <main className="elite-inner-page elite-brand-page">
      <div className="elite-inner-heading">
        <span className="elite-eyebrow">ILLUSTRATIVE BRAND SHOWCASE</span>
        <h1>{brand}</h1>
        <p>Not an official partnership. Products appear here only when present and eligible in the verified catalogue.</p>
      </div>
      {(catalogueState.status === "loading" || (catalogueState.status === "success" && eliteAccessLoading)) && (
        <BrandPageStatus message={`Loading verified products from ${brand}…`} />
      )}
      {catalogueState.status === "error" && (
        <BrandPageStatus
          role="alert"
          message={isAccessError
            ? "Your current account cannot access this brand's catalogue. Sign in with an eligible Elite account to view restricted products."
            : `We couldn't load ${brand} products right now. Please try again.`}
          onRetry={isAccessError ? null : () => setRetryCount((count) => count + 1)}
        />
      )}
      {catalogueState.status === "success" && !eliteAccessLoading && availableProducts.length > 0 && (
        <ProductSection eyebrow="VERIFIED CATALOGUE" title={brand} products={availableProducts} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAdd={onAdd} light />
      )}
      {catalogueState.status === "success" && !eliteAccessLoading && availableProducts.length === 0 && (
        <BrandPageStatus
          message={accessLimited
            ? `No eligible ${brand} products are available under your current access.`
            : `No eligible products from ${brand} are currently available.`}
          accessNote={accessLimited ? "Some Luxury listings require active DailyMrt Elite access." : ""}
        />
      )}
    </main>
  );
}

function BrandPageStatus({ message, accessNote = "", role = "status", onRetry }) {
  return (
    <div className="elite-brand-state" role={role}>
      <p>{message}</p>
      {accessNote && <p className="elite-brand-access-note">{accessNote}</p>}
      <div className="elite-brand-state-actions">
        {onRetry && (
          <button type="button" className="elite-button elite-button-outline-dark" onClick={onRetry}>
            Try Again
          </button>
        )}
        <Link className="elite-button elite-button-outline-dark" to="/elite/brands">
          Explore Other Brands <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

function EliteProductIndex({ products, wishlist, onToggleWishlist, onAdd }) {
  const [params] = useSearchParams();
  const query = (params.get("q") || "").trim().toLowerCase();
  const category = params.get("category") || "";
  const categoryTitle = categories.find(([, id]) => id === category)?.[0];
  const filtered = products.filter((product) => {
    const searchable = `${product.name || ""} ${product.brand || ""} ${product.categoryId || ""}`.toLowerCase();
    return (!query || searchable.includes(query))
      && (!category || product.categoryId === category || searchable.includes(category.toLowerCase()));
  });
  return (
    <main className="elite-inner-page">
      <div className="elite-inner-heading">
        <span className="elite-eyebrow">VERIFIED ELITE CATALOGUE</span>
        <h1>{categoryTitle || "Exceptional pieces."}</h1>
        <p>Only explicitly approved, non-demo premium products appear here.</p>
      </div>
      {filtered.length > 0
        ? <ProductSection eyebrow="THE DESIGNER EDIT" title="Selected for distinction." products={filtered} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAdd={onAdd} light />
        : <p className="elite-no-results">No verified Elite products are available for this selection yet.</p>}
    </main>
  );
}

function ProductSection({
  eyebrow,
  title,
  products,
  wishlist,
  onToggleWishlist,
  onAdd,
  light = false,
  collectionEdit = false,
  showAvailability = false,
}) {
  if (!products.length) return null;
  return (
    <section className={`elite-product-section elite-reveal${light ? " is-light" : ""}${collectionEdit ? " is-collection-products" : ""}`}>
      <div className="elite-section-heading">
        <span className="elite-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      <div className="elite-product-grid">
        {products.map((product) => (
          <EliteProductCard
            key={product.id}
            product={product}
            wishlisted={wishlist.includes(product.id)}
            onToggleWishlist={onToggleWishlist}
            onAdd={onAdd}
            showAvailability={showAvailability}
          />
        ))}
      </div>
    </section>
  );
}

function EliteProductCard({ product, wishlisted, onToggleWishlist, onAdd, showAvailability = false }) {
  const navigate = useNavigate();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const image = product.image || product.hoverImage;
  return (
    <>
      <article className="elite-product-card">
        <Link className="elite-product-image" to={`/elite/products/${encodeURIComponent(product.id)}`} onClick={() => recordRecentProduct(product.id)}>
          {image && <img src={image} alt={product.name} loading="lazy" />}
          {product.hoverImage && <img className="elite-product-hover" src={product.hoverImage} alt="" aria-hidden="true" loading="lazy" />}
        </Link>
        <button
          type="button"
          className={`elite-wishlist${wishlisted ? " is-active" : ""}`}
          aria-label={`${wishlisted ? "Remove" : "Add"} ${product.name} ${wishlisted ? "from" : "to"} wishlist`}
          aria-pressed={wishlisted}
          onClick={() => onToggleWishlist?.(product.id)}
        ><Heart size={18} fill={wishlisted ? "currentColor" : "none"} /></button>
        <div className="elite-product-info">
          {product.brand && <span>{product.brand}</span>}
          <h3>{product.name}</h3>
          <strong>{formatCurrency(product.price)}</strong>
          {showAvailability && (
            <small className={`elite-product-availability${isProductUnavailable(product) ? " is-unavailable" : ""}`}>
              {getProductAvailabilityLabel(product)}
            </small>
          )}
          {(product.sizes || product.availableSizes) && <small>Sizes: {(product.sizes || product.availableSizes).join(" · ")}</small>}
          <div className="elite-product-actions">
            <button type="button" onClick={() => setQuickViewOpen(true)}>Quick view</button>
            <Link to={`/elite/products/${encodeURIComponent(product.id)}`}>View product</Link>
          </div>
        </div>
      </article>
      {quickViewOpen && (
        <div className="elite-quick-view-backdrop" role="dialog" aria-modal="true" aria-label={`Quick view: ${product.name}`} onMouseDown={(event) => event.target === event.currentTarget && setQuickViewOpen(false)}>
          <section className="elite-quick-view-panel">
            <button type="button" className="elite-modal-close" onClick={() => setQuickViewOpen(false)} aria-label="Close quick view"><X size={22} /></button>
            {image && <img src={image} alt={product.name} />}
            <div><span>{product.brand}</span><h2>{product.name}</h2><strong>{formatCurrency(product.price)}</strong><p>{product.description || "Details as provided by the catalogue."}</p>
              <button
                type="button"
                className="elite-button elite-button-gold"
                disabled={showAvailability && isProductUnavailable(product)}
                onClick={() => { onAdd?.(product, 1); setQuickViewOpen(false); }}
              >{showAvailability && isProductUnavailable(product) ? "Unavailable" : "Add to bag"} <ShoppingBag size={16} /></button>
              <button type="button" className="elite-text-button" onClick={() => { setQuickViewOpen(false); navigate(`/elite/products/${encodeURIComponent(product.id)}`); }}>View complete details <ArrowRight size={15} /></button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function EliteProductDetail({ productId, products, wishlist, onToggleWishlist, onAdd }) {
  const navigate = useNavigate();
  const [activeImage, setActiveImage] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const product = products.find((item) => String(item.id) === String(productId));
  if (!product) {
    return <main className="elite-inner-page elite-no-product"><span className="elite-eyebrow">THE ELITE CATALOGUE</span><h1>Piece not found.</h1><p>This item is not currently on the verified Elite list.</p><Link className="elite-button elite-button-gold" to="/elite/products">Return to the edit</Link></main>;
  }
  const images = [...new Set([
    ...(Array.isArray(product.images) ? product.images.map((image) => image.url || image).filter(Boolean) : []),
    product.image,
    product.hoverImage,
  ].filter(Boolean))];
  const selectedImage = images[activeImage] || product.image;
  const saved = wishlist.includes(product.id);

  function buyNow() {
    onAdd?.(product, 1);
    navigate("/checkout");
  }

  return (
    <main className="elite-detail">
      <div className="elite-detail-gallery">
        {images.length > 1 && <div className="elite-detail-thumbnails">{images.map((image, index) => <button type="button" className={index === activeImage ? "is-active" : ""} key={image} onClick={() => setActiveImage(index)} aria-label={`View image ${index + 1}`}><img src={image} alt="" /></button>)}</div>}
        {selectedImage && <button className="elite-detail-main-image" type="button" onClick={() => setViewerOpen(true)} aria-label="Open product image"><img src={selectedImage} alt={product.name} /></button>}
      </div>
      <aside className="elite-detail-info">
        {product.brand && <span className="elite-eyebrow">{product.brand}</span>}
        <h1>{product.name}</h1>
        <strong className="elite-detail-price">{formatCurrency(product.price)}</strong>
        {product.description && <p className="elite-detail-description">{product.description}</p>}
        {product.specifications && <dl className="elite-detail-specs">{Object.entries(product.specifications).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl>}
        <div className="elite-detail-actions">
          <button className="elite-button elite-button-gold" type="button" onClick={() => onAdd?.(product, 1)}><ShoppingBag size={16} />Add to bag</button>
          <button className="elite-button elite-button-outline-dark" type="button" onClick={buyNow}>Buy now</button>
        </div>
        <button className={`elite-detail-wishlist${saved ? " is-active" : ""}`} type="button" onClick={() => onToggleWishlist?.(product.id)}><Heart size={17} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Add to wishlist"}</button>
        <p className="elite-detail-trust"><ShieldCheck size={16} />Authenticity and delivery details are shown only when supported by catalogue data.</p>
      </aside>
      {viewerOpen && selectedImage && (
        <div className="elite-video-modal" role="dialog" aria-modal="true" aria-label="Product image viewer" onMouseDown={(event) => event.target === event.currentTarget && setViewerOpen(false)}>
          <button type="button" onClick={() => setViewerOpen(false)} aria-label="Close image viewer"><X size={24} /></button><img src={selectedImage} alt={product.name} />
        </div>
      )}
    </main>
  );
}

function MembershipBanner({ isMembershipPage = false, onExploreBenefits }) {
  return (
    <section className="elite-membership-banner elite-reveal elite-ambient">
      <EliteMembershipCard />
      <div>
        <span className="elite-eyebrow">AN EXPERIENCE IN ITS OWN RIGHT</span>
        <h2>Privilege,<br /><i>redefined.</i></h2>
        <p>Early access, considered service and personal discovery are proposed benefits—not active subscriptions.</p>
        {isMembershipPage
          ? <button className="elite-button elite-button-gold" type="button" onClick={onExploreBenefits}>Explore Benefits <ArrowRight size={16} /></button>
          : <Link className="elite-button elite-button-gold" to="/elite/membership">Explore Membership <ArrowRight size={16} /></Link>}
      </div>
    </section>
  );
}

const proposedMembershipBenefits = [
  {
    id: "early-access",
    title: "Early access to selected collections",
    description: "A proposed first look at seasonal edits and considered new arrivals.",
    images: [1, 2, 3].map((number) => `/images/elite/membership-benefits/early-access/0${number}.webp`),
    imagePosition: "center 24%",
  },
  {
    id: "personal-shopping",
    title: "Personalized shopping assistance",
    description: "Thoughtful guidance shaped around individual style and gifting preferences.",
    images: [1, 2, 3].map((number) => `/images/elite/membership-benefits/personal-shopping/0${number}.webp`),
    imagePosition: "center 24%",
  },
  {
    id: "exclusive-experiences",
    title: "Exclusive member experiences",
    description: "Potential invitations to curated experiences and private collection previews.",
    images: [1, 2, 3].map((number) => `/images/elite/membership-benefits/exclusive-experiences/0${number}.webp`),
    imagePosition: "center 24%",
  },
  {
    id: "priority-assistance",
    title: "Priority customer assistance",
    description: "A proposed, more personal route to help with shopping and service questions.",
    images: [1, 2, 3].map((number) => `/images/elite/membership-benefits/priority-assistance/0${number}.webp`),
    imagePosition: "center 24%",
  },
  {
    id: "members-only-collections",
    title: "Members-only collections",
    description: "A future edit that could be reserved for eligible members if the service launches.",
    images: [1, 2, 3].map((number) => `/images/elite/membership-benefits/members-only-collections/0${number}.webp`),
    imagePosition: "center",
  },
  {
    id: "private-invitations",
    title: "Private invitations",
    description: "Potential invitations to launches, seasonal moments and considered gifting edits.",
    images: [1, 2, 3].map((number) => `/images/elite/membership-benefits/private-invitations/0${number}.webp`),
    imagePosition: "center",
  },
];

function MembershipPage() {
  function scrollToBenefits() {
    const benefits = document.getElementById("elite-membership-benefits");
    if (!benefits) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    benefits.scrollIntoView({ behavior, block: "start" });
  }

  return (
    <main className="elite-inner-page elite-membership-page">
      <MembershipBanner isMembershipPage onExploreBenefits={scrollToBenefits} />
      <MembershipBenefitsSection />
    </main>
  );
}

function MembershipBenefitsSection() {
  const [slidesPaused, setSlidesPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);
    updatePreference();
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updatePreference);
      return () => mediaQuery.removeEventListener("change", updatePreference);
    }
    mediaQuery.addListener(updatePreference);
    return () => mediaQuery.removeListener(updatePreference);
  }, []);

  return (
      <section className="elite-membership-benefits" id="elite-membership-benefits" aria-labelledby="elite-membership-benefits-title">
        <div className="elite-inner-heading">
          <span className="elite-eyebrow">PROPOSED BENEFITS</span>
          <h1 id="elite-membership-benefits-title">Privilege, considered.</h1>
          <p>Membership has not launched. These ideas are not active benefits and cannot be purchased or activated.</p>
        </div>
        <button
          type="button"
          className="elite-membership-benefit-pause"
          onClick={() => setSlidesPaused((paused) => !paused)}
          disabled={reducedMotion}
          aria-controls="elite-membership-benefit-grid"
          aria-pressed={slidesPaused || reducedMotion}
          aria-label={reducedMotion
            ? "Membership benefit slideshows are paused due to reduced motion settings"
            : slidesPaused
              ? "Resume membership benefit slideshows"
              : "Pause membership benefit slideshows"}
        >
          {slidesPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        </button>
        <div className="elite-membership-benefit-grid" id="elite-membership-benefit-grid">
          {proposedMembershipBenefits.map((benefit, index) => (
            <article className="elite-membership-benefit" key={benefit.title}>
              <EliteMembershipBenefitSlideshow
                images={benefit.images}
                objectPosition={benefit.imagePosition}
                staggerMs={index * 100}
                paused={slidesPaused}
                reducedMotion={reducedMotion}
              />
              <div className="elite-membership-benefit-copy">
                <h2>{benefit.title}</h2>
                <p>{benefit.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
  );
}

function ConciergeBanner() {
  return (
    <section className="elite-concierge-banner elite-reveal">
      <span className="elite-eyebrow">PERSONAL DISCOVERY</span>
      <h2>Luxury, made personal.</h2>
      <p>A considered space to shape a style or gifting request. No live assistant is connected.</p>
      <Link className="elite-button elite-button-outline" to="/elite/concierge">Enter the concierge <ArrowUpRight size={16} /></Link>
    </section>
  );
}

function ConciergePage() {
  const [request, setRequest] = useState("");
  const [prepared, setPrepared] = useState(false);
  return (
    <main className="elite-inner-page elite-concierge-page">
      <span className="elite-eyebrow">PERSONAL DISCOVERY / CONCEPT</span>
      <h1>Luxury, made personal.</h1>
      <p>Prepare a note for a future concierge. This form is local only; it does not send a request or connect you to an assistant.</p>
      <label htmlFor="elite-concierge-request">Your style or gifting brief</label>
      <textarea id="elite-concierge-request" value={request} onChange={(event) => { setRequest(event.target.value); setPrepared(false); }} placeholder="Tell us what you are looking for" />
      <button className="elite-button elite-button-gold" type="button" onClick={() => setPrepared(Boolean(request.trim()))}>Prepare note <ArrowRight size={16} /></button>
      {prepared && <p role="status">Your note is ready locally. It has not been sent.</p>}
    </main>
  );
}

function EliteFooter() {
  return (
    <footer className="elite-footer">
      <div className="elite-footer-top">
        <div><span className="elite-eyebrow">DAILYMRT ELITE</span><h2>Luxury Is an Expression.</h2></div>
        <Link to="/" className="elite-footer-back">Return to DailyMrt <ArrowUpRight size={16} /></Link>
      </div>
      <div className="elite-footer-links">
        <div><h3>Discover</h3><Link to="/elite/collections">Collections</Link><Link to="/elite/brands">The Houses of Luxury</Link><Link to="/elite/products">Verified product edit</Link></div>
        <div><h3>Experience</h3><Link to="/elite/membership">Membership concept</Link><Link to="/elite/concierge">Concierge concept</Link><Link to="/help-center">Customer care</Link></div>
        <div><h3>Information</h3><Link to="/privacy-policy">Privacy policy</Link><Link to="/terms-of-use">Terms of use</Link><span>Illustrative showcase · verified catalogue only</span></div>
      </div>
      <div className="elite-footer-mark"><b>DailyMrt</b><span>ELITE</span><small>Luxury, Without Compromise.</small></div>
    </footer>
  );
}
