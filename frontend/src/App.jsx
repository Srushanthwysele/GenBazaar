import VisualResults from "./modules/customer/components/VisualResults";
import ImageSearch from "./modules/customer/components/ImageSearch";
import { mobileQuery } from "./modules/customer/mobileDiscovery";
import { useCompactDesktopNavigation, useMobileFashion, useNarrowDesktopNavigation } from "./modules/customer/components/MobileFashionDiscovery";
import { productSizes, productColors, validSize, validColor, itemStock, getNextCartQuantity, changeVariant } from "./modules/customer/productSizes";
import { SizeButtons, ColorButtons, SizeDialog, sizeMessage, colorMessage } from "./modules/customer/components/ProductSizes";
import { initialProductColor, productImageViews, productVariantKey, selectedProductVariant } from "./modules/customer/productVariants";
import ProductGallery from "./components/product/ProductGallery";
import { Component, createContext, Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  BadgePercent,
  Bell,
  Boxes,
  CalendarDays,
  Building2,
  Camera,
  CreditCard,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CircleAlert,
  ClipboardList,
  Clock3,
  Copy,
  Crown,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  FileUp,
  House,
  History,
  ImagePlus,
  IndianRupee,
  LockKeyhole,
  Mail,
  MapPin,
  Menu,
  MoreVertical,
  MoreHorizontal,
  Minus,
  Plus,
  Package,
  PackageCheck,
  PackageOpen,
  PackagePlus,
  Palette,
  Pencil,
  Phone,
  Power,
  RefreshCw,
  ReceiptText,
  RotateCcw,
  Search,
  Settings,
  Shirt,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Trash2,
  Truck,
  Upload,
  UserRound,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import sareeCraftsDesktopBanner from "./assets/images/sareecrafts-desktop-landscape.jpg";
import wyseleKisanDesktopBanner from "./assets/images/wysele-kisan-desktop-landscape.jpg";
import sareeCraftsMobileBanner from "./assets/images/sareecrafts-mobile-banner.jpg";
import wyseleKisanMobileBanner from "./assets/images/wysele-kisan-mobile-banner.jpg";
import { Badge, Button, Drawer as UiDrawer, Input, Modal, PasswordVisibilityToggle, Select } from "./components/Ui";
import ProductCamera from "./modules/seller/components/ProductCamera";
import { compressProductPhoto } from "./modules/seller/productPhoto";
import SellerVerificationForm from "./modules/seller/SellerVerificationForm";
import SellerVerificationPage, { SellerVerificationErrorBoundary } from "./modules/seller/SellerVerificationPage.jsx";
import SellerDashboardPage from "./modules/seller/pages/SellerDashboard.jsx";
import EmailOtpVerification from "./modules/auth/components/EmailOtpVerification";
import AdminPortal, { AdminInviteAcceptance, AdminLogin, AdminRenderErrorBoundary } from "./modules/admin/AdminPortal";
import { FSSAI_DOCUMENT_ID, PRODUCT_TYPES, SELLER_TYPES, VERIFICATION_STATUSES, getLicenceExpiryStatus, normalizeSellerType, sellerDocumentRequirements } from "./modules/seller/verificationConfig";
import { sellerService } from "./services/sellerService";
import { getOrdersForSeller } from "./modules/seller/sellerDashboardData";
import { clearDemoSession, getDemoSession, isDevelopmentAdminLoginAvailable, registerDemoUser, restoreDemoSession, signInDemoUser, updateDemoSellerVerificationStatus } from "./services/demoAuth";
import { activateCustomerEliteMembership, changeCustomerPassword, deactivateCustomerAccount, deleteCustomerAccount, deleteCustomerAddress, getCustomerAddresses, getCustomerProfile, getCustomerShoppingPreferences, saveCustomerAddress, updateCustomerProfile, updateCustomerShoppingPreferences } from "./services/customerService";
import { getEliteAccessPolicy } from "./services/eliteService";
import { apiRequest, hasApiSession, isBackendSession, resolveApiAssetUrl } from "./services/api";
import { getEmailVerificationStatus, resetPassword } from "./services/authService";
import { getAuthErrorMessage } from "./services/authFeedback";
import { addCustomerWishlistItem, getCustomerWishlist, removeCustomerWishlistItem, wishlistEntryFromApi } from "./services/wishlistService";
import { getPasswordMatchMessage, getPasswordStrengthError, isStrongPassword, validatePasswordChange } from "./services/passwordValidation";
import { cancelCheckout, clearCheckoutRequestId, createCheckout, createCheckoutOrder, getCheckout, getCheckoutOptions, getCheckoutQuote, getCheckoutRequestId } from "./services/checkoutService";
import { CART_COUPONS, CART_PRODUCT_DETAILS, CART_STORAGE_KEY, ORDER_HISTORY_STORAGE_KEY, SAVED_CART_STORAGE_KEY } from "./config/cartConfig";
import { calculateCartSummary, formatCurrency, getDeliveryFee, getDiscountPercentage, getEstimatedDeliveryDate, getMockDeliveryDetails, validateCartCoupon } from "./services/cartPricing";
import { getProductCategories } from "./services/productService";
import { addCustomerCartItem, clearCustomerCart, getCustomerCart, removeCustomerCartItem, synchronizeGuestCart, updateCustomerCartItem } from "./services/cartService";
import { cartFromApi } from "./services/cartEntryMapper";
import { fetchAndMergeGuestCart } from "./services/guestCartSync";
import { getSellerInventory, updateSellerInventoryItem } from "./services/sellerInventoryService";
import { buildInventoryUpdate } from "./services/sellerInventoryState";
import {
  archiveSellerProduct,
  createSellerProduct,
  getSellerParentCategoryId,
  getSellerProductCategories,
  getSellerProducts,
  getSellerProductCategoryId,
  isSellerFashionCategory,
  mapSellerProduct,
  mapSellerProductCategories,
  setSellerProductStatus,
  updateSellerProduct,
  uploadSellerProductImages,
} from "./modules/seller/productService";
import {
  buildSellerBusinessProfilePayload,
  createSellerBusinessProfile,
  getSellerBusinessProfile,
  mapSellerBusinessProfile,
  requestSellerBusinessActivation,
  updateSellerBusinessProfile,
} from "./modules/seller/businessProfileService.js";
import { fetchCartAvailability, getCartAvailability, getCartAvailabilityLabel, getCheckoutAvailabilityRefreshIds, isDatabaseCartItem, markCartAvailability, mergeCartAvailability } from "./services/cartAvailability";
import { isScratchRewardCode, markCustomerScratchRewardUsed } from "./services/scratchRewards";
import { isDemoVoucherCode, markCustomerDemoVoucherUsed } from "./services/rewardsHub";
import { createPendingMockPrescription, isPrescriptionCartLineValid, isPrescriptionDemoProduct, withSimulatedPrescriptionStatus } from "./modules/customer/prescriptionWorkflow.js";
import { repairMojibakeData, repairMojibakeText } from "./utils/textEncoding";
import { WISHLIST_PRODUCT_DETAILS, WISHLIST_STORAGE_KEY } from "./config/wishlistConfig";
import { SUPPORT_ROUTE, SUPPORT_CATEGORIES, createSupportState } from "./config/supportNavigation";
import FeaturedProducts, { createDemoFeaturedProducts, createDemoSellerProfiles, FeaturedProductCard } from "./modules/customer/components/FeaturedProducts";
import { fashionFilters } from "./modules/customer/fashionFilters";
import { FashionControls, FashionSummary } from "./modules/customer/components/FashionFilters";
import SearchFilters from "./modules/customer/components/SearchFilters";
import { matchesSearchFacets } from "./modules/customer/searchFacets";
import ShopByBudget from "./modules/customer/components/ShopByBudget";
import { getShopByBudgetLimit, getShopByBudgetUrl, SHOP_BY_BUDGET_LIMITS, isProductWithinBudget } from "./modules/customer/shopByBudget";
import ProductRecommendations from "./modules/customer/components/ProductRecommendations";
import BrandDiscoveryPage from "./modules/customer/pages/BrandDiscoveryPage";
import ShoppingPreferencesSection from "./modules/customer/components/ShoppingPreferencesSection";
import { canAccessLuxury, DEFAULT_SHOPPING_MODE, filterProductsForAccess, prioritizeProductsForMode, readShoppingMode, saveShoppingMode, SHOPPING_MODES } from "./modules/customer/shoppingPreferences";
import {
  brandSlug,
  createDemoCollectionProducts,
  getProductCollectionTier,
  normalizeBrandName,
} from "./modules/customer/catalogueCollections";
import RecentlyViewedProducts from "./modules/customer/components/RecentlyViewedProducts";
import MyOrders from "./modules/customer/pages/MyOrders";
import ProductReviews from "./modules/customer/components/ProductReviews";
import { clearRecentlyViewed, getRecentlyViewedIds, recordRecentlyViewed, RECENTLY_VIEWED_EVENT } from "./modules/customer/recentlyViewed";
import { getSimilarProducts } from "./modules/customer/recommendationService";
import { getProductById, getProductRecommendations, getCatalogue } from "./services/productService";
import { isDatabaseProductId } from "./services/catalogueMapper";
import { createDemoOrder } from "./services/demoCheckout.js";
import { MarketplaceDemoContext } from "./marketplaceContext";
import { categoryCounts, resolveCatalogueDisplay } from "./services/catalogueDisplay";
import MegaMenu from "./modules/customer/components/MegaMenu";
import CategoryLandingPage from "./modules/customer/components/CategoryLandingPage";
import SubcategoryProductGrid from "./modules/customer/components/SubcategoryProductGrid";
import HelpCenterExperience from "./modules/customer/pages/HelpCenterExperience";
import TrackOrder from "./modules/customer/pages/TrackOrder";
import ShoppingCircles from "./modules/customer/pages/ShoppingCircles";
import CustomerOrdersPage from "./modules/customer/pages/CustomerOrdersPage";
import SellerOrdersPortal from "./modules/seller/SellerOrdersPortal";
import ScratchAndWinPage, { MyRewardsSection } from "./modules/customer/pages/ScratchAndWin";
import { ExclusiveOffersPage, GiftCardsPage, ReferAndEarnPage, RewardHistoryPage, RewardsHubPage, VouchersPage } from "./modules/customer/pages/RewardsHub";
import AccountLayout from "./layouts/AccountLayout";
import VirtualTryOn from "./modules/customer/components/VirtualTryOn";
import VirtualTryOnPage from "./modules/customer/pages/VirtualTryOnPage";
import { orderTrackingService } from "./services/orderTrackingService";
import Footer from "./components/navigation/Footer";
import MobileNavigation from "./components/navigation/MobileNavigation";
import Logo from "./components/Logo";
import CartQuantityControl, { CartQuantityContext } from "./components/CartQuantityControl";
import { createBusinessCatalog, createMarketplaceBusinesses, getHyderabadLocality, getHyderabadLocalityByPin, getNearestHyderabadLocality, HYDERABAD_LOCALITIES } from "./modules/customer/businessCatalog";
import { getDemoProductCategoryFallbackImagePath } from "./modules/customer/demoProductCatalog.js";
import { readFollowedStores, saveFollowedStores } from "./services/localStoreFollowService";
import ProductFilters from "./components/product/ProductFilters";
import EliteExperience from "./modules/elite/EliteExperience";
import {
  FORMAL_SHIRT_FILTER_SECTIONS,
  MEN_FASHION_FILTER_KEYS,
  TOPWEAR_FILTER_KEYS,
  getMenCategoryBreadcrumbs,
  getMenCategoryPathLabel,
  getMenFashionFilterSections,
  getMenFashionPricePresets,
  getMenFashionProducts,
  getMenShirtFilterSections,
  getTopwearFilterSections,
  getTopwearPricePresets,
  getTopwearProducts,
  getFormalShirtPricePresets,
  isMenTopwearPath,
  getProductsForMenCategoryPath,
  readFormalShirtFilters,
} from "./modules/customer/formalShirtFilters";
import {
  SAREE_FILTER_SECTIONS,
  getSareeFilterSections,
  getSareePricePresets,
  getSareeProducts,
} from "./modules/customer/sareeFilters";
import {
  CATEGORY_NAVIGATION,
  DESKTOP_CATEGORY_NAVIGATION,
  buildCategoryBrowseUrl,
  getCategoryGroup,
  getCategoryGroupsForNavigation,
  getCategorySubcategory,
  getProductTypesForSubcategory,
  expandProductTypeFilters,
  matchesProductTypes,
  matchesCategoryGroupProduct,
  matchesCategorySubcategoryProduct,
} from "./modules/customer/categoryNavigation";
import {
  CATEGORY_LANDING_PAGES,
  CATEGORY_LANDING_ROUTE_BY_NAV_LABEL,
  HANDMADE_PRODUCTS,
  HANDMADE_SUBCATEGORY_ROUTE,
  getCategoryLandingRoute,
} from "./modules/customer/categoryLandingPages";
import { HEALTHCARE_CATEGORY_ID, HEALTHCARE_CATEGORY_NAME, HEALTHCARE_MEGA_MENU_SECTIONS, HEALTHCARE_SUBCATEGORIES } from "./modules/customer/healthcareCatalog";
import {
  getPriceSearchLabel,
  getRelatedSearchCategories,
  getRecentSearchStorageKey,
  getSearchProductScore,
  matchesSearchQuery,
  parsePriceSearchQuery,
  readRecentSearches,
  saveRecentSearches,
  searchCatalogue,
  searchCatalogueBrands,
  searchCatalogueCollections,
  searchPartnerStores,
  searchPriceSuggestions,
  searchProducts,
} from "./modules/customer/smartSearch";

class AccountRouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: "" };
  }

  static getDerivedStateFromError(error) {
    return { error: error instanceof Error ? error.message : "The account page could not be displayed." };
  }

  componentDidCatch(error) {
    console.error("DailyMrt account route error", error);
  }

  render() {
    if (this.state.error) {
      return <main className="inner-page"><div className="empty-state"><h1>Your account is temporarily unavailable</h1><p>{this.state.error}</p><Link className="button primary" to="/">Return home</Link></div></main>;
    }
    return this.props.children;
  }
}
const DELIVERY_LOCATION_STORAGE_KEY = "genbazaar:delivery-location";
function isValidDeliveryLocation(location) {
  const locality = location && getHyderabadLocality(location.city);
  return Boolean(locality && location.pinCode === locality[1]);
}

function readDeliveryLocation() {
  try {
    const storedLocation = localStorage.getItem(DELIVERY_LOCATION_STORAGE_KEY);
    if (!storedLocation) return { location: null, error: "" };

    const stored = JSON.parse(storedLocation);
    const location = repairMojibakeData(stored);
    if (JSON.stringify(location) !== JSON.stringify(stored)) {
      localStorage.setItem(DELIVERY_LOCATION_STORAGE_KEY, JSON.stringify(location));
    }
    if (!isValidDeliveryLocation(location)) {
      return { location: null, error: "DailyMrt is currently available in Hyderabad. Please choose a Hyderabad locality." };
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
  if (!city.trim() && !pinCode) return "Search for a Hyderabad locality or PIN code.";
  const locality = getHyderabadLocality(city) || getHyderabadLocalityByPin(pinCode);
  if (!locality || (pinCode && pinCode !== locality[1])) {
    return "DailyMrt is currently available in Hyderabad. We look forward to serving your city soon!";
  }
  return "";
}

const categories = [
  { id: "mobiles", name: "Mobiles", image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "electronics", name: "Electronics", image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "fashion-men", name: "Fashion - Men", image: "https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
  { id: "fashion-women", name: "Fashion - Women", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=700&q=85", requiresFssai: false },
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
  { id: HEALTHCARE_CATEGORY_ID, name: HEALTHCARE_CATEGORY_NAME, image: HEALTHCARE_SUBCATEGORIES[3].image, requiresFssai: false, requiresHealthcareReview: true, subcategories: HEALTHCARE_SUBCATEGORIES.map(({ name }) => name) },
  { id: "handmade-products", name: "Handmade Products", image: "/images/business-categories/local-handmade-products.jpg", route: "/handmade-products", requiresFssai: false },
];
const demoCategories = categories.map((category) => ({
  ...category,
  image: getDemoProductCategoryFallbackImagePath(category.id),
}));

function getCategoryHref(category) {
  const landingRoute = getCategoryLandingRoute(category?.id);
  if (landingRoute) return landingRoute;
  if (category?.route) return category.route;
  return category?.id ? `/shop?categoryId=${encodeURIComponent(category.id)}` : "/shop";
}

const products = [
  { id: 3, name: "Small-batch granola", price: 640, seller: "Ramu Kirana", category: "Grocery & Essentials", image: null, hoverImage: null },
];

const businesses = createMarketplaceBusinesses(categories);
const demoFeaturedSellers = createDemoSellerProfiles(categories, businesses);
const demoFeaturedProducts = createDemoFeaturedProducts(categories, demoFeaturedSellers);
const allProducts = [...createBusinessCatalog(businesses, products, demoFeaturedProducts), ...HANDMADE_PRODUCTS];
const demoStoreCounts = new Map();
for (const product of allProducts) {
  demoStoreCounts.set(product.businessId, (demoStoreCounts.get(product.businessId) || 0) + 1);
}
const getCatalogProduct = (product) => allProducts.find((entry) => entry.id === product.id) || product;
const productImage = (product) => product?.image || allProducts.find((entry) => entry.id === product?.id)?.image || null;

function ProductThumbnail({ product, placeholderClassName, imageClassName, loading = "lazy" }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [imageSource, setImageSource] = useState(resolveApiAssetUrl(productImage(product)));
  const fallbackImage = product?.isDemoListing && product.categoryId
    ? getDemoProductCategoryFallbackImagePath(product.sourceCategoryId || product.categoryId)
    : null;

  useEffect(() => {
    setImageSource(resolveApiAssetUrl(productImage(product)));
    setImageFailed(false);
  }, [product?.id, product?.image]);

  function handleImageError() {
    if (fallbackImage && imageSource !== fallbackImage) {
      setImageSource(fallbackImage);
      return;
    }
    setImageFailed(true);
  }

  if (imageSource && !imageFailed) {
    return <img className={imageClassName} src={imageSource} alt={product.name} loading={loading} onError={handleImageError} />;
  }
  return (
    <span className={placeholderClassName} role="img" aria-label={`${product.name}: product photo unavailable`}>
      Product photo unavailable
    </span>
  );
}

function cartVariantLabel(item) {
  return [
    item.selectedOption && `${item.options?.label || "Size"}: ${item.selectedOption}`,
    item.selectedColor && `Colour: ${item.selectedColor}`,
  ].filter(Boolean).join(" · ") || item.variantName || "";
}

const homeCampaigns = [
  {
    eyebrow: "Made for everyday",
    title: "Everyday essentials, closer to home.",
    description: "Find the useful things you need from stores in your community.",
    category: "Grocery & Essentials",
    action: "Shop essentials",
    image: "/images/business-categories/grocery-essentials.jpg",
    alt: "An Indian shopkeeper among shelves of grocery goods.",
  },
  {
    eyebrow: "Style with a story",
    title: "Discover independent local style.",
    description: "Explore clothing and thoughtful finds from neighbourhood sellers.",
    category: "Fashion - Women",
    action: "Explore fashion",
    image: "/images/business-categories/fashion-women.jpg",
    alt: "Colorful clothing displayed at an Indian market.",
  },
  {
    eyebrow: "Neighbourhood finds",
    title: "Your next favourite is closer than you think.",
    description: "Browse useful products from stores and sellers around you.",
    category: "Electronics",
    action: "Browse electronics",
    image: "/images/business-categories/electronics.jpg",
    alt: "Vintage electronics and radios displayed in an Indian shop.",
  },
];

const salesSlides = [
  {
    id: "fashion-men",
    category: "Fashion - Men",
    discount: "UP TO 50% OFF",
    headline: "Upgrade Your Style",
    image: "/images/sales/fashion-men.png",
    alt: "Fashion - Men promotional photograph with a model in green casual wear",
    imagePosition: "50% 0%",
    imagePositionMobile: "100% 50%",
  },
  {
    id: "fashion-women",
    category: "Fashion - Women",
    discount: "UP TO 60% OFF",
    headline: "The Grand Style Sale",
    image: "/images/sales/fashion-women.png",
    alt: "Fashion - Women promotional photograph with a model in floral clothing",
    imagePosition: "50% 0%",
    imagePositionMobile: "100% 50%",
  },
  {
    id: "kids-baby",
    category: "Kids & Baby",
    discount: "UP TO 40% OFF",
    headline: "Little Stars Sale",
    image: "/images/sales/kids-baby.png",
    alt: "Kids & Baby promotional photograph with three smiling children",
    imagePosition: "50% 0%",
    imagePositionMobile: "90% 50%",
  },
  {
    id: "home-furniture",
    category: "Home & Furniture",
    discount: "UP TO 45% OFF",
    headline: "Home Makeover Sale",
    image: "/images/sales/home-furniture-v2.png",
    alt: "Home & Furniture promotional photograph with a green sofa and interior",
    imagePosition: "50% 0%",
    imagePositionMobile: "100% 50%",
  },
  {
    id: "kitchen",
    category: "Kitchen",
    discount: "UP TO 35% OFF",
    headline: "Kitchen Carnival",
    image: "/images/sales/kitchen.png",
    alt: "Kitchen promotional photograph with appliances and cookware",
    imagePosition: "50% 45%",
    imagePositionMobile: "90% 50%",
  },
  {
    id: "beauty-personal-care",
    category: "Beauty & Personal Care",
    discount: "UP TO 50% OFF",
    headline: "Beauty Fest",
    image: "/images/sales/beauty-personal-care.png",
    alt: "Beauty & Personal Care promotional photograph with a model and beauty products",
    imagePosition: "58% 50%",
    imagePositionMobile: "0% 50%",
  },
  {
    id: "saree-crafts",
    category: "SareeCrafts",
    headline: "Timeless Tradition. Modern Elegance.",
    description: "Discover exquisite sarees, lehengas and designer ethnic wear.",
    supportingText: "Celebrating Indian Craftsmanship.",
    action: "Explore Collection",
    image: sareeCraftsDesktopBanner,
    imageMobile: sareeCraftsMobileBanner,
    dailymrtLogo: "/images/sales/dailymrt-logo.svg",
    logo: "/images/sales/sareecrafts-logo.png",
    imagePosition: "50% 0%",
    imagePositionMobile: "50% 50%",
    alt: "DailyMrt × Saree Crafts: Timeless Tradition. Modern Elegance. Explore Collection.",
    link: "https://sareecrafts.com/",
    isExternal: true,
  },
  {
    id: "wysele-kisan",
    category: "Wysele Kisan",
    headline: "From Farm to Family",
    subtitle: "Fresh Produce. Local Farmers. Smarter Farming.",
    description: "Discover fresh local produce and connect with the agricultural community through Wysele Kisan.",
    image: wyseleKisanDesktopBanner,
    imageMobile: wyseleKisanMobileBanner,
    imagePosition: "50% 42%",
    imagePositionMobile: "50% 50%",
    dailymrtLogo: "/images/sales/dailymrt-logo.svg",
    alt: "An Indian farmer harvesting fresh cabbage in a green field.",
    link: "https://wysele-kisan.vercel.app/",
    isExternal: true,
    isWyseleKisan: true,
  },
];

function formatSalesCategory(category) {
  return repairMojibakeText(category);
}

function SalesCarouselMobileCta() {
  return (
    <span className="sales-carousel-mobile-actions" aria-hidden="true">
      <span className="sales-carousel-mobile-cta">Shop Now <span>→</span></span>
    </span>
  );
}

function preloadSalesImage(src) {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => {
      if (typeof image.decode !== "function") {
        resolve();
        return;
      }
      image.decode().then(resolve).catch(reject);
    };
    image.onerror = reject;
    image.src = src;
  });
}

function SalesCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imagesReady, setImagesReady] = useState(false);
  const [imageError, setImageError] = useState(false);
  const touchStartRef = useRef(null);
  const suppressTouchClickUntilRef = useRef(0);
  const slide = salesSlides[activeIndex];

  useEffect(() => {
    let cancelled = false;
    const images = [...new Set(salesSlides.flatMap((item) => [
      item.image,
      item.imageMobile,
      item.logo,
      item.dailymrtLogo,
    ].filter(Boolean)))];
    Promise.all(images.map(preloadSalesImage))
      .then(() => {
        if (!cancelled) setImagesReady(true);
      })
      .catch(() => {
        if (!cancelled) setImageError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (paused || !imagesReady) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % salesSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, imagesReady]);

  function showSlide(direction) {
    setActiveIndex((current) => (current + direction + salesSlides.length) % salesSlides.length);
  }

  function handleTouchEnd(event) {
    if (touchStartRef.current !== null) {
      const distance = event.changedTouches[0].clientX - touchStartRef.current;
      if (Math.abs(distance) > 45) {
        suppressTouchClickUntilRef.current = Date.now() + 700;
        showSlide(distance < 0 ? 1 : -1);
      }
    }
    touchStartRef.current = null;
    setPaused(false);
  }

  function handleBannerClickCapture(event) {
    if (Date.now() >= suppressTouchClickUntilRef.current) return;
    event.preventDefault();
    suppressTouchClickUntilRef.current = 0;
  }

  const bannerInteractionProps = {
    onMouseEnter: () => setPaused(true),
    onMouseLeave: () => setPaused(false),
    onTouchStart: (event) => {
      touchStartRef.current = event.touches[0].clientX;
      setPaused(true);
    },
    onTouchEnd: handleTouchEnd,
    onTouchCancel: () => {
      touchStartRef.current = null;
      setPaused(false);
    },
    onClickCapture: handleBannerClickCapture,
  };

  if (imageError) {
    return (
      <section className="sales-carousel" aria-label="Promotional sales carousel">
        <div className="sales-carousel-status" role="alert">Unable to load promotional deals.</div>
      </section>
    );
  }

  if (!imagesReady) {
    return (
      <section className="sales-carousel" aria-label="Promotional sales carousel" aria-busy="true">
        <div className="sales-carousel-status" role="status">Loading promotional deals...</div>
      </section>
    );
  }

  return (
    <section className="sales-carousel" aria-label="Promotional sales carousel">
      <div className="sales-carousel-stage">
        {slide.isWyseleKisan ? (
          <a
            className="sales-carousel-banner sales-carousel-banner--kisan"
            href={slide.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`DailyMrt × Wysele Kisan. ${slide.headline}. ${slide.subtitle} ${slide.description} Explore Wysele Kisan.`}
            {...bannerInteractionProps}
          >
            <div className="sales-carousel-kisan-copy">
              <span className="sales-carousel-kisan-brand sales-carousel-kisan-brand--desktop">
                DailyMrt <span aria-hidden="true">×</span> Wysele Kisan
              </span>
              <span className="sales-carousel-kisan-brand sales-carousel-kisan-brand--mobile">
                <img src={slide.dailymrtLogo} alt="" loading="eager" decoding="async" />
                <span aria-hidden="true">×</span>
                <strong>Wysele Kisan</strong>
              </span>
              <h3 className="sales-carousel-kisan-title">{slide.headline}</h3>
              <p className="sales-carousel-kisan-subtitle">{slide.subtitle}</p>
              <p className="sales-carousel-kisan-description">{slide.description}</p>
              <span className="sales-carousel-kisan-cta" aria-hidden="true">
                Explore Wysele Kisan <span>→</span>
              </span>
            </div>
            <div className="sales-carousel-kisan-photo">
              <picture>
                {slide.imageMobile && <source media="(max-width: 767.98px)" srcSet={slide.imageMobile} />}
                <img
                  src={slide.image}
                  alt=""
                  loading="eager"
                  decoding="async"
                  style={{ "--sales-image-position": slide.imagePosition, "--sales-image-position-mobile": slide.imagePositionMobile }}
                />
              </picture>
            </div>
            <SalesCarouselMobileCta />
          </a>
        ) : slide.isExternal ? (
          <a
            className="sales-carousel-banner sales-carousel-banner--partner"
            href={slide.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={slide.alt}
            {...bannerInteractionProps}
          >
            <div className="sales-carousel-partner-copy">
              <div className="sales-carousel-partner-brand">
                <img className="sales-carousel-partner-brand-logo" src={slide.dailymrtLogo} alt="" loading="eager" decoding="async" />
                <span className="sales-carousel-partner-brand-separator" aria-hidden="true">×</span>
                <img className="sales-carousel-partner-brand-logo" src={slide.logo} alt="" loading="eager" decoding="async" />
              </div>
              <h3 className="sales-carousel-partner-title">{slide.headline}</h3>
              <p className="sales-carousel-partner-description">{slide.description}</p>
              <p className="sales-carousel-partner-tagline">{slide.supportingText}</p>
              <span className="sales-carousel-partner-cta" aria-hidden="true">
                {slide.action} <span>→</span>
              </span>
            </div>
            <div className="sales-carousel-partner-photo">
              <picture>
                {slide.imageMobile && <source media="(max-width: 767.98px)" srcSet={slide.imageMobile} />}
                <img
                  src={slide.image}
                  alt=""
                  loading="eager"
                  decoding="async"
                  style={{ "--sales-image-position": slide.imagePosition, "--sales-image-position-mobile": slide.imagePositionMobile }}
                />
              </picture>
            </div>
            <SalesCarouselMobileCta />
          </a>
        ) : (
          <Link
            className="sales-carousel-banner"
            to={`/shop?category=${encodeURIComponent(slide.category)}`}
            {...bannerInteractionProps}
          >
            <div className="sales-carousel-copy" key={`sales-copy-${activeIndex}`}>
              <span className="sales-carousel-category">{formatSalesCategory(slide.category)}</span>
              <h3>{slide.headline}</h3>
              <strong className="sales-carousel-discount">{slide.discount}</strong>
              <small>Sample demonstration offer</small>
              <span className="button primary">
                Shop Now <Icon name="arrow" size={18} />
              </span>
            </div>
            <div className="sales-carousel-image" key={`sales-image-${activeIndex}`}>
              <picture>
                {slide.imageMobile && <source media="(max-width: 767.98px)" srcSet={slide.imageMobile} />}
                <img
                  src={slide.image}
                  alt={slide.alt}
                  loading="eager"
                  decoding="async"
                  style={{ "--sales-image-position": slide.imagePosition, "--sales-image-position-mobile": slide.imagePositionMobile }}
                />
              </picture>
            </div>
            <SalesCarouselMobileCta />
          </Link>
        )}
        <div className="sales-carousel-arrows">
          <button type="button" aria-label="Previous promotion" onClick={(event) => { event.stopPropagation(); showSlide(-1); }}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next promotion" onClick={(event) => { event.stopPropagation(); showSlide(1); }}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="sales-carousel-controls">
        <div className="sales-carousel-pagination" aria-label="Choose a promotional sale">
          {salesSlides.map((item, index) => (
            <button
              type="button"
              className={index === activeIndex ? "is-active" : ""}
              aria-label={`Show ${formatSalesCategory(item.category)}: ${item.headline}`}
              aria-current={index === activeIndex ? "true" : undefined}
              key={item.id}
              onClick={() => setActiveIndex(index)}
            />
          ))}
        </div>
      </div>
      <p className="sales-carousel-mobile-disclosure">Offers shown are for demonstration purposes.</p>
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

function useFollowedStores(userId) {
  const [followed, setFollowed] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) {
      setFollowed([]);
      setError("");
      return undefined;
    }

    function refresh(event) {
      if (event?.detail?.userId && event.detail.userId !== String(userId)) return;
      try {
        setFollowed(event?.detail?.storeIds || readFollowedStores(userId));
        setError("");
      } catch (readError) {
        setError(readError instanceof Error ? readError.message : "Could not read your followed stores.");
      }
    }

    refresh();
    window.addEventListener("daily-mrt-followed-stores-change", refresh);
    return () => window.removeEventListener("daily-mrt-followed-stores-change", refresh);
  }, [userId]);

  function toggle(storeId) {
    if (!userId) return false;
    const next = followed.includes(storeId)
      ? followed.filter((id) => id !== storeId)
      : [...followed, storeId];
    try {
      setFollowed(saveFollowedStores(userId, next));
      setError("");
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your followed stores.");
      return false;
    }
  }

  return { followed, error, toggle };
}

function FeaturedSellers({ sellers, user }) {
  const viewportRef = useRef(null);
  const followState = useFollowedStores(user?.role === "customer" ? user.id : null);

  function scrollSellers(direction) {
    if (!viewportRef.current) return;
    viewportRef.current.scrollBy({
      left: direction * Math.max(320, viewportRef.current.clientWidth * 0.75),
      behavior: "smooth",
    });
  }

  function renderSellerCards(duplicate = false) {
    return sellers.map((seller) => (
      <article
        className="seller-spotlight-card"
        key={`${seller.id}-${duplicate ? "copy" : "main"}`}
      >
        <Link className="seller-spotlight-image-link" to={`/business/${seller.slug}`} tabIndex={duplicate ? -1 : undefined} aria-label={`Visit ${seller.name}`}>
          <img
            src={seller.image}
            data-fallback={seller.fallbackImage}
            alt={`${seller.category} demo shop`}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={(event) => {
              const image = event.currentTarget;
              if (image.dataset.fallback && image.src !== new URL(image.dataset.fallback, window.location.href).href) {
                image.src = image.dataset.fallback;
              }
            }}
          />
        </Link>
        <span className="seller-spotlight-copy">
          <small>{seller.category}</small>
          <Link className="seller-spotlight-name" to={`/business/${seller.slug}`} tabIndex={duplicate ? -1 : undefined}>{seller.name}</Link>
          <span className="seller-spotlight-owner">Fictional demo storefront</span>
          <span className="seller-spotlight-location"><Icon name="pin" size={14} />{seller.location}</span>
          <Link className="seller-spotlight-visit" to={`/business/${seller.slug}`} tabIndex={duplicate ? -1 : undefined}>Visit shop</Link>
          {user?.role === "customer"
            ? <button type="button" className="seller-spotlight-follow" tabIndex={duplicate ? -1 : undefined} onClick={() => followState.toggle(seller.id)}>{followState.followed.includes(seller.id) ? "Following" : "Follow store"}</button>
            : <Link className="seller-spotlight-follow" to="/login/customer" state={{ returnTo: `/business/${seller.slug}` }} tabIndex={duplicate ? -1 : undefined}>Sign in to follow</Link>}
        </span>
      </article>
    ));
  }

  return (
    <section className="section seller-spotlight-section">
      <div className="section-head seller-spotlight-head">
        <div className="seller-spotlight-heading">
          <span className="eyebrow">People behind the products</span>
          <h2>Featured Local Sellers</h2>
          <p>Discover Hyderabad&apos;s local stores and the people behind them.</p>
          <small className="seller-spotlight-demo-note">Seller names and profiles are fictional demonstration data.</small>
        </div>
        <div className="seller-spotlight-actions">
          <Link to="/businesses" className="text-link">Meet the Sellers <Icon name="arrow" size={17} /></Link>
          <div className="seller-spotlight-controls" aria-label="Featured seller navigation">
            <button type="button" aria-label="Scroll featured sellers left" onClick={() => scrollSellers(-1)}>
              <Icon name="arrow" size={17} className="seller-spotlight-arrow-back" />
            </button>
            <button type="button" aria-label="Scroll featured sellers right" onClick={() => scrollSellers(1)}>
              <Icon name="arrow" size={17} />
            </button>
          </div>
        </div>
      </div>
      <div className="category-lane category-lane-rtl seller-spotlight-lane" ref={viewportRef} role="region" aria-label="Featured Local Sellers scrolling right to left" tabIndex={0}>
        <div className="category-track seller-spotlight-track">
          <div className="category-group">{renderSellerCards()}</div>
          <div className="category-group" aria-hidden="true">{renderSellerCards(true)}</div>
        </div>
      </div>
      {followState.error && <p className="auth-feedback" role="alert">{followState.error}</p>}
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
    external: <><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
    arrowLeft: <><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></>,
    spark: <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    package: <><path d="m3 7 9-4 9 4v10l-9 4-9-4Z"/><path d="m3 7 9 4 9-4M12 11v10M7.5 5l9 4"/></>,
    store: <><path d="M3 10h18l-1.6-6H4.6L3 10Z"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
    shirt: <><path d="m8 4 4 2 4-2 5 4-3 4-2-2v10H8V10l-2 2-3-4 5-4Z"/></>,
    device: <><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 5h4M11 18.5h2"/></>,
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v12h14V9M9 21v-7h6v7"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>,
    headset: <><path d="M4 13v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4" height="7" rx="2"/><rect x="17" y="12" width="4" height="7" rx="2"/><path d="M17 20h-5"/></>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    share: <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.2"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></>,
    phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.62 2.63a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.85.29 1.73.5 2.63.62A2 2 0 0 1 22 16.92z"/>,
    mic: <><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    star: <path d="m12 2.5 2.9 6 6.6.9-4.8 4.7 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.8-4.7 6.6-.9Z"/>,
    filter: <><path d="M4 5h16M7 12h10M10 19h4"/></>,
    navigation: <><polygon points="3 11 22 2 13 21 11 13 3 11"/><path d="M11 13l11-11"/></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8M8 13h5"/></>,
    camera: <><path d="M4 7h4l2-3h4l2 3h4v12H4Z"/><circle cx="12" cy="13" r="3"/></>,
    edit: <><path d="M4 20h4l11-11-4-4L4 16Z"/><path d="M13 7l4 4"/></>,
    map: <><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/></>,
    coupon: <><path d="M4 5h16v5a3 3 0 0 0 0 6v3H4v-3a3 3 0 0 0 0-6Z"/><path d="M12 8v8"/></>,
    review: <><path d="M4 5h16v11H8l-4 4Z"/><path d="M8 9h8M8 12h5"/></>,
    document: <><path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v5h5M9 12h6M9 16h6"/></>,
    logout: <><path d="M10 5H5v14h5M14 8l4 4-4 4M8 12h10"/></>,
    wallet: <><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M16 10h5v5h-5a2.5 2.5 0 0 1 0-5Z"/><path d="M3 10h14"/></>,
    gift: <><path d="M3 10h18v11H3zM2 6h20v4H2zM12 6v15"/><path d="M12 6H8.5a2.5 2.5 0 1 1 2.2-3.7L12 6Zm0 0h3.5a2.5 2.5 0 1 0-2.2-3.7L12 6Z"/></>,
    store: <><path d="M3 10h18l-1.6-6H4.6L3 10Z"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    refund: <><path d="M4 8h11a5 5 0 0 1 0 10h-4"/><path d="m8 4-4 4 4 4"/></>,
    refresh: <><path d="M20 11a8 8 0 1 0-2.4 5.7"/><path d="M20 4v7h-7"/></>,
    sliders: <><path d="M4 7h10M18 7h2M4 17h3M11 17h9"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></>,
    timeline: <><circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><path d="M5 8v8M9 6h11M9 18h11"/></>,
    bookmark: <path d="M6 3h12v18l-6-4-6 4Z"/>,
    shield: <><path d="M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5Z"/><path d="m9 12 2 2 4-4"/></>,
    chat: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8M8 13h5"/></>,
    invoice: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6M9 16h3"/></>,
    spark: <><path d="m12 2 1.7 5.3L19 9l-5.3 1.7L12 16l-1.7-5.3L5 9l5.3-1.7Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  };
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ShopCategoryIcon({ id }) {
  const drawings = {
    mobiles: <><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 5h4M11 18.5h2"/></>,
    electronics: <><path d="M5 7h14v10H5zM9 20h6M12 17v3"/><path d="M8 10h8M8 13h5"/></>,
    "fashion-men": <><path d="m8 4 4 2 4-2 5 4-3 4-2-2v10H8V10l-2 2-3-4 5-4Z"/></>,
    "fashion-women": <><path d="M8 4h8l2 5-3 2 3 9H6l3-9-3-2 2-5Z"/><path d="M8 4c0 2 2 3 4 3s4-1 4-3M8 12h8"/></>,
    "kids-baby": <><path d="M5 8h6v6H5zM13 10h6v6h-6zM8 16h6v5H8z"/><path d="M8 5v3m8 2V7"/></>,
    "home-furniture": <><path d="m3 11 9-8 9 8M5 10v10h14V10M9 20v-6h6v6"/></>,
    kitchen: <><path d="M4 10h16v10H4zM7 10V5h10v5M2 20h20"/><path d="M9 7h6"/></>,
    "beauty-personal-care": <><path d="M9 3h6v4H9zM8 7h8l1 14H7L8 7Z"/><path d="M10 11h4"/></>,
    "grocery-essentials": <><path d="M4 9h16l-1.5 11h-13L4 9Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></>,
    footwear: <><path d="M3 15c3 0 5-2 7-7l3 2c1 2 3 4 7 4l2 2v3H3z"/><path d="M4 16h4m2 0h3m2 0h3"/></>,
    "sports-fitness": <><path d="M4 9v6m3-9v12m10-12v12m3-9v6M7 12h10"/></>,
    "books-stationery": <><path d="M4 4h14a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V4Z"/><path d="M4 16h16M8 8h8M8 12h8"/></>,
    "toys-games": <><path d="M8 8h8a5 5 0 0 1 5 5v3a3 3 0 0 1-5 2l-2-2h-4l-2 2a3 3 0 0 1-5-2v-3a5 5 0 0 1 5-5Z"/><path d="M8 11v4m-2-2h4M16 12h.01M18 14h.01"/></>,
    automotive: <><path d="m5 11 2-5h10l2 5 2 2v5h-2M5 18H3v-5l2-2"/><path d="M5 11h14M7 18h10"/><circle cx="7" cy="16" r="1"/><circle cx="17" cy="16" r="1"/></>,
    "jewellery-accessories": <><path d="M5 8 8 4h8l3 4-7 12L5 8Z"/><path d="M5 8h14M8 4l4 4 4-4"/></>,
  };
  return <svg className="shop-category-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawings[id]}</svg>;
}

function createWishlistEntry(product) {
  return {
    id: product.id,
    savedAt: new Date().toISOString(),
    savedPrice: WISHLIST_PRODUCT_DETAILS[product.id]?.priceWhenSaved ?? product.price,
    ...(!allProducts.some((item) => String(item.id) === String(product.id)) ? { productSnapshot: product } : {}),
  };
}

function WishlistButton({ product, isWishlisted, onToggleWishlist }) {
  const [popCycle, setPopCycle] = useState(0);

  function toggle() {
    if (!isWishlisted) setPopCycle((cycle) => cycle + 1);
    onToggleWishlist(product.id, product);
  }

  return (
    <button type="button" className={`wish ${isWishlisted ? "is-active" : ""}`} aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${isWishlisted ? "from" : "to"} wishlist`} aria-pressed={isWishlisted} onClick={toggle}>
      <Icon name="heart" size={18} />
      {popCycle > 0 && <span key={popCycle} className="wish-pop-burst" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => <span key={index} className={`wish-pop-particle wish-pop-particle-${index + 1}`}><Icon name="heart" size={index === 4 ? 17 : 14} /></span>)}
      </span>}
    </button>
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
    const timer = window.setTimeout(() => setVisible(false), 4500);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="intro-splash" aria-label="DailyMrt loading" role="status">
      <div className="intro-logo-art">
        <div className="intro-logo-lockup">
          <svg className="intro-logo-mark" viewBox="0 0 120 120" role="img" aria-label="DailyMrt mark">
            <path className="intro-panel-one" d="M26 10H48.67L44.67 32A15.33 15.33 0 0 1 14 32Z" fill="#F4F5F0" />
            <path className="intro-panel-two" d="M48.67 10H71.33L75.33 32A15.33 15.33 0 0 1 44.67 32Z" fill="var(--brand-mrt)" />
            <path className="intro-panel-three" d="M71.33 10H94L106 32A15.33 15.33 0 0 1 75.33 32Z" fill="#F4F5F0" />
            <g className="intro-cart">
              <path d="M22 54H33L42 90H86" fill="none" stroke="#F4F5F0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M37 64H100L91 84H43Z" fill="#F4F5F0" stroke="#F4F5F0" strokeWidth="4" strokeLinejoin="round" />
              <circle cx="50" cy="102" r="6" fill="#F4F5F0" />
              <circle cx="78" cy="102" r="6" fill="#F4F5F0" />
            </g>
            <path className="intro-spark" d="M68 67l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#121212" />
          </svg>
          <div className="intro-wordmark">
            <span className="intro-word-one">Daily</span>
            <span className="intro-word-two">Mrt</span>
          </div>
        </div>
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

function renderSearchHighlight(label, query) {
  const text = String(label || "");
  const terms = parsePriceSearchQuery(query).productQuery.split(" ").filter((term) => term.length > 1);
  const words = [...text.matchAll(/[\p{L}\p{N}]+/gu)];
  const matches = [];
  terms.forEach((term) => {
    const word = words.find((candidate) => {
      const normalizedWord = candidate[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
      return normalizedWord === term || normalizedWord.startsWith(term) || (term.startsWith(normalizedWord) && normalizedWord.length >= 3);
    });
    if (word) matches.push([word.index, word.index + word[0].length]);
  });
  const ranges = matches.sort((left, right) => left[0] - right[0]).reduce((merged, range) => {
    const previous = merged[merged.length - 1];
    if (previous && range[0] <= previous[1]) previous[1] = Math.max(previous[1], range[1]);
    else merged.push(range);
    return merged;
  }, []);
  if (!ranges.length) return text;
  return <>{ranges.map(([start, end], index) => <Fragment key={`${start}-${end}`}>
    {index === 0 && text.slice(0, start)}<mark>{text.slice(start, end)}</mark>
    {text.slice(end, ranges[index + 1]?.[0] ?? text.length)}
  </Fragment>)}</>;
}

function Navbar({
  cartCount,
  wishlistCount,
  onMenu,
  user,
  onSignOut,
  deliveryPickerRequest = 0,
  pickerOnly = false,
  catalogueProducts = allProducts,
  catalogueStatus = "success",
  demoCollectionProducts = [],
}) {
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [productSuggestions, setProductSuggestions] = useState([]);
  const [partnerSuggestions, setPartnerSuggestions] = useState([]);
  const [priceSuggestion, setPriceSuggestion] = useState(null);
  const [searchState, setSearchState] = useState("idle");
  const [searchError, setSearchError] = useState("");
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceSearchMessage, setVoiceSearchMessage] = useState("");
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const [activeSearchIndex, setActiveSearchIndex] = useState(-1);
  const { deliveryLocation, deliveryLocationError, persistDeliveryLocation } = useContext(MarketplaceDemoContext);
  const [city, setCity] = useState(deliveryLocation?.city ?? "");
  const [pinCode, setPinCode] = useState(deliveryLocation?.pinCode ?? "");
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryError, setDeliveryError] = useState(deliveryLocationError);
  const [deliveryInfo, setDeliveryInfo] = useState("");
  const [searchedLocation, setSearchedLocation] = useState(null);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [deliveryNotice, setDeliveryNotice] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const deliveryRef = useRef(null);
  const searchFormRef = useRef(null);
  const searchInputRef = useRef(null);
  const voiceRecognitionRef = useRef(null);
  const deliveryTriggerRef = useRef(null);
  const deliveryCityInputRef = useRef(null);
  const profileRef = useRef(null);
  const profileTriggerRef = useRef(null);
  const profileDropdownRef = useRef(null);
  const profileCloseTimerRef = useRef(null);
  const navCategoryRef = useRef(null);
  const navTriggerRefs = useRef({});
  const navOpenTimerRef = useRef(null);
  const navCloseTimerRef = useRef(null);
  const hoverOpenedNavigationRef = useRef("");
  const profileOpenedAtRef = useRef(0);
  const profilePointerTypeRef = useRef("");
  const [activeNavigation, setActiveNavigation] = useState("");
  const activeNavigationRef = useRef("");
  useLayoutEffect(() => {
    activeNavigationRef.current = activeNavigation;
  }, [activeNavigation]);
  const navigate = useNavigate();
  const location = useLocation();
  const compactSearch = useMobileFashion();
  const compactDesktopNavigation = useCompactDesktopNavigation();
  const narrowDesktopNavigation = useNarrowDesktopNavigation();
  const displayedSearch = useRef("");
  useEffect(() => {
    if (location.pathname === "/shop") {
      const params = new URLSearchParams(location.search);
      const path = params.get("categoryPath");
      const group = params.get("browseGroup");
      const subcategory = getCategorySubcategory(group, params.get("browseSubcategory"));
      const base = params.get("q") || (params.getAll("productType").length === 1 && params.get("productType"))
        || (path && getMenCategoryPathLabel(path)) || subcategory?.name || getCategoryGroup(group)?.name || params.get("category") || "";
      displayedSearch.current = compactSearch ? mobileQuery(params, base) : base;
      setQuery(displayedSearch.current);
      setSearchOpen(false);
      setDeliveryOpen(false);
    }
  }, [location.pathname, location.search, compactSearch]);
  const healthcareMegaMenuGroups = [
    ...HEALTHCARE_MEGA_MENU_SECTIONS.map((section) => ({
      id: `healthcare-${section.title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`,
      name: section.title,
      listingsEnabled: true,
      categoryIds: [HEALTHCARE_CATEGORY_ID],
      viewAllHref: `/shop?category=${encodeURIComponent(HEALTHCARE_CATEGORY_NAME)}`,
      subcategories: section.items.map((item) => {
        const params = new URLSearchParams({ category: HEALTHCARE_CATEGORY_NAME, subcategory: item.subcategory });
        if (item.productType) params.set("productType", item.productType);
        return {
          id: `${section.title}-${item.label}`.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-"),
          name: item.label,
          href: `/shop?${params.toString()}`,
        };
      }),
    })),
  ];
  const desktopMore = activeNavigation === "MORE" && !compactSearch;
  const moreMegaMenuGroups = (() => {
    const groups = [];
    const includedSubcategoryKeys = new Set();
    const addGroup = (groupId, subcategoryIds, name) => {
      const source = getCategoryGroup(groupId);
      if (!source) return;
      const subcategories = (subcategoryIds
        ? source.subcategories.filter((subcategory) => subcategoryIds.includes(subcategory.id))
        : source.subcategories).filter((subcategory) => !includedSubcategoryKeys.has(`${groupId}:${subcategory.id}`));
      if (!subcategories.length) return;
      subcategories.forEach((subcategory) => includedSubcategoryKeys.add(`${groupId}:${subcategory.id}`));
      groups.push({ ...source, name: name || source.name, subcategories });
    };
    addGroup("electronics", ["mobiles"], "Mobiles");
    if (compactDesktopNavigation) {
      addGroup("electronics");
      addGroup("beauty-personal-care");
    }
    addGroup("home-kitchen-furniture", ["kitchenware"], "Kitchen");
    addGroup("jewellery-accessories");
    addGroup("books-stationery-learning");
    addGroup("kids-baby-toys", ["kids-toys"], "Toys & Games");
    addGroup("footwear");
    addGroup("automotive");
    addGroup("mens-fashion", ["mens-bags"], "Bags & Luggage");
    addGroup("home-kitchen-furniture", ["pet-supplies"], "Pet Supplies");
    if (narrowDesktopNavigation) {
      addGroup("home-kitchen-furniture");
      addGroup("grocery-food-nutrition");
    }
    for (const groupId of CATEGORY_NAVIGATION.find((item) => item.label === "MORE")?.groupIds || []) {
      addGroup(groupId);
    }
    return groups;
  })();

  useEffect(() => {
    const searchText = query.trim();
    setActiveSearchIndex(-1);
    setSearchError("");
    if (!searchText) {
      setSearchSuggestions([]);
      setProductSuggestions([]);
      setPartnerSuggestions([]);
      setPriceSuggestion(null);
      setSearchState("idle");
      return undefined;
    }
    setSearchSuggestions([]);
    setProductSuggestions([]);
    setPartnerSuggestions([]);
    setPriceSuggestion(null);
    setSearchState("loading");
    const timer = window.setTimeout(() => {
      try {
        const intent = parsePriceSearchQuery(searchText, { categories });
        const normalizedSearch = normalizeBrandName(searchText);
        const hasDemoBrandMatch = catalogueStatus === "demo" && demoCollectionProducts.some((product) => (
          normalizeBrandName(product.brand).includes(normalizedSearch)
        ));
        const collectionSearch = catalogueStatus === "demo" && (
          /\b(?:premium|luxe|luxury|designer)\b/i.test(searchText) || hasDemoBrandMatch
        );
        const searchCatalogueProducts = collectionSearch ? demoCollectionProducts : catalogueProducts;
        const matchingProductsRaw = searchProducts(searchText, { products: searchCatalogueProducts, limit: 4 });
        const matchingProducts = collectionSearch
          ? [...new Map(matchingProductsRaw.map((product) => [String(product.id), product])).values()]
          : matchingProductsRaw;
        const matchingPartners = searchPartnerStores(searchText);
        const recommendationIntent = parsePriceSearchQuery(searchText, { categories, products: matchingProducts });
        setProductSuggestions(matchingProducts);
        setPartnerSuggestions(matchingPartners);
        const collectionSuggestions = searchCatalogueCollections(searchText, {
          products: searchCatalogueProducts,
          limit: 2,
        });
        if (intent.hasPriceConstraint || intent.hasIncompletePriceConstraint) {
          const priceSuggestions = searchPriceSuggestions(searchText, { products: searchCatalogueProducts, categories, limit: 5 });
          setPriceSuggestion(collectionSuggestions[0] || priceSuggestions[0] || null);
          setSearchSuggestions(collectionSuggestions.length
            ? [...collectionSuggestions.slice(1), ...priceSuggestions.slice(1)].slice(0, 5)
            : priceSuggestions.slice(1));
        } else {
          const suggestionQuery = intent.productQuery || searchText;
          const brandSuggestions = searchCatalogueBrands(suggestionQuery, { products: searchCatalogueProducts, limit: 2 });
          const categorySuggestions = searchCatalogue(suggestionQuery, { products: searchCatalogueProducts, categories });
          setSearchSuggestions([...brandSuggestions, ...collectionSuggestions, ...categorySuggestions].slice(0, 5));
          setPriceSuggestion(intent.isPriceSearch
            ? { type: "search", label: getPriceSearchLabel(intent), parentCategory: recommendationIntent.categoryQuery || "Suggested search" }
            : null);
        }
        setSearchState("ready");
      } catch {
        setSearchSuggestions([]);
        setProductSuggestions([]);
        setPartnerSuggestions([]);
        setPriceSuggestion(null);
        setSearchError("Search suggestions are temporarily unavailable. Press Enter to see results.");
        setSearchState("error");
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, catalogueProducts, catalogueStatus, demoCollectionProducts]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    function closeSearchOnOutsidePointer(event) {
      if (!searchFormRef.current?.contains(event.target)) {
        setSearchOpen(false);
        setActiveSearchIndex(-1);
      }
    }
    document.addEventListener("pointerdown", closeSearchOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeSearchOnOutsidePointer);
  }, [searchOpen]);

  useEffect(() => {
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  const categoryOptionOffset = priceSuggestion ? 1 : 0;
  const productOptionOffset = categoryOptionOffset + searchSuggestions.length;
  const partnerOptionOffset = productOptionOffset + productSuggestions.length;
  const viewAllOptionIndex = partnerOptionOffset + partnerSuggestions.length;

  useEffect(() => () => {
    try {
      voiceRecognitionRef.current?.abort();
    } catch {
      // The recognition service may already have stopped.
    }
  }, []);

  const activeNavigationItem = CATEGORY_NAVIGATION.find((item) => item.label === activeNavigation);
  const activeNavigationRoute = activeNavigationItem?.route
    || CATEGORY_LANDING_ROUTE_BY_NAV_LABEL[activeNavigation]
    || (!activeNavigationItem?.groupIds?.length ? CATEGORY_LANDING_ROUTE_BY_NAV_LABEL[activeNavigation] : "");
  const activeNavigationCategory = categories.find((item) => item.id === activeNavigationItem?.categoryId);
  const activeNavigationViewAllHref = activeNavigation === "HEALTH & WELLNESS"
    ? `/shop?category=${encodeURIComponent(HEALTHCARE_CATEGORY_NAME)}`
    : activeNavigation === "MORE"
      ? "/shop"
      : activeNavigationCategory
        ? `/shop?category=${encodeURIComponent(activeNavigationCategory.name)}`
        : activeNavigationRoute
          ? activeNavigationRoute
          : activeNavigationItem
            ? buildCategoryBrowseUrl(activeNavigationItem.groupIds)
            : "";
  useEffect(() => () => window.clearTimeout(profileCloseTimerRef.current), []);
  useEffect(() => () => {
    window.clearTimeout(navOpenTimerRef.current);
    window.clearTimeout(navCloseTimerRef.current);
  }, []);

  useEffect(() => {
    function handleNavigationKeyDown(event) {
      if (event.key !== "Escape") return;
      const navigationToFocus = activeNavigationRef.current;
      if (!navigationToFocus && navOpenTimerRef.current === null) return;
      event.preventDefault();
      clearCategoryNavigationTimers();
      hoverOpenedNavigationRef.current = "";
      setActiveNavigation((current) => current ? "" : current);
      if (navigationToFocus) navTriggerRefs.current[navigationToFocus]?.focus();
    }

    document.addEventListener("keydown", handleNavigationKeyDown);
    return () => document.removeEventListener("keydown", handleNavigationKeyDown);
  }, []);

  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    window.clearTimeout(navOpenTimerRef.current);
    window.clearTimeout(navCloseTimerRef.current);
    navOpenTimerRef.current = null;
    navCloseTimerRef.current = null;
    hoverOpenedNavigationRef.current = "";
    setActiveNavigation("");
  }, [location.pathname, location.search, location.key]);

  useEffect(() => {
    if (!activeNavigation) return undefined;

    function handleOutsidePointerDown(event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target && (navCategoryRef.current?.contains(target) ||
        target.closest(".mega-menu-overlay, .mobile-category-navigation"))) return;
      window.clearTimeout(navOpenTimerRef.current);
      window.clearTimeout(navCloseTimerRef.current);
      navOpenTimerRef.current = null;
      navCloseTimerRef.current = null;
      hoverOpenedNavigationRef.current = "";
      setActiveNavigation("");
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, [activeNavigation]);

  function clearCategoryNavigationTimers() {
    window.clearTimeout(navOpenTimerRef.current);
    window.clearTimeout(navCloseTimerRef.current);
    navOpenTimerRef.current = null;
    navCloseTimerRef.current = null;
  }

  function closeCategoryNavigation() {
    clearCategoryNavigationTimers();
    hoverOpenedNavigationRef.current = "";
    setActiveNavigation((current) => current ? "" : current);
  }

  function cancelCategoryNavigationClose() {
    window.clearTimeout(navCloseTimerRef.current);
    navCloseTimerRef.current = null;
  }

  function handleCategoryNavigationPointerEnter(event) {
    if (event.target === event.currentTarget &&
      event.currentTarget.classList.contains("mega-menu-overlay")) {
      scheduleCloseCategoryNavigation();
      return;
    }
    cancelCategoryNavigationClose();
  }

  function openCategoryNavigation(item, byHover = false) {
    clearCategoryNavigationTimers();
    if (activeNavigation === item.label) return;
    if (!byHover) {
      hoverOpenedNavigationRef.current = "";
      setActiveNavigation((current) => current === item.label ? current : item.label);
      return;
    }
    navOpenTimerRef.current = window.setTimeout(() => {
      navOpenTimerRef.current = null;
      hoverOpenedNavigationRef.current = item.label;
      setActiveNavigation((current) => current === item.label ? current : item.label);
    }, 100);
  }

  function toggleCategoryNavigation(item) {
    clearCategoryNavigationTimers();
    if (activeNavigation === item.label && hoverOpenedNavigationRef.current === item.label) {
      hoverOpenedNavigationRef.current = "";
      return;
    }
    hoverOpenedNavigationRef.current = "";
    setActiveNavigation((current) => current === item.label ? "" : item.label);
  }

  function scheduleCloseCategoryNavigation(event) {
    const nextTarget = event?.relatedTarget;
    if (nextTarget instanceof Element &&
      navCategoryRef.current?.parentElement?.contains(nextTarget) &&
      !nextTarget.closest(".mega-menu-overlay")) {
      window.clearTimeout(navOpenTimerRef.current);
      navOpenTimerRef.current = null;
    }
    window.clearTimeout(navCloseTimerRef.current);
    navCloseTimerRef.current = window.setTimeout(() => {
      navCloseTimerRef.current = null;
      hoverOpenedNavigationRef.current = "";
      setActiveNavigation((current) => current ? "" : current);
    }, 200);
  }

  function handleCategoryNavigationKeyDown(event, item) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openCategoryNavigation(item);
      window.requestAnimationFrame(() => {
        document.querySelector(".mega-menu-overlay--navigation a[href]")?.focus();
      });
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const visibleItems = DESKTOP_CATEGORY_NAVIGATION.filter((navigationItem) => (
        navTriggerRefs.current[navigationItem.label]?.getClientRects().length
      ));
      const currentIndex = visibleItems.findIndex((navigationItem) => navigationItem.label === item.label);
      if (currentIndex < 0 || !visibleItems.length) return;
      const nextIndex = (currentIndex + direction + visibleItems.length) % visibleItems.length;
      navTriggerRefs.current[visibleItems[nextIndex].label]?.focus();
    }
  }

  function navigateToCategoryLanding(item, landingRoute) {
    if (!landingRoute) {
      if (item.categoryId) {
        const category = categories.find((entry) => entry.id === item.categoryId);
        closeCategoryNavigation();
        navigate(`/shop?category=${encodeURIComponent(category?.name || item.label)}`);
        window.scrollTo({ top: 0, behavior: "auto" });
        return;
      }
      toggleCategoryNavigation(item);
      return;
    }
    closeCategoryNavigation();
    navigate(landingRoute);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  useEffect(() => {
    if (!profileOpen) return undefined;
    function handlePointerDown(event) {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileTriggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  function openProfileMenu({ byHover = false } = {}) {
    window.clearTimeout(profileCloseTimerRef.current);
    setProfileOpen((wasOpen) => {
      if (!wasOpen && byHover) profileOpenedAtRef.current = Date.now();
      return true;
    });
  }

  function scheduleCloseProfileMenu() {
    window.clearTimeout(profileCloseTimerRef.current);
    profileCloseTimerRef.current = window.setTimeout(() => {
      setProfileOpen(false);
    }, 150);
  }

  function closeProfileMenu() {
    window.clearTimeout(profileCloseTimerRef.current);
    setProfileOpen(false);
  }

  function getProfileMenuItems() {
    return Array.from(profileDropdownRef.current?.querySelectorAll('[role="menuitem"]') || []);
  }

  function handleProfileTriggerClick(event) {
    window.clearTimeout(profileCloseTimerRef.current);
    setProfileOpen(false);
    navigate(user?.role === "customer" ? "/account#profile" : user?.role === "seller" ? "/seller/profile" : user?.role === "admin" ? "/admin" : "/login/customer");
  }

  function handleProfileTriggerKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openProfileMenu();
      window.requestAnimationFrame(() => {
        const items = getProfileMenuItems();
        if (!items.length) return;
        const target = event.key === "ArrowDown" ? items[0] : items[items.length - 1];
        target.focus();
      });
    }
  }

  function handleProfileDropdownKeyDown(event) {
    const items = getProfileMenuItems();
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(currentIndex + 1) % items.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1].focus();
    }
  }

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

  function updateRecentSearches(value) {
    const normalizedValue = value.trim();
    if (!normalizedValue) return;
    const next = [normalizedValue, ...readRecentSearches().filter((item) => item.toLocaleLowerCase() !== normalizedValue.toLocaleLowerCase())].slice(0, 8);
    saveRecentSearches(next);
    setRecentSearches(next);
  }

  function buildSearchHref(value, baseHref = "/shop") {
    const searchText = value.trim();
    if (!searchText) return baseHref;
    const [pathname, rawParams = ""] = baseHref.split("?");
    const params = new URLSearchParams(rawParams);
    const intent = parsePriceSearchQuery(searchText);
    params.set("q", searchText);
    params.delete("minPrice");
    params.delete("minExclusive");
    params.delete("maxPrice");
    params.delete("maxExclusive");
    if (intent.minPrice !== null) params.set("minPrice", String(intent.minPrice));
    if (intent.minPrice !== null && intent.minPriceExclusive) params.set("minExclusive", "1");
    if (intent.maxPrice !== null) params.set("maxPrice", String(intent.maxPrice));
    if (intent.maxPrice !== null && intent.maxPriceExclusive) params.set("maxExclusive", "1");
    if ((intent.sortByPrice || (intent.isPriceSearch && !intent.productQuery)) && !params.has("sort")) {
      params.set("sort", "price-low");
    }
    return `${pathname}?${params.toString()}`;
  }

  function runSearch(value = query, baseHref = "/shop") {
    const searchText = value.trim();
    if (!searchText) return;
    updateRecentSearches(searchText);
    setQuery(searchText);
    setSearchOpen(false);
    setActiveSearchIndex(-1);
    if (compactSearch && location.pathname === "/shop" && baseHref === "/shop"
        && new URLSearchParams(location.search).has("f.manual") && searchText === displayedSearch.current) {
      searchInputRef.current?.blur();
      return;
    }
    navigate(buildSearchHref(searchText, baseHref));
  }

  function toggleVoiceSearch() {
    if (voiceListening) {
      try {
        voiceRecognitionRef.current?.stop();
      } catch {
        // The recognition service may already have stopped.
      }
      setVoiceSearchMessage("Voice search stopped.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSearchMessage("Voice search is not supported in this browser. You can type your search instead.");
      setSearchOpen(true);
      searchInputRef.current?.focus();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = navigator.language || "en-IN";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0]?.transcript || "")
          .join(" ")
          .trim();
        if (!transcript) return;
        setQuery(transcript);
        setSearchOpen(true);
        setVoiceSearchMessage("Voice search captured. Press Enter to search.");
        searchInputRef.current?.focus();
      };
      recognition.onerror = (event) => {
        const messages = {
          "not-allowed": "Microphone access was blocked. Allow microphone access in your browser to use voice search.",
          "service-not-allowed": "Voice search is unavailable. You can type your search instead.",
          "no-speech": "No speech was detected. Try again or type your search.",
          "audio-capture": "No microphone was found. Connect a microphone or type your search.",
          network: "Voice search could not connect. Check your connection or type your search.",
        };
        setVoiceSearchMessage(messages[event.error] || "Voice search could not start. You can type your search instead.");
        setSearchOpen(true);
        setVoiceListening(false);
        voiceRecognitionRef.current = null;
      };
      recognition.onend = () => {
        setVoiceListening(false);
        if (voiceRecognitionRef.current === recognition) voiceRecognitionRef.current = null;
      };
      voiceRecognitionRef.current = recognition;
      setVoiceSearchMessage("Listening… Speak now.");
      setSearchOpen(true);
      setVoiceListening(true);
      recognition.start();
    } catch {
      voiceRecognitionRef.current = null;
      setVoiceListening(false);
      setVoiceSearchMessage("Voice search could not start. Check microphone access or type your search.");
      setSearchOpen(true);
    }
  }

  function selectSearchSuggestion(suggestion) {
    if (!suggestion) return;
    if (suggestion.type === "recent") {
      runSearch(suggestion.label);
      return;
    }
    if (suggestion.type === "partner") {
      window.open(suggestion.partner.url, "_blank", "noopener,noreferrer");
      setSearchOpen(false);
      setActiveSearchIndex(-1);
      return;
    }
    if (suggestion.type === "search" || suggestion.type === "view-all") {
      runSearch(suggestion.query || query);
      return;
    }
    if (suggestion.type === "product") {
      updateRecentSearches(query);
      setSearchOpen(false);
      setActiveSearchIndex(-1);
      navigate(`/product/${encodeURIComponent(String(suggestion.product.id))}`, {
        state: suggestion.product.isDemoCollectionListing
          ? { demoCollectionProduct: suggestion.product }
          : undefined,
      });
      return;
    }
    if (suggestion.type === "brand" || suggestion.type === "collection") {
      updateRecentSearches(query);
      setSearchOpen(false);
      setActiveSearchIndex(-1);
      navigate(suggestion.href);
      return;
    }
    if (suggestion.type === "category") {
      runSearch(query, suggestion.href);
    }
  }

  function selectSearchOptionAt(index, isEmptyQuery) {
    if (isEmptyQuery) {
      if (index < recentSearches.length) {
        selectSearchSuggestion({ type: "recent", label: recentSearches[index] });
      }
      return;
    }
    let optionIndex = 0;
    if (priceSuggestion) {
      if (index === optionIndex) {
        selectSearchSuggestion(priceSuggestion);
        return;
      }
      optionIndex += 1;
    }
    if (index < optionIndex + searchSuggestions.length) {
      selectSearchSuggestion(searchSuggestions[index - optionIndex]);
      return;
    }
    optionIndex += searchSuggestions.length;
    if (index < optionIndex + productSuggestions.length) {
      selectSearchSuggestion({ type: "product", product: productSuggestions[index - optionIndex] });
      return;
    }
    optionIndex += productSuggestions.length;
    if (index < optionIndex + partnerSuggestions.length) {
      selectSearchSuggestion({ type: "partner", partner: partnerSuggestions[index - optionIndex] });
      return;
    }
    optionIndex += partnerSuggestions.length;
    if (searchState === "ready" && index === optionIndex) {
      selectSearchSuggestion({ type: "view-all" });
    }
  }

  function handleSearchKeyDown(event) {
    const isEmptyQuery = !query.trim();
    const selectableCount = isEmptyQuery
      ? recentSearches.length
      : (priceSuggestion ? 1 : 0) + searchSuggestions.length + productSuggestions.length + partnerSuggestions.length + (searchState === "ready" ? 1 : 0);
    if (event.key === "Escape") {
      if (searchOpen) {
        event.preventDefault();
        setSearchOpen(false);
        setActiveSearchIndex(-1);
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!searchOpen || !selectableCount) return;
      event.preventDefault();
      setActiveSearchIndex((current) => {
        if (event.key === "ArrowDown") return current < 0 ? 0 : (current + 1) % selectableCount;
        return current < 0 ? selectableCount - 1 : (current - 1 + selectableCount) % selectableCount;
      });
      return;
    }
    if (event.key === "Enter" && searchOpen && query.trim()) {
      event.preventDefault();
      if (activeSearchIndex >= 0) selectSearchOptionAt(activeSearchIndex, false);
      else runSearch(query);
      return;
    }
    if (event.key === "Enter" && searchOpen && isEmptyQuery && activeSearchIndex >= 0) {
      event.preventDefault();
      selectSearchOptionAt(activeSearchIndex, true);
    }
  }

  function submit(e) {
    e.preventDefault();
    if (query.trim()) runSearch(query);
    else navigate("/shop");
  }

  function clearRecentSearches() {
    saveRecentSearches([]);
    setRecentSearches([]);
    try { localStorage.removeItem(getRecentSearchStorageKey()); } catch { /* storage may be disabled */ }
  }

  function openDeliveryPicker() {
    setCity(deliveryLocation?.city ?? "");
    setPinCode(deliveryLocation?.pinCode ?? "");
    setDeliveryError(deliveryLocationError);
    setDeliveryInfo("");
    setSearchedLocation(null);
    setDeliveryNotice("");
    setDeliveryOpen(true);
  }

  function toggleDeliveryPicker() {
    if (deliveryOpen) setDeliveryOpen(false);
    else openDeliveryPicker();
  }

  useEffect(() => {
    if (deliveryPickerRequest > 0) openDeliveryPicker();
  }, [deliveryPickerRequest]);

  function updateCity(event) {
    const value = event.target.value;
    const locality = getHyderabadLocality(value);
    setCity(value);
    setPinCode(locality?.[1] || "");
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
  }

  function updatePinCode(event) {
    const value = event.target.value.replace(/\D/g, "").slice(0, 6);
    const selectedLocality = getHyderabadLocality(city);
    setPinCode(value);
    if (selectedLocality && selectedLocality[1] !== value) setCity("");
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
  }

  function searchLocation() {
    const matches = HYDERABAD_LOCALITIES.filter(([locality, code]) => (
      locality.toLocaleLowerCase().includes(city.trim().toLocaleLowerCase())
      || (pinCode && code.includes(pinCode))
    ));
    const locality = getHyderabadLocality(city) || getHyderabadLocalityByPin(pinCode) || (matches.length === 1 ? matches[0] : null);
    const error = validateDeliveryEntry(locality?.[0] || city, pinCode && !city ? pinCode : locality?.[1] || pinCode);
    if (error) {
      setDeliveryError(matches.length > 1
        ? "Choose a specific Hyderabad locality from the suggestions."
        : error);
      setSearchedLocation(null);
      return;
    }
    const location = { city: locality[0], pinCode: locality[1] };
    setCity(location.city);
    setPinCode(location.pinCode);
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(location);
  }

  function renderSearchSuggestion(suggestion, index, active = false) {
    return <button
      key={`${suggestion.type}-${suggestion.label}-${index}`}
      id={`navbar-search-option-${index}`}
      type="button"
      role="option"
      aria-selected={active}
      className={`nav-search-suggestion${active ? " is-active" : ""}`}
      onMouseEnter={() => setActiveSearchIndex(index)}
      onClick={() => selectSearchSuggestion(suggestion)}
    >
      <span className="nav-search-suggestion-icon"><Icon name="search" size={17} /></span>
      <span className="nav-search-suggestion-copy"><strong>{renderSearchHighlight(suggestion.label, query)}</strong><small>{suggestion.parentCategory}</small></span>
    </button>;
  }

  function renderProductSuggestion(product, index, active = false) {
    return <button
      key={`product-${product.id}`}
      id={`navbar-search-option-${index}`}
      type="button"
      role="option"
      aria-selected={active}
      aria-label={`View ${product.name} for ${formatCurrency(product.price)}`}
      className={`nav-search-suggestion nav-search-product-suggestion${active ? " is-active" : ""}`}
      onMouseEnter={() => setActiveSearchIndex(index)}
      onClick={() => selectSearchSuggestion({ type: "product", product })}
    >
      <span className="nav-search-suggestion-image">
        {product.image
          ? <img src={product.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
          : <Icon name="search" size={17} />}
      </span>
      <span className="nav-search-suggestion-copy">
        <strong>{renderSearchHighlight(product.name, parsePriceSearchQuery(query).productQuery)}</strong>
        <small>{product.category || product.productType || "Product"}</small>
      </span>
      <strong className="nav-search-product-price">{formatCurrency(product.price)}</strong>
    </button>;
  }

  function renderPartnerSuggestion(partner, index, active = false) {
    return <a
      key={partner.id}
      id={`navbar-search-option-${index}`}
      role="option"
      aria-selected={active}
      aria-label={`${partner.name}: ${partner.description} (opens in a new tab)`}
      className={`nav-search-suggestion nav-search-partner-suggestion${active ? " is-active" : ""}`}
      href={partner.url}
      target="_blank"
      rel="noopener noreferrer"
      onMouseEnter={() => setActiveSearchIndex(index)}
      onClick={() => {
        setSearchOpen(false);
        setActiveSearchIndex(-1);
      }}
    >
      <span className="nav-search-partner-logo">
        <img src={partner.logo} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
      </span>
      <span className="nav-search-suggestion-copy">
        <strong>{partner.name}</strong>
        <small>{partner.description}</small>
      </span>
      <Icon name="external" size={15} className="nav-search-partner-external" />
    </a>;
  }

  function detectMyLocation() {
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
    if (!window.isSecureContext) {
      setDeliveryInfo("Location access requires HTTPS (localhost is also supported). Search a Hyderabad locality or PIN code instead.");
      return;
    }
    if (!navigator.geolocation) {
      setDeliveryInfo("This browser does not support location access. Search a Hyderabad locality or PIN code instead.");
      return;
    }

    setDetectingLocation(true);
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setDetectingLocation(false);
          const { latitude, longitude, accuracy } = position.coords;
          const nearest = getNearestHyderabadLocality(latitude, longitude);
          if (!nearest) {
            setDeliveryInfo(
              "GPS was detected, but it is outside our mapped Hyderabad delivery areas. Choose a locality or PIN code manually. Your coordinates stay on this device.",
            );
            return;
          }

          const accuracyText = Number.isFinite(accuracy) && accuracy > 0
            ? ` (accuracy about ${Math.round(accuracy)} m)`
            : "";
          const location = {
            city: nearest.city,
            pinCode: nearest.pinCode,
            distanceKm: nearest.distanceKm,
          };
          setCity(location.city);
          setPinCode(location.pinCode);
          setSearchedLocation(location);
          setDeliveryInfo(
            `Location detected${accuracyText}. The nearest supported locality is approximate; confirm it before saving. Your coordinates stay on this device.`,
          );
        },
        (error) => {
          setDetectingLocation(false);
          const message = error.code === 1
            ? "Location permission was denied. Allow location access in your browser settings, or search a locality or PIN code."
            : error.code === 2
              ? "Your location is unavailable. Try again or search a Hyderabad locality or PIN code."
              : error.code === 3
                ? "Location detection timed out. Try again or search a Hyderabad locality or PIN code."
                : "We could not detect your location. Search a Hyderabad locality or PIN code instead.";
          setDeliveryInfo(message);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
      );
    } catch (error) {
      setDetectingLocation(false);
      setDeliveryInfo(
        `Could not access location. Check browser permission or search manually. ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  function saveLocation(event) {
    event.preventDefault();
    const locality = getHyderabadLocality(city) || getHyderabadLocalityByPin(pinCode);
    const error = validateDeliveryEntry(locality?.[0] || city, pinCode || locality?.[1]);
    if (error) {
      setDeliveryError(error);
      return;
    }
    const location = { city: locality[0], pinCode: locality[1] };
    const saveError = persistDeliveryLocation(location);
    if (saveError) {
      setDeliveryError(saveError);
      return;
    }
    setDeliveryError("");
    setDeliveryInfo("");
    setSearchedLocation(null);
    setDeliveryOpen(false);
    setDeliveryNotice(`Delivery location saved: ${location.city} – ${location.pinCode}`);
    deliveryTriggerRef.current?.focus();
  }

  const isProfileRoute = ["/account", "/orders", "/coupons", "/vouchers", "/exclusive-offers", "/addresses", "/contact", "/help-center", "/login/customer", "/login/seller", "/register/customer", "/register/seller"].includes(location.pathname);

  return (
    <>
    <header className={`navbar ${location.pathname === "/" ? "is-home" : ""}${pickerOnly ? " delivery-picker-host" : ""}`}>
      <div className="nav-inner">
        {location.pathname === "/shop" && <button type="button" className="ff-back" aria-label="Go back"
          onClick={() => window.history.state?.idx ? navigate(-1) : navigate("/")}><ArrowLeft size={21} /></button>}
        <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Open menu"><Icon name="menu" /></button>
        <Logo navbar />
        <nav
          className="nav-categories"
          aria-label="Shop categories"
          ref={navCategoryRef}
          onPointerEnter={cancelCategoryNavigationClose}
          onPointerLeave={scheduleCloseCategoryNavigation}
        >
          {DESKTOP_CATEGORY_NAVIGATION.map((item) => {
            const landingRoute = item.route || CATEGORY_LANDING_ROUTE_BY_NAV_LABEL[item.label];
            return (
            <button
              key={item.label}
              data-nav-label={item.label}
              ref={(element) => { navTriggerRefs.current[item.label] = element; }}
              type="button"
              className={`nav-category-link${activeNavigation === item.label ? " is-active" : ""}${location.pathname === landingRoute ? " is-current" : ""}`}
              aria-expanded={activeNavigation === item.label}
              aria-haspopup="true"
              aria-controls="category-mega-menu-panel"
              aria-current={location.pathname === landingRoute ? "page" : undefined}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") openCategoryNavigation(item, true);
              }}
              onClick={() => {
                navigateToCategoryLanding(item, landingRoute);
              }}
              onKeyDown={(event) => handleCategoryNavigationKeyDown(event, item)}
            >
              <span className="nav-category-label">{item.label}</span>
              {item.label === "MORE" && <Icon name="chevron" size={13} />}
            </button>
            );
          })}
        </nav>
        <form className={`nav-search${searchOpen ? " has-autocomplete" : ""}`} onSubmit={submit} ref={searchFormRef}>
          <Icon name="search" size={21} />
          <input
            ref={searchInputRef}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setVoiceSearchMessage(""); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onClick={() => setSearchOpen(true)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search products..."
            aria-label="Search products, brands and local stores"
            aria-autocomplete="list"
            aria-expanded={searchOpen}
            aria-controls="navbar-search-suggestions"
            aria-activedescendant={activeSearchIndex >= 0 ? `navbar-search-option-${activeSearchIndex}` : undefined}
            autoComplete="off"
          />
          <button
            type="button"
            className={`nav-mic-button${voiceListening ? " is-listening" : ""}`}
            aria-label={voiceListening ? "Stop voice search" : "Start voice search"}
            aria-pressed={voiceListening}
            title={voiceListening ? "Listening… Click to stop" : "Search by voice"}
            onClick={toggleVoiceSearch}
          ><Icon name="mic" size={21} /></button>
          {!pickerOnly && <ImageSearch products={catalogueProducts} mobile={compactSearch} key={location.key} onOpen={() => {
            setSearchOpen(false);
            if (voiceListening) toggleVoiceSearch();
          }} />}
          {searchOpen && <div className="nav-search-dropdown" id="navbar-search-suggestions" role="listbox" aria-label="Search suggestions">
            {voiceSearchMessage && <div className={`nav-voice-status${voiceListening ? " is-listening" : ""}`} role="status">{voiceSearchMessage}</div>}
            {!query.trim() ? <>
              <div className="nav-search-dropdown-heading"><strong>Recent searches</strong>{recentSearches.length > 0 && <button type="button" onClick={clearRecentSearches}>Clear all</button>}</div>
              {recentSearches.length ? <div className="nav-search-recent-list">{recentSearches.map((item, index) => <div className="nav-search-recent-row" key={`${item}-${index}`}>
                <button id={`navbar-search-option-${index}`} type="button" role="option" aria-selected={activeSearchIndex === index} className={`nav-search-recent${activeSearchIndex === index ? " is-active" : ""}`} onMouseEnter={() => setActiveSearchIndex(index)} onClick={() => selectSearchSuggestion({ type: "recent", label: item })}>
                  <Icon name="clock" size={16} /><span>{item}</span>
                </button>
                <button type="button" className="nav-search-remove-recent" aria-label={`Remove ${item} from recent searches`} onClick={() => {
                  const next = recentSearches.filter((_, searchIndex) => searchIndex !== index);
                  setRecentSearches(next);
                  saveRecentSearches(next);
                  setActiveSearchIndex(-1);
                }}><X size={14} aria-hidden="true" /></button>
              </div>)}</div> : <p className="nav-search-empty-hint">Your recent searches will appear here.</p>}
            </> : <>
              <div className="nav-search-dropdown-heading"><strong>Search recommendations</strong></div>
              {searchState === "loading" && <div className="nav-search-status" role="status"><span className="nav-search-spinner" />Searching products and categories...</div>}
              {searchState === "error" && <div className="nav-search-status is-error" role="alert">{searchError}</div>}
              {searchState === "ready" && priceSuggestion && renderSearchSuggestion(priceSuggestion, 0, activeSearchIndex === 0)}
              {searchState === "ready" && searchSuggestions.map((suggestion, index) => renderSearchSuggestion(suggestion, categoryOptionOffset + index, activeSearchIndex === categoryOptionOffset + index))}
              {searchState === "ready" && productSuggestions.length > 0 && <div className="nav-search-group"><h3>Matching products</h3>
                {productSuggestions.map((product, index) => renderProductSuggestion(product, productOptionOffset + index, activeSearchIndex === productOptionOffset + index))}
              </div>}
              {searchState === "ready" && partnerSuggestions.length > 0 && <div className="nav-search-group nav-search-partners">
                <h3>Partner stores</h3>
                {partnerSuggestions.map((partner, index) => renderPartnerSuggestion(partner, partnerOptionOffset + index, activeSearchIndex === partnerOptionOffset + index))}
              </div>}
              {searchState === "ready" && !searchSuggestions.length && !productSuggestions.length && !priceSuggestion && !partnerSuggestions.length && <div className="nav-search-status">No matching products or categories. Press Enter to see all results.</div>}
              {searchState === "ready" && <button id={`navbar-search-option-${viewAllOptionIndex}`} type="button" role="option" aria-selected={activeSearchIndex === viewAllOptionIndex} className={`nav-search-view-all${activeSearchIndex === viewAllOptionIndex ? " is-active" : ""}`} onMouseEnter={() => setActiveSearchIndex(viewAllOptionIndex)} onClick={() => selectSearchSuggestion({ type: "view-all" })}>
                View all results for "{query.trim()}" <Icon name="arrow" size={16} />
              </button>}
            </>}
          </div>}
        </form>
        <div className="nav-right-controls">
          <Link className="dailymrt-elite-entry" to="/elite" aria-label="Enter DailyMrt Elite"><Crown size={13} strokeWidth={1.8} /><b>ELITE</b></Link>
        <div className="delivery-control"><span className="delivery-control-label">DELIVERY</span><div className="delivery-location" ref={deliveryRef}>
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
              <strong>{deliveryLocation?.city || "Hyderabad"}</strong>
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
                <strong id="delivery-location-title">Deliver to Hyderabad</strong>
                <small>Choose a Hyderabad area to view local businesses and delivery availability.</small>
              </span>
            </div>
            <div className="delivery-fields">
              <div>
                <label htmlFor="delivery-city-input">Search locality</label>
                <input
                  ref={deliveryCityInputRef}
                  autoComplete="address-level2"
                  id="delivery-city-input"
                  onChange={updateCity}
                  list="hyderabad-locality-options"
                  placeholder="Search by area name"
                  value={city}
                  aria-invalid={Boolean(deliveryError)}
                  aria-describedby={deliveryError ? "delivery-location-error" : undefined}
                />
                <datalist id="hyderabad-locality-options">
                  {HYDERABAD_LOCALITIES.map(([locality, code]) => <option key={locality} value={locality}>{locality} – {code}</option>)}
                </datalist>
              </div>
              <div>
                <label htmlFor="delivery-pin-input">PIN code</label>
                <input
                  autoComplete="postal-code"
                  id="delivery-pin-input"
                  inputMode="numeric"
                  list="hyderabad-pincode-options"
                  maxLength={6}
                  onChange={updatePinCode}
                  pattern="[1-9][0-9]{5}"
                  placeholder="Search by PIN code"
                  value={pinCode}
                  aria-invalid={Boolean(deliveryError)}
                  aria-describedby={deliveryError ? "delivery-location-error" : undefined}
                />
                <datalist id="hyderabad-pincode-options">
                  {[...new Set(HYDERABAD_LOCALITIES.map(([, code]) => code))].map((code) => <option key={code} value={code} />)}
                </datalist>
              </div>
            </div>
            <p className="delivery-manual-note">Currently serving Hyderabad and Greater Hyderabad only.</p>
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
                <span><strong>{searchedLocation.city} – {searchedLocation.pinCode}</strong><small>{searchedLocation.distanceKm === undefined ? "Hyderabad service area" : `Nearest area · about ${searchedLocation.distanceKm} km from its center`}</small></span>
                <Icon name="check" size={17} />
              </div>
            )}
            {deliveryInfo && <p className="delivery-info" role="status">{deliveryInfo}</p>}
            {deliveryError && <p className="delivery-error" id="delivery-location-error" role="alert">{deliveryError}</p>}
            <button className="button primary delivery-save-button" type="submit">Save Location</button>
          </form>
          {deliveryNotice && <div className="delivery-success" role="status"><Icon name="check" size={16} />{deliveryNotice}</div>}
        </div></div>
        <nav className="nav-actions" aria-label="Your account and shopping">
          <Link className="mobile-notifications" aria-label="Notifications"
            to={user?.role === "customer" ? "/account#notifications" : "/login/customer"}>
            <Bell size={20} strokeWidth={1.8} />
          </Link>
          <NavLink
            className={({ isActive }) => `nav-action shopping-circles-nav${isActive ? " is-active" : ""}`}
            to={user?.role === "customer" ? "/shopping-circles" : "/login/customer"}
            aria-label="Shopping Circles"
          >
            <UsersRound size={20} strokeWidth={1.8} /><span>Circles</span>
          </NavLink>
          <div
            className="profile-menu"
            ref={profileRef}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") openProfileMenu({ byHover: true });
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") scheduleCloseProfileMenu();
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) closeProfileMenu();
            }}
          >
            <button
              ref={profileTriggerRef}
              type="button"
              className={`nav-action profile-menu-trigger${profileOpen ? " is-open" : ""}${isProfileRoute ? " is-active" : ""}`}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-controls="profile-menu-dropdown"
              aria-label={user ? `${user.name}'s profile` : "Profile"}
              onPointerDown={(event) => {
                profilePointerTypeRef.current = event.pointerType;
              }}
              onClick={handleProfileTriggerClick}
              onKeyDown={handleProfileTriggerKeyDown}
            >
              <Icon name="user" /><span>Profile</span>
            </button>
            <div
              ref={profileDropdownRef}
              id="profile-menu-dropdown"
              className={`profile-dropdown${profileOpen ? " is-open" : ""}`}
              role="menu"
              aria-label="Profile menu"
              aria-hidden={!profileOpen}
              inert={!profileOpen}
              onKeyDown={handleProfileDropdownKeyDown}
            >
              {!user ? (
                <>
                  <div className="profile-dropdown-header">
                    <strong>Welcome</strong>
                    <p>To access account and manage orders</p>
                  </div>
                  <Link className="button primary profile-login-cta" to="/login/customer" role="menuitem" onClick={closeProfileMenu}>
                    LOGIN / SIGNUP
                  </Link>
                  <Link className="profile-seller-link" to="/login/seller" role="menuitem" onClick={closeProfileMenu}>
                    <span>Sell on DailyMrt</span>
                    <Icon name="arrow" size={15} />
                  </Link>
                  <hr className="profile-dropdown-divider" />
                  <div className="profile-dropdown-links">
                    <Link className="profile-dropdown-item" to="/orders" role="menuitem" onClick={closeProfileMenu}>Orders</Link>
                    <Link className="profile-dropdown-item" to="/wishlist" role="menuitem" onClick={closeProfileMenu}>Wishlist</Link>
                    <Link className="profile-dropdown-item" to="/vouchers" role="menuitem" onClick={closeProfileMenu}>My Vouchers &amp; Coupons</Link>
                    <Link className="profile-dropdown-item" to="/addresses" role="menuitem" onClick={closeProfileMenu}>Saved Addresses</Link>
                    <Link className="profile-dropdown-item" to="/shopping-preferences" role="menuitem" onClick={closeProfileMenu}>Shopping Preferences</Link>
                    <Link className="profile-dropdown-item" to={SUPPORT_ROUTE} state={createSupportState({ section: "faq" })} role="menuitem" onClick={closeProfileMenu}>Customer Support</Link>
                  </div>
                </>
              ) : user.role === "seller" ? (
                <>
                  <div className="profile-dropdown-header">
                    <strong>Hello, {user.name}</strong>
                    {user.email && <p>{user.email}</p>}
                  </div>
                  <hr className="profile-dropdown-divider" />
                  <div className="profile-dropdown-links">
                    <Link className="profile-dropdown-item" to="/seller" role="menuitem" onClick={closeProfileMenu}>Seller dashboard</Link>
                    <button
                      type="button"
                      className="profile-dropdown-item profile-dropdown-signout"
                      role="menuitem"
                      onClick={() => {
                        closeProfileMenu();
                        onSignOut();
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                </>
              ) : user.role === "customer" ? (
                <>
                  <div className="profile-dropdown-header">
                    <strong>Hello, {user.name}</strong>
                    {user.email && <p>{user.email}</p>}
                  </div>
                  <hr className="profile-dropdown-divider" />
                  <div className="profile-dropdown-links">
                    <Link className="profile-dropdown-item" to="/account#profile" role="menuitem" onClick={closeProfileMenu}>My Profile</Link>
                    <Link className="profile-dropdown-item" to="/account#shopping-preferences" role="menuitem" onClick={closeProfileMenu}>Shopping Preferences</Link>
                    <Link className="profile-dropdown-item" to="/orders" role="menuitem" onClick={closeProfileMenu}>Orders</Link>
                    <Link className="profile-dropdown-item" to="/wishlist" role="menuitem" onClick={closeProfileMenu}>Wishlist</Link>
                    <Link className="profile-dropdown-item" to="/vouchers" role="menuitem" onClick={closeProfileMenu}>My Vouchers &amp; Coupons</Link>
                    <Link className="profile-dropdown-item" to="/rewards" role="menuitem" onClick={closeProfileMenu}>Rewards Hub</Link>
                    <Link className="profile-dropdown-item" to="/addresses" role="menuitem" onClick={closeProfileMenu}>Saved Addresses</Link>
                    <Link className="profile-dropdown-item" to={SUPPORT_ROUTE} state={createSupportState({ section: "faq" })} role="menuitem" onClick={closeProfileMenu}>Customer Support</Link>
                  </div>
                  <hr className="profile-dropdown-divider" />
                  <button
                    type="button"
                    className="profile-dropdown-item profile-dropdown-signout"
                    role="menuitem"
                    onClick={() => {
                      closeProfileMenu();
                      onSignOut();
                    }}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <div className="profile-dropdown-header">
                    <strong>Hello, {user.name}</strong>
                    {user.email && <p>{user.email}</p>}
                  </div>
                  <hr className="profile-dropdown-divider" />
                  <button
                    type="button"
                    className="profile-dropdown-item profile-dropdown-signout"
                    role="menuitem"
                    onClick={() => {
                      closeProfileMenu();
                      onSignOut();
                    }}
                  >
                    Sign out
                  </button>
                </>
              )}
              <hr className="profile-dropdown-divider" />
              <div className="profile-dropdown-links">
                <Link className="profile-dropdown-item" to="/register/seller" role="menuitem" onClick={closeProfileMenu}>Become a Seller</Link>
                <Link className="profile-dropdown-item" to="/track-order" role="menuitem" onClick={closeProfileMenu}>Track Order</Link>
              </div>
              <label className="profile-language">Language<select aria-label="Language"><option value="en">English</option><option value="hi" disabled>Hindi (coming soon)</option></select></label>
            </div>
          </div>
          <NavLink className={({ isActive }) => `nav-action${isActive ? " is-active" : ""}`} to="/wishlist" aria-label={`Wishlist with ${wishlistCount} items`}>
            <span className="nav-action-icon"><Icon name="heart" /><i key={`wishlist-${wishlistCount}`}>{wishlistCount}</i></span><span>Wishlist</span>
          </NavLink>
          <NavLink className={({ isActive }) => `nav-action cart-btn${isActive ? " is-active" : ""}`} to="/cart" aria-label={`Cart with ${cartCount} items`}>
            <span className="nav-action-icon"><Icon name="cart" /><i>{cartCount}</i></span><span>Cart</span>
          </NavLink>
        </nav>
        </div>
        <nav className="mobile-category-navigation" aria-label="Browse categories">
          <Link to="/categories">All categories</Link>
          {CATEGORY_NAVIGATION.map((item) => {
            const landingRoute = item.route || CATEGORY_LANDING_ROUTE_BY_NAV_LABEL[item.label];
            return <span className="mobile-category-item" key={item.label}>
              {landingRoute && <Link to={landingRoute} aria-current={location.pathname === landingRoute ? "page" : undefined}>
                {item.label}
              </Link>}
              <button type="button" aria-label={`Browse ${item.label} subcategories`}
                aria-haspopup="dialog" aria-expanded={activeNavigation === item.label}
                aria-controls="category-mega-menu-panel"
                onClick={() => {
                  setSearchOpen(false);
                  setDeliveryOpen(false);
                  toggleCategoryNavigation(item);
                }}>
                {!landingRoute && item.label}<Icon name="chevron" size={14} />
              </button>
            </span>;
          })}
        </nav>
        {activeNavigation && !pickerOnly && (
          <MegaMenu
            panelId="category-mega-menu-panel"
            heading={activeNavigation === "WOMEN" ? "Women's Fashion" : activeNavigation}
            departmentHeading={activeNavigation === "HEALTH & WELLNESS" ? HEALTHCARE_CATEGORY_NAME : ""}
            variant={compactSearch ? "category" : desktopMore ? "more" : "navigation"}
            shortcutLinks={activeNavigation === "MORE" ? [
              { href: "/rewards", label: "Rewards Hub", description: "Coins, vouchers, gifts, referrals and exclusive offers" },
              { href: "/scratch-and-win", label: "Scratch & Win", description: "Reveal today's surprise" },
              { href: "/shop?category=Local%20%26%20Handmade%20Products", label: "Local & Handmade", description: "Shop products from local makers" },
              { href: "/handmade-products", label: "Handmade Products", description: "Explore the handmade demo collection" },
            ] : []}
            groups={activeNavigation === "HEALTH & WELLNESS"
              ? healthcareMegaMenuGroups
              : activeNavigation === "MORE"
                ? moreMegaMenuGroups
                : getCategoryGroupsForNavigation(CATEGORY_NAVIGATION.find((item) => item.label === activeNavigation))}
            products={catalogueProducts}
            viewAllHref={activeNavigationViewAllHref}
            viewAllLabel={activeNavigation === "HEALTH & WELLNESS" ? "View All Health & Wellness Products" : undefined}
            onClose={closeCategoryNavigation}
            onPointerEnter={handleCategoryNavigationPointerEnter}
            onPointerLeave={scheduleCloseCategoryNavigation}
            landingRoute={activeNavigation === "WOMEN" ? CATEGORY_LANDING_ROUTE_BY_NAV_LABEL.WOMEN : undefined}
          />
        )}
      </div>
    </header>
    </>
  );
}

function CheckoutHeader({ activeStep }) {
  const steps = ["Bag", "Address", "Payment"];
  const activeIndex = steps.indexOf(activeStep);
  return <header className="checkout-header">
    <div className="checkout-header-inner">
      <Logo />
      <nav aria-label="Checkout progress"><ol>
        {steps.map((step, index) => <li key={step} className={index === activeIndex ? "is-current" : index < activeIndex ? "is-complete" : ""} aria-current={index === activeIndex ? "step" : undefined}>{step}</li>)}
      </ol></nav>
      <span className="checkout-secure"><Icon name="check" size={15} />Secure checkout</span>
    </div>
  </header>;
}

function Drawer({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Mobile navigation">
        <div className="drawer-head"><Logo /><button className="icon-btn" onClick={onClose} aria-label="Close menu">×</button></div>
        <nav>
          <NavLink to="/" onClick={onClose}>Home</NavLink>
          <NavLink className="drawer-elite-link" to="/elite" onClick={onClose}>◆ DailyMrt ELITE</NavLink>
          <NavLink to="/shop" onClick={onClose}>Shop</NavLink>
          <NavLink to="/categories" onClick={onClose}>Categories</NavLink>
          <NavLink to="/businesses" onClick={onClose}>Local businesses</NavLink>
          <NavLink to="/seller" onClick={onClose}>Preview seller workspace</NavLink>
        </nav>
      </aside>
    </div>
  );
}

function CategoryCard({ category }) {
  const href = getCategoryHref(category);
  return (
    <Link className="category-card" to={href}>
      <span className="category-photo-wrap">{category.image ? <img src={category.image} alt="" loading="lazy" /> : <CategoryIllustration categoryId={category.id} />}</span>
      <h3>{category.name}</h3>
    </Link>
  );
}

function Home({ onAdd, wishlist, onToggleWishlist, catalogueProducts, catalogueStatus, catalogueDemoFallback }) {
  const marketplace = useContext(MarketplaceDemoContext);
  const shoppingMode = marketplace.shoppingPreferences?.shoppingMode || DEFAULT_SHOPPING_MODE;
  const permittedProducts = filterProductsForAccess(
    catalogueProducts,
    marketplace.canAccessEliteCollections !== false,
  );
  const recommendationProducts = prioritizeProductsForMode(
    shoppingMode === SHOPPING_MODES.EVERYDAY
      ? permittedProducts.filter((product) => product.collectionTier !== "LUXURY")
      : permittedProducts,
    shoppingMode,
  );
  const allProducts = recommendationProducts;
  const cartState = useContext(CartQuantityContext);
  return (
    <>
      <main>
        <Reveal><section className="section categories-section">
          <div className="section-head categories-section-head">
            <div className="categories-section-intro"><span className="eyebrow">Find your next favourite</span><h2>Shop the Latest Deals</h2><p>Explore the stores and products that make your neighbourhood unique.</p></div>
            <div className="categories-section-aside">
              <div className="categories-section-partners">
                <span className="categories-section-partners-label">Explore Our Partners</span>
                <div className="categories-section-partner-list">
                  <a className="categories-section-partner" href="https://sareecrafts.com/" target="_blank" rel="noopener noreferrer" aria-label="Visit Saree Crafts (opens in a new tab)">
                    <img src="/images/sales/sareecrafts-logo.png" alt="Saree Crafts" loading="lazy" decoding="async" />
                  </a>
                  <a className="categories-section-partner categories-section-partner--wysele" href="https://wysele-kisan.vercel.app/" target="_blank" rel="noopener noreferrer" aria-label="Visit Wysele Kisan (opens in a new tab)">
                    <img src="/images/sales/wysele-kisan-logo.png" alt="" loading="lazy" decoding="async" />
                    <span>Wysele Kisan</span>
                  </a>
                </div>
              </div>
              <Link to="/categories" className="text-link categories-section-all-link">View All Categories <Icon name="arrow" size={17} /></Link>
            </div>
          </div>
          <SalesCarousel />
        </section></Reveal>

        <Reveal><ShopByBudget /></Reveal>

        <Reveal><RecentlyViewedProducts products={allProducts} userId={cartState?.user?.id} onAdd={onAdd} wishlist={wishlist} onToggleWishlist={onToggleWishlist} /></Reveal>

        <Reveal><FeaturedSellers sellers={demoFeaturedSellers} user={cartState?.user} /></Reveal>

        {catalogueStatus === "error" && !allProducts.length ? <CatalogueError />
          : catalogueStatus === "success" && !allProducts.length ? <EmptyCatalogue />
            : <Reveal><FeaturedProducts
              categories={catalogueDemoFallback ? categories : marketplace.storefrontCategories}
              products={allProducts}
              demoProducts={catalogueDemoFallback ? demoFeaturedProducts : []}
              catalogueStatus={catalogueStatus}
              demoFallback={catalogueDemoFallback}
              businesses={businesses}
              onAdd={onAdd}
              wishlist={wishlist}
              onToggleWishlist={onToggleWishlist}
            /></Reveal>}
      </main>
    </>
  );
}

function CatalogueError() {
  return <div className="empty-state compact" role="alert"><p>Products are temporarily unavailable. Please try again later.</p></div>;
}

function EmptyCatalogue({ demo = false }) {
  return <div className="empty-state compact" role="status"><h2>{demo ? "No matching demo products" : "No products available"}</h2><p>Explore other categories or check back later.</p><Link className="button primary" to="/categories">Browse categories</Link></div>;
}

function HealthcareLandingPage({ onAdd, wishlist, onToggleWishlist, catalogueProducts = allProducts, catalogueStatus = "success" }) {
  const allProducts = Array.isArray(catalogueProducts) ? catalogueProducts : [];
  const healthcareProducts = allProducts.filter((product) => product.categoryId === HEALTHCARE_CATEGORY_ID);
  const healthcareDeals = healthcareProducts.filter((product) => product.originalPrice > product.price);
  const pharmacies = businesses.filter((business) => business.categoryId === HEALTHCARE_CATEGORY_ID);

  return <main className="inner-page healthcare-page">
    <section className="healthcare-hero">
      <span className="eyebrow">Everyday health & wellbeing</span>
      <h1>Health & Wellness</h1>
      <p>Shop practical health monitoring, hygiene, fitness, mobility and daily-care accessories from local storefronts.</p>
      <p className="healthcare-demo-notice" role="note">General wellness accessories only. Medicines, prescription products and pharmaceutical goods are not sold on DailyMrt.</p>
      <Link className="button primary" to={`/shop?category=${encodeURIComponent(HEALTHCARE_CATEGORY_NAME)}`}>Explore Health & Wellness</Link>
    </section>

    <section className="healthcare-section" aria-labelledby="healthcare-subcategories-heading">
      <div className="section-head"><div><span className="eyebrow">Browse health needs</span><h2 id="healthcare-subcategories-heading">Shop by Category</h2></div></div>
      <div className="healthcare-category-grid">
        {HEALTHCARE_SUBCATEGORIES.map((subcategory) => <Link key={subcategory.name} className="healthcare-category-card" to={`/shop?category=${encodeURIComponent(HEALTHCARE_CATEGORY_NAME)}&subcategory=${encodeURIComponent(subcategory.name)}`}>
          <img src={subcategory.image} alt="" loading="lazy" />
          <span>{subcategory.name}</span>
        </Link>)}
      </div>
    </section>

    <section className="healthcare-section">
      <div className="section-head"><div><span className="eyebrow">Popular wellness picks</span><h2>Everyday health essentials</h2></div><Link className="text-link" to={`/shop?category=${encodeURIComponent(HEALTHCARE_CATEGORY_NAME)}`}>Explore all</Link></div>
      <div className="healthcare-product-grid">{catalogueStatus === "error" ? <CatalogueError /> : catalogueStatus === "loading" ? <div className="empty-state compact" role="status"><p>Loading products…</p></div> : healthcareProducts.length ? healthcareProducts.slice(0, 4).map((product) => <FeaturedProductCard key={product.id} product={product} businesses={businesses} onAdd={onAdd} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />) : <EmptyCatalogue />}</div>
    </section>

    <section className="healthcare-section">
      <div className="section-head"><div><span className="eyebrow">Local wellness storefronts</span><h2>Featured Wellness Stores</h2></div></div>
      <div className="healthcare-store-grid">{pharmacies.map((business) => <Link key={business.id} className="healthcare-store-card" to={`/business/${business.slug}`}><img src={business.image} alt="" loading="lazy" /><span><b>{business.name}</b><small>{business.district}, Hyderabad · Demo storefront · Not verified</small></span></Link>)}</div>
    </section>

    <section className="healthcare-section healthcare-deals">
      <div className="section-head"><div><span className="eyebrow">Current offers</span><h2>Health & Wellness Deals</h2></div></div>
      <div className="healthcare-product-grid">{catalogueStatus === "error" ? <CatalogueError /> : catalogueStatus === "loading" ? <div className="empty-state compact" role="status"><p>Loading products…</p></div> : healthcareDeals.length ? healthcareDeals.slice(0, 4).map((product) => <FeaturedProductCard key={product.id} product={product} businesses={businesses} onAdd={onAdd} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />) : <div className="empty-state compact"><p>No current health & wellness deals are available.</p></div>}</div>
      <Link className="button secondary healthcare-all-link" to={`/shop?category=${encodeURIComponent(HEALTHCARE_CATEGORY_NAME)}`}>Explore All Health & Wellness Products <Icon name="arrow" size={17} /></Link>
    </section>
  </main>;
}

function Shop({ onAdd, wishlist, onToggleWishlist, catalogueProducts = allProducts, catalogueStatus = "success" }) {
  const marketplace = useContext(MarketplaceDemoContext);
  const catalogueDemoFallback = catalogueStatus === "demo" || marketplace.isDemoFallback || marketplace.catalogueDemoFallback;
  const categories = catalogueDemoFallback || marketplace.categoryLoadError
    ? demoCategories
    : marketplace.storefrontCategories;
  const { deliveryLocation } = useContext(MarketplaceDemoContext);
  const rawProducts = Array.isArray(catalogueProducts) ? catalogueProducts : [];
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const searchKey = searchParams.toString();
  const searchQuery = (searchParams.get("q") ?? "").trim();
  const shoppingMode = marketplace.shoppingPreferences?.shoppingMode || DEFAULT_SHOPPING_MODE;
  const allowedProducts = filterProductsForAccess(
    rawProducts,
    marketplace.canAccessEliteCollections !== false,
  );
  const allProducts = useMemo(() => {
    const productsForView = !searchQuery && shoppingMode === SHOPPING_MODES.EVERYDAY
      ? allowedProducts.filter((product) => product.collectionTier !== "LUXURY")
      : allowedProducts;
    return prioritizeProductsForMode(productsForView, shoppingMode);
  }, [allowedProducts, searchQuery, shoppingMode]);
  const [selectedSubcategory, setSelectedSubcategory] = useState(searchParams.get("subcategory") || "all");
  const requestedCategory = repairMojibakeText(searchParams.get("category") || "");
  const requestedId = searchParams.get("categoryId") || "";
  const categoryKey = value => value.trim().toLowerCase().replace(/[\u2013\u2014]/g, "-");
  const categoryItem = categories.find((item) => item.id === requestedId || (requestedId && item.backendId === requestedId))
    || categories.find((item) => categoryKey(item.name) === categoryKey(requestedCategory) || item.id === requestedCategory)
    || (requestedCategory === HEALTHCARE_CATEGORY_NAME ? { id: HEALTHCARE_CATEGORY_ID, name: requestedCategory } : null);
  const category = categoryItem?.name || requestedCategory || requestedId || "All";
  const categoryId = categoryItem?.id || requestedId;
  const isMenFashionListing = categoryId === "fashion-men";
  const counts = useMemo(() => categoryCounts(allProducts), [allProducts]);
  const categoryPath = categoryId === "fashion-men" ? searchParams.get("categoryPath") || "men" : "";
  const categoryPathLabel = getMenCategoryPathLabel(categoryPath);
  const isFormalShirtListing = categoryId === "fashion-men" && categoryPath === "formal-shirts";
  const isMenShirtsListing = categoryId === "fashion-men" && ["shirts", "mens-shirts", "formal-shirts"].includes(categoryPath);
  const isTopwearListing = categoryId === "fashion-men" && isMenTopwearPath(categoryPath);
  const browseGroupIds = searchParams.getAll("browseGroup").filter(Boolean);
  const browseGroupId = browseGroupIds[0] || "";
  const browseGroup = getCategoryGroup(browseGroupId);
  const browseGroups = browseGroupIds.map(getCategoryGroup).filter(Boolean);
  const browseSubcategoryId = searchParams.get("browseSubcategory") || "";
  const browseSubcategory = getCategorySubcategory(browseGroupId, browseSubcategoryId);
  const requestedProductTypeValues = searchParams.getAll("productType");
  const requestedProductType = requestedProductTypeValues.length === 1
    ? requestedProductTypeValues[0]
    : requestedProductTypeValues.length > 1
      ? browseSubcategory?.name || browseGroup?.name || `${requestedProductTypeValues.length} selected product types`
      : "";
  const expandedRequestedProductTypes = expandProductTypeFilters(requestedProductTypeValues);
  const isSareeListing = browseGroupId === "womens-fashion"
    && browseSubcategoryId === "ethnic-wear"
    && expandedRequestedProductTypes.some((type) => /\bsarees?\b/i.test(type));
  const subcategoryProductTypes = browseSubcategory
    ? getProductTypesForSubcategory(browseSubcategory, allProducts)
    : [];
  const productTypesForBrowseGroup = browseGroups.length
    ? [...new Set(browseGroups.flatMap((group) => group.listingsEnabled
      ? group.subcategories.flatMap((item) => getProductTypesForSubcategory(item, allProducts))
      : []))]
    : [];
  const searchTerm = searchQuery.toLocaleLowerCase();
  const searchIntent = parsePriceSearchQuery(searchQuery, { categories });
  const requestedMinPrice = searchParams.has("minPrice") ? Number(searchParams.get("minPrice")) : searchIntent.minPrice;
  const requestedMaxPrice = searchParams.has("maxPrice") ? Number(searchParams.get("maxPrice")) : searchIntent.maxPrice;
  const searchMinPrice = Number.isFinite(requestedMinPrice) ? requestedMinPrice : null;
  const searchMaxPrice = Number.isFinite(requestedMaxPrice) ? requestedMaxPrice : null;
  const minPriceExclusive = searchParams.has("minPrice")
    ? searchParams.get("minExclusive") === "1"
    : searchIntent.minPriceExclusive;
  const maxPriceExclusive = searchParams.has("maxPrice")
    ? searchParams.get("maxExclusive") === "1"
    : searchIntent.maxPriceExclusive;
  const sortOrder = searchParams.get("sort")
    || (searchIntent.sortByPrice || (searchIntent.isPriceSearch && !searchIntent.productQuery) ? "price-low" : "recommended");
  const hasSearchPriceFilter = searchMinPrice !== null || searchMaxPrice !== null;
  const searchPriceSummary = searchMinPrice !== null && searchMaxPrice !== null
    ? `Between ${formatCurrency(searchMinPrice)} and ${formatCurrency(searchMaxPrice)}`
    : searchMinPrice !== null
      ? `${minPriceExclusive ? "Above" : "From"} ${formatCurrency(searchMinPrice)}`
      : searchMaxPrice !== null
        ? `${maxPriceExclusive ? "Below" : "Up to"} ${formatCurrency(searchMaxPrice)}`
        : "";
  const budgetLimit = getShopByBudgetLimit(searchParams);
  const isBudgetListing = budgetLimit !== null;
  const categoryProducts = (categoryId === "fashion-men"
    ? getProductsForMenCategoryPath(allProducts, categoryPath)
    : allProducts.filter((product) => categoryId ? product.categoryId === categoryId : category === "All" || product.category === category))
    .filter((product) => {
      const matchesNavigationGroup = !browseGroupIds.length || browseGroups.some((group) =>
        matchesCategoryGroupProduct(group, product, requestedProductTypeValues)
      );
      const matchesNavigationSubcategory = !browseSubcategoryId || Boolean(
        browseSubcategory
        && matchesCategorySubcategoryProduct(browseSubcategory, product, requestedProductTypeValues)
      );
      const matchesRequestedProductType = matchesProductTypes(product, requestedProductTypeValues);
      const matchesHealthcareSubcategory = category !== HEALTHCARE_CATEGORY_NAME
        || selectedSubcategory === "all"
        || product.subcategory === selectedSubcategory
        || (!product.subcategory && getCategoryGroup("medical-personal-care-supplies").subcategories
          .some(item => item.name === selectedSubcategory && item.productTypePattern.test(product.name)));
      return matchesNavigationGroup
        && matchesNavigationSubcategory
        && matchesRequestedProductType
        && matchesHealthcareSubcategory;
    });
  const fashionRoute = ["fashion-men", "fashion-women", "footwear", "jewellery-accessories"].includes(categoryId)
    || ["mens-fashion", "womens-fashion", "footwear", "jewellery-accessories"].includes(browseGroupId)
    || ["kids-clothing", "kids-footwear"].includes(browseSubcategoryId);
  const fashion = useMemo(() => {
    if (isBudgetListing || (!searchTerm && !fashionRoute)) return null;
    if ((categoryId || browseGroupId) && !fashionRoute) return null;
    return fashionFilters(categoryProducts, searchParams, searchIntent, fashionRoute);
  }, [searchKey, allProducts, fashionRoute, isBudgetListing, selectedSubcategory, categoryId]);
  const compactSearch = useMobileFashion();
  function clearFashion() {
    const params = fashion.parameters({}, {});
    params.delete("f.manual");
    params.delete("discover");
    if (fashionRoute) params.delete("q");
    else params.set("q", "fashion");
    setSearchParams(params);
  }
  const shirtFilterSections = getMenShirtFilterSections(categoryPath);
  const formalShirtProducts = getProductsForMenCategoryPath(allProducts, "formal-shirts");
  const filterProducts = isSareeListing
    ? categoryProducts
    : isTopwearListing
      ? getProductsForMenCategoryPath(allProducts, categoryPath)
      : isMenFashionListing ? categoryProducts : formalShirtProducts;
  const activeFilterSections = isSareeListing
    ? getSareeFilterSections(filterProducts)
    : isTopwearListing
      ? getTopwearFilterSections(filterProducts, categoryPath)
      : isMenFashionListing ? getMenFashionFilterSections(filterProducts) : shirtFilterSections;
  const formalFilters = readFormalShirtFilters(searchParams, activeFilterSections);
  const pricePresets = isSareeListing
    ? getSareePricePresets(filterProducts, formalFilters)
    : isMenFashionListing && !isTopwearListing
      ? getMenFashionPricePresets(filterProducts, formalFilters)
      : (isTopwearListing
        ? getTopwearPricePresets(filterProducts)
        : getFormalShirtPricePresets(filterProducts)).map((preset) => ({
      ...preset,
      selected: formalFilters.pricePreset === preset.value,
    }));
  const [priceRange, setPriceRange] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [visibleCount, setVisibleCount] = useState(24);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [draftPriceRange, setDraftPriceRange] = useState("all");
  const [draftAvailability, setDraftAvailability] = useState("all");
  const [draftProductType, setDraftProductType] = useState("all");
  const [draftHealthcareSubcategory, setDraftHealthcareSubcategory] = useState("all");

  const matchingSearch = fashion?.results ?? categoryProducts.filter((product) => {
    if (searchTerm && !matchesSearchQuery(searchIntent, product, {
      includeUnavailable: searchParams.get("sf.availability") === "out-of-stock",
    })) return false;
    const price = Number(product.price);
    if (searchMinPrice !== null && (!Number.isFinite(price)
      || price < searchMinPrice || (minPriceExclusive && price === searchMinPrice))) return false;
    if (isBudgetListing && !isProductWithinBudget(product, budgetLimit)) return false;
    if (searchMaxPrice !== null && !isBudgetListing && (!Number.isFinite(price)
      || (maxPriceExclusive ? price >= searchMaxPrice : price > searchMaxPrice))) return false;
    return true;
  });
  const mobileCatalogue = useMemo(() => {
    if (fashion || (!compactSearch && !searchParams.has("f.manual"))) return null;
    return fashionFilters(matchingSearch, searchParams, { productQuery: "" }, true, true);
  }, [fashion, compactSearch, searchKey, matchingSearch]);
  const mobileMatchingSearch = !fashion && searchParams.has("f.manual") && mobileCatalogue
    ? mobileCatalogue.results
    : matchingSearch;
  // Mobile progressive visual recommendations and related chips
  const categoryTitle = isFormalShirtListing
    ? "Men's Formal Shirts"
    : isMenShirtsListing
      ? "Men's Shirts"
    : isTopwearListing && categoryPath === "topwear"
      ? "Men's Topwear"
    : isTopwearListing
      ? categoryPathLabel || "Men's Topwear"
    : categoryId === "fashion-men" && categoryPath !== "men"
      ? categoryPathLabel || "Men's Fashion"
      : categoryId === "fashion-men" ? "Men's Fashion" : category === "All" ? "All products" : category;
  useEffect(() => setVisibleCount(24), [searchKey, priceRange, availability]);
  useEffect(() => setSelectedSubcategory(searchParams.get("subcategory") || "all"), [searchKey]);

  function updateSearchParams(update, replace = true) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      update(next);
      return next;
    }, { replace });
  }

  function clearShopFilterParams(params, { preserveBudget = false } = {}) {
    const preservedBudget = preserveBudget ? getShopByBudgetLimit(params) : null;
    new Set([
      ...FORMAL_SHIRT_FILTER_SECTIONS.map((section) => `filter_${section.key}`),
      ...MEN_FASHION_FILTER_KEYS.map((key) => `filter_${key}`),
      ...SAREE_FILTER_SECTIONS.map((section) => `filter_${section.key}`),
      ...TOPWEAR_FILTER_KEYS.map((key) => `filter_${key}`),
      "filter_brand", "minPrice", "maxPrice", "maxExclusive", "pricePreset", "budget",
      "minExclusive",
    ]).forEach((key) => params.delete(key));
    [...params.keys()].filter((key) => key.startsWith("sf.")).forEach((key) => params.delete(key));
    if (preservedBudget !== null) {
      params.set("budget", String(preservedBudget));
      params.set("maxPrice", String(preservedBudget));
    }
  }

  function selectCategory(nextCategory) {
    updateSearchParams((params) => {
      clearShopFilterParams(params, { preserveBudget: true });
      params.delete("browseGroup");
      params.delete("browseSubcategory");
      params.delete("productType");
      if (nextCategory === "All") {
        params.delete("category");
        params.delete("categoryId");
        params.delete("categoryPath");
      } else {
        const selected = categories.find((item) => item.name === nextCategory);
        if (!selected) return;
        params.set("category", selected.name);
        params.set("categoryId", selected.id);
        if (selected.id === "fashion-men") params.set("categoryPath", "men");
        else params.delete("categoryPath");
      }
    });
  }

  function selectMenCategoryPath(path) {
    updateSearchParams((params) => {
      clearShopFilterParams(params, { preserveBudget: true });
      params.delete("browseGroup");
      params.delete("browseSubcategory");
      params.delete("productType");
      params.delete("filter_occasion");
      params.delete("filter_type");
      params.set("category", "Fashion – Men");
      params.set("categoryId", "fashion-men");
      params.set("categoryPath", path);
    });
  }

  function toggleFilter(key, value, checked) {
    updateSearchParams((params) => {
      const parameter = `filter_${key}`;
      const values = params.getAll(parameter).filter((item) => item !== value);
      params.delete(parameter);
      values.forEach((item) => params.append(parameter, item));
      if (checked) params.append(parameter, value);
    });
  }

  function updatePriceRange(minimum, maximum) {
    updateSearchParams((params) => {
      params.delete("pricePreset");
      params.delete("maxExclusive");
      if (minimum === "" || minimum == null) params.delete("minPrice");
      else params.set("minPrice", String(minimum));
      if (maximum === "" || maximum == null) params.delete("maxPrice");
      else params.set("maxPrice", String(maximum));
    });
  }

  function selectPricePreset(value) {
    updateSearchParams((params) => {
      const nextValue = params.get("pricePreset") === value ? "" : value;
      params.delete("minPrice");
      params.delete("maxPrice");
      if (nextValue) params.set("pricePreset", nextValue);
      else params.delete("pricePreset");
    });
  }

  function selectSareePricePreset(value) {
    const preset = pricePresets.find((item) => item.value === value);
    if (!preset) return;
    const selected = preset.selected;
    updatePriceRange(selected ? "" : preset.min, selected ? "" : preset.max);
  }

  function clearAllShopFilters() {
    updateSearchParams(clearShopFilterParams);
  }

  function clearMobileCatalogueFilters() {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      for (const key of [...params.keys()]) {
        if (key.startsWith("f.") || key.startsWith("filter_")
          || /^(min|max)(Price|Exclusive)$/.test(key) || key === "pricePreset") params.delete(key);
      }
      return params;
    });
  }

  const hasListingDates = categoryProducts.some((product) => product.createdAt || product.listedAt || product.created_at || product.listed_at);
  const searchProductScores = new Map(searchIntent.productQuery
    ? matchingSearch.map((product) => [
      String(product.id ?? product.name),
      getSearchProductScore(searchIntent, product),
    ])
    : []);
  const filteredProducts = fashion ? matchingSearch   : isSareeListing
    ? getSareeProducts(mobileMatchingSearch, formalFilters, activeFilterSections)
    : isTopwearListing
  ? getTopwearProducts(mobileMatchingSearch, formalFilters, activeFilterSections)
      : isMenFashionListing
    ? getMenFashionProducts(mobileMatchingSearch, formalFilters, activeFilterSections)
  : mobileMatchingSearch.filter((product) => {
      const matchesPrice = priceRange === "all"
        || (priceRange === "under1000" && product.price < 1000)
        || (priceRange === "1000to3000" && product.price >= 1000 && product.price <= 3000)
        || (priceRange === "over3000" && product.price > 3000);
      const matchesAvailability = availability === "all"
        || (availability === "in" && product.inStock !== false)
        || (availability === "out" && product.inStock === false);
      return matchesPrice && matchesAvailability;
    });
  const searchFacetResults = searchTerm && !fashion
    ? filteredProducts.filter((product) => matchesSearchFacets(product, searchParams))
    : filteredProducts;
  function clearSearchFacets() {
    updateSearchParams((params) => {
      [...params.keys()].filter((key) => key.startsWith("sf.")).forEach((key) => params.delete(key));
    });
  }
  let visible = [...searchFacetResults].sort((a, b) => {
    if (sortOrder === "price-low") return a.price - b.price;
    if (sortOrder === "price-high") return b.price - a.price;
    if (sortOrder === "recommended" && searchIntent.productQuery) {
      return searchProductScores.get(String(b.id ?? b.name)) - searchProductScores.get(String(a.id ?? a.name)) || a.price - b.price;
    }
    if (sortOrder === "discount") {
      const discount = (product) => Number(product.originalPrice) > Number(product.price)
        ? (Number(product.originalPrice) - Number(product.price)) / Number(product.originalPrice)
        : 0;
      return discount(b) - discount(a);
    }
    if (sortOrder === "popularity") {
      const popularity = (product) => product.popularity || product.salesCount || product.orderCount || product.ratingCount || 0;
      return popularity(b) - popularity(a);
    }
    if (sortOrder === "newest") {
      const listingDate = (product) => new Date(product.createdAt || product.listedAt || product.created_at || product.listed_at || 0);
      return listingDate(b) - listingDate(a);
    }
    if (sortOrder === "rating") return (b.rating || 0) - (a.rating || 0);
    return 0;
  });
  // Show a range of designs before repeating the same photo for other sellers.
  if (fashion && sortOrder === "recommended") {
    const seen = new Set();
    const distinct = [], repeats = [], pending = [];
    for (const product of visible) {
      if (!product.image) pending.push(product);
      else if (seen.has(product.image)) repeats.push(product);
      else {
        seen.add(product.image);
        distinct.push(product);
      }
    }
    visible = distinct.concat(repeats, pending);
  }
  const nextBudget = isBudgetListing && !visible.length && !searchTerm
    ? SHOP_BY_BUDGET_LIMITS.find(limit => limit > budgetLimit && categoryProducts.some(item => isProductWithinBudget(item, limit)))
    : null;
  const visibleProducts = visible.slice(0, visibleCount);
  const relatedDemoProducts = catalogueStatus === "demo" && browseGroup && !categoryProducts.length && !searchTerm
    ? allProducts.filter(product => product.image && matchesCategoryGroupProduct(browseGroup, product)).slice(0, 4)
    : [];
  const relatedSearchCategories = visible.length === 0 && searchTerm
    ? getRelatedSearchCategories(searchQuery, { products: allProducts, categories })
    : [];
  const filterChips = isMenFashionListing || isSareeListing
    ? activeFilterSections
      .filter((section) => !["brand", "price"].includes(section.key))
      .flatMap((section) => (formalFilters[section.key] || []).map((value) => ({
      key: section.key,
      value,
      label: section.options.find((option) => option.value === value)?.label || value,
      })))
    : [];
  if (isMenFashionListing && formalFilters.brand.length) {
    filterChips.push(...formalFilters.brand.map((value) => ({ key: "brand", value, label: value })));
  }
  if ((isMenFashionListing && (formalFilters.pricePreset || formalFilters.minPrice || formalFilters.maxPrice))
    || (isSareeListing && (formalFilters.minPrice || formalFilters.maxPrice))) {
    const preset = pricePresets.find((item) => item.selected || item.value === formalFilters.pricePreset);
    filterChips.push({
      key: "price",
      value: formalFilters.pricePreset || `${formalFilters.minPrice}-${formalFilters.maxPrice}`,
      label: preset?.label || `${formatCurrency(formalFilters.minPrice || 0)} – ${formalFilters.maxPrice ? formatCurrency(formalFilters.maxPrice) : "Any"}`,
    });
  }
  const shopHeading = isBudgetListing
    ? `${category === "All" ? "Products" : category} Under ${formatCurrency(budgetLimit)}`
    : requestedProductType || browseSubcategory?.name || browseGroup?.name || categoryTitle;
  const categoryBrowseBreadcrumb = browseGroup
    ? [
      { label: browseGroup.name, to: buildCategoryBrowseUrl(browseGroup.id) },
      browseSubcategory && { label: browseSubcategory.name, to: buildCategoryBrowseUrl(browseGroup.id, browseSubcategory.id) },
      requestedProductType && { label: requestedProductType },
    ].filter(Boolean)
    : category !== "All"
      ? [{ label: category }]
      : [];
  const availableProductTypeFilters = browseSubcategory
    ? subcategoryProductTypes
    : productTypesForBrowseGroup;
  const selectedProductTypeFilter = !requestedProductTypeValues.length
    ? "all"
    : requestedProductTypeValues.length === 1 && availableProductTypeFilters.includes(requestedProductTypeValues[0])
      ? requestedProductTypeValues[0]
      : "selected";

  function selectListingCategory(item) {
    setFiltersOpen(false);
    selectCategory(item?.name || "All");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function selectProductType(value) {
    if (!browseGroup) return;
    updateSearchParams((params) => {
      params.delete("productType");
      if (value !== "all") params.append("productType", value);
    });
  }

  function openFilterDrawer() {
    setDraftPriceRange(priceRange);
    setDraftAvailability(availability);
    setDraftProductType(selectedProductTypeFilter);
    setDraftHealthcareSubcategory(selectedSubcategory);
    setFilterDrawerOpen(true);
  }

  function applyFilterDrawer() {
    setPriceRange(draftPriceRange);
    setAvailability(draftAvailability);
    setSelectedSubcategory(draftHealthcareSubcategory);
    if (draftProductType !== "selected" && draftProductType !== selectedProductTypeFilter) {
      selectProductType(draftProductType);
    }
    if (category === HEALTHCARE_CATEGORY_NAME && draftHealthcareSubcategory !== selectedSubcategory) {
      const query = new URLSearchParams({ category: HEALTHCARE_CATEGORY_NAME });
      if (draftHealthcareSubcategory !== "all") query.set("subcategory", draftHealthcareSubcategory);
      navigate(`/shop?${query.toString()}`, { replace: true });
    }
    setFilterDrawerOpen(false);
  }

  function clearFilterDrawer() {
    setDraftPriceRange("all");
    setDraftAvailability("all");
    setDraftProductType("all");
    setDraftHealthcareSubcategory("all");
    setPriceRange("all");
    setAvailability("all");
    updateSearchParams((params) => params.set("sort", "recommended"));
    setSelectedSubcategory("all");
    if (browseGroup) navigate(buildCategoryBrowseUrl(browseGroup.id, browseSubcategory?.id));
    else if (category === HEALTHCARE_CATEGORY_NAME) navigate(`/shop?category=${encodeURIComponent(HEALTHCARE_CATEGORY_NAME)}`);
    else if (category !== "All") navigate(`/shop?categoryId=${encodeURIComponent(categories.find((item) => item.name === category)?.id || "")}`);
    else navigate("/shop");
    setFilterDrawerOpen(false);
  }

  return (
    <main className={`inner-page shop-page${isTopwearListing ? " formal-shirt-listing" : isMenFashionListing ? " men-fashion-listing" : isSareeListing ? " saree-listing" : ""}`}>
      {categoryBrowseBreadcrumb.length > 0 && (
        <nav className="shop-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          {categoryBrowseBreadcrumb.map((item, index) => (
            <span className="shop-breadcrumb-item" key={`${item.label}-${index}`}>
              <span aria-hidden="true">›</span>
              {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
            </span>
          ))}
        </nav>
      )}
      {!fashion && !isTopwearListing && !isMenFashionListing && <div className="page-heading shop-page-heading"><div><span className="eyebrow">The local marketplace</span><h1>{isBudgetListing || browseGroup ? shopHeading : "Shop Local"}</h1><p>{isBudgetListing ? `Browse products priced at ${formatCurrency(budgetLimit)} or less${category === "All" ? " across all categories." : ` in ${category}.`}` : browseGroup ? "Discover products from neighbourhood sellers, including local and handmade finds." : "Discover everyday essentials and unique finds from independent local sellers."}</p></div><span>{visible.length} products</span></div>}
      <div className="shop-layout">
        {fashion ? <FashionControls products={categoryProducts} sorted={visible} demo={catalogueStatus === "demo"} sort={sortOrder} model={fashion} change={setSearchParams} clear={clearFashion} /> : (
          <>
          {mobileCatalogue && <FashionControls products={categoryProducts} sorted={visible} demo={catalogueStatus === "demo"}
            sort={sortOrder} model={mobileCatalogue} change={setSearchParams} clear={clearMobileCatalogueFilters}
            mobileOnly includeCatalogueAttributes />}
          {categoryId === "fashion-men" || isSareeListing ? (
          <ProductFilters
            products={filterProducts}
            filters={formalFilters}
            onToggle={toggleFilter}
            onClearAll={clearAllShopFilters}
            onPriceChange={updatePriceRange}
            onPricePreset={isSareeListing ? selectSareePricePreset : selectPricePreset}
            pricePresets={pricePresets}
            categoryPath={categoryPath}
            onCategoryPathChange={selectMenCategoryPath}
            showFormalFilters={isMenFashionListing || isSareeListing}
            showCategoryHierarchy={!isSareeListing}
            filterSections={activeFilterSections}
          />
          ) : (
          <aside className={`filters shop-filters ${filtersOpen ? "is-open" : ""}`}>
            <button type="button" className="filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>Browse categories <span>{filtersOpen ? "−" : "+"}</span></button>
            <div className="filters-list">
              <h2>Categories</h2>
              <div className="category-list" aria-label="Product categories">
                <button type="button" className={category === "All" && !browseGroupIds.length ? "active" : ""} onClick={() => selectListingCategory(null)}><span>All</span><small>{catalogueStatus === "loading" ? "..." : allProducts.length}</small></button>
                {categories.map((item) => <button type="button" className={category === item.name && !browseGroupIds.length ? "active" : ""} key={item.id} onClick={() => {
                  if (item.id === HEALTHCARE_CATEGORY_ID) {
                    setFiltersOpen(false);
                    navigate("/health-wellness");
                    window.scrollTo({ top: 0, behavior: "auto" });
                    return;
                  }
                  selectListingCategory(item);
                }}><span title={item.name}>{item.name}</span><small>{catalogueStatus === "loading" ? "..." : counts.get(item.id) || 0}</small></button>)}
              </div>
            </div>
          </aside>
          )}
          </>
        )}
        <section className="shop-results">
          {fashion ? <FashionSummary model={fashion} change={setSearchParams} clear={clearFashion}
            heading={searchQuery ? (fashion.selected.category?.join(" · ") || "Fashion") : shopHeading}
            sort={sortOrder} setSort={value => updateSearchParams(params => params.set("sort", value), false)} /> : <>
          {isMenFashionListing && (
            <nav className="shop-breadcrumb" aria-label="Breadcrumb">
              <Link to="/shop">Shop</Link>
              {getMenCategoryBreadcrumbs(categoryPath).map((item) => {
                const path = `/shop?category=Fashion%20%E2%80%93%20Men&categoryId=fashion-men&categoryPath=${item.value}`;
                return <span key={item.value}><span aria-hidden="true">/</span><Link to={path} aria-current={item.value === categoryPath ? "page" : undefined}>{item.label}</Link></span>;
              })}
            </nav>
          )}
          <div className="shop-results-heading">
            <div><span className="eyebrow">{isTopwearListing ? "Clothing and Accessories" : browseGroup ? (browseSubcategory ? browseGroup.name : "Browse categories") : category === "All" ? "Browse everything" : "Selected category"}</span>{isTopwearListing ? <h1>{categoryTitle}</h1> : <h2>{shopHeading}</h2>}</div>
            <div className="desktop-shop-controls">
              {availableProductTypeFilters.length > 0 && <label className="sort-bar">Product type <select aria-label="Filter products by type" value={selectedProductTypeFilter} onChange={(event) => selectProductType(event.target.value)}><option value="all">All types</option>{selectedProductTypeFilter === "selected" && <option value="selected" disabled>Selected collection</option>}{availableProductTypeFilters.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>}
              {category === HEALTHCARE_CATEGORY_NAME && <label className="sort-bar healthcare-subcategory-filter">Health & Wellness type <select aria-label="Filter products by health and wellness type" value={selectedSubcategory} onChange={(event) => {
                const nextSubcategory = event.target.value;
                setSelectedSubcategory(nextSubcategory);
                const query = new URLSearchParams({ category: HEALTHCARE_CATEGORY_NAME });
                if (nextSubcategory !== "all") query.set("subcategory", nextSubcategory);
                navigate(`/shop?${query.toString()}`, { replace: true });
              }}><option value="all">All health & wellness types</option>{HEALTHCARE_SUBCATEGORIES.map(({ name }) => <option key={name} value={name}>{name}</option>)}</select></label>}
              {!isTopwearListing && !isSareeListing && <label className="sort-bar">Price range <select aria-label="Filter products by price range" value={priceRange} onChange={(event) => setPriceRange(event.target.value)}><option value="all">Any price</option><option value="under1000">Under {formatCurrency(1000)}</option><option value="1000to3000">{formatCurrency(1000)}–{formatCurrency(3000)}</option><option value="over3000">Over {formatCurrency(3000)}</option></select></label>}
              {!isTopwearListing && !isSareeListing && <label className="sort-bar">Availability <select aria-label="Filter products by availability" value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="all">Any availability</option><option value="in">In stock</option><option value="out">Out of stock</option></select></label>}
              <label className="sort-bar">Sort By
                <select aria-label="Sort products" value={sortOrder} onChange={(event) => updateSearchParams((params) => params.set("sort", event.target.value))}>
                  <option value="recommended">{isMenFashionListing ? "Relevance" : "Recommended"}</option>
                  <option value="popularity">Popularity</option>
                  <option value="price-low">Price Low to High</option>
                  <option value="price-high">Price High to Low</option>
                  <option value="newest" disabled={!hasListingDates}>Newest First</option>
                  <option value="rating">Customer Rating</option>
                  {isMenFashionListing && <option value="discount">Best Discount</option>}
                </select>
              </label>
            </div>
            <div className="mobile-shop-controls">
              {!isMenFashionListing && !isSareeListing && <button type="button" className="mobile-filter-button" onClick={openFilterDrawer}>Filters</button>}
              <label className="sort-bar mobile-sort">Sort by <select aria-label="Sort products" value={sortOrder} onChange={(event) => updateSearchParams((params) => params.set("sort", event.target.value))}><option value="recommended">{isMenFashionListing ? "Relevance" : "Recommended"}</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>{isMenFashionListing && <><option value="newest" disabled={!hasListingDates}>Newest First</option><option value="rating">Customer Rating</option><option value="discount">Best Discount</option></>}</select></label>
            </div>
          </div>
          <p className="shop-result-count">
            {visible.length} {visible.length === 1 ? "product" : "products"}
            {(searchPriceSummary || searchIntent.sortByPrice) && <span> · {searchPriceSummary || "Lowest price first"}</span>}
          </p>
          {searchTerm && !fashion && <SearchFilters
            products={matchingSearch}
            searchParams={searchParams}
            onChange={(update) => updateSearchParams(update)}
            onClear={clearSearchFacets}
          />}
          {(isMenFashionListing || isSareeListing) && filterChips.length > 0 && (
            <div className="applied-filter-bar">
              <div className="applied-filter-chips" aria-label="Applied filters">
                {filterChips.map((chip) => (
                  <button
                    type="button"
                    className="applied-filter-chip"
                    key={`${chip.key}-${chip.value}`}
                    onClick={() => chip.key === "price"
                      ? updatePriceRange("", "")
                      : toggleFilter(chip.key, chip.value, false)}
                    aria-label={`Remove ${chip.label} filter`}
                  >
                    {chip.label}<span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
              <button type="button" className="clear-all-filters" onClick={clearAllShopFilters}>CLEAR ALL</button>
            </div>
          )}
          </>}
          {catalogueStatus === "loading" ? <div className="empty-state compact" role="status"><p>Loading products…</p></div>
            : catalogueStatus === "error" && !allProducts.length ? <CatalogueError />
              : !allProducts.length && !searchTerm && !category && !browseGroup ? <EmptyCatalogue demo={catalogueStatus === "demo"} />
                : visible.length > 0 ? <>
            {browseSubcategoryId || (category === HEALTHCARE_CATEGORY_NAME && selectedSubcategory !== "all")
              ? <SubcategoryProductGrid products={visibleProducts} />
              : <div className="shop-product-grid">{visibleProducts.map((product) => <FeaturedProductCard key={product.id} product={product} businesses={businesses} onAdd={onAdd} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />)}</div>}
            {visibleCount < visible.length && <button type="button" className="featured-view-more" onClick={() => setVisibleCount((count) => count + 24)}>View more products</button>}
          </> : !categoryProducts.length && !searchTerm ? <>
            <EmptyCatalogue demo={catalogueStatus === "demo"} />
            {relatedDemoProducts.length > 0 && <section>
              <h2>More from {browseGroup.name}</h2>
              <div className="shop-product-grid">{relatedDemoProducts.map(product =>
                <FeaturedProductCard key={product.id} product={product} businesses={businesses} onAdd={onAdd}
                  isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />
              )}</div>
            </section>}
          </> : fashion ? <div className="empty-state compact"><h2>No matching fashion products</h2><p>Remove a filter or try a wider price range.</p><button type="button" className="button primary" onClick={clearFashion}>Clear filters</button></div> : <div className="empty-state compact">
            <h2>{browseGroup && !browseGroup.listingsEnabled ? "Listings are not available yet" : searchIntent.isPriceSearch || hasSearchPriceFilter ? "No products match this budget" : "No matching products found"}</h2>
            <p>{browseGroup && !browseGroup.listingsEnabled ? browseGroup.disabledReason : searchIntent.isPriceSearch || hasSearchPriceFilter ? "Try a higher budget or a broader product search." : isTopwearListing || isSareeListing ? "Try removing a filter or choose another available product option." : browseGroup ? "Try another product type or browse all products in this category." : "Try a different product, seller or category name."}</p>
            {nextBudget ? <Link className="button primary" to={getShopByBudgetUrl(nextBudget)}>Browse up to {formatCurrency(nextBudget)}</Link> : isTopwearListing || isSareeListing ? <button type="button" className="button primary" onClick={clearAllShopFilters}>Clear filters</button> : browseGroup?.listingsEnabled ? <Link className="button primary" to={buildCategoryBrowseUrl(browseGroup.id)}>View All Products</Link> : category === HEALTHCARE_CATEGORY_NAME ? <Link className="button primary" to="/health-wellness">Browse health & wellness categories</Link> : <Link className="button primary" to="/shop">Browse all products</Link>}
            {relatedSearchCategories.length > 0 && <div className="search-related-categories"><p>Related categories with matching products</p>{relatedSearchCategories.map((item) => <Link key={`${item.label}-${item.parentCategory}`} to={item.href}>{item.label}<small>{item.parentCategory}</small></Link>)}</div>}
          </div>}
        </section>
      </div>
      <UiDrawer open={filterDrawerOpen} onClose={() => setFilterDrawerOpen(false)} title="Filters" className="shop-filter-drawer">
        <div className="shop-filter-drawer-content">
          {availableProductTypeFilters.length > 0 && <label>Product type<select aria-label="Filter products by type" value={draftProductType} onChange={(event) => setDraftProductType(event.target.value)}><option value="all">All types</option>{draftProductType === "selected" && <option value="selected" disabled>Selected collection</option>}{availableProductTypeFilters.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>}
          {category === HEALTHCARE_CATEGORY_NAME && <label>Health & Wellness type<select aria-label="Filter products by health and wellness type" value={draftHealthcareSubcategory} onChange={(event) => setDraftHealthcareSubcategory(event.target.value)}><option value="all">All health & wellness types</option>{HEALTHCARE_SUBCATEGORIES.map(({ name }) => <option key={name} value={name}>{name}</option>)}</select></label>}
          <label>Price range<select aria-label="Filter products by price range" value={draftPriceRange} onChange={(event) => setDraftPriceRange(event.target.value)}><option value="all">Any price</option><option value="under1000">Under {formatCurrency(1000)}</option><option value="1000to3000">{formatCurrency(1000)}–{formatCurrency(3000)}</option><option value="over3000">Over {formatCurrency(3000)}</option></select></label>
          <label>Availability<select aria-label="Filter products by availability" value={draftAvailability} onChange={(event) => setDraftAvailability(event.target.value)}><option value="all">Any availability</option><option value="in">In stock</option><option value="out">Out of stock</option></select></label>
        </div>
        <div className="shop-filter-drawer-actions"><Button variant="secondary" onClick={clearFilterDrawer}>Clear All</Button><Button onClick={applyFilterDrawer}>Apply Filters</Button></div>
      </UiDrawer>
    </main>
  );
}

function Categories() {
  const marketplace = useContext(MarketplaceDemoContext);
  const categories = marketplace.isDemoFallback || marketplace.catalogueDemoFallback || marketplace.categoryLoadError
    ? demoCategories
    : marketplace.storefrontCategories;
  return (
    <>
      <main className="inner-page">
        <div className="page-heading"><div><span className="eyebrow">Find your next favourite</span><h1>Shop by category</h1></div><span>{categories.length} categories</span></div>
        {marketplace.categoryLoadError && <p role="alert">Categories are temporarily unavailable. Showing available categories instead.</p>}
        {marketplace.categoryLoading && !categories.length ? <div className="empty-state compact" role="status"><p>Loading categories…</p></div> : categories.length === 0 ? <div className="empty-state compact"><p>No active product categories are configured yet.</p></div> : <div className="category-grid page-categories">
          {categories.map((category) => (
            <CategoryCard category={category} key={category.id} />
          ))}
        </div>}
      </main>
    </>
  );
}

function CategoryIllustration({ categoryId, size = 42 }) {
  const illustrations = {
    mobiles: <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M10 5h4M11 18.5h2" /></>,
    electronics: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 21h8m-4-5v5M7 8h10" /></>,
    "fashion-men": <><path d="m8 4 4 2 4-2 5 4-3 4-2-2v10H8V10l-2 2-3-4 5-4Z" /></>,
    "fashion-women": <><path d="M9 3h6l2 5 3 12H4L7 8l2-5Z" /><path d="M9 3c0 3 6 3 6 0M7 8h10" /></>,
    "kids-baby": <><path d="M12 3a8 8 0 1 0 8 8h-8V3Z" /><path d="M16 3.8A8 8 0 0 1 20.2 8H16V3.8Z" /></>,
    "home-furniture": <><path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-7h6v7" /></>,
    kitchen: <><path d="M4 10h16l-2 11H6L4 10ZM3 10l2-6h14l2 6M9 4V2m6 2V2" /></>,
    "beauty-personal-care": <><path d="M9 3h6v4l2 2v12H7V9l2-2V3Z" /><path d="M9 7h6m-5 5h4" /></>,
    "grocery-essentials": <><path d="M5 8h14l-1 13H6L5 8ZM3 8l2-5h14l2 5M9 12v5m6-5v5" /></>,
    footwear: <><path d="M3 16c3 0 4-2 5-6l4 4 7 2c1 .3 2 1.2 2 2.5V21H3v-5Z" /></>,
    "sports-fitness": <><circle cx="12" cy="12" r="9" /><path d="M4 8h16M4 16h16M8 4c3 4 3 12 0 16m8-16c-3 4-3 12 0 16" /></>,
    "books-stationery": <><path d="M4 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4V4Zm16 0h-3a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h3V4Z" /></>,
    "toys-games": <><path d="M8 8h8a5 5 0 0 1 4.7 6.7l-1.1 3.1a2 2 0 0 1-3.2.8L13 16h-2l-3.4 2.6a2 2 0 0 1-3.2-.8l-1.1-3.1A5 5 0 0 1 8 8Z" /><path d="M7 11v4m-2-2h4m7-1h.01M18 14h.01" /></>,
    automotive: <><path d="m5 11 2-5h10l2 5 2 2v6h-2v-2H5v2H3v-6l2-2Z" /><path d="M7 14h.01M17 14h.01M7 11h10" /></>,
    "jewellery-accessories": <><circle cx="12" cy="14" r="7" /><path d="m8 4 4-2 4 2-4 4-4-4Zm4 3v3" /></>,
  };
  return <svg className="category-illustration" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{illustrations[categoryId] || <><path d="M3 10h18l-1.6-6H4.6L3 10Z" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>}</svg>;
}

function Businesses() {
  const { deliveryLocation } = useContext(MarketplaceDemoContext);
  const [searchTerm, setSearchTerm] = useState("");

  const categorySections = [
    ["mobiles", "Mobiles & Accessories"],
    ["electronics", "Electronics & Appliances"],
    ["fashion-men", "Men's Fashion"],
    ["fashion-women", "Women's Fashion"],
    ["kids-baby", "Kids & Baby"],
    ["home-furniture", "Home & Furniture"],
    ["kitchen", "Kitchen & Dining"],
    ["beauty-personal-care", "Beauty & Personal Care"],
    ["grocery-essentials", "Grocery & Essentials"],
    ["footwear", "Footwear"],
    ["sports-fitness", "Sports & Fitness"],
    ["books-stationery", "Books & Stationery"],
    ["toys-games", "Toys & Games"],
    ["automotive", "Automotive"],
    ["jewellery-accessories", "Jewellery & Accessories"],
    [HEALTHCARE_CATEGORY_ID, HEALTHCARE_CATEGORY_NAME],
  ];

  function productCount(business) {
    return demoStoreCounts.get(business.id) || 0;
  }

  const filtered = businesses.filter((business) => {
    const query = searchTerm.trim().toLocaleLowerCase();
    const matchesQuery = !query || [business.name, business.category, business.categoryLabel, business.description, business.district]
      .some((value) => String(value).toLocaleLowerCase().includes(query));
    return matchesQuery;
  }).sort((first, second) => {
    const selectedLocalityFirst = Number(second.district === deliveryLocation?.city) - Number(first.district === deliveryLocation?.city);
    return selectedLocalityFirst;
  });

  function clearFilters() {
    setSearchTerm("");
  }

  function BusinessCard({ business }) {
    const count = productCount(business);
    return (
      <article className="business-discovery-card">
        <Link className="business-discovery-link" to={`/business/${business.slug}`} aria-label={`Visit ${business.name}`}>
          <div className={`business-discovery-cover business-discovery-cover-${business.categoryId}`}>
            <CategoryIllustration categoryId={business.categoryId} size={66} />
          </div>
          <div className="business-discovery-body">
            <span className="business-discovery-logo">{business.logo}</span>
            <div className="business-discovery-heading">
              <h3>{business.name}</h3>
            </div>
            <span className="business-discovery-category">{business.categoryLabel}</span>
            <span className="business-card-locality"><Icon name="pin" size={14} /> {business.district} – {business.pincode}</span>
            <div className="business-discovery-meta">
              <span><Icon name="package" size={15} /> {count} products</span>
              <span>No seller ratings yet</span>
            </div>
            <span className="business-visit-button">Visit Store <Icon name="arrow" size={17} /></span>
          </div>
        </Link>
      </article>
    );
  }

  function renderSection(categoryId) {
    const category = categorySections.find((item) => item[0] === categoryId);
    const categoryBusinesses = filtered.filter((business) => business.categoryId === categoryId);
    if (categoryBusinesses.length === 0) return null;
    return (
      <section className="business-category-section" key={categoryId}>
        <div className="business-section-heading">
          <div><h2>{category?.[1]}</h2><span>{categoryBusinesses.length} {categoryBusinesses.length === 1 ? "business" : "businesses"}</span></div>
        </div>
        <div className="business-discovery-grid">{categoryBusinesses.map((business) => <BusinessCard business={business} key={business.id} />)}</div>
      </section>
    );
  }

  return (
    <main className="businesses-page">
      <section className="businesses-hero">
        <div className="businesses-hero-copy"><span className="eyebrow">Community marketplace</span><h1>Discover Local Businesses</h1><p>Discover local stores, explore quality products and support businesses in your neighbourhood.</p></div>
        <p className="business-demo-disclaimer">Demo marketplace: business details, ratings, reviews and seller verification are fictional sample data.</p>
        <div className="businesses-toolbar">
          <label className="business-search"><Icon name="search" size={20} /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search shops or categories..." /></label>
        </div>
      </section>

      {filtered.length === 0 ? (
        <section className="business-empty-state"><Icon name="store" size={38} /><h2>No businesses match your search</h2><p>Try searching for another local store or category.</p><button type="button" className="button primary" onClick={clearFilters}>Clear Search</button></section>
      ) : (
        <div className="business-category-sections">{categorySections.map(([id]) => renderSection(id))}</div>
      )}
    </main>
  );
}

function FashionProductDetails({ product }) {
  const [expanded, setExpanded] = useState(false);
  const sourceCategoryId = product.sourceCategoryId || product.categoryId;
  const fashionCategory = ["fashion-men", "fashion-women", "kids-baby"].includes(sourceCategoryId);
  const name = `${product.name || ""} ${product.productType || ""}`.toLowerCase();
  if (!fashionCategory) return null;

  const existing = product.specifications || {};
  const standardKeys = new Set(["productType", "material", "color", "origin", "brand"]);
  const keyValue = (aliases) => aliases.find((key) => existing[key] != null && String(existing[key]).trim() !== "");
  const categorySpecs = [];

  function add(label, aliases) {
    const key = keyValue(aliases);
    if (key && !standardKeys.has(key)) categorySpecs.push([label, existing[key]]);
  }

  if (/saree|sari/.test(name)) {
    add("Fabric", ["fabric", "material"]);
    add("Saree length", ["sareeLength", "length"]);
    add("Blouse-piece length", ["blousePieceLength", "blouseLength"]);
    add("Border", ["border"]);
    add("Weaving technique", ["weavingTechnique", "weave"]);
    add("Pattern", ["pattern"]);
    add("Occasion", ["occasion"]);
  } else if (/kurti|kurta/.test(name)) {
    add("Neckline", ["neckline"]);
    add("Sleeves", ["sleeves", "sleeveType"]);
    add("Fabric", ["fabric", "material"]);
    add("Length", ["length"]);
    add("Fit", ["fit"]);
    add("Hemline", ["hemline"]);
  } else if (/shirt/.test(name)) {
    add("Collar", ["collar"]);
    add("Sleeves", ["sleeves", "sleeveType"]);
    add("Fit", ["fit"]);
    add("Fabric", ["fabric", "material"]);
    add("Pattern", ["pattern"]);
    add("Closure", ["closure", "buttonType"]);
  } else if (/t-shirt|tee/.test(name)) {
    add("Neck type", ["neckType", "neckline"]);
    add("Fit", ["fit"]);
    add("Sleeves", ["sleeves", "sleeveType"]);
    add("Material", ["fabric", "material"]);
    add("Stretchability", ["stretchability", "stretch"]);
  } else if (/jean|trouser|pants/.test(name)) {
    add("Waist rise", ["waistRise", "rise"]);
    add("Fit", ["fit"]);
    add("Length", ["length"]);
    add("Pockets", ["pockets"]);
    add("Denim wash", ["denimWash", "wash"]);
    add("Closure", ["closure"]);
  } else if (/dress|gown/.test(name)) {
    add("Neckline", ["neckline"]);
    add("Length", ["length"]);
    add("Sleeve type", ["sleeves", "sleeveType"]);
    add("Fit", ["fit"]);
    add("Pattern", ["pattern"]);
  } else if (product.categoryId === "kids-baby") {
    add("Age group", ["ageGroup"]);
    add("Size", ["size"]);
    add("Fabric", ["fabric", "material"]);
    add("Fit", ["fit"]);
  }

  const knownLabels = new Set(categorySpecs.map(([label]) => label));
  Object.entries(existing).forEach(([key, value]) => {
    if (standardKeys.has(key) || key === "Demo metadata" || value == null || String(value).trim() === "") return;
    const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
    if (!knownLabels.has(label) && !categorySpecs.some(([, entry]) => String(entry) === String(value) && label.toLowerCase() === entry.label?.toLowerCase())) {
      categorySpecs.push([label, value]);
      knownLabels.add(label);
    }
  });

  const visibleSpecs = expanded ? categorySpecs : categorySpecs.slice(0, 6);
  const sizes = productSizes(product)?.values.join(", ") || "";
  const careText = typeof existing.washCare === "string" ? existing.washCare : "";
  const packageText = typeof existing.packageContents === "string" ? existing.packageContents : "";
  const additionalText = typeof existing.additionalInformation === "string" ? existing.additionalInformation : "";

  return (
    <section className="fashion-product-details" aria-labelledby={`fashion-details-${product.id}`}>
      <h2 id={`fashion-details-${product.id}`}>Product Details</h2>
      <dl>
        {categorySpecs.length > 0 ? (
          <>
            {visibleSpecs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{String(value)}</dd></div>)}
            {categorySpecs.length > 6 && <button type="button" className="fashion-details-expand" onClick={() => setExpanded((value) => !value)}>{expanded ? "See Less" : "See More"}</button>}
          </>
        ) : <p className="fashion-details-note">Category-specific specifications are not available in the current catalogue.</p>}
      </dl>
      {categorySpecs.length > 0 && <section><h3>Specifications</h3><p>The available category-specific specifications are listed above.</p></section>}
      {product.description && <section><h3>Product Description</h3><p>{product.description}</p></section>}
      <section><h3>Size &amp; Fit</h3><p>{sizes ? `Available sizes: ${sizes}.${existing.fit ? ` Fit: ${existing.fit}.` : ""}` : product.fashionSizeChart?.type === "saree" ? "Standard unstitched saree dimensions; no S/M/L/XL clothing sizes." : "Size information is not specified in the catalogue."}</p></section>
      <section><h3>Material &amp; Care</h3><p>{existing.material || existing.Fabric || existing["Outer material"] || existing["Fabric composition"] ? String(existing.material || existing.Fabric || existing["Outer material"] || existing["Fabric composition"]) : "Material information is not specified in the catalogue."}</p></section>
      {(careText || product.washCare) && <section><h3>Wash Care</h3><p>{careText || product.washCare}</p></section>}
      {(packageText || product.packageContents) && <section><h3>Package Contents</h3><p>{packageText || product.packageContents}</p></section>}
      {additionalText && <section><h3>Additional Product Information</h3><p>{additionalText}</p></section>}
    </section>
  );
}

function FashionSizeChartModal({ product, open, onClose }) {
  const [unit, setUnit] = useState("in");
  if (!open) return null;
  const sizes = productSizes(product);
  const footwearLengthsCm = { "5": 23.8, "6": 24.6, "7": 25.4, "8": 26.2, "9": 27, "10": 27.8, "11": 28.6, "12": 29.4 };
  const sourceCategoryId = product.sourceCategoryId || product.categoryId;
  const chart = product.fashionSizeChart || (sourceCategoryId === "footwear" && sizes ? {
    type: "footwear",
    headers: ["UK shoe size", `Foot length (${unit})`],
    rows: sizes.values.map((size) => [size, footwearLengthsCm[size] || Number(size) * 2.54 + 9.4]),
    note: "General size guide only. Shoe sizing varies by brand; confirm fit with the seller.",
  } : null);
  const converted = (value) => {
    if (chart?.type === "footwear") {
      const centimetres = Number(value);
      return unit === "cm" ? `${centimetres.toFixed(1)} cm` : `${(centimetres / 2.54).toFixed(1)} in`;
    }
    if (typeof value === "string" && /m$/i.test(value.trim())) {
      const metres = Number(value.match(/[\d.]+/)?.[0]);
      return unit === "cm" && metres ? `${(metres * 100).toFixed(0)} cm` : value;
    }
    const number = Number(String(value).replace(/[^\d.]/, ""));
    if (!number || unit === "in") return value;
    return `${(number * 2.54).toFixed(1)} cm`;
  };
  return (
    <Modal open={open} onClose={onClose} title="Size Chart">
      <div className="fashion-size-chart">
        <h3>{product.name}</h3>
        <p className="fashion-size-demo-note">Sample catalogue measurements — not verified seller measurements.</p>
        {chart ? (
          <>
            <div className="fashion-unit-toggle" aria-label="Measurement units"><button type="button" className={unit === "in" ? "active" : ""} onClick={() => setUnit("in")}>Inches</button><button type="button" className={unit === "cm" ? "active" : ""} onClick={() => setUnit("cm")}>Centimetres</button></div>
            {chart.type === "footwear" ? (
              <div className="fashion-size-table-wrap"><table><thead><tr>{chart.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{chart.rows.map((row) => <tr key={row.join("-")}>{row.map((value, index) => <td key={`${value}-${index}`}>{index === 0 ? value : converted(value)}</td>)}</tr>)}</tbody></table></div>
            ) : chart.type === "saree" ? (
              <div className="fashion-size-table-wrap"><table><thead><tr>{chart.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{chart.rows.map((row) => <tr key={row.join("-")}>{row.map((value, index) => <td key={`${value}-${index}`}>{index === 0 ? value : converted(value)}</td>)}</tr>)}</tbody></table></div>
            ) : (
              <div className="fashion-size-table-wrap"><table><thead><tr>{chart.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{chart.rows.map((row) => <tr key={row.join("-")}>{row.map((value, index) => <td key={`${value}-${index}`}>{/^(S|M|L|XL|XS|XXL|\d{1,2}-\d{1,2}Y|\d{1,2}Y|\d{2,3})$/.test(value) && index === 0 ? value : converted(value)}</td>)}</tr>)}</tbody></table></div>
            )}
            {chart.note && <p>{chart.note}</p>}
          </>
        ) : <p>Available sizes: {productSizes(product)?.values.join(", ")}. The seller has not provided measurements.</p>}
        <div className="fashion-how-to-measure"><strong>How to measure</strong><p>{sourceCategoryId === "footwear" ? "Measure both feet from heel to longest toe. Compare the longer measurement with the seller's shoe sizes." : "Measure over fitted clothing with a soft tape, keeping the tape level. For bust/chest and waist, wrap around the fullest or narrowest point. For inseam, measure along the inside leg."}</p></div>
      </div>
    </Modal>
  );
}

function ProductDetails({
  onAdd,
  wishlist,
  onToggleWishlist,
  catalogueProducts = allProducts,
  demoCollectionProducts = [],
}) {
  const { id } = useParams();
  const location = useLocation();
  const locationProduct = location.state?.demoCollectionProduct;
  const localProduct = String(locationProduct?.id) === id
    ? locationProduct
    : demoCollectionProducts.find((item) => String(item.id) === id)
      || allProducts.find((item) => String(item.id) === id);
  const [apiProduct, setApiProduct] = useState(null);
  const [productLoading, setProductLoading] = useState(false);
  const [productError, setProductError] = useState(false);
  const isDatabaseId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

  useEffect(() => {
    if (localProduct || !isDatabaseId) {
      setApiProduct(null);
      setProductLoading(false);
      setProductError(false);
      return undefined;
    }

    let active = true;
    setApiProduct(null);
    setProductError(false);
    setProductLoading(true);
    getProductById(id)
      .then((product) => {
        if (active) setApiProduct(product);
      })
      .catch(() => {
        if (active) setProductError(true);
      })
      .finally(() => {
        if (active) setProductLoading(false);
      });

    return () => { active = false; };
  }, [id, isDatabaseId, localProduct]);

  const product = localProduct || (String(apiProduct?.id) === id ? apiProduct : null);
  if (!product) {
    return (
      <main className="inner-page product-detail product-detail-unavailable">
        {productLoading
          ? <p role="status">Loading product details...</p>
          : <p role={productError ? "alert" : "status"}>{productError ? "We couldn't load this product right now." : "This product could not be found."}</p>}
      </main>
    );
  }

  return <ProductDetailsContent key={product.id} product={product} catalogueProducts={catalogueProducts} onAdd={onAdd} wishlist={wishlist} onToggleWishlist={onToggleWishlist} />;
}

function ProductDetailsContent({ product, catalogueProducts, onAdd, wishlist, onToggleWishlist }) {
  const cartState = useContext(CartQuantityContext);
  const { deliveryLocation, requestDeliveryPicker } = useContext(MarketplaceDemoContext);
  const [quantity, setQuantity] = useState(1);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const navigate = useNavigate();
  const colors = useMemo(() => productColors(product), [product]);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState(() => initialProductColor(product));
  const sizes = useMemo(() => productSizes({ ...product, selectedColor }), [product, selectedColor]);
  const [invalidSize, setInvalidSize] = useState(false);
  const [invalidColor, setInvalidColor] = useState(false);
  const [warning, setWarning] = useState(false);
  const sizeRef = useRef(null);
  const colorRef = useRef(null);
  const variantDetails = selectedProductVariant(product, selectedSize, selectedColor);
  const variant = {
    ...product,
    basePrice: product.basePrice ?? product.price,
    selectedOption: selectedSize,
    selectedColor,
    variantId: variantDetails.variantId,
    selectedVariantStock: variantDetails.stock,
    price: variantDetails.price ?? product.price,
  };
  const hasValidSelection = validSize(sizes, selectedSize) && validColor(colors, selectedColor);
  const limit = hasValidSelection ? itemStock(variant) : product.stock ?? 10;
  const cartKey = productVariantKey(variant);
  const cartItem = cartState?.cart.find(entry => productVariantKey(entry) === cartKey);
  const images = useMemo(
    () => productImageViews(product, colors.find((color) => color.value === selectedColor)),
    [product, colors, selectedColor],
  );
  const [currentImage, setCurrentImage] = useState(null);
  useEffect(() => setCurrentImage(images[0] || null), [images]);
  const activeImage = images.find((image) => image.src === currentImage?.src) || images[0];
  const chart = <button type="button" className="fashion-size-chart-button" onClick={() => setSizeChartOpen(true)}>Size Chart</button>;
  const deliveryDetails = deliveryLocation ? getMockDeliveryDetails(deliveryLocation.pinCode) : null;
  const galleryRef = useRef(null);
  const isOutOfStock = product.inStock === false || product.availability === "out_of_stock"
    || (product.stock != null && Number.isFinite(Number(product.stock)) && Number(product.stock) <= 0)
    || sizes?.values.every(value => sizes.stock[value] === 0)
    || (colors.length > 0 && colors.every((color) => color.unavailable))
    || (hasValidSelection && itemStock(variant) <= 0);
  const isPurchaseRestricted = product.isPurchaseRestricted === true;
  const specifications = Object.entries(product.specifications || {});
  const localRecommendations = useMemo(() => getSimilarProducts(
    product.isDemoListing ? allProducts : catalogueProducts.filter(item => !item.isDemoListing), product,
  ), [catalogueProducts, product]);
  const sameBrandProducts = useMemo(() => product.brand && !product.isDemoListing
    ? catalogueProducts.filter((item) => !item.isDemoListing
      && String(item.id) !== String(product.id)
      && normalizeBrandName(item.brand) === normalizeBrandName(product.brand))
    : [], [catalogueProducts, product]);
  const collectionTier = product.isDemoCollectionListing || !product.isDemoListing
    ? getProductCollectionTier(product)
    : "STANDARD";
  const [recommendationState, setRecommendationState] = useState({ id: "", products: [], loading: false, error: false });
  const productId = String(product.id);
  const isDatabaseId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId);
  const activeRecommendationState = recommendationState.id === productId ? recommendationState : null;

  useEffect(() => {
    if (!isDatabaseId) {
      setRecommendationState({ id: productId, products: [], loading: false, error: false });
      return undefined;
    }

    let active = true;
    setRecommendationState({ id: productId, products: [], loading: true, error: false });
    getProductRecommendations(productId)
      .then((recommendations) => {
        if (!Array.isArray(recommendations)) throw new Error("Invalid recommendation response.");
        if (active) setRecommendationState({ id: productId, products: recommendations, loading: false, error: false });
      })
      .catch(() => {
        if (active) setRecommendationState({ id: productId, products: [], loading: false, error: true });
      });

    return () => { active = false; };
  }, [isDatabaseId, productId]);
  const recommendationProducts = activeRecommendationState?.products.length
    ? activeRecommendationState.products
    : localRecommendations;
  const recommendationError = activeRecommendationState?.error && !localRecommendations.length
    ? "Similar products are temporarily unavailable."
    : "";
  const recommendationLoading = isDatabaseId && (!activeRecommendationState || activeRecommendationState.loading);
  const recommendationDelivery = deliveryLocation
    ? `Delivery by ${getEstimatedDeliveryDate(deliveryDetails.deliveryDays)}`
    : "Choose a location to see delivery estimate";

  useEffect(() => {
    recordRecentlyViewed(product.id, cartState?.user?.id || "guest");
  }, [product.id, cartState?.user?.id]);

  function validateVariants() {
    const sizeIsValid = validSize(sizes, selectedSize);
    const colorIsValid = validColor(colors, selectedColor);
    if (sizeIsValid && colorIsValid) return true;
    setInvalidSize(!sizeIsValid);
    setInvalidColor(!colorIsValid);
    setWarning(true);
    (colorIsValid ? sizeRef.current : colorRef.current)?.scrollIntoView({ block: "center", behavior: "smooth" });
    return false;
  }

  function handleProductCartChange(item, delta) {
    if (!validateVariants()) return;
    if (cartItem) {
      (cartState?.changeQuantity || onAdd)(cartItem, delta);
      return;
    }
    if (delta > 0) onAdd(item, quantity, galleryRef.current?.querySelector("img"));
  }

  async function buyNow() {
    if (!validateVariants()) return;
    if (await onAdd(variant, quantity, null, { buyNow: true })) navigate("/checkout");
  }

  return (
    <main className="inner-page product-detail">
      <div className="detail-left-column">
        <div ref={galleryRef} className="detail-gallery" style={{ viewTransitionName: `product-image-${product.id}` }}>
          <ProductGallery
            key={selectedColor}
            images={images}
            productName={product.name}
            onImageChange={setCurrentImage}
            fallbackImage={product.isDemoListing && product.categoryId
              ? getDemoProductCategoryFallbackImagePath(product.sourceCategoryId || product.categoryId)
              : null}
          />
          <WishlistButton product={product} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />
          <VirtualTryOn product={{ ...variant, image: activeImage?.src || product.image }} user={cartState?.user} />
        </div>
        <FashionProductDetails product={product} />
      </div>
      <div className="detail-info">
        <span className="eyebrow">{product.category}</span>
        <h1>{product.name}</h1>
        {product.isDemoCollectionListing && <p className="brand-demo-notice">Sample collection listing. The collection label and brand are fictional demonstration data, separate from live inventory.</p>}
        <p className="detail-seller"><Link to={`/business/${product.sellerSlug || product.seller.toLowerCase().replaceAll(" ", "-")}`}>{product.seller}</Link> {product.sellerVerified === true && !product.isDemoListing && <i aria-label="Verified seller">✓</i>}</p>
        <strong className="detail-price">{formatCurrency(product.price)}</strong>
        <span key={quantity} className="quantity-price" aria-live="polite">Total for {quantity}: {formatCurrency(product.price * quantity)}</span>
        {product.isHealthcareDemo && <p className="healthcare-product-notice" role="note">General health & wellness accessory listing. Medicines and prescription products are not sold on DailyMrt.</p>}
        <p className="detail-description">{product.description || "Thoughtfully selected from an independent local business. Availability and delivery details can be confirmed directly with the seller."}</p>
        {product.brand && <p className="detail-brand"><strong>Brand:</strong> {product.brand}</p>}
        {collectionTier !== "STANDARD" && <span className={`product-collection-badge tier-${collectionTier.toLowerCase()}`}>{collectionTier === "LUXURY" ? "Luxe collection" : "Premium collection"}</span>}
        {specifications.length > 0 && !["fashion-men", "fashion-women", "kids-baby"].includes(product.sourceCategoryId || product.categoryId) && <dl className="product-specifications">{specifications.map(([name, value]) => <div key={name}><dt>{name.replace(/([A-Z])/g, " $1")}</dt><dd>{value}</dd></div>)}</dl>}
        {sizes && <div ref={sizeRef}>
          <SizeButtons sizes={sizes} selected={selectedSize} invalid={invalidSize} chart={chart}
            choose={value => {
              setSelectedSize(value);
              setQuantity(q => Math.min(q, sizes.stock[value] ?? q));
              setInvalidSize(false);
            }} />
        </div>}
        {colors.length > 0 && <div ref={colorRef}>
          <ColorButtons colors={colors} selected={selectedColor} invalid={invalidColor} choose={value => {
            const nextSizes = productSizes({ ...product, selectedColor: value });
            if (selectedSize && !validSize(nextSizes, selectedSize)) setSelectedSize("");
            setSelectedColor(value);
            setInvalidColor(false);
            setWarning(false);
          }} />
        </div>}
        {!sizes && !colors.length && product.fashionSizeChart && <div className="product-variants-row">
          <p className="product-variants"><strong>Size:</strong> Standard dimensions</p>{chart}
        </div>}
        {!sizes && !colors.length && product.options && !/size|waist/i.test(product.options.label) &&
          <p className="product-variants"><strong>{product.options.label} options:</strong> {product.options.values.join(", ")}</p>}
        <Modal open={warning} title="Select product options" onClose={() => setWarning(false)}>
          {!validSize(sizes, selectedSize) && <p className="size-warning" role="alert">{sizeMessage}</p>}
          {!validColor(colors, selectedColor) && <p className="size-warning" role="alert">{colorMessage}</p>}
          <button className="button primary wide" onClick={() => setWarning(false)}>Choose options</button>
        </Modal>
        <section className="product-delivery-estimate">
          <strong>Delivery estimate</strong>
          <p>{deliveryLocation ? `${deliveryLocation.city} · ${deliveryLocation.pinCode} · Arrives by ${getEstimatedDeliveryDate(deliveryDetails.deliveryDays)}` : "Choose your location to see the delivery estimate."}</p>
          <p>Delivery fee: {deliveryLocation ? formatCurrency(getDeliveryFee(product.price * quantity, deliveryLocation)) : "Choose location"}</p>
          <button type="button" className="cart-text-action" onClick={requestDeliveryPicker}>{deliveryLocation ? "Change location" : "Choose your location"}</button>
        </section>
        <div className="quantity-row"><span>Quantity</span><div><button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button><b>{quantity}</b><button onClick={() => setQuantity(quantity + 1)}>+</button></div></div>
        <div className="product-purchase-actions">
        {isPurchaseRestricted
            ? <button type="button" className="cart-quantity-add detail-cart-control" disabled>Unavailable</button>
          : isOutOfStock
          ? <button type="button" className="cart-quantity-add detail-cart-control" disabled>Out of stock</button>
          : <CartQuantityControl product={variant} maxQuantity={limit} quantity={cartItem?.quantity || 0} onAdd={handleProductCartChange} className="detail-cart-control" sourceElement={galleryRef.current?.querySelector(".product-gallery-main img")} />}
        {!isPurchaseRestricted && !isOutOfStock && <button type="button" className="button size-buy-now" onClick={buyNow}>Buy Now</button>}
        </div>
        <Link className="store-link" to={`/business/${product.sellerSlug || product.seller.toLowerCase().replaceAll(" ", "-")}`}>View {product.seller} store <Icon name="arrow" /></Link>
      </div>
      <ProductRecommendations
        title="Similar Products"
        products={recommendationProducts}
        onAdd={onAdd}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
        deliveryLabel={recommendationDelivery}
        viewAllHref={`/shop?category=${encodeURIComponent(product.category || "")}`}
        loading={recommendationLoading}
        error={recommendationError}
        excludeProductId={product.id}
      />
      {sameBrandProducts.length > 0 && <ProductRecommendations
        title={`More from ${product.brand}`}
        products={sameBrandProducts}
        onAdd={onAdd}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
        deliveryLabel={recommendationDelivery}
        viewAllHref={`/brand/${encodeURIComponent(brandSlug(product.brand))}`}
        excludeProductId={product.id}
      />}
      <ProductReviews product={product} user={cartState?.user} />
      <RecentlyViewedProducts
        products={[product, ...catalogueProducts]}
        userId={cartState?.user?.id}
        excludeId={product.id}
        onAdd={onAdd}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
      />
      <FashionSizeChartModal product={product} open={sizeChartOpen} onClose={() => setSizeChartOpen(false)} />
    </main>
  );
}

function CartItemRow({ item, availability, selected, onSelectionChange, onQuantityChange, onOptionChange, onRemove, onSaveForLater, deliveryLocation, actionsDisabled = false }) {
  const stock = availability.stock;
  const sizes = productSizes(item);
  const colors = productColors(item);
  const options = sizes || (!/size|waist|colou?r/i.test(item.options?.label) ? item.options : null);
  const stockLabel = getCartAvailabilityLabel(item, availability);
  const isOutOfStock = availability.status === "out_of_stock" || availability.status === "unavailable";
  const hasInsufficientQuantity = availability.status === "available" && item.quantity > stock;
  const discount = getDiscountPercentage(item.originalPrice || item.price, item.price);
  const sellerSlug = item.sellerSlug || (item.seller || "dailymrt").toLowerCase().replaceAll(" ", "-");
  const quantityOptions = stock === null
    ? Array.from({ length: Math.max(1, item.quantity) }, (_, index) => index + 1)
    : Array.from({ length: Math.max(1, stock) }, (_, index) => index + 1);
  if (!quantityOptions.includes(item.quantity)) quantityOptions.push(item.quantity);

  return <article className={`cart-item${selected ? " is-selected" : ""}`} key={productVariantKey(item)}>
    <label className="cart-item-checkbox">
      <input type="checkbox" checked={selected} onChange={(event) => onSelectionChange(item, event.target.checked)} aria-label={`Select ${item.name}`} />
    </label>
    <Link className="cart-item-image" to={item.isDemoGiftCard ? "/gift-cards" : `/product/${item.id}`} aria-label={item.isDemoGiftCard ? "Return to demo gift cards" : `View ${item.name}`}><ProductThumbnail product={item} placeholderClassName="cart-item-image-placeholder" /></Link>
    <div className="cart-item-main">
      {item.isDemoGiftCard ? <Link className="cart-item-seller" to="/gift-cards">DailyMrt demo</Link> : <Link className="cart-item-seller" to={`/business/${sellerSlug}`}>{item.seller}</Link>}
      <h2><Link to={item.isDemoGiftCard ? "/gift-cards" : `/product/${item.id}`}>{item.name}</Link></h2>
      {cartVariantLabel(item) && <p className="cart-item-variant">{cartVariantLabel(item)}</p>}
      <span className={`stock-status ${isOutOfStock ? "is-out" : hasInsufficientQuantity || (availability.status === "available" && stock <= 2) ? "is-low" : ""}`}>{stockLabel}</span>
      <div className="cart-item-selectors">
        {options?.values?.length > 0 && <label className="cart-option-select">{options.label}
          <select aria-label={options.label + " for " + item.name} value={item.selectedOption || (sizes ? "" : options.defaultValue)} onChange={(event) => onOptionChange(item, event.target.value)}>
            {sizes && !item.selectedOption && <option disabled value="">Select size</option>}
            {options.values.map(option => <option key={option} value={option} disabled={sizes?.stock[option] === 0}>{option}</option>)}
          </select>
        </label>}
        {colors.length > 0 && <label className="cart-option-select">Colour
          <select aria-label={`Colour for ${item.name}`} value={item.selectedColor || ""}
            onChange={(event) => onOptionChange(item, item.selectedOption || "", event.target.value)}>
            {!item.selectedColor && <option disabled value="">Select colour</option>}
            {colors.map((color) => <option key={color.id} value={color.value} disabled={color.unavailable}>{color.label}</option>)}
          </select>
        </label>}
        <label className="cart-quantity-select">Qty
          <select aria-label={`Quantity for ${item.name}`} value={item.quantity} disabled={stock === 0 || availability.status === "unavailable" || actionsDisabled} onChange={(event) => onQuantityChange(item, Number(event.target.value))}>
            {quantityOptions.map((quantity) => <option key={quantity} value={quantity} disabled={stock !== null && quantity > stock}>{quantity}</option>)}
          </select>
        </label>
      </div>
      <p className="cart-delivery-note">{deliveryLocation ? `Delivery to ${deliveryLocation.city} by ${getEstimatedDeliveryDate(getMockDeliveryDetails(deliveryLocation.pinCode).deliveryDays)}` : "Choose your location to see delivery estimate"} · Returns: {item.returnPolicy || "7-day returns"}</p>
      <div className="cart-item-actions">
        <button type="button" className="cart-text-action" disabled={actionsDisabled} onClick={() => onSaveForLater(item)}>Save for later</button>
      </div>
    </div>
    <div className="cart-line-price">
      <strong>{formatCurrency(item.price * item.quantity)}</strong>
      <div><span>{formatCurrency(item.price)}</span> <del>{formatCurrency(item.originalPrice || item.price)}</del></div>
      {discount > 0 && <small>{discount}% off</small>}
    </div>
    <button type="button" className="cart-item-remove" disabled={actionsDisabled} onClick={() => onRemove(item)} aria-label={`Remove ${item.name} from cart`}>×</button>
  </article>;
}

function OrderBreakdown({ summary, priceLabel, authoritative = false }) {
  const safeSummary = {
    price: 0,
    discount: 0,
    couponDiscount: 0,
    deliveryDiscount: 0,
    deliveryFee: null,
    platformFee: 0,
    handlingFee: 0,
    convenienceFee: 0,
    total: 0,
    savings: 0,
    ...(summary && typeof summary === "object" ? summary : {}),
  };
  const feeDescriptions = {
    platformFee: "Supports the DailyMrt marketplace and its services.",
    handlingFee: "Covers careful preparation and packing of your order.",
    convenienceFee: "Helps maintain a safe and reliable checkout experience.",
  };
  const rows = authoritative
    ? [
        { label: "Selling Price", value: formatCurrency(safeSummary.subtotal ?? safeSummary.price) },
        { label: "Quantity", value: String(safeSummary.itemCount ?? 1) },
        { label: "Fees", value: "FREE" },
        { label: "Discounts", value: `−${formatCurrency(safeSummary.discount)}` },
      ]
    : [
        { label: priceLabel || "Total MRP", value: formatCurrency(safeSummary.price) },
        { label: "Product discount", value: `−${formatCurrency(safeSummary.discount)}` },
        { label: "Coupon discount", value: `−${formatCurrency(safeSummary.couponDiscount)}` },
        ...(safeSummary.deliveryDiscount > 0 ? [{ label: "Delivery coupon", value: `−${formatCurrency(safeSummary.deliveryDiscount)}` }] : []),
        { label: "Delivery fee", value: safeSummary.deliveryFee === null ? "Choose location" : safeSummary.deliveryFee ? formatCurrency(safeSummary.deliveryFee) : "FREE" },
        ...(safeSummary.platformFee > 0 ? [{ label: "Platform fee", key: "platformFee", value: formatCurrency(safeSummary.platformFee) }] : []),
        ...(safeSummary.handlingFee > 0 ? [{ label: "Handling fee", key: "handlingFee", value: formatCurrency(safeSummary.handlingFee) }] : []),
        ...(safeSummary.convenienceFee > 0 ? [{ label: "Convenience fee", key: "convenienceFee", value: formatCurrency(safeSummary.convenienceFee) }] : []),
      ];
  return <div className="order-breakdown">
    {rows.map((row) => <div className="order-summary-row" key={row.label}>
      <span>{row.label}{row.key && <button type="button" className="fee-info" title={feeDescriptions[row.key]} aria-label={`${row.label}: ${feeDescriptions[row.key]}`}>i</button>}</span>
      <strong className={row.label === "Delivery fee" && safeSummary.deliveryFee === 0 ? "free-delivery-value" : ""}>{row.value}</strong>
    </div>)}
    <div className="order-summary-total"><span>Total amount</span><strong>{formatCurrency(safeSummary.total)}</strong></div>
    <p className="order-savings">Total savings: {formatCurrency(safeSummary.savings)}</p>
  </div>;
}

function CouponEntry({ cart, couponCode, setCouponCode, user, deliveryLocation, supported = true }) {
  const [draftCode, setDraftCode] = useState(couponCode);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    setDraftCode(couponCode);
    if (!couponCode) {
      setFeedback("");
      return;
    }
    setFeedback(validateCartCoupon(cart, couponCode, deliveryLocation, user?.id).message);
  }, [cart, couponCode, deliveryLocation?.pinCode, user?.id]);

  function applyCoupon(event) {
    event.preventDefault();
    if (!supported) return;
    const code = draftCode.trim().toUpperCase();
    const validation = validateCartCoupon(cart, code, deliveryLocation, user?.id);
    if (!validation.eligible) {
      setFeedback(validation.message);
      return;
    }
    setCouponCode(code);
    setFeedback(validation.message);
  }

  return <div className="coupon-entry">
    <form onSubmit={applyCoupon}>
      <label htmlFor="cart-coupon-code">Coupon code</label>
      <div><input id="cart-coupon-code" value={draftCode} disabled={!supported} onChange={(event) => setDraftCode(event.target.value)} placeholder="Enter code" autoComplete="off" /><button className="button secondary" type="submit" disabled={!supported}>Apply</button></div>
    </form>
    {couponCode && <button type="button" className="cart-text-action coupon-remove" onClick={() => { setCouponCode(""); setFeedback("Coupon removed."); }}>Remove {couponCode}</button>}
    {!supported
      ? <p className="coupon-feedback" role="note">Coupons and rewards are not configured for account checkout.</p>
      : feedback && <p className="coupon-feedback" role="status">{feedback}</p>}
    {supported && <small>Demo coupons and claimed demo vouchers are not valid for real orders.</small>}
  </div>;
}

function DeliveryPincode({ variant = "summary" }) {
  const { deliveryLocation, requestDeliveryPicker } = useContext(MarketplaceDemoContext);
  return <div className={`delivery-location${variant === "cart" ? " cart-delivery-check" : ""}`}>
    <div><span className={variant === "cart" ? "cart-delivery-title" : "eyebrow"}>{variant === "cart" ? "Check delivery time" : "Delivering to"}</span><strong>{deliveryLocation ? `${deliveryLocation.pinCode} · ${deliveryLocation.city}` : "Choose your location"}</strong></div>
    <button type="button" className={variant === "cart" ? "cart-pincode-button" : "cart-text-action"} onClick={requestDeliveryPicker}>{deliveryLocation ? "Change" : variant === "cart" ? "Enter Pincode" : "Choose location"}</button>
  </div>;
}

function makeAuthoritativeCartSummary(cart) {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const price = cart.reduce((sum, item) => sum + Number(item.originalPrice ?? item.price) * item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const discount = cart.reduce(
    (sum, item) => sum + Math.max(0, Number(item.originalPrice ?? item.price) - Number(item.price)) * item.quantity,
    0,
  );
  return {
    itemCount,
    price,
    subtotal,
    discount,
    couponDiscount: 0,
    deliveryDiscount: 0,
    deliveryFee: 0,
    platformFee: 0,
    handlingFee: 0,
    convenienceFee: 0,
    total: subtotal,
    savings: discount,
  };
}

function CheckoutProductDetails({ cart, onQuantityChange }) {
  return <section className="checkout-product-details" aria-labelledby="checkout-product-details-heading">
    <h2 id="checkout-product-details-heading">Product Details</h2>
    <div className="checkout-product-list">
      {cart.map((item) => {
        const originalPrice = Number(item.originalPrice ?? item.price);
        const sellingPrice = Number(item.price);
        const discount = originalPrice > sellingPrice
          ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
          : 0;
        const stock = itemStock(item);
        const rating = Number(item.rating);
        const ratingCount = Number(item.ratingCount);
        return <article className="checkout-product-card" key={productVariantKey(item)}>
          <div className="checkout-product-image">
            <ProductThumbnail product={item} placeholderClassName="checkout-product-image-placeholder" />
          </div>
          <div className="checkout-product-main">
            <h3>{item.name}</h3>
            <p className="checkout-product-variant">{cartVariantLabel(item) || "Standard"}</p>
            {Number.isFinite(rating) && rating > 0 && <p className="checkout-product-rating">
              <span aria-label={`${rating.toFixed(1)} out of 5 stars`}>★</span>
              <strong>{rating.toFixed(1)}</strong>
              {ratingCount > 0 && <span>({new Intl.NumberFormat("en-IN").format(ratingCount)} reviews)</span>}
            </p>}
            <div className="checkout-product-prices">
              <strong>{formatCurrency(sellingPrice)}</strong>
              {originalPrice > sellingPrice && <del>{formatCurrency(originalPrice)}</del>}
              {discount > 0 && <span>{discount}% off</span>}
            </div>
          </div>
          <div className="checkout-product-quantity">
            <span>Quantity</span>
            <div className="checkout-item-quantity">
              <button type="button" aria-label={`Decrease quantity for ${item.name}`} disabled={item.quantity <= 1} onClick={() => onQuantityChange(item, -1)}>−</button>
              <b aria-live="polite">{item.quantity}</b>
              <button type="button" aria-label={`Increase quantity for ${item.name}`} disabled={item.quantity >= 10 || stock <= item.quantity} onClick={() => onQuantityChange(item, 1)}>+</button>
            </div>
            <small>Up to 10 pieces</small>
          </div>
        </article>;
      })}
    </div>
  </section>;
}

function OrderSummary({ cart, couponCode, setCouponCode, user, showDeliveryLocation = true, summaryOverride = null, authoritativeSummary = null, enableQuantityControls = false, onQuantityChange, continueLabel = "", onContinue, continueDisabled = false }) {
  const { deliveryLocation } = useContext(MarketplaceDemoContext);
  const couponSupported = !isBackendSession();
  const summary = summaryOverride || authoritativeSummary || calculateCartSummary(
    cart,
    couponSupported ? couponCode : "",
    deliveryLocation,
    user?.id,
  );
  return <aside className="order-summary checkout-order-summary">
    {!authoritativeSummary && <section className="checkout-offers">
      <h2>Offers & coupons</h2>
      <CouponEntry cart={cart} couponCode={couponSupported ? couponCode : ""} setCouponCode={setCouponCode} user={user} deliveryLocation={deliveryLocation} supported={couponSupported} />
    </section>}
    <section className="checkout-price-details">
      <h2>Price details</h2>
      <OrderBreakdown summary={summary} priceLabel="Total MRP" authoritative={Boolean(authoritativeSummary)} />
    </section>
    {onContinue && <div className="checkout-summary-action"><button type="button" className="button primary wide" disabled={continueDisabled} onClick={onContinue}>{continueLabel || "Continue"}</button></div>}
    {showDeliveryLocation && <DeliveryPincode />}
  </aside>;
}

function suggestedProducts(catalogue, excludedIds) {
  const excluded = new Set(excludedIds.map(String));
  const picked = [];
  const seen = new Set();
  for (const product of catalogue) {
    if (!product.image || product.inStock === false || excluded.has(String(product.id)) || seen.has(product.categoryId)) continue;
    seen.add(product.categoryId);
    picked.push(product);
    if (picked.length === 4) break;
  }
  return picked;
}

function Cart({ catalogueProducts, cart, setCart, savedItems, setSavedItems, wishlist, couponCode, setCouponCode, onAdd, onToggleWishlist, user, cartAvailability, onRefreshAvailability, cartSyncStatus, cartApiError, cartRestrictionNotice, onRetryCartSync, onRefreshCustomerCart, onUpdateCartItem, onRemoveCartItems, onRestoreCartItems, onMoveItemsToWishlist }) {
  const { deliveryLocation } = useContext(MarketplaceDemoContext);
  const navigate = useNavigate();
  const selectAllRef = useRef(null);
  const requestedAvailabilityIds = useRef(new Set());
  const onRefreshAvailabilityRef = useRef(onRefreshAvailability);
  onRefreshAvailabilityRef.current = onRefreshAvailability;
  const onRefreshCustomerCartRef = useRef(onRefreshCustomerCart);
  onRefreshCustomerCartRef.current = onRefreshCustomerCart;
  const [verifiedAvailabilityIds, setVerifiedAvailabilityIds] = useState(() => new Set());
  const [removedItem, setRemovedItem] = useState(null);
  const databaseProductIds = [...new Set(cart.filter(isDatabaseCartItem).map((item) => String(item.id)))].sort();
  const databaseProductIdsKey = databaseProductIds.join(",");
  const selectedItems = cart.filter((item) => item.selected !== false);
  function currentAvailability(item) {
    if (isDatabaseCartItem(item) && !verifiedAvailabilityIds.has(String(item.id))) {
      return { status: "checking", stock: null };
    }
    return getCartAvailability(item, cartAvailability);
  }
  const outOfStock = selectedItems.some((item) => ["out_of_stock", "unavailable"].includes(currentAvailability(item).status));
  const insufficientQuantity = selectedItems.some((item) => {
    const availability = currentAvailability(item);
    return availability.status === "available" && item.quantity > availability.stock;
  });
  const checkingAvailability = selectedItems.some((item) => currentAvailability(item).status === "checking");
  const availabilityUnavailable = selectedItems.some((item) => currentAvailability(item).status === "unknown");
  const recommendations = suggestedProducts(catalogueProducts, [...cart, ...savedItems].map(item => item.id));

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = selectedItems.length > 0 && selectedItems.length < cart.length;
  }, [selectedItems.length, cart.length]);

  useEffect(() => {
    if (cartSyncStatus === "ready") {
      void onRefreshCustomerCartRef.current();
    }
  }, [cartSyncStatus]);

  useEffect(() => {
    const productIds = databaseProductIds.filter((id) => !requestedAvailabilityIds.current.has(id));
    if (!productIds.length) return;
    productIds.forEach((id) => requestedAvailabilityIds.current.add(id));
    onRefreshAvailabilityRef.current(productIds).then(() => {
      setVerifiedAvailabilityIds((current) => new Set([...current, ...productIds]));
    });
  }, [databaseProductIdsKey]);

  function getItemKey(item) {
    return productVariantKey(item);
  }

  function changeSelection(item, selected) {
    const key = getItemKey(item);
    setCart((items) => items.map((entry) => getItemKey(entry) === key ? { ...entry, selected } : entry));
  }

  function selectAllItems(selected) {
    setCart((items) => items.map((item) => ({ ...item, selected })));
  }

  function changeQuantity(item, quantity) {
    if (item.cartItemId) {
      void onUpdateCartItem(item, quantity);
      return;
    }
    const key = getItemKey(item);
    setCart((items) => items.map((entry) => {
      if (getItemKey(entry) !== key) return entry;
      const variantStock = itemStock(entry);
      const availability = currentAvailability(entry);
      const stock = availability.status === "available"
        ? Math.min(availability.stock, variantStock)
        : variantStock;
      return { ...entry, quantity: stock > 0 ? Math.max(1, Math.min(stock, quantity)) : entry.quantity };
    }));
  }

  function changeOption(item, selectedOption, selectedColor = item.selectedColor || "") {
    setCart(items => changeVariant(items, item, selectedOption, selectedColor));
  }

  async function removeItems(itemsToRemove) {
    if (!itemsToRemove.length) return;
    const localItems = itemsToRemove.filter((item) => !item.cartItemId);
    const persistentItems = itemsToRemove.filter((item) => item.cartItemId);
    const removedItems = [...localItems];
    if (localItems.length) {
      const localKeys = new Set(localItems.map(getItemKey));
      setCart((items) => items.filter((item) => !localKeys.has(getItemKey(item))));
    }
    if (persistentItems.length) {
      removedItems.push(...await onRemoveCartItems(persistentItems));
    }
    if (!removedItems.length) return;
    const removedKeys = new Set(removedItems.map(getItemKey));
    setRemovedItem({
      entries: removedItems.map((item) => ({
        item,
        index: cart.findIndex((entry) => getItemKey(entry) === getItemKey(item)),
      })),
    });
  }

  function removeItem(item) {
    removeItems([item]);
  }

  function removeSelectedItems() {
    removeItems(selectedItems);
  }

  async function undoRemove() {
    if (!removedItem) return;
    const localEntries = removedItem.entries.filter(({ item }) => !item.cartItemId);
    const persistentEntries = removedItem.entries.filter(({ item }) => item.cartItemId);
    setCart((items) => {
      const next = [...items];
      [...localEntries].sort((left, right) => left.index - right.index).forEach(({ item, index }) => {
        next.splice(Math.min(index, next.length), 0, item);
      });
      return next;
    });
    if (persistentEntries.length) {
      await onRestoreCartItems(persistentEntries.map(({ item }) => item));
    }
    setRemovedItem(null);
  }

  async function moveSelectedToWishlist() {
    if (!selectedItems.length) return;
    await onMoveItemsToWishlist(selectedItems);
  }

  async function saveForLater(item) {
    if (item.cartItemId) {
      const removed = await onRemoveCartItems([item]);
      if (!removed.length) return;
    } else {
      setCart((items) => items.filter((entry) => entry !== item));
    }
    setSavedItems((items) => [...items.filter((entry) => getItemKey(entry) !== getItemKey(item)), item]);
  }

  async function moveToCart(item) {
    const cartItem = { ...item, selected: true };
    const hasValidVariant = validSize(productSizes(item), item.selectedOption)
      && validColor(productColors(item), item.selectedColor);
    const added = await onAdd(cartItem, item.quantity || 1, null, {
      onAdded: hasValidVariant ? undefined : () => {
        setSavedItems((items) => items.filter((entry) => entry !== item));
      },
    });
    if (added === false) return;
    if (!hasValidVariant) return;
    setSavedItems((items) => items.filter((entry) => entry !== item));
  }

  return <main className={`inner-page cart-page${cart.length === 0 ? " is-empty" : ""}`}>
    {cartSyncStatus === "loading" && <p className="checkout-stock-warning" role="status">Loading your saved cart…</p>}
    {cartApiError && <p className="checkout-stock-warning" role="alert">{cartApiError} <button type="button" className="cart-text-action" onClick={onRetryCartSync}>Retry sync</button></p>}
    {cartRestrictionNotice && <p className="checkout-stock-warning" role="status">{cartRestrictionNotice}</p>}
    {cart.length > 0 && <div className="page-heading"><div><span className="eyebrow">Your basket</span><h1>Shopping cart</h1></div><span>{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span></div>}
    {cart.length === 0 ? cartSyncStatus === "loading"
      ? <section className="empty-cart" role="status"><span className="eyebrow">Saved cart</span><h2>Loading your saved cart…</h2><p>Your cart items are being synchronized.</p></section>
      : <section className="empty-cart" aria-labelledby="cart-empty-title">
      <div className="empty-cart-illustration" aria-hidden="true"><span className="empty-cart-orbit" /><span className="empty-cart-package empty-cart-package-one" /><span className="empty-cart-package empty-cart-package-two" /><span className="empty-cart-spark"><Icon name="spark" size={18} /></span><span className="empty-cart-symbol"><Icon name="cart" size={62} /></span></div>
      <span className="eyebrow">Room for a local find</span><h2 id="cart-empty-title">Your cart is ready for something lovely.</h2>
      <p>Discover thoughtful products from independent makers and nearby businesses.</p>
      <Link className="button primary" to="/shop">Continue shopping <Icon name="arrow" /></Link>
      <Link className="empty-cart-wishlist" to="/wishlist">View wishlist <Icon name="arrow" size={15} /></Link>
    </section> : <div className="cart-layout">
      <div className="cart-main-column">
        <DeliveryPincode variant="cart" />
        <div className="cart-selection-bar">
          <label className="cart-select-all"><input ref={selectAllRef} type="checkbox" checked={cart.length > 0 && selectedItems.length === cart.length} onChange={(event) => selectAllItems(event.target.checked)} /><span>{selectedItems.length}/{cart.length} ITEMS SELECTED</span></label>
          <div className="cart-selection-actions">
            <button type="button" className="cart-text-action" disabled={!selectedItems.length || cartSyncStatus === "loading"} onClick={removeSelectedItems}>Remove</button>
            <span aria-hidden="true" />
            <button type="button" className="cart-text-action" disabled={!selectedItems.length || cartSyncStatus === "loading"} onClick={moveSelectedToWishlist}>Move to wishlist</button>
          </div>
        </div>
        <div className="cart-items">
          {cart.map((item) => <CartItemRow key={getItemKey(item)} item={item} availability={currentAvailability(item)} selected={item.selected !== false} onSelectionChange={changeSelection} onQuantityChange={changeQuantity} onOptionChange={changeOption} onRemove={removeItem} onSaveForLater={saveForLater} deliveryLocation={deliveryLocation} actionsDisabled={cartSyncStatus === "loading"} />)}
        </div>
        {!user && <div className="cart-saved-login"><span className="cart-saved-avatars" aria-hidden="true"><Icon name="heart" size={18} /></span><strong>Login to see your saved items.</strong><Link to="/login/customer">Login now</Link></div>}
      </div>
      <div className="cart-summary-column">
        <OrderSummary cart={selectedItems} couponCode={couponCode} setCouponCode={setCouponCode} user={user} showDeliveryLocation={false} authoritativeSummary={selectedItems.length > 0 && selectedItems.every((item) => item.cartItemId) ? makeAuthoritativeCartSummary(selectedItems) : null} />
        <p className="cart-legal-links">By placing your order, you agree to our <Link to="/terms-of-use">Terms of Use</Link> and <Link to="/privacy-policy">Privacy Policy</Link>.</p>
        <button type="button" className="button primary wide cart-checkout-button" disabled={!selectedItems.length || outOfStock || insufficientQuantity || checkingAvailability} onClick={() => navigate("/checkout")} title={!selectedItems.length ? "Select at least one item to continue" : undefined}>
          Place Order
        </button>
        {outOfStock && <p className="checkout-stock-warning" role="alert">Remove out-of-stock items from your selection to continue.</p>}
        {insufficientQuantity && <p className="checkout-stock-warning" role="alert">Update quantities for products with insufficient stock before continuing.</p>}
        {checkingAvailability && <p className="checkout-stock-warning" role="status">Checking current product availability…</p>}
        {availabilityUnavailable && <p className="checkout-stock-warning" role="status">Availability could not be verified. Inventory will be checked again when you place your order.</p>}
      </div>
    </div>}
    {removedItem && <p className="cart-undo" role="status">Item removed. <button type="button" onClick={undoRemove}>Undo</button></p>}
    {savedItems.length > 0 && <section className="cart-extra-section">
      <div className="section-head"><div><span className="eyebrow">Not ready yet?</span><h2>Saved for later</h2></div></div>
      <div className="saved-cart-list">{savedItems.map((item) => <article className="saved-cart-item" key={getItemKey(item)}>
        <Link to={`/product/${item.id}`}><ProductThumbnail product={item} placeholderClassName="cart-item-image-placeholder" /></Link>
        <div><Link className="cart-item-seller" to={`/business/${item.sellerSlug || item.seller.toLowerCase().replaceAll(" ", "-")}`}>{item.seller}</Link><h3><Link to={`/product/${item.id}`}>{item.name}</Link></h3>{cartVariantLabel(item) && <p>{cartVariantLabel(item)}</p>}<strong>{formatCurrency(item.price)}</strong></div>
        <div><button type="button" className="cart-text-action" onClick={() => moveToCart(item)}>Move to cart</button><button type="button" className="cart-text-action" onClick={() => setSavedItems((items) => items.filter((entry) => entry !== item))}>Remove</button></div>
      </article>)}</div>
    </section>}
    {recommendations.length > 0 && <section className="cart-extra-section">
      <div className="section-head"><div><span className="eyebrow">Picked for you</span><h2>You may also like</h2></div><Link className="text-link" to="/shop">Shop all</Link></div>
      <div className="product-grid">{recommendations.map((product, index) => (
        <Reveal key={product.id} className="product-reveal" style={{ "--reveal-delay": `${(index % 4) * 70}ms` }}>
          <FeaturedProductCard product={product} businesses={demoFeaturedSellers} onAdd={onAdd} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />
        </Reveal>
      ))}</div>
    </section>}
  </main>;
}

function WishlistProductCard({ savedProduct, onMoveToCart, onRemove }) {
  const [feedback, setFeedback] = useState("");
  const { product, entry } = savedProduct;
  const details = CART_PRODUCT_DETAILS[product.id] || {
    originalPrice: product.price,
    stock: product.stock ?? (isDatabaseProductId(product.id) ? 0 : 10),
  };
  const rating = Number(product.rating);
  const ratingCount = Number(product.ratingCount);
  const hasProductRating = !product.isDemoListing
    && Number.isFinite(rating)
    && rating >= 0
    && rating <= 5
    && Number.isFinite(ratingCount)
    && ratingCount > 0;
  const originalPrice = details.originalPrice || product.originalPrice || product.price;
  const isUnavailable = product.availability === "unavailable";
  const isOutOfStock = details.stock <= 0 || isUnavailable;
  const stockLabel = isUnavailable ? "Product unavailable" : isOutOfStock ? "Out of stock" : details.stock <= 2 ? `Only ${details.stock} left` : "In stock";
  const priceDropped = Number(entry.savedPrice) > product.price;

  async function shareProduct() {
    const url = new URL(`/product/${product.id}`, window.location.origin).toString();
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: product.name, text: `Take a look at ${product.name} on DailyMrt.`, url });
        setFeedback("Product shared.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setFeedback("Product link copied.");
      } else {
        setFeedback("Sharing is unavailable in this browser.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setFeedback("Could not share this product link. Please try again.");
    }
  }

  return (
    <article className="wishlist-product-card">
      <Link className="wishlist-product-image" to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
        <ProductThumbnail product={product} placeholderClassName="product-photo product-photo-placeholder" />
        {priceDropped && <span className="wishlist-price-drop">Price dropped</span>}
      </Link>
      <button type="button" className="featured-wishlist is-active" aria-label={`Remove ${product.name} from wishlist`} onClick={() => onRemove(savedProduct)}>
        <Icon name="heart" size={18} />
      </button>
      <div className="wishlist-product-content">
        <h2><Link to={`/product/${product.id}`}>{product.name}</Link></h2>
        <div className="wishlist-price">
          <strong>{formatCurrency(product.price)}</strong>
          {originalPrice > product.price && <><del>{formatCurrency(originalPrice)}</del><span>{getDiscountPercentage(originalPrice, product.price)}% off</span></>}
        </div>
        <div className="wishlist-product-rating">
          <Link className="cart-item-seller" to={`/business/${product.sellerSlug || product.seller.toLowerCase().replaceAll(" ", "-")}`}><Icon name="store" size={14} />{product.seller}</Link>
          {hasProductRating
            ? <span aria-label={`Product rating ${rating.toFixed(1)} out of 5 from ${ratingCount} reviews`}><Icon name="star" size={14} /> {rating.toFixed(1)} ({new Intl.NumberFormat("en-IN").format(ratingCount)})</span>
            : <span className="wishlist-no-rating">No product reviews yet</span>}
        </div>
        <span className="wishlist-seller-location"><Icon name="pin" size={14} />{product.isDemoListing ? "Demo listing" : product.district && product.pinCode ? `${product.district} – ${product.pinCode}` : "Seller location unavailable"}</span>
        <span className={`stock-status${isOutOfStock ? " is-out" : details.stock <= 2 ? " is-low" : ""}`}>{stockLabel}</span>
        <div className="wishlist-product-actions">
          {isOutOfStock
            ? <button type="button" className="button secondary wishlist-notify" disabled={isUnavailable} onClick={() => setFeedback(`We’ll notify you when ${product.name} is back in stock.`)}>{isUnavailable ? "Unavailable" : "Notify me"}</button>
            : <button type="button" className="button primary wishlist-move" onClick={() => onMoveToCart(savedProduct)}>Move to cart</button>}
          <button type="button" className="wishlist-action-button" onClick={shareProduct}><Icon name="share" size={17} />Share</button>
        </div>
        {feedback && <p className="wishlist-card-feedback" role="status">{feedback}</p>}
      </div>
    </article>
  );
}

function Wishlist({ catalogueProducts, wishlist, wishlistEntries, setWishlistEntries, onAdd, onToggleWishlist }) {
  const [sortBy, setSortBy] = useState("recent");
  const [selectedCategory, setSelectedCategory] = useState("All categories");
  const [removedItem, setRemovedItem] = useState(null);
  const savedProducts = wishlistEntries.flatMap((entry, savedIndex) => {
    const product = allProducts.find((item) => String(item.id) === String(entry.id)) || entry.productSnapshot;
    return product ? [{ product, entry, savedIndex }] : [];
  });
  const availableCategories = [...new Set([...allProducts, ...savedProducts.map(({ product }) => product)].map((product) => product.category).filter(Boolean))].sort();
  const inStockItems = savedProducts.filter(({ product }) => (
    product.availability !== "unavailable"
    && (CART_PRODUCT_DETAILS[product.id]?.stock
      ?? product.stock
      ?? (isDatabaseProductId(product.id) ? 0 : 10)) > 0
  ));
  const recommendations = suggestedProducts(catalogueProducts, wishlist);
  const visibleProducts = savedProducts
    .filter(({ product }) => selectedCategory === "All categories" || product.category === selectedCategory)
    .sort((left, right) => {
      if (sortBy === "price-asc") return left.product.price - right.product.price;
      if (sortBy === "price-desc") return right.product.price - left.product.price;
      return new Date(right.entry.savedAt).getTime() - new Date(left.entry.savedAt).getTime() || right.savedIndex - left.savedIndex;
    });

  async function moveToCart(savedProduct) {
    if (await onAdd(savedProduct.product, 1) === false) return;
    if (await onToggleWishlist(savedProduct.product.id, savedProduct.product) === false) return;
    setWishlistEntries((items) => items.filter((entry) => entry.id !== savedProduct.product.id));
    setRemovedItem(null);
  }

  async function moveAllToCart() {
    if (!inStockItems.length) return;
    for (const savedProduct of inStockItems) {
      await moveToCart(savedProduct);
    }
  }

  async function removeItem(savedProduct) {
    const index = wishlistEntries.findIndex((entry) => entry.id === savedProduct.product.id);
    if (index < 0) return;
    if (await onToggleWishlist(savedProduct.product.id, savedProduct.product) === false) return;
    setRemovedItem({ entry: wishlistEntries[index], index });
    setWishlistEntries((items) => items.filter((entry) => entry.id !== savedProduct.product.id));
  }

  async function undoRemove() {
    if (!removedItem) return;
    const product = allProducts.find((item) => String(item.id) === String(removedItem.entry.id))
      || removedItem.entry.productSnapshot;
    if (await onToggleWishlist(removedItem.entry.id, product) === false) return;
    setWishlistEntries((items) => {
      if (items.some((entry) => entry.id === removedItem.entry.id)) return items;
      const next = [...items];
      next.splice(Math.min(removedItem.index, next.length), 0, removedItem.entry);
      return next;
    });
    setRemovedItem(null);
  }

  return (
    <main className="inner-page wishlist-page">
      <div className="page-heading wishlist-heading">
        <div><span className="eyebrow">Saved for later</span><h1>Your wishlist</h1></div>
        <div className="wishlist-heading-actions">
          <span>{wishlistEntries.length} {wishlistEntries.length === 1 ? "item" : "items"}</span>
          {wishlistEntries.length > 0 && <button type="button" className="button primary wishlist-move-all" disabled={!inStockItems.length} onClick={moveAllToCart}>Move all to cart <Icon name="arrow" /></button>}
        </div>
      </div>
      {savedProducts.length > 0 && <div className="wishlist-toolbar">
        <p>Showing {visibleProducts.length} of {savedProducts.length} saved {savedProducts.length === 1 ? "item" : "items"}</p>
        <div className="wishlist-controls">
          <label>Sort by
            <select aria-label="Sort wishlist" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="recent">Recently added</option>
              <option value="price-asc">Price low to high</option>
              <option value="price-desc">Price high to low</option>
            </select>
          </label>
          <label>Category
            <select aria-label="Filter wishlist by category" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
              <option>All categories</option>
              {availableCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
        </div>
      </div>}
      {removedItem && <p className="wishlist-undo" role="status">Item removed from your wishlist. <button type="button" onClick={undoRemove}>Undo</button></p>}
      {savedProducts.length ? (
        visibleProducts.length ? <div className="wishlist-products">
          {visibleProducts.map((savedProduct) => <WishlistProductCard key={savedProduct.product.id} savedProduct={savedProduct} onMoveToCart={moveToCart} onRemove={removeItem} />)}
        </div> : <section className="wishlist-no-results"><h2>No wishlist items in this category.</h2><button type="button" className="cart-text-action" onClick={() => setSelectedCategory("All categories")}>Show all items</button></section>
      ) : (
        <section className="empty-wishlist" aria-labelledby="wishlist-empty-title">
          <div className="wishlist-illustration" aria-hidden="true">
            <span className="wishlist-orbit" />
            <span className="wishlist-spark wishlist-spark-one" aria-hidden="true"><Icon name="spark" size={14} /></span>
            <span className="wishlist-spark wishlist-spark-two" aria-hidden="true"><Icon name="spark" size={11} /></span>
            <span className="wishlist-floating-heart"><Icon name="heart" size={28} /></span>
            <span className="wishlist-heart"><Icon name="heart" size={68} /></span>
          </div>
          <span className="eyebrow">A little space for lovely things</span>
          <h2 id="wishlist-empty-title">Your wishlist is waiting.</h2>
          <p>Save the local finds you love and they'll be here when you're ready.</p>
          <Link className="button primary" to="/shop">Continue shopping <Icon name="arrow" /></Link>
        </section>
      )}
      {recommendations.length > 0 && <section className="cart-extra-section">
        <div className="section-head"><div><span className="eyebrow">Picked for you</span><h2>You may also like</h2></div><Link className="text-link" to="/shop">Shop all</Link></div>
        <div className="product-grid">{recommendations.map((product, index) => (
          <Reveal key={product.id} className="product-reveal" style={{ "--reveal-delay": `${(index % 4) * 70}ms` }}>
            <FeaturedProductCard product={product} businesses={demoFeaturedSellers} onAdd={onAdd} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />
          </Reveal>
        ))}</div>
      </section>}
    </main>
  );
}

function AccountCheckout({ cart, user, couponCode, setCouponCode, onPlaceOrder, step, onStepChange, draft, setDraft, onQuantityChange }) {
  const { deliveryLocation, requestDeliveryPicker } = useContext(MarketplaceDemoContext);
  const savedDraft = draft?.ownerId === user?.id ? draft : null;
  const [addresses, setAddresses] = useState(Array.isArray(user?.addresses) ? user.addresses : []);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState(() => savedDraft?.selectedAddressId || user?.addresses?.find((address) => address.isDefault)?.id || user?.addresses?.[0]?.id || "");
  const [recipientName, setRecipientName] = useState(() => savedDraft?.recipientName || user?.name || "");
  const [recipientPhone, setRecipientPhone] = useState(() => savedDraft?.recipientPhone || user?.phoneNumber || "");
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [addressSaving, setAddressSaving] = useState(false);
  const [options, setOptions] = useState(null);
  const [quote, setQuote] = useState(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("CASH_ON_DELIVERY");
  const [deliveryMethod, setDeliveryMethod] = useState("seller");
  const [checkoutError, setCheckoutError] = useState("");
  const isLiveAccount = isBackendSession() && user?.role === "customer";
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);
  const phoneDigits = recipientPhone.replace(/\D/g, "");
  const normalizedPhone = phoneDigits.length === 12 && phoneDigits.startsWith("91") ? phoneDigits.slice(2) : phoneDigits;
  const validRecipient = recipientName.trim().length >= 2 && /^[6-9]\d{9}$/.test(normalizedPhone);
  const outOfStock = cart.some((item) => itemStock(item) <= 0);
  const unsupportedDemoItems = cart.filter((item) =>
    !isDatabaseProductId(item.id) || item.isDemoGiftCard || item.isPurchaseRestricted,
  );
  const codOption = options?.paymentMethods?.find((method) => method.id === "CASH_ON_DELIVERY");

  useEffect(() => {
    if (!user?.id) return;
    setDraft({ ownerId: user.id, selectedAddressId, recipientName, recipientPhone });
  }, [recipientName, recipientPhone, selectedAddressId, setDraft, user?.id]);

  useEffect(() => {
    let active = true;
    if (!isLiveAccount) {
      setAddressesLoading(false);
      return () => { active = false; };
    }
    setAddressesLoading(true);
    getCustomerAddresses()
      .then((result) => {
        if (!active) return;
        const saved = Array.isArray(result) ? result : [];
        setAddresses(saved);
        setSelectedAddressId((current) =>
          saved.some((address) => address.id === current)
            ? current
            : saved.find((address) => address.isDefault)?.id || saved[0]?.id || "",
        );
      })
      .catch((error) => {
        if (active) setCheckoutError(error instanceof Error ? error.message : "Could not load your saved addresses.");
      })
      .finally(() => {
        if (active) setAddressesLoading(false);
      });
    return () => { active = false; };
  }, [isLiveAccount, user?.id]);

  useEffect(() => {
    if (!selectedAddress || !isLiveAccount) {
      setOptions(null);
      setQuote(null);
      return undefined;
    }
    let active = true;
    setOptions(null);
    setQuote(null);
    getCheckoutOptions(selectedAddress.pinCode)
      .then((result) => { if (active) setOptions(result); })
      .catch((error) => {
        if (active) setCheckoutError(error instanceof Error ? error.message : "Could not check delivery and payment availability.");
      });
    return () => { active = false; };
  }, [isLiveAccount, selectedAddress?.id, selectedAddress?.pinCode]);

  async function saveAddress(event) {
    event.preventDefault();
    if (!isLiveAccount || addressSaving) return;
    const formData = new FormData(event.currentTarget);
    const addressInput = {
      ...(editingAddress?.id ? { id: editingAddress.id } : {}),
      house: String(formData.get("house") || "").trim(),
      street: String(formData.get("street") || "").trim(),
      landmark: String(formData.get("landmark") || "").trim(),
      city: String(formData.get("city") || "").trim(),
      state: String(formData.get("state") || "").trim(),
      pinCode: String(formData.get("pinCode") || "").trim(),
      label: String(formData.get("label") || "Other"),
      isDefault: formData.get("isDefault") === "on",
    };
    setAddressSaving(true);
    setCheckoutError("");
    try {
      const saved = await saveCustomerAddress(addressInput);
      setAddresses((current) => {
        const normalized = addressInput.id
          ? current.map((address) => address.id === saved.id ? saved : address)
          : [...current, saved];
        return saved.isDefault
          ? normalized.map((address) => ({ ...address, isDefault: address.id === saved.id }))
          : normalized;
      });
      setSelectedAddressId(saved.id);
      setEditingAddress(null);
      setAddressFormOpen(false);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Could not save this address.");
    } finally {
      setAddressSaving(false);
    }
  }

  async function removeAddress(address) {
    if (!isLiveAccount) return;
    setCheckoutError("");
    try {
      await deleteCustomerAddress(address.id);
      const next = addresses.filter((entry) => entry.id !== address.id);
      setAddresses(next);
      if (selectedAddressId === address.id) {
        setSelectedAddressId(next.find((entry) => entry.isDefault)?.id || next[0]?.id || "");
      }
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Could not delete this address.");
    }
  }

  async function continueToPayment() {
    if (!isLiveAccount) {
      setCheckoutError("Sign in with an account connected to the DailyMrt backend to place an order.");
      return;
    }
    if (unsupportedDemoItems.length) {
      setCheckoutError("Remove demo or unavailable products before continuing. Only approved catalogue products can be ordered.");
      return;
    }
    if (!selectedAddress) {
      setCheckoutError("Choose or add a delivery address.");
      return;
    }
    if (!validRecipient) {
      setCheckoutError("Enter a recipient name and valid 10-digit Indian mobile number.");
      return;
    }
    if (outOfStock) {
      setCheckoutError("One or more selected variants are out of stock. Update your cart before continuing.");
      return;
    }
    setLoadingQuote(true);
    setCheckoutError("");
    try {
      const availableOptions = await getCheckoutOptions(selectedAddress.pinCode);
      setOptions(availableOptions);
      if (!availableOptions.delivery?.serviceable) {
        throw new Error(availableOptions.delivery?.message || "Delivery is not available for this PIN code.");
      }
      const nextQuote = await getCheckoutQuote({
        addressId: selectedAddress.id,
        items: cart,
      });
      setQuote(nextQuote);
      onStepChange("Payment");
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Could not verify your order. Please try again.");
    } finally {
      setLoadingQuote(false);
    }
  }

  function changeQuantity(item, quantity) {
    onQuantityChange(item, quantity);
    setQuote(null);
    if (step === "Payment") onStepChange("Address");
  }

  async function submitOrder() {
    if (placingOrder || !quote || !selectedAddress || !codOption?.available) return;
    setPlacingOrder(true);
    setCheckoutError("");
    const requestScope = JSON.stringify([
      user.id,
      selectedAddress.id,
      cart.map((item) => [item.id, item.variantId || "", item.quantity]).sort(),
    ]);
    try {
      const result = await createCheckoutOrder({
        requestId: getCheckoutRequestId(requestScope),
        addressId: selectedAddress.id,
        items: cart,
        recipientName: recipientName.trim(),
        recipientPhone: normalizedPhone,
        paymentMethod,
      });
      clearCheckoutRequestId(requestScope);
      await onPlaceOrder({
        ...result,
        id: result.id || result.orderId,
        customerId: result.customerId || user.id,
        items: Array.isArray(result.items) ? result.items : cart,
        isBackendOrder: true,
        supportsCancellation: false,
      }, cart);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Your order could not be placed. Please try again.");
    } finally {
      setPlacingOrder(false);
    }

  }

  if (!cart.length) return <main className="inner-page"><div className="empty-state"><span className="eyebrow">No items selected</span><h1>Select items for checkout</h1><p>Choose at least one item in your cart to continue.</p><Link className="button primary" to="/cart">Return to your cart</Link></div></main>;
  if (user?.role !== "customer") {
    return <main className="inner-page"><div className="empty-state"><span className="eyebrow">Customer account required</span><h1>Sign in to place your order</h1><p>You can browse DailyMrt without an account. Sign in or create a customer account when you are ready to order.</p><Link className="button primary" to="/login/customer" state={{ message: "Please sign in to place your order", returnTo: "/checkout" }}>Customer sign in</Link><Link className="text-link" to="/register/customer" state={{ message: "Please sign in to place your order", returnTo: "/checkout" }}>Create customer account</Link></div></main>;
  }

  const addressSummary = selectedAddress
    ? [selectedAddress.house, selectedAddress.street, selectedAddress.landmark, `${selectedAddress.city}, ${selectedAddress.state} ${selectedAddress.pinCode}`].filter(Boolean).join(", ")
    : "";
  const paymentOptions = options?.paymentMethods || [
    { id: "UPI", label: "UPI", available: false, reason: "Checking provider availability." },
    { id: "CARD", label: "Debit or credit card", available: false, reason: "Checking provider availability." },
    { id: "NET_BANKING", label: "Net banking", available: false, reason: "Checking provider availability." },
    { id: "CASH_ON_DELIVERY", label: "Cash on delivery", available: false, reason: "Checking provider availability." },
    { id: "GIFT_CARD", label: "Gift card", available: false, reason: "Gift card redemption is not configured." },
  ];

  return <main className="inner-page checkout">
    <div className="page-heading"><div><span className="eyebrow">Checkout · {step}</span><h1>{step === "Payment" ? "Review and place your order" : "Delivery address"}</h1></div></div>
    <nav className="checkout-step-tabs" aria-label="Checkout steps">
      <Link to="/cart">1. Bag</Link>
      <button type="button" className={step === "Address" ? "is-current" : ""} onClick={() => onStepChange("Address")}>2. Address</button>
      <button type="button" className={step === "Payment" ? "is-current" : ""} disabled={!quote} onClick={() => quote && onStepChange("Payment")}>3. Payment</button>
    </nav>
    <div className="checkout-layout">
      <section className="checkout-step-panel">
        {step === "Address" ? <>
          <CheckoutProductDetails cart={cart} onQuantityChange={changeQuantity} />
          <section className="checkout-addresses">
            <div className="checkout-section-heading"><h2>Delivery address</h2><div className="checkout-address-heading-actions"><button type="button" className="cart-text-action" disabled={!isLiveAccount} onClick={() => setAddressFormOpen(false)}>Change</button><button type="button" className="button secondary" disabled={!isLiveAccount} onClick={() => { setEditingAddress(null); setAddressFormOpen((open) => !open); }}>Add address</button></div></div>
            {!isLiveAccount && <p className="checkout-stock-warning" role="status">Real order placement requires an account connected to the checkout service. Demo accounts cannot place orders.</p>}
            {addressesLoading && <p role="status">Loading saved addresses…</p>}
            {!addressesLoading && addresses.length === 0 && <p className="checkout-address-empty">No saved addresses yet. Add one to continue.</p>}
            <div className="checkout-address-list">
              {addresses.map((address) => <article className={`checkout-address-card${selectedAddressId === address.id ? " is-selected" : ""}`} key={address.id}>
                <label><input type="radio" name="checkout-address" value={address.id} checked={selectedAddressId === address.id} onChange={() => { setSelectedAddressId(address.id); setCheckoutError(""); }} /><span><b>{address.label || "Other"}</b>{address.isDefault && <small>Default</small>}<span>{user.name} · {address.house}</span><span>{address.street}{address.landmark ? ` · Near ${address.landmark}` : ""}</span><span>{address.city}, {address.state} {address.pinCode}</span><span>{recipientPhone || user.phoneNumber || "Mobile number not provided"}</span></span></label>
                <div className="checkout-address-actions"><button type="button" disabled={!isLiveAccount} onClick={() => { setEditingAddress(address); setAddressFormOpen(true); }}>Edit</button><button type="button" disabled={!isLiveAccount} onClick={() => removeAddress(address)}>Delete</button></div>
              </article>)}
            </div>
            {selectedAddress && options?.delivery && <p className="checkout-delivery-availability" role={options.delivery.serviceable ? "status" : "alert"}>{options.delivery.serviceable
              ? `Delivery available · ${options.delivery.estimatedDays}-day estimate · ${options.delivery.fee ? formatCurrency(options.delivery.fee) : "Free delivery"}`
              : options.delivery.message}</p>}
            {addressFormOpen && <form className="checkout-address-form" key={editingAddress?.id || "new-checkout-address"} onSubmit={saveAddress}>
              <h3>{editingAddress ? "Edit address" : "Add a delivery address"}</h3>
              <label htmlFor="checkout-address-label">Address type<select id="checkout-address-label" name="label" defaultValue={editingAddress?.label || "Home"}><option>Home</option><option>Work</option><option>Other</option></select></label>
              <label htmlFor="checkout-house">House / flat number<input id="checkout-house" name="house" required maxLength={200} defaultValue={editingAddress?.house || ""} /></label>
              <label htmlFor="checkout-street">Street / area<input id="checkout-street" name="street" required maxLength={200} defaultValue={editingAddress?.street || ""} /></label>
              <label htmlFor="checkout-landmark">Landmark<input id="checkout-landmark" name="landmark" maxLength={160} defaultValue={editingAddress?.landmark || ""} /></label>
              <div className="checkout-contact-fields">
                <label htmlFor="checkout-city">City<input id="checkout-city" name="city" required maxLength={100} defaultValue={editingAddress?.city || ""} /></label>
                <label htmlFor="checkout-state">State<input id="checkout-state" name="state" required maxLength={100} defaultValue={editingAddress?.state || ""} /></label>
              </div>
              <label htmlFor="checkout-address-pin">PIN code<input id="checkout-address-pin" name="pinCode" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} defaultValue={editingAddress?.pinCode || ""} /></label>
              <label className="checkout-default-address"><input type="checkbox" name="isDefault" defaultChecked={Boolean(editingAddress?.isDefault)} />Make this my default address</label>
              <div className="checkout-address-form-actions"><button type="submit" className="button primary" disabled={!isLiveAccount || addressSaving}>{addressSaving ? "Saving…" : "Save address"}</button><button type="button" className="button secondary" onClick={() => { setAddressFormOpen(false); setEditingAddress(null); }}>Cancel</button></div>
            </form>}
            <div className="checkout-location-row">
              <div><span>PIN code</span><strong>{deliveryLocation?.pinCode || selectedAddress?.pinCode || "Choose location"}</strong></div>
              <button type="button" className="cart-text-action" onClick={requestDeliveryPicker}>Change delivery location</button>
            </div>
          </section>
          <section className="checkout-delivery-options" aria-labelledby="checkout-delivery-options-heading">
            <h2 id="checkout-delivery-options-heading">Delivery options</h2>
            <label className={`checkout-delivery-option${deliveryMethod === "seller" ? " is-selected" : ""}`}>
              <input type="radio" name="checkout-delivery-method" value="seller" checked={deliveryMethod === "seller"} onChange={() => setDeliveryMethod("seller")} />
              <span><strong>{options?.delivery?.estimatedDate
                ? `Delivery by ${new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date(options.delivery.estimatedDate))}`
                : "Seller delivery"}</strong><small>{options?.delivery?.fee ? `${formatCurrency(options.delivery.fee)} delivery` : "Free delivery"}</small></span>
              <b>{options?.delivery?.fee ? formatCurrency(options.delivery.fee) : "Free"}</b>
            </label>
            <label className={`checkout-delivery-option${deliveryMethod === "pickup" ? " is-selected" : ""}`}>
              <input type="radio" name="checkout-delivery-method" value="pickup" checked={deliveryMethod === "pickup"} onChange={() => setDeliveryMethod("pickup")} />
              <span><strong>Customer pickup</strong><small>Collect from the seller location</small></span>
              <b>Free</b>
            </label>
          </section>
          <div className="checkout-step-actions"><Link className="button secondary" to="/cart">Back to bag</Link></div>
        </> : <>
          <section className="checkout-payment">
            <h2>Payment method</h2>
            <p>Only configured payment services can be used. No online payment provider is currently configured.</p>
            {paymentOptions.map((option) => <label className={`checkout-payment-option${option.available ? "" : " is-unavailable"}`} key={option.id}>
              <input type="radio" name="checkout-payment-method" value={option.id} checked={paymentMethod === option.id} disabled={!option.available} onChange={() => setPaymentMethod(option.id)} />
              <span><b>{option.label}</b><small>{option.available ? "Available" : option.reason || "Unavailable"}</small></span>
            </label>)}
            {selectedAddress && <div className="checkout-payment-address"><h3>Delivering to</h3><p><b>{recipientName}</b> · {normalizedPhone}<br />{addressSummary}</p><button type="button" className="cart-text-action" onClick={() => onStepChange("Address")}>Change address</button></div>}
            {quote?.delivery?.estimatedDate && <p className="checkout-estimate">Estimated delivery: <strong>{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(quote.delivery.estimatedDate))}</strong></p>}
          </section>
          <div className="checkout-step-actions"><button type="button" className="button secondary" onClick={() => onStepChange("Address")}>Back to address</button><button type="button" className="button primary checkout-sticky-button" disabled={placingOrder || loadingQuote || !quote || !codOption?.available || paymentMethod !== "CASH_ON_DELIVERY"} onClick={submitOrder}>{placingOrder ? "Placing order…" : "Place order"}</button></div>
        </>}
        {checkoutError && <p className="checkout-stock-warning" role="alert">{checkoutError}</p>}
        {unsupportedDemoItems.length > 0 && step === "Address" && <p className="checkout-stock-warning" role="alert">Demo gift cards and demo catalogue products cannot be ordered. Remove them from your cart to continue.</p>}
        {step === "Payment" && !codOption?.available && !checkoutError && <p className="checkout-stock-warning" role="status">{codOption?.reason || "No payment method is currently available for this address."}</p>}
      </section>
      <OrderSummary
        cart={cart}
        couponCode={couponCode}
        setCouponCode={setCouponCode}
        user={user}
        showDeliveryLocation={false}
        summaryOverride={step === "Payment" ? quote?.summary : null}
        enableQuantityControls
        onQuantityChange={changeQuantity}
        continueLabel={step === "Address" ? "Continue" : ""}
        onContinue={step === "Address" ? continueToPayment : undefined}
        continueDisabled={loadingQuote || addressesLoading || !selectedAddress || outOfStock || unsupportedDemoItems.length > 0}
      />
    </div>
  </main>;
}

function Checkout(props) {
  const [flow, setFlow] = useState(null);
  const [selectedCartType, setSelectedCartType] = useState("");
  const checkoutCartRef = useRef(props.cart);
  checkoutCartRef.current = props.cart;
  const isApiCustomer = Boolean(props.isApiCustomer);
  const demoItems = props.cart.filter((item) => !isDatabaseProductId(item.id));
  const databaseItems = props.cart.filter((item) => isDatabaseProductId(item.id));
  const hasMixedCart = demoItems.length > 0 && databaseItems.length > 0;
  const cartType = hasMixedCart
    ? selectedCartType
    : databaseItems.length > 0 ? "database" : "demo";
  const checkoutCart = cartType === "demo" ? demoItems : databaseItems;
  const isDemoCheckout = cartType === "demo";
  const isPersistentCart = isApiCustomer
    && props.cartSyncStatus === "ready"
    && checkoutCart.length > 0
    && checkoutCart.every((item) => item.cartItemId);

  function changeCheckoutQuantity(item, delta) {
    const key = productVariantKey(item);
    const currentItem = checkoutCartRef.current.find((entry) => productVariantKey(entry) === key) || item;
    const nextQuantity = getNextCartQuantity(currentItem, delta);
    if (nextQuantity === currentItem.quantity) return;
    checkoutCartRef.current = checkoutCartRef.current.map((entry) =>
      productVariantKey(entry) === key ? { ...entry, quantity: nextQuantity } : entry
    );
    props.setCart((items) => items.map((entry) =>
      productVariantKey(entry) === key ? { ...entry, quantity: nextQuantity } : entry
    ));
    if (item.cartItemId) {
      void props.onUpdateCartItem(item, nextQuantity);
    }
  }

  useEffect(() => {
    let active = true;
    if (hasMixedCart && !selectedCartType) {
      setFlow("choose");
      return () => { active = false; };
    }
    if (isDemoCheckout || !isApiCustomer) {
      setFlow("reservation");
      return () => { active = false; };
    }
    setFlow(null);
    getCheckoutOptions()
      .then(() => { if (active) setFlow("account"); })
      .catch((error) => {
        if (active) setFlow(error?.status === 404 || error?.status === 405 ? "reservation" : "account");
      });
    return () => { active = false; };
  }, [hasMixedCart, isApiCustomer, isDemoCheckout, selectedCartType]);

  if (flow === "choose") return <main className="inner-page"><div className="empty-state"><span className="eyebrow">Separate checkout</span><h1>Choose which items to check out</h1><p>Demo items are confirmed locally only. Database items continue through the existing real checkout.</p><div className="checkout-step-actions"><button type="button" className="button primary" onClick={() => setSelectedCartType("demo")}>Check out {demoItems.length} demo item{demoItems.length === 1 ? "" : "s"}</button><button type="button" className="button secondary" onClick={() => setSelectedCartType("database")}>Check out {databaseItems.length} database item{databaseItems.length === 1 ? "" : "s"}</button><Link className="text-link" to="/cart">Return to cart</Link></div></div></main>;
  if (!flow) return <main className="inner-page checkout" role="status"><p>Checking checkout availability…</p></main>;
  const checkoutProps = { ...props, cart: checkoutCart, isDemoCheckout, isPersistentCart, onQuantityChange: changeCheckoutQuantity };
  if (flow === "reservation") return <ReservationCheckout {...checkoutProps} />;
  return <AccountCheckout {...checkoutProps} />;
}

function ReservationCheckout({
  cart,
  user,
  couponCode,
  setCouponCode,
  onPlaceOrder,
  prescriptionRequests = [],
  cartAvailability,
  onRefreshAvailability,
  cartUpdatedAt,
  isApiCustomer,
  isPersistentCart,
  cartSyncStatus,
  cartSyncError,
  onRefreshCustomerCart,
  isDemoCheckout = false,
  onQuantityChange,
}) {
  const { deliveryLocation, requestDeliveryPicker } = useContext(MarketplaceDemoContext);
  const onRefreshAvailabilityRef = useRef(onRefreshAvailability);
  onRefreshAvailabilityRef.current = onRefreshAvailability;
  const missingProductIds = [...new Set(
    cart.filter(isDatabaseCartItem)
      .map((item) => String(item.id))
      .filter((id) => !cartAvailability.has(id)),
  )].sort();
  const missingProductIdsKey = missingProductIds.join(",");
  const databaseItems = cart.filter((item) => isDatabaseProductId(item.id));
  const outOfStock = cart.some((item) => ["out_of_stock", "unavailable"].includes(getCartAvailability(item, cartAvailability).status));
  const insufficientQuantity = cart.some((item) => {
    const availability = getCartAvailability(item, cartAvailability);
    return availability.status === "available" && item.quantity > availability.stock;
  });
  const checkingAvailability = cart.some((item) => getCartAvailability(item, cartAvailability).status === "checking");
  const invalidPrescription = cart.some((item) =>
    item.categoryId === HEALTHCARE_CATEGORY_ID
    && item.prescriptionRequired === true
    && !isPrescriptionCartLineValid(item, prescriptionRequests, user),
  );
  const demoGiftCardInCart = cart.some((item) => item.isDemoGiftCard);
  const restrictedDemoItem = isDemoCheckout && cart.some((item) => item.isPurchaseRestricted);
  const mixedCartTypes = databaseItems.length > 0 && databaseItems.length < cart.length;
  const databaseCheckoutWithoutApiSession = databaseItems.length === cart.length && !isApiCustomer;
  const firstAddress = user.addresses?.[0];
  const formattedAddress = firstAddress
    ? [firstAddress.house, firstAddress.street, firstAddress.landmark, `${firstAddress.city}, ${firstAddress.state} ${firstAddress.pinCode}`].filter(Boolean).join(", ")
    : "";
  const [checkoutError, setCheckoutError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (missingProductIds.length) void onRefreshAvailabilityRef.current(missingProductIds);
  }, [missingProductIdsKey]);

  function handleLocationKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      requestDeliveryPicker();
    }
  }

  if (!cart.length) return <main className="inner-page"><div className="empty-state"><span className="eyebrow">No items selected</span><h1>Select items for checkout</h1><p>Choose at least one item in your cart to continue.</p><Link className="button primary" to="/cart">Return to your cart</Link></div></main>;
  if (user?.role !== "customer") {
    return <main className="inner-page"><div className="empty-state"><span className="eyebrow">Customer account required</span><h1>Sign in to place your order</h1><p>You can browse DailyMrt without an account. Sign in or create a customer account when you are ready to order.</p><Link className="button primary" to="/login/customer" state={{ message: "Please sign in to place your order", returnTo: "/checkout" }}>Customer sign in</Link><Link className="text-link" to="/register/customer" state={{ message: "Please sign in to place your order", returnTo: "/checkout" }}>Create customer account</Link></div></main>;
  }

  return <main className="inner-page checkout">
    <div className="page-heading"><div><span className="eyebrow">{isDemoCheckout ? "Demo checkout" : "Checkout"}</span><h1>Delivery details</h1></div></div>
    <div className="checkout-layout">
      <form id="reservation-checkout-form" onSubmit={async (event) => {
        event.preventDefault();
        setCheckoutError("");
        const formData = new FormData(event.currentTarget);
        const summary = isPersistentCart
          ? makeAuthoritativeCartSummary(cart)
          : calculateCartSummary(cart, couponCode, deliveryLocation, user.id);
        if (mixedCartTypes) {
          setCheckoutError("Choose database products or demo products separately to continue checkout.");
          return;
        }
        if (databaseCheckoutWithoutApiSession) {
          setCheckoutError("Sign in to your customer account to check out catalogue products.");
          return;
        }
        if (databaseItems.length === cart.length && isApiCustomer) {
          if (!isPersistentCart) {
            setCheckoutError(cartSyncError || "Your cart must finish syncing before checkout.");
            return;
          }
          if (!firstAddress?.id) {
            setCheckoutError("Choose a saved delivery address before reserving stock.");
            return;
          }
          setSubmitting(true);
          try {
            const checkout = await createCheckout({
              addressId: firstAddress.id,
              expectedCartUpdatedAt: cartUpdatedAt,
              items: databaseItems.map((item) => ({ productId: item.id, quantity: item.quantity })),
            });
            await onPlaceOrder({
              id: checkout.orderId,
              orderNumber: checkout.orderNumber,
              placedAt: new Date().toISOString(),
              customerId: user.id,
              items: cart.map((item) => ({ ...item })),
              summary: { ...summary, price: Number(checkout.subtotal), total: Number(checkout.total) },
              couponCode: summary.couponCode,
              pincode: deliveryLocation?.pinCode || firstAddress.pinCode || "",
              deliveryCity: deliveryLocation?.city || firstAddress.city || "",
              customerName: String(formData.get("fullName") || ""),
              mobile: String(formData.get("mobile") || ""),
              address: String(formData.get("address") || ""),
              deliveryOption: String(formData.get("deliveryOption") || "seller"),
              status: "Reserved",
              isBackendOrder: true,
              supportsCancellation: true,
              fulfilmentStatus: "reserved",
              paymentStatus: "Payment pending",
              reservationExpiresAt: checkout.reservationExpiresAt,
              statusHistory: [
                { key: "placed", label: "Order Placed", at: new Date().toISOString() },
                { key: "reserved", label: "Stock Reserved", at: new Date().toISOString() },
              ],
            });
            return;
          } catch (error) {
            const refreshIds = getCheckoutAvailabilityRefreshIds(error, databaseItems);
            if (refreshIds) {
              setCheckoutError("This product is no longer available in the requested quantity. Please update your cart.");
              await onRefreshAvailabilityRef.current(refreshIds);
            } else if (error?.status === 409 && isPersistentCart) {
              setCheckoutError(error instanceof Error ? error.message : "Your cart changed. Refresh it before checking out.");
              await onRefreshCustomerCart();
            } else {
              setCheckoutError(error instanceof Error ? error.message : "Could not reserve inventory.");
            }
            return;
          } finally {
            setSubmitting(false);
          }
        }
        const placedAt = new Date().toISOString();
        if (isDemoCheckout) {
          const reference = `DEMO-${crypto.randomUUID().toUpperCase()}`;
          try {
            await onPlaceOrder(createDemoOrder({
              id: `demo-order-${reference.slice(5).toLowerCase()}`,
              reference,
              placedAt,
              cart,
              user,
              summary,
              pincode: deliveryLocation?.pinCode || "",
              deliveryCity: deliveryLocation?.city || "",
              customerName: String(formData.get("fullName") || ""),
              mobile: String(formData.get("mobile") || ""),
              address: String(formData.get("address") || ""),
              deliveryOption: String(formData.get("deliveryOption") || "seller"),
            }));
          } catch (error) {
            setCheckoutError(error instanceof Error ? error.message : "Could not simulate this demo order.");
          }
          return;
        }
        await onPlaceOrder({
          id: crypto.randomUUID(),
          orderNumber: `GB-${Math.floor(100000 + Math.random() * 900000)}`,
          placedAt,
          customerId: user.id,
          items: cart.map((item) => ({ ...item })),
          summary,
          couponCode: summary.couponCode,
          pincode: deliveryLocation?.pinCode || "",
          deliveryCity: deliveryLocation?.city || "",
          customerName: String(formData.get("fullName") || ""),
          mobile: String(formData.get("mobile") || ""),
          address: String(formData.get("address") || ""),
          deliveryOption: String(formData.get("deliveryOption") || "seller"),
          status: "Confirmed",
          fulfilmentStatus: "confirmed",
          paymentStatus: "Demo payment not collected",
          statusHistory: [
            { key: "placed", label: "Order Placed", at: placedAt },
            { key: "confirmed", label: "Order Confirmed", at: placedAt },
          ],
        });
      }}>
        <CheckoutProductDetails cart={cart} onQuantityChange={onQuantityChange} />
        <input type="hidden" name="fullName" value={user.name} />
        <input type="hidden" name="mobile" value={user.phoneNumber || ""} />
        <input type="hidden" name="address" value={formattedAddress} />
        <input type="hidden" name="city" value={deliveryLocation?.city || firstAddress?.city || ""} />
        <input type="hidden" name="pincode" value={deliveryLocation?.pinCode || firstAddress?.pinCode || ""} />
        <section className="checkout-addresses" aria-labelledby="checkout-reservation-address-heading">
          <div className="checkout-section-heading"><h2 id="checkout-reservation-address-heading">Delivery address</h2><Link className="cart-text-action" to="/addresses">Change</Link></div>
          <article className="checkout-address-card is-selected">
            <label>
              <input type="radio" name="checkout-address" defaultChecked />
              <span>
                <b>{firstAddress?.label || "Home"}</b>
                {firstAddress?.isDefault && <small>Default</small>}
                <span>{user.name}{firstAddress?.house ? ` · ${firstAddress.house}` : ""}</span>
                <span>{firstAddress?.street || "House, street and area"}{firstAddress?.landmark ? ` · Near ${firstAddress.landmark}` : ""}</span>
                <span>{firstAddress ? `${firstAddress.city}, ${firstAddress.state} ${firstAddress.pinCode}` : `${deliveryLocation?.city || ""}, ${deliveryLocation?.pinCode || ""}`}</span>
                <span>{user.phoneNumber || "Mobile number not provided"}</span>
              </span>
            </label>
          </article>
        </section>
        {isApiCustomer && databaseItems.length > 0 && !isPersistentCart && <p className="checkout-stock-warning" role={cartSyncError ? "alert" : "status"}>{cartSyncError || (cartSyncStatus === "loading" ? "Loading your saved cart…" : "Your cart must finish syncing before checkout.")}</p>}
        {mixedCartTypes && <p className="checkout-stock-warning" role="alert">Choose database products or demo products separately to continue checkout.</p>}
        {checkoutError && <p className="checkout-stock-warning" role="alert">{checkoutError} <Link to="/cart">Return to cart to update quantities.</Link></p>}
        {outOfStock && <p className="checkout-stock-warning" role="alert">Remove out-of-stock items before placing your order.</p>}
        {insufficientQuantity && <p className="checkout-stock-warning" role="alert">Available stock is lower than the quantity requested. Return to your cart to update it.</p>}
        {checkingAvailability && <p className="checkout-stock-warning" role="status">Checking current product availability…</p>}
        {cart.some((item) => getCartAvailability(item, cartAvailability).status === "unknown") && <p className="checkout-stock-warning" role="status">Availability could not be verified. The backend will verify inventory before reserving stock.</p>}
        {invalidPrescription && <p className="checkout-stock-warning" role="alert">A simulated approval for this exact product and quantity is required. This demo does not provide genuine pharmacist review or medicine fulfillment.</p>}
        {demoGiftCardInCart && <p className="checkout-stock-warning" role="alert">Gift card previews are for cart demonstration only. Gift card purchase and checkout are not enabled.</p>}
        {!deliveryLocation && <p className="checkout-stock-warning" role="alert">Choose a delivery location before placing your order.</p>}
        <p className="payment-note">{isDemoCheckout ? "Demo only: no real order, payment, or inventory reservation will be created." : "Payment gateway not configured. This order flow uses a confirmation placeholder."}</p>
      </form>
      <OrderSummary
        cart={cart}
        couponCode={couponCode}
        setCouponCode={setCouponCode}
        user={user}
        authoritativeSummary={isPersistentCart ? makeAuthoritativeCartSummary(cart) : null}
        enableQuantityControls
        onQuantityChange={onQuantityChange}
        continueLabel="Continue"
        onContinue={() => document.querySelector("#reservation-checkout-form")?.requestSubmit()}
        continueDisabled={submitting || outOfStock || insufficientQuantity || checkingAvailability || invalidPrescription || demoGiftCardInCart || restrictedDemoItem || mixedCartTypes || databaseCheckoutWithoutApiSession || !deliveryLocation || (isApiCustomer && databaseItems.length > 0 && !isPersistentCart)}
      />
    </div>
  </main>;
}

function OrderConfirmation({ orders, onCancelOrder }) {
  const { orderId } = useParams();
  const order = orders.find((item) => item.id === orderId);
  const [backendOrder, setBackendOrder] = useState(null);
  const [cancelled, setCancelled] = useState(false);
  const [cancelError, setCancelError] = useState("");
  useEffect(() => {
    if (!order?.supportsCancellation || order.status !== "Reserved") return undefined;
    let active = true;
    getCheckout(order.id)
      .then((pending) => {
        if (active) setBackendOrder(pending);
      })
      .catch((error) => {
        if (active) setCancelError(error instanceof Error ? error.message : "Could not load pending checkout.");
      });
    return () => { active = false; };
  }, [order?.id, order?.status]);
  async function cancelPendingCheckout() {
    setCancelError("");
    try {
      await cancelCheckout(order.id);
      setCancelled(true);
      onCancelOrder?.(order.id);
    } catch (error) {
      setCancelError(error instanceof Error ? error.message : "Could not cancel checkout.");
    }
  }
  if (!order) return <main className="inner-page"><div className="empty-state"><span className="eyebrow">Order unavailable</span><h1>We couldn’t find that order.</h1><Link className="button primary" to="/orders">View order history</Link></div></main>;
  const pending = order.supportsCancellation && (backendOrder?.status === "placed" || backendOrder?.reservationStatus === "reserved");
  return <main className="inner-page order-confirmation">
    <div className="empty-state success"><span>✓</span><span className="eyebrow">{order.isDemoOrder ? "Demo order simulated" : pending ? "Stock reserved" : "Order placed"}</span><h1>{order.isDemoOrder ? `Your demo order is ready, ${order.customerName}.` : `Thank you, ${order.customerName}.`}</h1><p>{order.isDemoOrder ? <>Demo reference <b>{order.orderNumber}</b>. No real order was created and no payment was collected.</> : <>Your order <b>{order.orderNumber}</b> {pending ? "has reserved stock. Payment is pending." : "has been placed."}</>}</p><p>{order.isDemoOrder ? "Demo order ID" : "Order ID"}: <b>{order.id}</b></p><p>Payment status: <b>{order.paymentStatus || "Pending"}</b></p>{order.deliveryDate && <p>Estimated delivery: <b>{new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(order.deliveryDate))}</b></p>}</div>
    {order.supportsCancellation && pending && !cancelled && <div className="order-confirmation-actions"><button type="button" className="button secondary" onClick={cancelPendingCheckout}>Cancel pending checkout</button></div>}
    {order.supportsCancellation && cancelled && <p className="seller-form-success" role="status">Pending checkout cancelled. Reserved stock was released.</p>}
    {order.supportsCancellation && cancelError && <p className="checkout-stock-warning" role="alert">{cancelError}</p>}
    <section className="order-confirmation-details">
      <div><h2>Items in this order</h2>{order.items.map((item) => <article className="order-confirmation-item" key={productVariantKey(item)}><ProductThumbnail product={item} placeholderClassName="cart-item-image-placeholder" /><div><b>{item.name}</b><span>{cartVariantLabel(item)}{cartVariantLabel(item) ? " · " : ""}Qty {item.quantity}</span><strong>{formatCurrency(item.price * item.quantity)}</strong></div></article>)}</div>
      <div className="order-summary"><h2>Order summary</h2><OrderBreakdown summary={order.summary} /><p className="order-delivery-address"><b>Delivering to</b><br />{order.customerName}{order.mobile ? ` · ${order.mobile}` : ""}<br />{order.address}<br />{[order.deliveryCity, order.pincode].filter(Boolean).join(" · ")}</p></div>
    </section>
    <div className="order-confirmation-actions">{!order.isDemoOrder && <Link className="button primary" to={`/track-order/${order.id}`}>Track Order</Link>}<Link className="button secondary" to="/shop">Continue shopping</Link></div>
  </main>;
}

const CUSTOMER_NAV = [
  ["My profile", "/account#profile"],
  ["Saved addresses", "/addresses"],
  ["My orders", "/orders"],
  ["My Vouchers & Coupons", "/vouchers"],
  ["My reviews", "/account#reviews"],
];

function OrderHistory({ user, orders, onAdd, onSignOut }) {
  if (user?.role !== "customer") return <MyOrders orders={orders} user={user} onAdd={onAdd} />;
  return <Workspace title="My Orders" subtitle="Your DailyMrt purchases" role="customer" nav={CUSTOMER_NAV} user={user} onSignOut={onSignOut}>
    <MyOrders orders={orders} user={user} onAdd={onAdd} />
  </Workspace>;
}

function Coupons({ user, onSignOut }) {
  const [copiedCode, setCopiedCode] = useState("");
  if (user?.role !== "customer") {
    return (
      <main className="inner-page">
        <div className="empty-state">
          <span className="eyebrow">Member offers</span>
          <h1>Sign in to view your coupons</h1>
          <p>Sign in with your customer account to view available coupons and offers.</p>
          <Link className="button primary" to="/login/customer" state={{ message: "Please sign in to view your coupons", returnTo: "/coupons" }}>Customer sign in</Link>
          <Link className="text-link" to="/register/customer" state={{ message: "Please sign in to view your coupons", returnTo: "/coupons" }}>Create customer account</Link>
        </div>
      </main>
    );
  }

  async function copyCode(code) {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard may be unavailable; still highlight the selected code.
    }
    setCopiedCode(code);
  }

  return (
    <Workspace title="Coupons & offers" subtitle="Discounts available in your cart" role="customer" nav={CUSTOMER_NAV} user={user} onSignOut={onSignOut}>
      <div className="coupons-grid">
        {Object.entries(CART_COUPONS).map(([code, coupon]) => (
          <article className="panel coupon-card" key={code}>
            <span className="eyebrow">{coupon.kind === "percent" ? `${coupon.value}% off` : `${formatCurrency(coupon.value)} off`}</span>
            <h2>{code}</h2>
            <p>
              {coupon.kind === "percent"
                ? `Save ${coupon.value}% (up to ${formatCurrency(coupon.maximumDiscount)}) on orders of ${formatCurrency(coupon.minimumSubtotal)} or more.`
                : `Save ${formatCurrency(coupon.value)} on orders of ${formatCurrency(coupon.minimumSubtotal)} or more.`}
            </p>
            <div className="coupon-card-actions">
              <button type="button" className="button secondary" onClick={() => copyCode(code)}>
                {copiedCode === code ? "Copied ✓" : "Copy code"}
              </button>
              <Link className="button primary" to="/cart">Use in cart</Link>
            </div>
          </article>
        ))}
      </div>
    </Workspace>
  );
}

function SavedAddresses({ user, onSignOut, onUserUpdated }) {
  if (user?.role !== "customer") {
    return (
      <main className="inner-page">
        <div className="empty-state">
          <span className="eyebrow">Delivery addresses</span>
          <h1>Sign in to view your saved addresses</h1>
          <p>Manage your saved delivery addresses after signing in to your customer account.</p>
          <Link className="button primary" to="/login/customer" state={{ message: "Please sign in to view your saved addresses", returnTo: "/addresses" }}>Customer sign in</Link>
          <Link className="text-link" to="/register/customer" state={{ message: "Please sign in to view your saved addresses", returnTo: "/addresses" }}>Create customer account</Link>
        </div>
      </main>
    );
  }

  return (
    <Workspace title="Saved addresses" subtitle="Manage your delivery locations" role="customer" nav={CUSTOMER_NAV} user={user} onSignOut={onSignOut}>
      <AddressBookSection user={user} onUserUpdated={onUserUpdated} />
    </Workspace>
  );
}

function BusinessProfile({ onAdd, wishlist, onToggleWishlist, catalogueProducts, user }) {
  const { slug } = useParams();
  const [activeTab, setActiveTab] = useState("all-products");
  const [productSearch, setProductSearch] = useState("");
  const [subcategory, setSubcategory] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [priceSort, setPriceSort] = useState("recommended");
  const followState = useFollowedStores(user?.role === "customer" ? user.id : null);

  const business = businesses.find((item) => item.slug === slug) || businesses.find((item) => item.legacySlug === slug);
  if (business && business.slug !== slug) {
    return <Navigate to={`/business/${business.slug}`} replace />;
  }
  if (!business) {
    return (
      <main className="store-not-found inner-page">
        <Icon name="store" size={44} />
        <h1>Store Not Found</h1>
        <p>This business profile does not exist or may have moved.</p>
        <Link className="button primary" to="/businesses">Browse Local Businesses</Link>
      </main>
    );
  }

  const liveProducts = catalogueProducts.filter(product => !product.isDemoListing && product.sellerSlug === business.slug);
  const storeProducts = liveProducts.length ? liveProducts : allProducts.filter(product => product.businessId === business.id);
  const filteredStoreProducts = storeProducts.filter((product) => {
    const query = productSearch.trim().toLocaleLowerCase();
    const matchesSearch = !query || `${product.name} ${product.description || ""}`.toLocaleLowerCase().includes(query);
    const matchesSubcategory = subcategory === "all" || product.subcategory === subcategory;
    const matchesAvailability = availability === "all" || (availability === "in" ? product.inStock !== false : product.inStock === false);
    const matchesPrice = priceRange === "all"
      || (priceRange === "under1000" && product.price < 1000)
      || (priceRange === "1000to3000" && product.price >= 1000 && product.price <= 3000)
      || (priceRange === "over3000" && product.price > 3000);
    return matchesSearch && matchesSubcategory && matchesAvailability && matchesPrice;
  }).sort((first, second) => {
    if (priceSort === "low") return first.price - second.price;
    if (priceSort === "high") return second.price - first.price;
    if (priceSort === "name") return first.name.localeCompare(second.name);
    return 0;
  });

  const sellerRating = Number(business.sellerRating);
  const sellerRatingCount = Number(business.sellerRatingCount);
  const hasSellerRating = !business.isDemo
    && Number.isFinite(sellerRating)
    && sellerRating >= 0
    && sellerRating <= 5
    && Number.isFinite(sellerRatingCount)
    && sellerRatingCount > 0;

  function demoAction(message) {
    window.alert(`${message}\n\nThis is a fictional DailyMrt demo store. No real person or business will be contacted.`);
  }

  async function shareStore() {
    const shareData = { title: business.name, text: `Explore ${business.name} on DailyMrt`, url: window.location.href };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch (error) { /* User cancelled sharing. */ }
    } else {
      await navigator.clipboard?.writeText(window.location.href);
      window.alert("Store link copied.");
    }
  }

  const tabs = [
    ["all-products", "All Products"],
    ["categories", "Categories"],
    ["offers", "Offers"],
    ["reviews", "Customer Reviews"],
    ["about", "About Store"],
    ["contact", "Contact & Location"],
  ];

  const storeSubcategories = [...new Set(storeProducts.map((product) => product.subcategory).filter(Boolean))];

  return (
    <main className="business-profile-page">
      <nav className="store-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span>/</span><Link to="/businesses">Local Businesses</Link><span>/</span><Link to={`/businesses?category=${encodeURIComponent(business.categoryId)}`}>{business.categoryLabel}</Link><span>/</span><b>{business.name}</b>
      </nav>

      <section className="store-profile-hero">
        <img className="store-profile-cover" src={business.coverImage} alt={`${business.name} storefront`} loading="eager" onError={(event) => { event.currentTarget.src = "/images/business-categories/market-fallback.jpg"; }} />
        <div className="store-profile-shade" />
        <div className="store-profile-header">
          <span className="store-profile-logo">{business.logo}</span>
          <div>
            <div className="store-profile-name-row"><h1>{business.name}</h1>{business.isVerified === true && !business.isDemo && <span className="verified-seller-badge"><Icon name="check" size={12} /> Verified Seller</span>}</div>
            <p className="store-profile-category">{business.categoryLabel}</p>
            <div className="store-profile-summary">
              <span>{hasSellerRating ? <><Icon name="star" size={16} /> <b>{sellerRating.toFixed(1)}</b> ({new Intl.NumberFormat("en-IN").format(sellerRatingCount)} seller ratings)</> : "No seller ratings yet"}</span>
              <span><Icon name="pin" size={16} /> {business.district}, {business.state} – {business.pincode}</span>
              <span><Icon name="clock" size={16} /> {business.isDemo ? "Store hours not verified" : business.openingHours ? `${business.openingHours.opens}–${business.openingHours.closes}` : "Hours not provided"}</span>
            </div>
          </div>
          {user?.role === "customer"
            ? <button type="button" className={`store-follow-button ${followState.followed.includes(business.id) ? "is-following" : ""}`} onClick={() => followState.toggle(business.id)}><Icon name="heart" size={16} />{followState.followed.includes(business.id) ? "Following" : "Follow Store"}</button>
            : <Link className="store-follow-button" to="/login/customer" state={{ returnTo: `/business/${business.slug}` }}><Icon name="heart" size={16} />Sign in to follow</Link>}
          <button type="button" className="store-share-button" onClick={shareStore}><Icon name="share" size={17} /> Share Store</button>
        </div>
      </section>

      {business.isDemo && <div className="demo-store-notice"><b>Demo store profile</b><span>Business details, reviews and verification indicators are fictional sample data.</span></div>}
      {followState.error && <p className="auth-feedback store-follow-error" role="alert">{followState.error}</p>}

      <nav className="store-profile-tabs" aria-label="Business profile sections">
        {tabs.map(([id, label]) => <button type="button" key={id} className={activeTab === id ? "active" : ""} onClick={() => setActiveTab(id)}>{label}</button>)}
      </nav>

      <div className="store-profile-content">
        {activeTab === "all-products" && (
          <section className="store-products-section">
            <div className="store-products-toolbar">
              <label><Icon name="search" size={18} /><input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Search within this store..." /></label>
              <select aria-label="Product subcategory" value={subcategory} onChange={(event) => setSubcategory(event.target.value)}><option value="all">All subcategories</option>{[...new Set(storeProducts.map((product) => product.subcategory).filter(Boolean))].map((value) => <option key={value}>{value}</option>)}</select>
              <select aria-label="Price range" value={priceRange} onChange={(event) => setPriceRange(event.target.value)}><option value="all">All prices</option><option value="under1000">Under {formatCurrency(1000)}</option><option value="1000to3000">{formatCurrency(1000)}–{formatCurrency(3000)}</option><option value="over3000">Over {formatCurrency(3000)}</option></select>
              <select aria-label="Availability" value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="all">Any availability</option><option value="in">In stock</option><option value="out">Out of stock</option></select>
              <select aria-label="Sort products by price" value={priceSort} onChange={(event) => setPriceSort(event.target.value)}><option value="recommended">Recommended</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Alphabetical</option></select>
            </div>
            <div className="store-integration-notice" role="note"><strong>Local seller comparison is not available.</strong> Verified seller offers, comparable variants, live stock and delivery costs are not connected.</div>
            {filteredStoreProducts.length ? (
              <div className="product-grid store-product-grid">{filteredStoreProducts.map((product, index) => (
                <Reveal key={product.id} className="product-reveal" style={{ "--reveal-delay": `${(index % 6) * 70}ms` }}>
                  <FeaturedProductCard product={product} businesses={demoFeaturedSellers} onAdd={onAdd} isWishlisted={wishlist.includes(product.id)} onToggleWishlist={onToggleWishlist} />
                </Reveal>
              ))}</div>
            ) : (
              <div className="empty-state compact"><h2>No products match</h2><p>Try another search or filter within this store.</p></div>
            )}
          </section>
        )}

        {activeTab === "categories" && (
          <section className="store-categories-panel">
            <span className="eyebrow">Browse this store</span>
            <h2>Product Categories</h2>
            <p>Choose a category to see matching demo listings from this storefront.</p>
            <div className="store-category-chips">
              <button type="button" className={subcategory === "all" ? "active" : ""} onClick={() => { setSubcategory("all"); setActiveTab("all-products"); }}>All categories <span>{storeProducts.length}</span></button>
              {storeSubcategories.map((category) => {
                const count = storeProducts.filter((product) => product.subcategory === category).length;
                return <button type="button" key={category} className={subcategory === category ? "active" : ""} onClick={() => { setSubcategory(category); setActiveTab("all-products"); }}>{category} <span>{count}</span></button>;
              })}
            </div>
          </section>
        )}

        {activeTab === "offers" && (
          <section className="store-unavailable-panel">
            <Icon name="tag" size={30} />
            <h2>Store offers are not connected</h2>
            <p>DailyMrt does not have a configured seller-offers service for this storefront. No offers or notification promises are shown.</p>
          </section>
        )}

        {activeTab === "about" && (
          <section className="store-about-layout">
            <article className="store-about-main">
              <span className="eyebrow">About the storefront</span><h2>{business.name}</h2><p>{business.isDemo ? "This is a fictional sample storefront used to preview DailyMrt features. Business details, products and service information are not verified." : business.description}</p>
              <h3>Listed product categories</h3><div className="store-specializations">{storeSubcategories.map((item) => <span key={item}>{item}</span>)}</div>
              {business.isDemo && <div className="store-integration-notice"><strong>Pickup and local delivery are unavailable.</strong> No seller-specific pickup service, operating hours, service area or same-day/next-day delivery configuration is connected.</div>}
              <div className="store-integration-notice"><strong>Store notifications are unavailable.</strong> Following a store saves your preference on this device only; it does not subscribe you to messages or offers.</div>
            </article>
            <aside className="store-about-aside">
              <h3>Business information</h3>
              {business.isDemo
                ? <p>Business address, contact details, owner information, ratings, operating hours and fulfilment options are sample data and have not been verified.</p>
                : <dl><dt>Location</dt><dd>{business.district || "Not provided"}</dd><dt>Operating hours</dt><dd>{business.openingHours ? `${business.openingHours.opens}–${business.openingHours.closes}` : "Not provided"}</dd></dl>}
            </aside>
          </section>
        )}

        {activeTab === "reviews" && (
          <section className="store-reviews-layout">
            <div className="review-list"><h2>Seller reviews</h2><p>No verified seller reviews yet. Product reviews are shown on their individual product pages.</p></div>
          </section>
        )}

        {activeTab === "contact" && (
          <section className="store-contact-layout">
            <div className="store-contact-card"><span className="eyebrow">Contact & Location</span><h2>Visit or get in touch</h2><dl><dt>Owner / representative</dt><dd>{business.ownerName}</dd><dt>Contact (masked demo number)</dt><dd>{business.phone}</dd><dt>Email (demo address)</dt><dd>{business.email}</dd><dt>Demo shop address</dt><dd>{business.address}</dd><dt>Locality</dt><dd>{business.district}</dd><dt>City</dt><dd>Hyderabad</dd><dt>State</dt><dd>Telangana</dd><dt>PIN code</dt><dd>{business.pincode}</dd><dt>Working days</dt><dd>{business.openingHours.days.join(", ")}</dd><dt>Opening hours</dt><dd>{business.openingHours.opens}–{business.openingHours.closes}</dd></dl>
              <div className="store-contact-actions">
                <button type="button" onClick={() => demoAction("Calling is disabled for this demo listing.")}><Icon name="phone" size={17} /> Call Store</button>
                <button type="button" onClick={() => demoAction("Email is disabled for this fictional demo listing.")}><Icon name="mail" size={17} /> Send Email</button>
                <button type="button" onClick={() => demoAction("WhatsApp is not connected for this demo listing.")}><Icon name="message" size={17} /> WhatsApp</button>
                <button type="button" onClick={() => demoAction("Map directions open only for a verified configured location.")}><Icon name="navigation" size={17} /> Get Directions</button>
              </div>
            </div>
            <div className="store-map-placeholder"><Icon name="navigation" size={36} /><h3>Map preview unavailable</h3><p>{business.address}<br />{business.district}, {business.state} – {business.pincode}</p><button type="button" className="button secondary" onClick={() => demoAction("Map directions open only for a verified configured location.")}>Get Directions</button></div>
          </section>
        )}
      </div>
    </main>
  );
}

function AuthPasswordToggle({ visible, onToggle }) {
  const PasswordIcon = visible ? EyeOff : Eye;
  return <button type="button" className="auth-password-toggle" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={onToggle}><PasswordIcon size={19} strokeWidth={1.8} aria-hidden="true" /></button>;
}

function PasswordStrengthIndicator({ password }) {
  const checks = [
    password.length >= 8 && password.length <= 128,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const label = !password ? "Enter a password" : score <= 1 ? "Weak" : score <= 3 ? "Fair" : "Strong";
  return <div className="auth-password-strength" aria-label={`Password strength: ${label}`} aria-live="polite">
    <span className="auth-password-strength-bars" aria-hidden="true">
      {checks.map((_, index) => <i key={index} className={index < score ? `active strength-${score}` : ""} />)}
    </span>
    <small>{label}</small>
  </div>;
}

function AuthPage({ mode, onAuthenticated }) {
  const { role: routeRole = "customer" } = useParams();
  const role = ["customer", "seller", "admin"].includes(routeRole) ? routeRole : "customer";
  const register = mode === "register";
  const location = useLocation();
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [sellerPassword, setSellerPassword] = useState("");
  const [sellerConfirmPassword, setSellerConfirmPassword] = useState("");
  const [sellerAccountErrors, setSellerAccountErrors] = useState({});
  const sellerPasswordStrengthError = getPasswordStrengthError(sellerPassword);
  const sellerPasswordMatchMessage = getPasswordMatchMessage(sellerPassword, sellerConfirmPassword);
  const navigate = useNavigate();
  const allowedReturnPaths = new Set(["/checkout", "/orders", "/coupons", "/vouchers", "/exclusive-offers", "/addresses", "/account"]);
  const returnTo = allowedReturnPaths.has(location.state?.returnTo) ? location.state.returnTo : null;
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
    customer: { title: "Welcome back!", subtitle: "Sign in to continue shopping local." },
    seller: { title: "Welcome back, seller!", subtitle: "Sign in to manage your business and orders." },
    admin: { title: "Administrator sign in", subtitle: "Secure access for DailyMrt marketplace operations." },
  }[role];
  const roleNames = { customer: "Customer", seller: "Seller", admin: "Admin" };
  const developmentAdminLogin = role === "admin" && isDevelopmentAdminLoginAvailable();

  useEffect(() => {
    setSellerPassword("");
    setSellerConfirmPassword("");
    setShowConfirmPassword(false);
  }, [register, role]);

  async function submitSellerRegistration(payload) {
    const emailStatus = await getEmailVerificationStatus(payload.account.email);
    if (!emailStatus.verified) throw new Error("Verify your account email before submitting the seller application.");
    const existingSession = hasApiSession()
      ? await apiRequest("/auth/me", { authenticated: true })
      : null;
    const account = existingSession?.role === "seller" && existingSession.email === payload.account.email
      ? existingSession
      : await registerDemoUser({
          name: payload.account.name,
          email: payload.account.email,
          password: payload.account.password,
          confirmPassword: payload.account.confirmPassword,
          policyAccepted: payload.policyAccepted,
          role: "seller",
          businessName: payload.account.businessName,
          phoneNumber: payload.account.phoneNumber,
          sellerType: payload.sellerType,
          selectedProductTypes: payload.selectedProductTypes,
          selectedSubcategories: payload.selectedSubcategories,
          selectedHealthTypes: payload.selectedHealthTypes,
          conditionalIds: payload.conditionalIds,
          gstStatus: payload.gstStatus,
          gstNumber: payload.gstNumber,
          gstEligibilityConfirmed: payload.gstEligibilityConfirmed,
          healthBusinessType: payload.healthBusinessType,
          healthLegalDeclaration: payload.healthLegalDeclaration,
          restrictedDrugDeclaration: payload.restrictedDrugDeclaration,
          sellerChecklistAcknowledged: payload.sellerChecklistAcknowledged,
          sellerDeclarationAccepted: payload.sellerDeclarationAccepted,
          sellerAuthorised: payload.sellerAuthorised,
          eSignConsent: payload.eSignConsent,
          agreementAcceptance: payload.agreementAcceptance,
          signatureReference: payload.signatureId,
          signatureData: payload.signatureData,
        });
    if (existingSession?.role === "seller" && payload.signatureData) {
      await apiRequest("/auth/seller-signature", {
        method: "POST",
        body: { signatureReference: payload.signatureId, signatureData: payload.signatureData },
        authenticated: true,
      });
    }
    for (const [documentType, files] of Object.entries(payload.uploadedFiles || {})) {
      for (const file of files) {
        const body = new FormData();
        body.append("documentType", documentType);
        body.append("file", file, file.name);
        await apiRequest("/sellers/me/documents", { method: "POST", body, authenticated: true });
      }
    }
    const submission = isBackendSession()
      ? await apiRequest("/verification/me/submit", { method: "POST", authenticated: true })
      : await sellerService.submitVerification({
          sellerId: account.id,
          sellerName: account.name,
          businessName: payload.account.businessName,
          phoneNumber: payload.account.phoneNumber,
          email: account.email,
          sellerType: payload.sellerType,
          gstStatus: payload.gstStatus,
          gstNumber: payload.gstNumber,
          gstEligibilityConfirmed: payload.gstEligibilityConfirmed,
          healthBusinessType: payload.healthBusinessType,
          selectedProductTypes: payload.selectedProductTypes,
          selectedHealthTypes: payload.selectedHealthTypes,
          healthFields: payload.healthFields,
          healthLegalDeclaration: payload.healthLegalDeclaration,
          restrictedDrugDeclaration: payload.restrictedDrugDeclaration,
          conditionalIds: payload.conditionalIds,
          uploadedFiles: payload.uploadedFiles,
          optionalDocuments: payload.optionalDocuments,
          sellerChecklistAcknowledged: payload.sellerChecklistAcknowledged,
          sellerDeclarationAccepted: payload.sellerDeclarationAccepted,
          agreementAcceptance: payload.agreementAcceptance,
          emailVerified: payload.emailVerified,
        });
    const updatedAccount = { ...account, verificationStatus: submission.status };
    let draftWarning = "";
    try {
      sellerService.clearDraft();
    } catch (error) {
      draftWarning = error instanceof Error ? `The saved draft could not be cleared: ${error.message}` : "The saved draft could not be cleared.";
    }
    onAuthenticated({ ...updatedAccount, selectedProductTypes: payload.selectedProductTypes, draftWarning });
    navigate("/seller/verification");
    return {
      message: isBackendSession()
        ? "Application submitted securely for Admin verification; seller access remains pending review."
        : "Demo preview prepared. No real documents were submitted or stored.",
    };
  }

  return (
    <main className={`auth-page auth-page-${role}${register ? " is-registration" : ""}${register && role === "seller" ? " auth-page-seller-registration" : ""}`}>
      <section className="auth-panel">
        <div className="auth-branding"><Logo /><span className="eyebrow">YOUR DailyMrt ACCOUNT</span></div>
        <h2>{register ? role === "seller" ? "Create your seller account" : "Create your account" : roleInfo.title}</h2>
        <p>{register ? "Choose how you would like to get started." : roleInfo.subtitle}</p>
        {typeof location.state?.message === "string" && location.state.message.trim() !== "Please sign in to view your account." && <p className="cart-login-message" role="status">{location.state.message}</p>}
        {role === "admin" && <p className="demo-auth-warning">{role === "admin"
          ? developmentAdminLogin
            ? "Temporary mock Super Admin authentication is enabled on localhost development only. This is not production authentication."
            : "Admin access requires a provisioned account. This browser-only demo is not production authentication."
          : ""}</p>}
        <div className="role-picker auth-role-tabs" role="tablist" aria-label="Choose account type">
          {Object.entries(roleNames).filter(([key]) => key !== "admin").map(([key, label]) => (
            <Link key={key} role="tab" aria-selected={role === key} className={role === key ? "selected" : ""} to={`/${register ? "register" : "login"}/${key}`} state={location.state} aria-current={role === key ? "page" : undefined}>
              {key === "customer" ? <UserRound size={19} strokeWidth={1.8} aria-hidden="true" /> : <Store size={19} strokeWidth={1.8} aria-hidden="true" />}
              <span>{label}</span>
            </Link>
          ))}
        </div>
        {register && role === "seller" ? (
          <>
            {sellerDraftError && <p className="auth-feedback" role="alert">{sellerDraftError}</p>}
            <SellerVerificationForm initialDraft={sellerDraft} onAccountErrors={setSellerAccountErrors} submitLabel="Create seller account and submit" onSubmit={submitSellerRegistration}>
            <label>Full name<input name="name" required autoComplete="name" placeholder="Your name" defaultValue={sellerDraft?.account?.name || ""} aria-invalid={Boolean(sellerAccountErrors.name)} />{sellerAccountErrors.name && <small className="auth-inline-error">{sellerAccountErrors.name}</small>}</label>
            <label>Email address<input name="email" required type="email" autoComplete="email" placeholder="you@example.com" defaultValue={sellerDraft?.account?.email || ""} aria-invalid={Boolean(sellerAccountErrors.email)} />{sellerAccountErrors.email && <small className="auth-inline-error">{sellerAccountErrors.email}</small>}</label>
            <label>Business or shop name<input name="businessName" required autoComplete="organization" placeholder="Your business name" defaultValue={sellerDraft?.account?.businessName || ""} aria-invalid={Boolean(sellerAccountErrors.businessName)} />{sellerAccountErrors.businessName && <small className="auth-inline-error">{sellerAccountErrors.businessName}</small>}</label>
            <div className="auth-phone-field">
              <label htmlFor="seller-register-phone">Mobile number</label>
              <div className="auth-phone-input"><span aria-hidden="true">+91</span><input id="seller-register-phone" name="phoneNumber" required type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} defaultValue={(sellerDraft?.account?.phoneNumber || "").replace(/^\+91/, "")} placeholder="10-digit mobile number" aria-invalid={Boolean(sellerAccountErrors.phoneNumber)} aria-describedby="seller-register-phone-hint" /></div>
              <small id="seller-register-phone-hint" className={sellerAccountErrors.phoneNumber ? "auth-inline-error" : ""}>{sellerAccountErrors.phoneNumber || "Enter your 10-digit Indian mobile number."}</small>
            </div>
            <div className="auth-password-field">
              <label htmlFor="seller-register-password">Password</label>
              <div className="auth-password-input"><input id="seller-register-password" name="password" required minLength={8} maxLength={128} type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="At least 8 characters" onChange={(event) => setSellerPassword(event.target.value)} aria-invalid={Boolean(sellerPassword && sellerPasswordStrengthError)} aria-describedby={sellerPassword ? "seller-password-feedback" : undefined} /><AuthPasswordToggle visible={showPassword} onToggle={() => setShowPassword((visible) => !visible)} /></div>
              {sellerPassword && <small id="seller-password-feedback" className={sellerPasswordStrengthError ? "auth-inline-error" : "auth-inline-success"} role={sellerPasswordStrengthError ? "alert" : "status"}>{sellerPasswordStrengthError || "Password meets the strength requirements."}</small>}
              <PasswordStrengthIndicator password={sellerPassword} />
            </div>
            <div className="auth-password-field">
              <label htmlFor="seller-register-confirm-password">Confirm Password</label>
              <div className="auth-password-input"><input id="seller-register-confirm-password" name="confirmPassword" required minLength={8} maxLength={128} type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter your password" value={sellerConfirmPassword} onChange={(event) => setSellerConfirmPassword(event.target.value)} aria-invalid={sellerPasswordMatchMessage === "Passwords do not match"} aria-describedby={sellerPasswordMatchMessage ? "seller-confirm-password-feedback" : undefined} /><AuthPasswordToggle visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((visible) => !visible)} /></div>
              {sellerPasswordMatchMessage && <small id="seller-confirm-password-feedback" className={sellerPasswordMatchMessage === "Passwords match" ? "auth-inline-success" : "auth-inline-error"} role={sellerPasswordMatchMessage === "Passwords match" ? "status" : "alert"}>{sellerPasswordMatchMessage}</small>}
            </div>
            </SellerVerificationForm>
          </>
        ) : register && role === "customer" ? (
          <CustomerRegistrationForm onSubmit={async ({ name, email, password, confirmPassword, phoneNumber, dateOfBirth, policyAccepted }) => {
            const account = await registerDemoUser({
              name,
              email,
              password,
              confirmPassword,
              phoneNumber,
              dateOfBirth,
              emailVerified: true,
              policyAccepted,
              role: "customer",
            });
            onAuthenticated(account);
            navigate(returnTo || "/account");
          }} />
        ) : (
          <form onSubmit={async (event) => {
            event.preventDefault();
            if (submitting) return;
            setFeedback("");
            setSubmitting(true);
            try {
              const formData = new FormData(event.currentTarget);
              const account = await signInDemoUser({
                email: String(formData.get("email") || ""),
                password: String(formData.get("password") || ""),
                role,
              });
              onAuthenticated(account);
              navigate(role === "customer" ? returnTo || "/account" : `/${role}`);
            } catch (error) {
              setFeedback(getAuthErrorMessage(error, "We could not complete your sign-in. Please try again."));
            } finally {
              setSubmitting(false);
            }
          }}>
            {register && <label>Full name<input name="name" required autoComplete="name" placeholder="Your name" /></label>}
            <label>Email address<div className="auth-icon-input"><Mail size={18} strokeWidth={1.8} aria-hidden="true" /><input name="email" required type="email" autoComplete="email" placeholder="you@example.com" /></div></label>
            <div className="auth-password-field">
              <label htmlFor="auth-password">Password</label>
              <div className="auth-password-input auth-has-leading-icon"><LockKeyhole size={18} strokeWidth={1.8} aria-hidden="true" /><input id="auth-password" name="password" required minLength={8} type={showPassword ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} placeholder={register ? "At least 8 characters" : "Enter your password"} /><AuthPasswordToggle visible={showPassword} onToggle={() => setShowPassword((visible) => !visible)} /></div>
            </div>
            {!register && <div className="auth-extra"><Link to="/forgot-password">Forgot Password?</Link></div>}
            <button className="button primary wide" type="submit" disabled={submitting}>{submitting ? <><span className="auth-spinner" aria-hidden="true" />{register ? "Creating account..." : "Signing in..."}</> : register ? "Create account" : "Sign in"}</button>
            {feedback && <p className="auth-feedback" role="alert">{feedback}</p>}
          </form>
        )}
        {role === "admin" && <p className="demo-auth-warning">{role === "admin"
          ? developmentAdminLogin
            ? "Demo environment: temporary mock Super Admin authentication is enabled on localhost only. Do not use a real password."
            : "Demo environment: admin access requires a provisioned account. Authentication is not production-ready."
          : ""}</p>}
        {role === "admin" && <Link className="auth-preview-link" to={`/${role}`}><span>Just looking around?</span><b>Preview {role} workspace without signing in <Icon name="arrow" size={16} /></b></Link>}
        {role === "admin"
          ? <div className="auth-switch">Admin accounts are invitation-only. Contact a Super Admin.</div>
          : <div className="auth-switch">{register ? "Already have an account?" : "New to DailyMrt?"} <Link to={`/${register ? "login" : "register"}/${role}`} state={location.state}>{register ? "Sign in" : "Create an account"}</Link></div>}
        <Link className="back-market" to="/"><ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" /> Back to Marketplace</Link>
      </section>
    </main>
  );
}

function CustomerRegistrationForm({ onSubmit }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [touched, setTouched] = useState({});
  const [policyAccepted, setPolicyAccepted] = useState(false);

  const passwordError = getPasswordStrengthError(password);
  const passwordMatchMessage = getPasswordMatchMessage(password, confirmPassword);
  const normalizedEmail = email.trim().toLowerCase();
  const emailIsVerified = Boolean(normalizedEmail && verifiedEmail === normalizedEmail);

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    setAttempted(true);
    setFeedback("");
    if (name.trim().length < 2) {
      setFeedback("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setFeedback("Enter a valid email address.");
      return;
    }
    if (!isStrongPassword(password)) {
      setFeedback(password ? passwordError : "Enter a password.");
      return;
    }
    if (!confirmPassword || password !== confirmPassword) {
      setFeedback(confirmPassword ? "Passwords do not match." : "Confirm your password.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      setFeedback("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!emailIsVerified) {
      setFeedback("Verify your email address with an OTP before creating your account.");
      return;
    }
    if (!policyAccepted) {
      setFeedback("Agree to the Terms and Conditions and Privacy Policy before creating your account.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ name, email: normalizedEmail, password, confirmPassword, phoneNumber: `+91${phoneDigits}`, dateOfBirth, policyAccepted });
    } catch (error) {
      setFeedback(getAuthErrorMessage(error, "We could not create your account. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="customer-register-name">Full name<input id="customer-register-name" name="name" required autoComplete="name" value={name} onBlur={() => setTouched((value) => ({ ...value, name: true }))} onChange={(event) => setName(event.target.value)} placeholder="Your full name" aria-invalid={(attempted || touched.name) && name.trim().length < 2} aria-describedby={(attempted || touched.name) && name.trim().length < 2 ? "customer-name-error" : undefined} />{(attempted || touched.name) && name.trim().length < 2 && <small id="customer-name-error" className="auth-inline-error">Enter your full name.</small>}</label>
      <label htmlFor="customer-register-email">Email address<div className="auth-icon-input"><Mail size={18} strokeWidth={1.8} aria-hidden="true" /><input id="customer-register-email" name="email" required type="email" autoComplete="email" value={email} onBlur={() => setTouched((value) => ({ ...value, email: true }))} onChange={(event) => {
        const nextEmail = event.target.value;
        setEmail(nextEmail);
        if (nextEmail.trim().toLowerCase() !== verifiedEmail) setVerifiedEmail("");
      }} placeholder="you@example.com" aria-invalid={(attempted || touched.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)} aria-describedby={(attempted || touched.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ? "customer-email-error" : undefined} /></div>{(attempted || touched.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) && <small id="customer-email-error" className="auth-inline-error">Enter a valid email address.</small>}</label>
      <div className="auth-phone-field">
        <label htmlFor="customer-register-phone">Mobile number</label>
        <div className="auth-phone-input"><span aria-hidden="true">+91</span><input id="customer-register-phone" name="phoneNumber" required type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} value={phoneDigits} onBlur={() => setTouched((value) => ({ ...value, phone: true }))} onChange={(event) => setPhoneDigits(event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit mobile number" aria-invalid={(attempted || touched.phone) && !/^[6-9]\d{9}$/.test(phoneDigits)} aria-describedby="customer-register-phone-hint" /></div>
        <small id="customer-register-phone-hint" className={(attempted || touched.phone) && !/^[6-9]\d{9}$/.test(phoneDigits) ? "auth-inline-error" : ""}>{(attempted || touched.phone) && !/^[6-9]\d{9}$/.test(phoneDigits) ? "Enter a valid 10-digit Indian mobile number." : "Enter your 10-digit Indian mobile number."}</small>
      </div>
      <label htmlFor="customer-register-dob">Date of birth <small>Optional</small><input id="customer-register-dob" name="dateOfBirth" type="date" max={new Date().toISOString().slice(0, 10)} value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} autoComplete="bday" /></label>
      <div className="auth-password-field">
        <label htmlFor="customer-register-password">Password</label>
        <div className="auth-password-input"><input id="customer-register-password" name="password" required minLength={8} maxLength={128} autoComplete="new-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" aria-invalid={Boolean(password && passwordError)} aria-describedby={password ? "customer-password-feedback" : undefined} /><AuthPasswordToggle visible={showPassword} onToggle={() => setShowPassword((visible) => !visible)} /></div>
        {password && <small id="customer-password-feedback" className={passwordError ? "auth-inline-error" : "auth-inline-success"} role={passwordError ? "alert" : "status"}>{passwordError || "Password meets the strength requirements."}</small>}
        <PasswordStrengthIndicator password={password} />
      </div>
      <div className="auth-password-field">
        <label htmlFor="customer-register-confirm-password">Confirm Password</label>
        <div className="auth-password-input"><input id="customer-register-confirm-password" name="confirmPassword" required minLength={8} maxLength={128} autoComplete="new-password" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" aria-invalid={passwordMatchMessage === "Passwords do not match"} aria-describedby={passwordMatchMessage ? "customer-confirm-feedback" : undefined} /><AuthPasswordToggle visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((visible) => !visible)} /></div>
        {passwordMatchMessage && <small id="customer-confirm-feedback" className={passwordMatchMessage === "Passwords match" ? "auth-inline-success" : "auth-inline-error"} role={passwordMatchMessage === "Passwords match" ? "status" : "alert"}>{passwordMatchMessage}</small>}
      </div>
      <EmailOtpVerification key={normalizedEmail} email={email} verifiedEmail={verifiedEmail} onVerified={setVerifiedEmail} />
      <label className="auth-policy-acceptance"><input type="checkbox" checked={policyAccepted} onChange={(event) => setPolicyAccepted(event.target.checked)} required /><span>I agree to the <Link to="/terms-of-use" target="_blank" rel="noreferrer">Terms and Conditions</Link> and <Link to="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy</Link>.</span></label>
      <button className="button primary wide" type="submit" disabled={submitting || !emailIsVerified || !isStrongPassword(password) || !confirmPassword || password !== confirmPassword || !policyAccepted}>{submitting ? "Creating account..." : "Create customer account"}</button>
      {feedback && <p className="auth-feedback" role="alert">{feedback}</p>}
    </form>
  );
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const passwordError = getPasswordStrengthError(password);
  const emailIsVerified = Boolean(verifiedEmail && verifiedEmail === email.trim().toLowerCase());
  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    setFeedback("");
    setFeedbackIsError(false);
    if (!emailIsVerified) {
      setFeedback("Verify your email address before resetting your password.");
      return;
    }
    if (!isStrongPassword(password)) {
      setFeedback(passwordError || "Enter a password.");
      return;
    }
    if (password !== confirmPassword) {
      setFeedback("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await resetPassword({ email, password, confirmPassword });
      setFeedback(result.message || "Your password has been reset. You can now sign in.");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setFeedbackIsError(true);
      setFeedback(getAuthErrorMessage(error, "We could not reset your password. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <main className="forgot-page">
      <section className="auth-panel">
        <div className="auth-branding"><Logo /><span className="eyebrow">ACCOUNT SUPPORT</span></div>
        <h2>Reset your password</h2>
        <p>Enter your email address and we’ll help you get back into your account.</p>
        <form onSubmit={submit}>
          <label>Email address<div className="auth-icon-input"><Mail size={18} strokeWidth={1.8} aria-hidden="true" /><input required type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setVerifiedEmail(""); }} placeholder="you@example.com" /></div></label>
          <EmailOtpVerification key={email.trim().toLowerCase()} email={email} verifiedEmail={verifiedEmail} onVerified={setVerifiedEmail} />
          {emailIsVerified && <>
            <div className="auth-password-field"><label htmlFor="reset-password">New password</label><div className="auth-password-input"><input id="reset-password" required minLength={8} maxLength={128} autoComplete="new-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /><AuthPasswordToggle visible={showPassword} onToggle={() => setShowPassword((visible) => !visible)} /></div>{password && <small className={passwordError ? "auth-inline-error" : "auth-inline-success"}>{passwordError || "Password meets the strength requirements."}</small>}<PasswordStrengthIndicator password={password} /></div>
            <div className="auth-password-field"><label htmlFor="reset-confirm-password">Confirm new password</label><div className="auth-password-input"><input id="reset-confirm-password" required minLength={8} maxLength={128} autoComplete="new-password" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your new password" aria-invalid={Boolean(confirmPassword && password !== confirmPassword)} /><AuthPasswordToggle visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((visible) => !visible)} /></div>{confirmPassword && password !== confirmPassword && <small className="auth-inline-error">Passwords do not match.</small>}</div>
          </>}
          <button className="button primary wide" type="submit" disabled={submitting || !emailIsVerified || !isStrongPassword(password) || password !== confirmPassword}>{submitting ? "Updating password..." : "Reset password"}</button>
          {feedback && <p className="auth-feedback" role={feedbackIsError ? "alert" : "status"}>{feedback}</p>}
        </form>
        <Link className="back-market" to="/login/customer"><ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" /> Back to sign in</Link>
      </section>
    </main>
  );
}

function AddressBookSection({ user, onUserUpdated }) {
  const [addresses, setAddresses] = useState(Array.isArray(user?.addresses) ? user.addresses : []);
  const [editingAddress, setEditingAddress] = useState(null);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [addressFeedback, setAddressFeedback] = useState("");
  const [addressError, setAddressError] = useState("");

  useEffect(() => {
    let active = true;
    if (!hasApiSession()) return () => { active = false; };
    getCustomerAddresses()
      .then((savedAddresses) => {
        if (active) setAddresses(Array.isArray(savedAddresses) ? savedAddresses : (Array.isArray(savedAddresses?.addresses) ? savedAddresses.addresses : []));
      })
      .catch((error) => {
        if (active) setAddressError(error instanceof Error ? error.message : "Could not load delivery addresses.");
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  async function persistAddress(address, deleting = false) {
    try {
      let nextAddresses;
      if (!hasApiSession()) {
        nextAddresses = deleting
          ? addresses.filter((item) => item.id !== address.id)
          : address.id
            ? addresses.map((item) => item.id === address.id ? { ...item, ...address } : item)
            : [...addresses, { ...address, id: address.id || `demo-address-${Date.now()}` }];
        setAddresses(nextAddresses);
        onUserUpdated({ ...user, addresses: nextAddresses });
        setEditingAddress(null);
        setAddressError("");
        setAddressFeedback("Demo delivery addresses saved in this browser session.");
        return;
      }
      if (deleting) {
        await deleteCustomerAddress(address.id);
        nextAddresses = addresses.filter((item) => item.id !== address.id);
      } else {
        const savedAddress = await saveCustomerAddress(address);
        nextAddresses = address.id
          ? addresses.map((item) => item.id === savedAddress.id ? savedAddress : item)
          : [...addresses, savedAddress];
      }
      setAddresses(nextAddresses);
      onUserUpdated({ ...user, addresses: nextAddresses });
      setEditingAddress(null);
      setAddressModalOpen(false);
      setAddressError("");
      setAddressFeedback(deleting ? "Address deleted." : "Delivery address saved.");
    } catch (error) {
      setAddressError(error instanceof Error ? error.message : "Could not save delivery addresses.");
    }
  }

  function saveAddress(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const address = {
      ...(editingAddress?.id ? { id: editingAddress.id } : {}),
      house: String(formData.get("house") || "").trim(),
      street: String(formData.get("street") || "").trim(),
      landmark: String(formData.get("landmark") || "").trim(),
      city: String(formData.get("city") || "").trim(),
      state: String(formData.get("state") || "").trim(),
      pinCode: String(formData.get("pinCode") || "").trim(),
      label: String(formData.get("label") || "Other").trim(),
      isDefault: formData.get("isDefault") === "on",
    };
    persistAddress(address);
  }

  function openAddressForm(address = null) {
    setEditingAddress(address);
    setAddressModalOpen(true);
    setAddressError("");
  }

  function setDefaultAddress(address) {
    persistAddress({ ...address, isDefault: true });
  }

  return (
    <section className="account-section account-addresses" id="addresses">
      <div className="account-section-heading">
        <div><span className="eyebrow">Delivery details</span><h2>Saved addresses</h2><p>Manage where your DailyMrt orders should arrive.</p></div>
        <button type="button" className="button primary" onClick={() => openAddressForm()}><Icon name="pin" size={17} />Add new address</button>
      </div>
      {addressError && <p className="auth-feedback" role="alert">{addressError}</p>}
      {addressFeedback && <p className="auth-otp-success" role="status">{addressFeedback}</p>}
      {addresses.length === 0 ? (
        <div className="account-empty-state">
          <span className="account-empty-icon"><Icon name="map" size={30} /></span>
          <h3>No saved addresses yet</h3>
          <p>Add a delivery address to make checkout faster.</p>
        </div>
      ) : (
        <ul className="address-list">
          {addresses.map((address) => (
            <li className="address-card" key={address.id}>
              <div className="address-card-top">
                <span className="address-label">{address.label || "Other"}</span>
                {address.isDefault && <span className="address-default"><Icon name="check" size={14} />Default</span>}
              </div>
              <div><strong>{user?.name || "Customer"} · {address.house}</strong><p>{user?.phoneNumber || "Mobile number unavailable"}<br />{address.street}{address.landmark ? ` · Near ${address.landmark}` : ""}<br />{address.city}, {address.state} {address.pinCode}</p></div>
              <div className="address-actions">
                <button type="button" className="button primary" onClick={() => openAddressForm(address)}><Icon name="edit" size={15} />Edit</button>
                {!address.isDefault && <button type="button" onClick={() => setDefaultAddress(address)}>Set as default</button>}
                <button type="button" className="address-delete" onClick={() => persistAddress(address, true)}><Icon name="trash" size={15} />Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={addressModalOpen} onClose={() => setAddressModalOpen(false)} title={editingAddress ? "Edit delivery address" : "Add a delivery address"}>
        <form className="address-form" key={editingAddress?.id || "new-address"} onSubmit={saveAddress}>
          <label htmlFor="address-label">Address label<select id="address-label" name="label" defaultValue={editingAddress?.label || "Home"}><option>Home</option><option>Work</option><option>Other</option></select></label>
          <label htmlFor="address-house">House / Flat number<input id="address-house" name="house" required autoComplete="address-line1" defaultValue={editingAddress?.house || ""} /></label>
          <label htmlFor="address-street">Street / Area<input id="address-street" name="street" required autoComplete="address-line2" defaultValue={editingAddress?.street || ""} /></label>
          <label htmlFor="address-landmark">Landmark (optional)<input id="address-landmark" name="landmark" defaultValue={editingAddress?.landmark || ""} /></label>
          <div className="address-form-grid">
            <label htmlFor="address-city">City<input id="address-city" name="city" required autoComplete="address-level2" defaultValue={editingAddress?.city || ""} /></label>
            <label htmlFor="address-state">State<input id="address-state" name="state" required autoComplete="address-level1" defaultValue={editingAddress?.state || ""} /></label>
          </div>
          <label htmlFor="address-pin">PIN code<input id="address-pin" name="pinCode" required inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" maxLength={6} defaultValue={editingAddress?.pinCode || ""} /></label>
          <label className="address-default-check"><input type="checkbox" name="isDefault" defaultChecked={Boolean(editingAddress?.isDefault)} />Set as my default address</label>
          <div className="address-form-actions"><button className="button primary" type="submit">{editingAddress ? "Save address" : "Add address"}</button><button className="button secondary" type="button" onClick={() => setAddressModalOpen(false)}>Cancel</button></div>
        </form>
      </Modal>
    </section>
  );
}

function AccountEmptyState({ icon, title, text, action, actionTo }) {
  return (
    <div className="account-empty-state">
      <span className="account-empty-icon"><Icon name={icon} size={30} /></span>
      <h3>{title}</h3>
      <p>{text}</p>
      {actionTo ? <Link className="button primary" to={actionTo}>{action}</Link> : action ? <button type="button" className="button primary">{action}</button> : null}
    </div>
  );
}

function AccountOrdersSection({ orders, user, onAdd }) {
  return <MyOrders orders={orders} user={user} onAdd={onAdd} embedded />;
}

function AccountWishlistSection({ wishlistEntries, setWishlistEntries, onAdd, onToggleWishlist }) {
  const savedProducts = wishlistEntries.flatMap((entry, savedIndex) => {
    const product = allProducts.find((item) => String(item.id) === String(entry.id)) || entry.productSnapshot;
    return product ? [{ product, entry, savedIndex }] : [];
  });
  async function moveToCart(savedProduct) {
    if (await onAdd(savedProduct.product, 1) === false) return;
    if (await onToggleWishlist(savedProduct.product.id, savedProduct.product) === false) return;
    setWishlistEntries((items) => items.filter((entry) => entry.id !== savedProduct.product.id));
  }
  async function removeItem(savedProduct) {
    await onToggleWishlist(savedProduct.product.id, savedProduct.product);
  }
  return (
    <section className="account-section account-wishlist">
      <div className="account-section-heading"><div><span className="eyebrow">Saved for later</span><h2>My Wishlist</h2><p>Products you have saved while shopping.</p></div></div>
      {savedProducts.length ? (
        <div className="account-wishlist-grid">{savedProducts.map((savedProduct) => <WishlistProductCard key={savedProduct.product.id} savedProduct={savedProduct} onMoveToCart={moveToCart} onRemove={removeItem} />)}</div>
      ) : <AccountEmptyState icon="heart" title="Your wishlist is waiting" text="Save the local finds you love and they will be here when you are ready." action="Start shopping" actionTo="/shop" />}
    </section>
  );
}

function AccountCouponsSection({ setCouponCode }) {
  const [copiedCode, setCopiedCode] = useState("");
  const navigate = useNavigate();
  async function copyCode(code) {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard access may be unavailable; the code still receives visual feedback.
    }
    setCopiedCode(code);
  }
  return (
    <section className="account-section account-coupons">
      <div className="account-section-heading"><div><span className="eyebrow">Member offers</span><h2>My Coupons</h2><p>Use available offers when you check out.</p></div></div>
      <div className="account-coupon-grid">{Object.entries(CART_COUPONS).map(([code, coupon]) => (
        <article key={code}>
          <span className="eyebrow">{coupon.kind === "percent" ? `${coupon.value}% off` : `${formatCurrency(coupon.value)} off`}</span>
          <h3>{code}</h3>
          <p>{coupon.kind === "percent" ? `Save up to ${formatCurrency(coupon.maximumDiscount)} on eligible orders.` : `Save ${formatCurrency(coupon.value)} on eligible orders.`}</p>
          <dl className="account-coupon-terms"><div><dt>Minimum order</dt><dd>{formatCurrency(coupon.minimumSubtotal)}</dd></div><div><dt>Expiry</dt><dd>Not provided</dd></div><div><dt>Terms</dt><dd>Cart eligibility rules apply.</dd></div></dl>
          <button type="button" className="button secondary" onClick={() => copyCode(code)}>{copiedCode === code ? "Copied ✓" : "Copy code"}</button>
          <button type="button" className="button primary" onClick={() => { setCouponCode(code); navigate("/cart"); }}>Apply in cart</button>
        </article>
      ))}</div>
    </section>
  );
}

function AccountReviewsSection() {
  return (
    <section className="account-section account-reviews">
      <div className="account-section-heading"><div><span className="eyebrow">Your feedback</span><h2>My Reviews</h2><p>Reviews written about your purchases.</p></div></div>
      <AccountEmptyState icon="review" title="No reviews yet" text="After your first purchase, you can share feedback about your order." action="View orders" actionTo="/orders" />
    </section>
  );
}

function AccountSupportSection() {
  return (
    <section className="account-section account-support">
      <div className="account-section-heading"><div><span className="eyebrow">Help & support</span><h2>Customer Support</h2><p>Open DailyMrt's existing help centre for order assistance, FAQs, chat and support tickets.</p></div></div>
      <div className="account-support-links">
        <article><Icon name="package" size={22} /><div><h3>Orders and delivery</h3><p>View order status and available tracking updates.</p><Link className="text-link" to={SUPPORT_ROUTE} state={createSupportState({ section: "orders", category: SUPPORT_CATEGORIES.orders })}>Open order assistance</Link></div></article>
        <article><Icon name="chat" size={22} /><div><h3>Help Centre</h3><p>Browse FAQs, use the support chat or create a ticket.</p><Link className="text-link" to={SUPPORT_ROUTE} state={createSupportState({ section: "faq" })}>Open Help Centre</Link></div></article>
        <article><Icon name="headset" size={22} /><div><h3>Contact customer support</h3><p>Send a customer support request through the existing form.</p><Link className="text-link" to={SUPPORT_ROUTE} state={createSupportState({ section: "contact", category: SUPPORT_CATEGORIES.general })}>Contact Support</Link></div></article>
        <article><Icon name="refund" size={22} /><div><h3>Returns and refunds</h3><p>Review the available return and payment support information.</p><Link className="text-link" to={SUPPORT_ROUTE} state={createSupportState({ section: "contact", category: SUPPORT_CATEGORIES.refunds, subject: "Refund assistance" })}>Refund assistance</Link></div></article>
      </div>
      <div className="account-payment-notice"><Icon name="message" size={22} /><div><h3>Support tickets</h3><p>Tickets are stored in the browser demo service. Open Recent Issues in the Help Centre to view ticket status and available responses.</p><Link className="text-link" to={SUPPORT_ROUTE} state={createSupportState({ section: "recent" })}>View Support Tickets</Link></div></div>
    </section>
  );
}

function AccountPaymentsSection({ type = "overview" }) {
  const paymentDetails = {
    overview: ["Payments", "Manage payment options when secure provider support is available."],
    upi: ["Saved UPI", "Saved UPI details are not available because no payment provider is connected."],
    cards: ["Saved Cards", "Masked card details will appear here after a secure payment provider is configured."],
    refunds: ["Refund History", "Refund records are not available because no payment/refund provider is connected."],
    gifts: ["Gift Cards", "Gift card balances and transactions are unavailable; no gift card integration is configured."],
  };
  const [title, description] = paymentDetails[type] || paymentDetails.overview;
  return (
    <section className="account-section account-payments">
      <div className="account-section-heading"><div><span className="eyebrow">Secure payments</span><h2>{title}</h2><p>{description}</p></div></div>
      <div className="account-payment-notice"><Icon name="shield" size={24} /><div><h3>Secure payment integration unavailable</h3><p>DailyMrt does not store raw card numbers, CVV, UPI PINs or gift card balances. This section will show provider-returned, masked information after integration.</p></div></div>
      <Link className="button secondary" to={SUPPORT_ROUTE} state={createSupportState({ section: "contact", category: SUPPORT_CATEGORIES.payments, subject: type === "refunds" ? "Refund assistance" : "Payment assistance" })}>{type === "refunds" ? "Refund assistance" : "Payment assistance"}</Link>
    </section>
  );
}

function AccountSecuritySection({ user, onSignOut }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [deactivationOpen, setDeactivationOpen] = useState(false);
  const [deactivationPassword, setDeactivationPassword] = useState("");
  const [deactivationSubmitting, setDeactivationSubmitting] = useState(false);
  const [deactivationError, setDeactivationError] = useState("");
  const [deactivationSuccess, setDeactivationSuccess] = useState("");
  const [deletionOpen, setDeletionOpen] = useState(false);
  const [deletionPassword, setDeletionPassword] = useState("");
  const [deletionConfirmation, setDeletionConfirmation] = useState("");
  const [deletionSubmitting, setDeletionSubmitting] = useState(false);
  const [deletionError, setDeletionError] = useState("");
  const [deletionSuccess, setDeletionSuccess] = useState("");

  async function submitPasswordChange(event) {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    const validationError = validatePasswordChange({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (validationError) {
      setPasswordError(validationError);
      return;
    }

    setPasswordSubmitting(true);
    try {
      const result = await changeCustomerPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setPasswordSuccess(result.message || "Your password has been changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      if (
        error instanceof TypeError
        || error?.status === 0
        || (error instanceof Error && error.code === "API_UNAVAILABLE")
      ) {
        setPasswordError("Unable to connect to the server. Please try again.");
      } else if (error?.status === 401) {
        setPasswordError("Your session has expired. Please sign in again.");
      } else {
        setPasswordError(error instanceof Error ? error.message : "Unable to change your password.");
      }
    } finally {
      setPasswordSubmitting(false);
    }
  }

  function closeDeactivation() {
    setDeactivationOpen(false);
    setDeactivationPassword("");
    setDeactivationError("");
    setDeactivationSuccess("");
  }

  async function submitDeactivation(event) {
    event.preventDefault();
    setDeactivationError("");
    setDeactivationSuccess("");
    if (!deactivationPassword) {
      setDeactivationError("Enter your current password to deactivate your account.");
      return;
    }

    setDeactivationSubmitting(true);
    try {
      const result = await deactivateCustomerAccount(deactivationPassword);
      setDeactivationPassword("");
      setDeactivationSuccess(result.message || "Your account has been deactivated. Signing you out…");
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      await onSignOut?.();
    } catch (error) {
      if (
        error instanceof TypeError
        || error?.status === 0
        || (error instanceof Error && error.code === "API_UNAVAILABLE")
      ) {
        setDeactivationError("Unable to connect to the server. Please try again.");
      } else if (error?.status === 401) {
        setDeactivationError("Your session has expired. Please sign in again.");
      } else {
        setDeactivationError(error instanceof Error ? error.message : "Unable to deactivate your account.");
      }
    } finally {
      setDeactivationSubmitting(false);
    }
  }

  function closeDeletion() {
    setDeletionOpen(false);
    setDeletionPassword("");
    setDeletionConfirmation("");
    setDeletionError("");
    setDeletionSuccess("");
  }

  async function submitDeletion(event) {
    event.preventDefault();
    setDeletionError("");
    setDeletionSuccess("");
    if (!deletionPassword) {
      setDeletionError("Enter your current password to delete your account.");
      return;
    }
    if (deletionConfirmation !== "DELETE") {
      setDeletionError('Type "DELETE" to confirm permanent account deletion.');
      return;
    }

    setDeletionSubmitting(true);
    try {
      const result = await deleteCustomerAccount(
        deletionPassword,
        deletionConfirmation,
      );
      setDeletionPassword("");
      setDeletionConfirmation("");
      setDeletionSuccess(result.message || "Your account has been permanently deleted.");
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      await onSignOut?.();
    } catch (error) {
      if (
        error instanceof TypeError
        || error?.status === 0
        || (error instanceof Error && error.code === "API_UNAVAILABLE")
      ) {
        setDeletionError("Unable to connect to the server. Please try again.");
      } else if (error?.status === 401) {
        setDeletionError("Your session has expired. Please sign in again.");
      } else {
        setDeletionError(error instanceof Error ? error.message : "Unable to delete your account.");
      }
    } finally {
      setDeletionSubmitting(false);
    }
  }

  return (
    <section className="account-section account-security">
      <div className="account-section-heading"><div><span className="eyebrow">Account protection</span><h2>Security Settings</h2><p>Manage the sign-in options supported by DailyMrt's current authentication service.</p></div></div>
      <article className="account-payment-notice"><Icon name="shield" size={23} /><div><h3>Password recovery</h3><p>Use the existing password recovery flow if you lose access to your account.</p><Link className="text-link" to="/forgot-password">Open password recovery</Link></div></article>
      {hasApiSession() ? (
        <form className="account-password-form" onSubmit={submitPasswordChange}>
          <div className="auth-password-field">
            <label htmlFor="customer-current-password">Current password</label>
            <div className="auth-password-input"><input id="customer-current-password" type={showCurrentPassword ? "text" : "password"} autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /><PasswordVisibilityToggle visible={showCurrentPassword} onToggle={() => setShowCurrentPassword((visible) => !visible)} /></div>
          </div>
          <div className="auth-password-field">
            <label htmlFor="customer-new-password">New password</label>
            <div className="auth-password-input"><input id="customer-new-password" type={showNewPassword ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><PasswordVisibilityToggle visible={showNewPassword} onToggle={() => setShowNewPassword((visible) => !visible)} /></div>
          </div>
          <div className="auth-password-field">
            <label htmlFor="customer-confirm-password">Confirm new password</label>
            <div className="auth-password-input"><input id="customer-confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /><PasswordVisibilityToggle visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((visible) => !visible)} /></div>
          </div>
          {passwordError && <p className="auth-feedback" role="alert">{passwordError}</p>}
          {passwordSuccess && <p className="auth-otp-success" role="status">{passwordSuccess}</p>}
          <Button type="submit" disabled={passwordSubmitting}>{passwordSubmitting ? "Changing password..." : "Change password"}</Button>
        </form>
      ) : (
        <p className="auth-feedback" role="alert">Sign in with a backend customer account to change your password.</p>
      )}
      <Link className="button secondary" to={SUPPORT_ROUTE} state={createSupportState({ section: "contact", category: SUPPORT_CATEGORIES.account, subject: "Account assistance" })}>Account assistance</Link>
      <div className="account-security-status"><span>Email</span><strong>{user.emailVerified ? "Verified" : "Verification status unavailable"}</strong><span>Mobile number</span><strong>Phone verification is not supported by the current customer API.</strong></div>
      <div className="account-security-actions"><div><h3>Deactivate Account</h3><p>Deactivation signs you out and prevents future access. Your customer profile and order history are retained.</p>
        {!deactivationOpen ? (
          <>
            {!hasApiSession() && <p className="auth-feedback" role="alert">Sign in with a backend customer account to deactivate it.</p>}
            <button type="button" className="button secondary" disabled={!hasApiSession()} onClick={() => { setDeactivationError(""); setDeactivationSuccess(""); setDeactivationOpen(true); }}>Deactivate Account</button>
          </>
        ) : (
          <form className="account-password-form" onSubmit={submitDeactivation}>
            <p>Are you sure? Enter your current password to confirm deactivation.</p>
            <div className="auth-password-field">
              <label htmlFor="customer-deactivation-password">Current password</label>
              <input id="customer-deactivation-password" type="password" autoComplete="current-password" maxLength={128} required value={deactivationPassword} onChange={(event) => setDeactivationPassword(event.target.value)} />
            </div>
            {deactivationError && <p className="auth-feedback" role="alert">{deactivationError}</p>}
            {deactivationSuccess && <p className="auth-otp-success" role="status">{deactivationSuccess}</p>}
            <div className="account-form-actions">
              <button type="button" className="button secondary" disabled={deactivationSubmitting} onClick={closeDeactivation}>Cancel</button>
              <button type="submit" className="button secondary" disabled={deactivationSubmitting}>{deactivationSubmitting ? "Deactivating…" : "Confirm deactivation"}</button>
            </div>
          </form>
        )}
      </div><div><h3>Permanently Delete Account</h3><p>This permanently removes your personal account details. Orders, payments, refunds and audit records are retained. Addresses linked to orders remain unchanged while the retention policy is pending.</p>
        {!deletionOpen ? (
          <>
            {!hasApiSession() && <p className="auth-feedback" role="alert">Sign in with a backend customer account to delete it.</p>}
            <button type="button" className="button danger" disabled={!hasApiSession()} onClick={() => { setDeletionError(""); setDeletionSuccess(""); setDeletionOpen(true); }}>Delete Account Permanently</button>
          </>
        ) : (
          <form className="account-password-form" onSubmit={submitDeletion}>
            <p>This action cannot be undone. Enter your current password and type DELETE to confirm.</p>
            <div className="auth-password-field">
              <label htmlFor="customer-deletion-password">Current password</label>
              <input id="customer-deletion-password" type="password" autoComplete="current-password" maxLength={128} required value={deletionPassword} onChange={(event) => setDeletionPassword(event.target.value)} />
            </div>
            <div className="auth-password-field">
              <label htmlFor="customer-deletion-confirmation">Type DELETE to confirm</label>
              <input id="customer-deletion-confirmation" type="text" autoComplete="off" maxLength={6} required value={deletionConfirmation} onChange={(event) => setDeletionConfirmation(event.target.value)} />
            </div>
            {deletionError && <p className="auth-feedback" role="alert">{deletionError}</p>}
            {deletionSuccess && <p className="auth-otp-success" role="status">{deletionSuccess}</p>}
            <div className="account-form-actions">
              <button type="button" className="button secondary" disabled={deletionSubmitting} onClick={closeDeletion}>Cancel</button>
              <button type="submit" className="button danger" disabled={deletionSubmitting}>{deletionSubmitting ? "Deleting account…" : "Confirm permanent deletion"}</button>
            </div>
          </form>
        )}
      </div></div>
    </section>
  );
}

function AccountRecentlyViewedSection({ user, onAdd }) {
  const [productIds, setProductIds] = useState(() => getRecentlyViewedIds(user.id));
  useEffect(() => {
    const refresh = (event) => {
      if (!event.detail || event.detail.userId === String(user.id)) {
        setProductIds(getRecentlyViewedIds(user.id));
      }
    };
    window.addEventListener(RECENTLY_VIEWED_EVENT, refresh);
    return () => window.removeEventListener(RECENTLY_VIEWED_EVENT, refresh);
  }, [user.id]);
  const viewedProducts = productIds.map((id) => allProducts.find((product) => String(product.id) === id)).filter(Boolean);
  function clearHistory() {
    clearRecentlyViewed(user.id);
    setProductIds([]);
  }
  return (
    <section className="account-section account-recently-viewed">
      <div className="account-section-heading"><div><span className="eyebrow">Your browsing history</span><h2>Recently Viewed</h2><p>Products you have opened on this device.</p></div>{viewedProducts.length > 0 && <button type="button" className="button secondary" onClick={clearHistory}>Clear History</button>}</div>
      {viewedProducts.length ? <div className="account-reorder-grid">{viewedProducts.map((product) => <article key={product.id}><Link to={`/product/${product.id}`}><ProductThumbnail product={product} placeholderClassName="product-photo product-photo-placeholder" /></Link><div><h3><Link to={`/product/${product.id}`}>{product.name}</Link></h3><p>{product.seller}</p><strong>{formatCurrency(product.price)}</strong><button type="button" className="button primary" onClick={() => onAdd(product, 1)}>Add to Cart</button></div></article>)}</div> : <AccountEmptyState icon="clock" title="Nothing viewed recently" text="Products you open while browsing will appear here on this device." action="Start shopping" actionTo="/shop" />}
    </section>
  );
}

function AccountUnavailableSection({ title, icon, explanation }) {
  return <section className="account-section"><div className="account-section-heading"><div><span className="eyebrow">Account services</span><h2>{title}</h2><p>{explanation}</p></div></div><div className="account-payment-notice"><Icon name={icon} size={24} /><div><h3>Feature unavailable</h3><p>This feature will appear when its authenticated DailyMrt service is implemented. No sample records are shown.</p></div></div></section>;
}

function AccountLocalStoresSection({ user }) {
  const { followed, error: followError, toggle: toggleStoreFollow } = useFollowedStores(user.id);
  const storageKey = `genbazaar:followed-stores:${user.id}`;
  const [offerNotifications, setOfferNotifications] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`${storageKey}:offers`) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  });
  const [storageError, setStorageError] = useState("");

  function toggleFollow(storeId) {
    toggleStoreFollow(storeId);
  }

  function toggleOffer(storeId) {
    const next = { ...offerNotifications, [storeId]: !offerNotifications[storeId] };
    try {
      localStorage.setItem(`${storageKey}:offers`, JSON.stringify(next));
      setOfferNotifications(next);
      setStorageError("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not save offer notifications.");
    }
  }

  const localStores = businesses.filter((store) => followed.includes(store.id));
  return (
    <section className="account-section account-local-stores">
      <div className="account-section-heading"><div><span className="eyebrow">Your neighbourhood</span><h2>My Local Stores</h2><p>Your followed storefronts saved on this device. Store updates and offer notifications are not connected.</p></div><Link className="button secondary" to="/businesses">Browse stores</Link></div>
      {(storageError || followError) && <p className="auth-feedback" role="alert">{storageError || followError}</p>}
      {localStores.length ? (
        <div className="account-store-grid">{localStores.map((store) => {
          const isFollowed = followed.includes(store.id);
          return <article key={store.id}>
            <div className="account-store-heading"><span className="account-store-icon" aria-hidden="true">{store.logo || <Icon name="store" size={21} />}</span><div><h3>{store.name}</h3><p>{store.district}, Hyderabad · {store.categoryLabel}</p></div></div>
            <p>{allProducts.filter((product) => product.businessId === store.id).length} current products · {store.description || "Explore this local DailyMrt business."}</p>
            <div className="account-store-actions">
              <button type="button" className={`button ${isFollowed ? "secondary" : "primary"}`} onClick={() => toggleFollow(store.id)}>{isFollowed ? "Unfollow" : "Follow store"}</button>
              <Link className="button secondary" to={`/business/${store.slug}`}>Visit store</Link>
            </div>
            {isFollowed && <label className="account-offer-toggle"><input type="checkbox" checked={Boolean(offerNotifications[store.id])} onChange={() => toggleOffer(store.id)} />Save offer preference (notifications not connected)</label>}
          </article>;
        })}</div>
      ) : <AccountEmptyState icon="store" title="No followed stores yet" text="Follow a storefront to keep it in My Local Stores. Following is saved on this device only." action="Browse local stores" actionTo="/businesses" />}
    </section>
  );
}

function AccountSavingsSection({ orders }) {
  const totalSavings = orders.reduce((sum, order) => sum + (order.summary?.savings ?? (order.summary?.discount || 0) + (order.summary?.couponDiscount || 0)), 0);
  const redeemedCoupons = orders.filter((order) => order.couponCode).map((order) => order.couponCode);
  return (
    <section className="account-section account-savings">
      <div className="account-section-heading"><div><span className="eyebrow">Your value</span><h2>My Savings</h2><p>Actual savings earned from completed order summaries and redeemed coupons.</p></div></div>
      <div className="account-savings-summary"><span>Saved so far</span><strong>{formatCurrency(totalSavings)}</strong><small>{redeemedCoupons.length} coupon{redeemedCoupons.length === 1 ? "" : "s"} redeemed</small></div>
      <div className="account-coupon-grid">{Object.entries(CART_COUPONS).map(([code, coupon]) => (
        <article key={code}><span className="eyebrow">{coupon.kind === "percent" ? `${coupon.value}% off` : `${formatCurrency(coupon.value)} off`}</span><h3>{code}</h3><p>{coupon.kind === "percent" ? `Save up to ${formatCurrency(coupon.maximumDiscount)} on eligible orders.` : `Save ${formatCurrency(coupon.value)} on eligible orders.`}</p><Link className="button secondary" to="/cart">Use in cart</Link></article>
      ))}</div>
    </section>
  );
}

function AccountShopAgainSection({ orders, onAdd }) {
  const previousProducts = [];
  const seen = new Set();
  orders.forEach((order) => order.items.forEach((item) => {
    const key = `${item.id}-${item.selectedOption || ""}`;
    if (!seen.has(key)) {
      seen.add(key);
      previousProducts.push(item);
    }
  }));
  return (
    <section className="account-section account-shop-again">
      <div className="account-section-heading"><div><span className="eyebrow">Reorder favourites</span><h2>Shop Again</h2><p>Previously purchased products available from your order history.</p></div></div>
      {previousProducts.length ? <div className="account-reorder-grid">{previousProducts.map((item) => (
        <article key={`${item.id}-${item.selectedOption || ""}`}><ProductThumbnail product={item} placeholderClassName="product-photo product-photo-placeholder" /><div><h3>{item.name}</h3><p>{item.seller}</p><strong>{formatCurrency(item.price)}</strong><button type="button" className="button primary" onClick={() => onAdd(item, 1)}>Add to cart</button></div></article>
      ))}</div> : <AccountEmptyState icon="refresh" title="No previous purchases" text="Products from completed orders will appear here for quick reordering." action="Start shopping" actionTo="/shop" />}
    </section>
  );
}

function AccountImpactSection({ orders }) {
  const supportedStores = new Set(orders.flatMap((order) => order.items.map((item) => item.seller)).filter(Boolean));
  return (
    <section className="account-section account-impact">
      <div className="account-section-heading"><div><span className="eyebrow">Your local impact</span><h2>My Local Impact</h2><p>Unique local businesses supported through completed customer orders.</p></div></div>
      <div className="account-impact-value"><span>{supportedStores.size}</span><p>{supportedStores.size === 1 ? "local business supported" : "local businesses supported"}</p></div>
      {supportedStores.size ? <ul>{[...supportedStores].map((store) => <li key={store}><Icon name="store" size={17} />{store}</li>)}</ul> : <p className="account-muted">Complete an order to start building your local impact.</p>}
    </section>
  );
}

function AccountJourneySection({ orders }) {
  const timeline = orders.flatMap((order) => [
    { id: `${order.id}-placed`, date: order.placedAt, title: "Purchase placed", text: `Order ${order.orderNumber} · ${formatCurrency(order.summary?.total || 0)}` },
    { id: `${order.id}-delivery`, date: order.placedAt, title: "Delivery estimate", text: `Expected around ${getEstimatedDeliveryDate(5)}.` },
  ]).sort((a, b) => new Date(b.date) - new Date(a.date));
  return (
    <section className="account-section account-journey">
      <div className="account-section-heading"><div><span className="eyebrow">Your activity</span><h2>Shopping Journey</h2><p>A chronological timeline of purchases and delivery milestones.</p></div></div>
      {timeline.length ? <ol className="account-timeline">{timeline.map((item) => <li key={item.id}><span><Icon name="timeline" size={16} /></span><div><time>{new Date(item.date).toLocaleDateString("en-IN")}</time><h3>{item.title}</h3><p>{item.text}</p></div></li>)}</ol> : <AccountEmptyState icon="timeline" title="Your journey starts here" text="Purchase and delivery milestones will appear after your first order." />}
    </section>
  );
}

function AccountPreferencesSection({ user }) {
  const marketplace = useContext(MarketplaceDemoContext);
  const categories = marketplace.storefrontCategories;
  const storageKey = `genbazaar:shopping-preferences:${user.id}`;
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  });
  const [saved, setSaved] = useState(false);
  const [storageError, setStorageError] = useState("");
  const selectedCategories = Array.isArray(preferences.categories) ? preferences.categories : [];
  const notificationPreferences = preferences.notifications || {};

  function savePreferences(event) {
    event.preventDefault();
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
      setSaved(true);
      setStorageError("");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not save shopping preferences.");
    }
  }

  function toggleCategory(categoryName) {
    setSaved(false);
    setPreferences((current) => ({
      ...current,
      categories: selectedCategories.includes(categoryName)
        ? selectedCategories.filter((name) => name !== categoryName)
        : [...selectedCategories, categoryName],
    }));
  }

  return (
    <section className="account-section account-preferences">
      <div className="account-section-heading"><div><span className="eyebrow">Account settings</span><h2>Notification Preferences</h2><p>Choose favourite categories, language and the updates you would like to receive.</p></div></div>
      <form onSubmit={savePreferences}>
        <fieldset><legend>Favourite categories</legend><div className="account-category-options">{categories.map((category) => <label key={category.id}><input type="checkbox" checked={selectedCategories.includes(category.name)} onChange={() => toggleCategory(category.name)} />{category.name}</label>)}</div></fieldset>
        <label>Language<select value={preferences.language || "English"} onChange={(event) => { setSaved(false); setPreferences((current) => ({ ...current, language: event.target.value })); }}><option>English</option><option>Hindi</option><option>Telugu</option></select></label>
        <fieldset><legend>Notifications</legend><label><input type="checkbox" checked={Boolean(notificationPreferences.orders)} onChange={(event) => { setSaved(false); setPreferences((current) => ({ ...current, notifications: { ...notificationPreferences, orders: event.target.checked } })); }} />Order and delivery updates</label><label><input type="checkbox" checked={Boolean(notificationPreferences.offers)} onChange={(event) => { setSaved(false); setPreferences((current) => ({ ...current, notifications: { ...notificationPreferences, offers: event.target.checked } })); }} />Offers and savings</label><label><input type="checkbox" checked={Boolean(notificationPreferences.localStores)} onChange={(event) => { setSaved(false); setPreferences((current) => ({ ...current, notifications: { ...notificationPreferences, localStores: event.target.checked } })); }} />Local store updates</label></fieldset>
        <button type="submit" className="button primary">Save preferences</button>
        {saved && <p className="auth-otp-success" role="status">Preferences saved.</p>}
        {storageError && <p className="auth-feedback" role="alert">{storageError}</p>}
      </form>
    </section>
  );
}

function AccountNotificationsSection({ orders, user }) {
  return (
    <section className="account-section account-notifications">
      <div className="account-section-heading"><div><span className="eyebrow">Updates</span><h2>All Notifications</h2><p>Order, delivery, refund and offer notifications will appear here when a notification feed is connected.</p></div></div>
      <div className="account-payment-notice"><Icon name="bell" size={22} /><div><h3>Notification feed unavailable</h3><p>The current customer APIs do not provide notification records or read/unread state, so there are no notifications to mark as read.</p><Link className="text-link" to="/account#preferences">Manage notification preferences</Link></div></div>
    </section>
  );
}

function AccountReturnsSection({ orders = [], user }) {
  const orderSnapshot = useSyncExternalStore(orderTrackingService.subscribe, orderTrackingService.getSnapshot, orderTrackingService.getSnapshot);
  const customerOrders = useMemo(() => {
    const merged = new Map(orders.filter((order) => order.customerId === user?.id).map((order) => [order.id, order]));
    orderTrackingService.getOrders().filter((order) => order.customerId === user?.id)
      .forEach((order) => merged.set(order.id, { ...merged.get(order.id), ...order }));
    return [...merged.values()];
  }, [orders, orderSnapshot, user?.id]);
  const requests = customerOrders.filter((order) => order.customerId === user?.id
    && (order.returnStatus || order.returnRequestedAt || order.refundStatus || order.refunds?.length));
  return (
    <section className="account-section account-returns">
      <div className="account-section-heading"><div><span className="eyebrow">After-sales help</span><h2>Returns & Refunds</h2><p>Return and refund updates are shown only when recorded for your order.</p></div></div>
      {requests.length ? <div className="account-return-list">{requests.map((order) => {
        const refund = order.refunds?.[0] || order.refund || {};
        const stages = ["Refund Requested", "Request Under Review", "Refund Approved", "Refund Initiated", "Refund Completed"];
        const currentStatus = String(refund.status || order.refundStatus || "").toLowerCase().replaceAll("_", " ");
        const stageIndex = currentStatus.includes("completed") ? 4
          : currentStatus.includes("initiated") ? 3
            : currentStatus.includes("approved") ? 2
              : currentStatus.includes("review") ? 1
                : currentStatus.includes("requested") ? 0
                  : -1;
        const refundHistory = Array.isArray(refund.statusHistory) ? refund.statusHistory : Array.isArray(refund.history) ? refund.history : [];
        return <article className="account-return-card" key={order.id}>
          <header><div><span className="eyebrow">Order {order.orderNumber || order.id}</span><p>{order.returnReason || "Return reason not provided"}</p></div><strong>{order.returnStatus || "Return request recorded"}</strong></header>
          <p>Eligibility period: {order.returnEligibilityPeriodDays ? `${order.returnEligibilityPeriodDays} days` : "Not provided by the order service"}</p>
          <dl><div><dt>Refund amount</dt><dd>{refund.amount != null ? formatCurrency(Number(refund.amount)) : "Not available"}</dd></div><div><dt>Payment method</dt><dd>{refund.paymentMethod || order.paymentMethod || "Not available"}</dd></div><div><dt>Reference ID</dt><dd>{refund.referenceId || refund.providerRef || "Not available"}</dd></div><div><dt>Estimated completion</dt><dd>{refund.estimatedCompletionAt ? new Date(refund.estimatedCompletionAt).toLocaleDateString("en-IN") : "Not provided"}</dd></div></dl>
          {(order.refundStatus || refund.status) && <ol className="account-refund-timeline">{stages.map((stage, index) => {
            const event = refundHistory.find((entry) => String(entry.status || entry.key || "").toLowerCase().replaceAll("_", " ").includes(stage.toLowerCase().replace("refund ", "")));
            return <li className={index <= stageIndex ? "is-complete" : ""} key={stage}><span aria-hidden="true" /><div>{stage}{event?.at && <time>{new Date(event.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>}</div></li>;
          })}</ol>}
          <Link className="text-link" to={`/track-order/${encodeURIComponent(order.id)}`}>View order tracking</Link>
        </article>;
      })}</div> : <div className="account-payment-notice"><Icon name="refund" size={24} /><div><h3>No return or refund requests</h3><p>There are no return or refund records for your orders. The order service will show eligibility and request updates when those integrations are available.</p></div></div>}
      <div className="account-returns-actions"><Link className="button primary" to="/orders">Open My Orders</Link><Link className="button secondary" to={SUPPORT_ROUTE} state={createSupportState({ section: "contact", category: SUPPORT_CATEGORIES.refunds, subject: "Refund assistance" })}>Refund assistance</Link></div>
    </section>
  );
}

function AccountOverview({ user, profilePhoto, name, orders, wishlistEntries, onSelect }) {
  const followedStores = (() => {
    try {
      const value = JSON.parse(localStorage.getItem(`genbazaar:followed-stores:${user.id}`) || "[]");
      return Array.isArray(value) ? value.length : 0;
    } catch {
      return 0;
    }
  })();
  const customerOrders = orders.filter((order) => order.customerId === user.id);
  const quickActions = [
    ["orders", "My Orders", "package", "View purchases and delivery updates"],
    ["track-order", "Track Delivery", "navigation", "Follow available fulfilment updates"],
    ["addresses", "My Addresses", "map", "Manage saved delivery locations"],
    ["wishlist", "My Wishlist", "heart", "Open saved products"],
    ["savings", "My Savings", "spark", "See discounts and available offers"],
    ["local-stores", "My Local Stores", "store", "Follow your favourite businesses"],
    ["shop-again", "Shop Again", "refresh", "Reorder previous purchases"],
    ["returns", "Returns & Refunds", "refund", "Review return and refund help"],
    ["notifications", "Notifications", "bell", "See recent account updates"],
    ["reviews", "Reviews & Ratings", "review", "Manage product feedback"],
    ["shopping-preferences", "Shopping Preferences", "sliders", "Choose the catalogue you want to explore"],
    ["rewards-hub", "Rewards Hub", "gift", "Explore coins, vouchers and gifts"],
  ];
  return (
    <div className="account-overview">
      <section className="account-welcome">
        <div className="account-welcome-person">
          {profilePhoto ? <img src={profilePhoto} alt={`${name || "Customer"} profile`} /> : <span aria-hidden="true">{(name || "C").slice(0, 1).toUpperCase()}</span>}
          <div><span className="eyebrow">Personal Shopping Hub</span><h1>Welcome back, {name || "Customer"}</h1><p>Everything for your DailyMrt shopping journey in one place.</p></div>
        </div>
        <button type="button" className="button primary" onClick={() => onSelect("profile")}><Icon name="edit" size={16} />Edit profile</button>
      </section>
      <div className="account-stats">
        <article><Icon name="package" size={21} /><div><strong>{customerOrders.length}</strong><span>Total orders</span></div></article>
        <article><Icon name="heart" size={21} /><div><strong>{wishlistEntries.length}</strong><span>Saved products</span></div></article>
        <article><Icon name="store" size={21} /><div><strong>{followedStores}</strong><span>Followed local stores</span></div></article>
      </div>
      <Link className="account-scratch-card" to="/rewards">
        <span className="account-scratch-icon"><Icon name="gift" size={24} /></span>
        <span><strong>Rewards Hub</strong><small>Coins, vouchers, gift cards and more</small></span>
        <Icon name="arrow" size={18} />
      </Link>
      <section className="account-overview-section">
        <div className="account-section-heading"><div><span className="eyebrow">Quick access</span><h2>What would you like to do?</h2></div></div>
        <div className="account-quick-grid">{quickActions.map(([id, label, icon, text]) => (
          <button type="button" key={`${id}-${label}`} onClick={() => onSelect(id)}><span><Icon name={icon} size={21} /></span><div><strong>{label}</strong><small>{text}</small></div><Icon name="arrow" size={16} /></button>
        ))}</div>
      </section>
      <div className="account-overview-insights">
        <AccountImpactSection orders={customerOrders} />
        <AccountJourneySection orders={customerOrders} />
      </div>
    </div>
  );
}

function AccountProfileSection({
  user,
  name,
  email,
  phoneDigits,
  dateOfBirth,
  setDateOfBirth,
  profilePhoto,
  editingField,
  setEditingField,
  setName,
  setEmail,
  setPhoneDigits,
  setProfilePhoto,
  setPhotoError,
  setVerifiedEmail,
  verifiedEmail,
  normalizedEmail,
  profileError,
  profileFeedback,
  photoError,
  saveProfile,
  cancelProfileEdit,
  onUserUpdated,
  onSignOut,
  onSelect,
}) {
  function updatePhoto(event) {
    const file = event.target.files?.[0];
    setPhotoError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setPhotoError("Choose a JPG, PNG or WebP image smaller than 2 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const nextPhoto = String(reader.result || "");
      setProfilePhoto(nextPhoto);
      onUserUpdated({ ...user, profilePhoto: nextPhoto });
      setEditingField("");
    };
    reader.onerror = () => setPhotoError("Could not read the selected profile photo.");
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  const [firstName = "", ...lastNameParts] = name.trim().split(/\s+/);
  const lastName = lastNameParts.join(" ");
  const formattedDateOfBirth = dateOfBirth ? new Date(`${dateOfBirth}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "Not provided";
  return (
    <section className="account-section account-profile" id="profile">
      <div className="account-section-heading"><div><span className="eyebrow">Personal details</span><h2>Profile Information</h2><p>Review and update your customer details.</p></div>{!editingField && <button type="button" className="button primary" onClick={() => setEditingField("personal")}>Edit Profile</button>}</div>
      <div className="account-profile-hero">
        <div className="account-avatar-wrap">{profilePhoto ? <img src={profilePhoto} alt={`${name || "Customer"} profile`} /> : <span aria-hidden="true">{(name || "C").slice(0, 1).toUpperCase()}</span>}
          <label htmlFor="customer-profile-photo" className="account-avatar-upload" aria-label="Upload or change profile photo"><Icon name="camera" size={15} /><input id="customer-profile-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={updatePhoto} /></label>
        </div>
        <div><strong>{name || "Customer"}</strong><p>{email}</p><small>JPG, PNG or WebP, up to 2 MB</small></div>
      </div>
      {photoError && <p className="auth-feedback" role="alert">{photoError}</p>}
      {editingField === "personal" ? <form className="account-profile-rows account-profile-edit-form" onSubmit={saveProfile}>
        <label className="account-profile-row"><span>First name</span><input required autoComplete="given-name" value={firstName} onChange={(event) => setName([event.target.value, lastName].filter(Boolean).join(" "))} aria-label="First name" /></label>
        <label className="account-profile-row"><span>Last name</span><input autoComplete="family-name" value={lastName} onChange={(event) => setName([firstName, event.target.value].filter(Boolean).join(" "))} aria-label="Last name" /></label>
        <label className="account-profile-row"><span>Date of birth</span><input type="date" value={dateOfBirth} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setDateOfBirth(event.target.value)} aria-label="Date of birth" /></label>
        <div className="account-profile-row"><div><span>Gender</span><strong>Not provided · gender is not supported by the current customer profile API.</strong></div></div>
        <div className="account-form-actions"><button type="submit" className="button primary">Save Changes</button><button type="button" className="button secondary" onClick={cancelProfileEdit}>Cancel</button></div>
      </form> : null}
      {!editingField && <div className="account-profile-rows">
        <div className="account-profile-row"><div><span>First name</span><strong>{firstName || "Not provided"}</strong></div><div><span>Last name</span><strong>{lastName || "Not provided"}</strong></div>{!editingField && <button type="button" className="button primary" onClick={() => setEditingField("personal")}>Edit</button>}</div>
        <div className="account-profile-row"><div><span>Date of birth</span><strong>{formattedDateOfBirth}</strong></div>{!editingField && <button type="button" className="button primary" onClick={() => setEditingField("personal")}>Edit</button>}</div>
        <div className="account-profile-row"><div><span>Gender</span><strong>Not provided · profile API support unavailable</strong></div></div>
        <div className="account-profile-row"><div><span>Email address · {user.emailVerified ? "Verified" : "Not verified"}</span><strong>{email || "Not provided"}</strong></div>{!editingField && <button type="button" className="button primary" onClick={() => setEditingField("email")}>Edit</button>}</div>
        <div className="account-profile-row"><div><span>Mobile number · verification unavailable</span><strong>{phoneDigits ? `+91 ${phoneDigits}` : "Not provided"}</strong></div>{!editingField && <button type="button" className="button primary" onClick={() => setEditingField("phone")}>Edit</button>}</div>
      </div>}
      {editingField === "email" && <form className="account-profile-rows account-profile-edit-form" onSubmit={saveProfile}>
        <label className="account-profile-row"><span>Email address</span><input required type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); if (event.target.value.trim().toLowerCase() !== verifiedEmail) setVerifiedEmail(""); }} aria-label="Email address" /></label>
        {normalizedEmail !== user.email && <EmailOtpVerification key={normalizedEmail} email={email} verifiedEmail={verifiedEmail} onVerified={setVerifiedEmail} />}
        <div className="account-form-actions"><button type="submit" className="button primary">Save Changes</button><button type="button" className="button secondary" onClick={cancelProfileEdit}>Cancel</button></div>
      </form>}
      {editingField === "phone" && <div className="account-profile-row account-profile-edit-form"><div><span>Mobile number</span><div className="auth-phone-input"><span>+91</span><input type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} value={phoneDigits} onChange={(event) => setPhoneDigits(event.target.value.replace(/\D/g, "").slice(0, 10))} aria-label="Mobile number" /></div><small>Mobile changes are disabled until the customer API supports phone OTP verification.</small></div><div className="account-form-actions"><button type="button" className="button primary" disabled>Save Changes</button><button type="button" className="button secondary" onClick={cancelProfileEdit}>Cancel</button></div></div>}
      <div className="account-profile-faq"><h3>Profile FAQs</h3><details><summary>How can I update my name or date of birth?</summary><p>Choose Edit Profile, make your changes and save. These fields use the existing customer profile API.</p></details><details><summary>How do I change my email?</summary><p>A new email address must pass the existing email verification flow before it can be saved.</p></details><details><summary>Can I change my mobile number?</summary><p>Phone number changes require an OTP verification API, which is not available in the current customer service.</p></details></div>
      {profileError && <p className="auth-feedback" role="alert">{profileError}</p>}
      {profileFeedback && <p className="auth-otp-success" role="status">{profileFeedback}</p>}
      <div className="account-profile-secondary">
        <article><Icon name="map" size={20} /><div><h3>Saved addresses</h3><p>Manage delivery locations in a separate address panel.</p><button type="button" className="text-link account-profile-action account-profile-action-primary" onClick={() => onSelect("addresses")}>Manage addresses</button></div></article>
        <article><Icon name="shield" size={20} /><div><h3>Account security</h3><p>Use the existing password recovery flow to change account credentials.</p><Link className="text-link account-profile-action account-profile-action-primary" to="/forgot-password">Password recovery</Link></div></article>
        <article><Icon name="logout" size={20} /><div><h3>Sign out</h3><p>End this customer session securely.</p><button type="button" className="text-link account-profile-action account-profile-action-secondary" onClick={onSignOut}>Sign out</button></div></article>
      </div>
    </section>
  );
}

function Account({
  user,
  orders = [],
  onSignOut,
  onUserUpdated,
  wishlistEntries = [],
  setWishlistEntries,
  onAdd,
  onToggleWishlist,
}) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phoneDigits, setPhoneDigits] = useState((user?.phoneNumber || "").replace(/^\+91/, ""));
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || "");
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || "");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [editingField, setEditingField] = useState("");
  const [profileFeedback, setProfileFeedback] = useState("");
  const [profileError, setProfileError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const normalizedEmail = email.trim().toLowerCase();
  const accountTargets = ["overview", "profile", "addresses", "orders", "track-order", "returns", "security", "preferences", "shopping-preferences", "payments-upi", "payments-cards", "refund-history", "gift-cards", "coupons", "rewards", "rewards-hub", "vouchers", "referrals", "savings", "shop-again", "reviews", "notifications", "wishlist", "recently-viewed", "local-stores", "impact", "journey", "help-center", "support", "tickets", "faqs"];
  const activeSection = accountTargets.includes(location.hash.slice(1)) ? location.hash.slice(1) : "overview";

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setPhoneDigits((user?.phoneNumber || "").replace(/^\+91/, ""));
    setDateOfBirth(user?.dateOfBirth || "");
    setProfilePhoto(user?.profilePhoto || "");
  }, [user?.name, user?.email, user?.phoneNumber, user?.dateOfBirth, user?.profilePhoto]);

  useEffect(() => {
    if (location.hash === "#coupons" || location.hash === "#vouchers") {
      navigate("/vouchers", { replace: true });
    }
  }, [location.hash, navigate]);

  useEffect(() => {
    let active = true;
    if (!hasApiSession()) return () => { active = false; };
    getCustomerProfile()
      .then((profile) => {
        if (!active || !profile) return;
        const normalized = profile.user || profile;
        setName(normalized.name || user?.name || "");
        setEmail(normalized.email || user?.email || "");
        setPhoneDigits(String(normalized.phoneNumber || user?.phoneNumber || "").replace(/^\+91/, ""));
        setProfilePhoto(normalized.profilePhoto || user?.profilePhoto || "");
        onUserUpdated({ ...user, ...normalized });
      })
      .catch((error) => {
        if (active) setProfileError(error instanceof Error ? error.message : "Could not load the latest profile.");
      });
    return () => { active = false; };
  }, [user?.id]);

  if (user?.role !== "customer") {
    return <main className="inner-page"><div className="empty-state"><span className="eyebrow">Customer account</span><h1>Sign in to manage your profile</h1><p>Your profile and delivery addresses are available after signing in.</p><Link className="button primary" to="/login/customer">Customer sign in</Link><Link className="text-link" to="/register/customer">Create customer account</Link></div></main>;
  }

  async function saveProfile(event) {
    event.preventDefault();
    setProfileError("");
    setProfileFeedback("");
    if (normalizedEmail !== user.email && verifiedEmail !== normalizedEmail) {
      setProfileError("Verify the new email address before saving it.");
      return;
    }
    try {
      if (!hasApiSession()) {
        setProfileFeedback("Demo session: profile changes are kept in this browser session.");
        onUserUpdated({ ...user, name, email: normalizedEmail, phoneNumber: `+91${phoneDigits}`, dateOfBirth: dateOfBirth || null, profilePhoto });
        return;
      }
      if (editingField === "phone") {
        setProfileError("Mobile number changes require phone OTP verification, which is not supported by the customer API.");
        return;
      }
      const payload = editingField === "email"
        ? { email: normalizedEmail }
        : { name, dateOfBirth: dateOfBirth || null };
      const updated = await updateCustomerProfile(payload);
      const savedName = updated.name ?? name;
      const savedEmail = updated.email ?? email;
      const savedPhone = updated.phoneNumber ?? `+91${phoneDigits}`;
      setName(savedName);
      setEmail(savedEmail);
      setPhoneDigits(savedPhone.replace(/^\+91/, ""));
      setDateOfBirth(updated.dateOfBirth ?? dateOfBirth);
      setVerifiedEmail("");
      onUserUpdated({ ...user, ...updated, profilePhoto });
      setProfileFeedback("Profile updated.");
      setEditingField("");
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Could not update your profile.");
    }
  }

  function cancelProfileEdit() {
    setName(user.name || "");
    setEmail(user.email || "");
    setPhoneDigits((user.phoneNumber || "").replace(/^\+91/, ""));
    setDateOfBirth(user.dateOfBirth || "");
    setProfilePhoto(user.profilePhoto || "");
    setVerifiedEmail("");
    setProfileError("");
    setPhotoError("");
    setEditingField("");
  }

  function selectSection(id) {
    if (id === "rewards-hub") {
      navigate("/rewards");
      return;
    }
    if (id === "vouchers" || id === "coupons") {
      navigate("/vouchers");
      return;
    }
    if (id === "gift-cards") {
      navigate("/gift-cards");
      return;
    }
    if (id === "referrals") {
      navigate("/refer-and-earn");
      return;
    }
    if (id === "reward-history") {
      navigate("/reward-history");
      return;
    }
    if (id === "track-order") {
      navigate("/track-order");
      return;
    }
    if (id === "help-center" || id === "faqs") {
      navigate("/help-center", { state: { section: "faq" } });
      return;
    }
    if (id === "tickets") {
      navigate("/help-center", { state: { section: "recent" } });
      return;
    }
    navigate({ pathname: "/account", hash: `#${id}` });
  }

  return (
    <AccountLayout user={user} name={name} email={email} profilePhoto={profilePhoto} onSignOut={onSignOut} IconComponent={Icon}>
          {activeSection === "overview" && <AccountOverview user={user} profilePhoto={profilePhoto} name={name} orders={orders.filter((order) => order.customerId === user.id)} wishlistEntries={wishlistEntries} onSelect={selectSection} />}
          {activeSection === "profile" && <AccountProfileSection user={user} name={name} email={email} phoneDigits={phoneDigits} dateOfBirth={dateOfBirth} setDateOfBirth={setDateOfBirth} profilePhoto={profilePhoto} editingField={editingField} setEditingField={setEditingField} setName={setName} setEmail={setEmail} setPhoneDigits={setPhoneDigits} setProfilePhoto={setProfilePhoto} setPhotoError={setPhotoError} setVerifiedEmail={setVerifiedEmail} verifiedEmail={verifiedEmail} normalizedEmail={normalizedEmail} profileError={profileError} profileFeedback={profileFeedback} photoError={photoError} saveProfile={saveProfile} cancelProfileEdit={cancelProfileEdit} onUserUpdated={onUserUpdated} onSignOut={onSignOut} onSelect={selectSection} />}
          {activeSection === "addresses" && <AddressBookSection user={user} onUserUpdated={onUserUpdated} />}
          {activeSection === "orders" && <AccountOrdersSection orders={orders} user={user} onAdd={onAdd} />}
          {activeSection === "wishlist" && <AccountWishlistSection wishlistEntries={wishlistEntries} setWishlistEntries={setWishlistEntries} onAdd={onAdd} onToggleWishlist={onToggleWishlist} />}
          {activeSection === "recently-viewed" && <AccountRecentlyViewedSection user={user} onAdd={onAdd} />}
          {activeSection === "rewards" && <MyRewardsSection user={user} />}
          {activeSection === "savings" && <AccountSavingsSection orders={orders.filter((order) => order.customerId === user.id)} />}
          {activeSection === "local-stores" && <AccountLocalStoresSection user={user} />}
          {activeSection === "shop-again" && <AccountShopAgainSection orders={orders.filter((order) => order.customerId === user.id)} onAdd={onAdd} />}
          {activeSection === "impact" && <AccountImpactSection orders={orders.filter((order) => order.customerId === user.id)} />}
          {activeSection === "journey" && <AccountJourneySection orders={orders.filter((order) => order.customerId === user.id)} />}
          {activeSection === "shopping-preferences" && <ShoppingPreferencesSection />}
          {activeSection === "preferences" && <AccountPreferencesSection user={user} />}
          {activeSection === "notifications" && <AccountNotificationsSection />}
          {activeSection === "returns" && <AccountReturnsSection orders={orders} user={user} />}
          {activeSection === "reviews" && <AccountReviewsSection />}
          {activeSection === "payments-upi" && <AccountPaymentsSection type="upi" />}
          {activeSection === "payments-cards" && <AccountPaymentsSection type="cards" />}
          {activeSection === "refund-history" && <AccountPaymentsSection type="refunds" />}
          {activeSection === "gift-cards" && <AccountPaymentsSection type="gifts" />}
          {activeSection === "security" && <AccountSecuritySection user={user} onSignOut={onSignOut} />}
          {activeSection === "support" && <AccountSupportSection />}
          {activeSection === "overview" && <>
            <section className="panel" id="orders"><h2>Recent orders</h2>{orders.filter((order) => order?.customerId === user.id).length
              ? <div className="account-recent-orders">{orders.filter((order) => order?.customerId === user.id).slice(0, 2).map((order) => <article key={order.id}><div><b>{order.orderNumber || "Order"}</b><span>{order.placedAt ? new Date(order.placedAt).toLocaleDateString("en-IN") : "Date unavailable"}</span></div><OrderBreakdown summary={order.summary} /></article>)}<Link className="text-link" to="/orders">View all orders</Link></div>
              : <div className="empty-state compact"><p>No orders are available for this account.</p></div>}</section>
            <section className="panel" id="reviews"><h2>My reviews</h2><div className="empty-state compact"><p>No reviews are available for this account.</p></div></section>
          </>}
    </AccountLayout>
  );
}

function Workspace({ title, subtitle, role, nav, children, user, onSignOut }) {
  if (role === "seller") {
    return <SellerWorkspace title={title} subtitle={subtitle} children={children} user={user} onSignOut={onSignOut} />;
  }

  const activeUser = user?.role === role ? user : null;
  return (
    <main className={`workspace ${role}`}><aside className="workspace-sidebar"><Logo className="workspace-brand" /><h2>{role === "seller" ? "Seller portal" : role === "admin" ? "Admin portal" : "My account"}</h2><nav>{nav.map(([label, path]) => <NavLink key={label} to={path}>{label}</NavLink>)}</nav></aside><section className="workspace-main"><header><div><span className="eyebrow">{role} workspace</span><h1>{title}</h1><p>{subtitle}</p></div><div className="workspace-session">{activeUser ? <><span>Signed in as <b>{activeUser.name}</b></span><button className="button secondary" onClick={onSignOut}>Sign out</button></> : <><span>Preview mode · no sign-in required</span><Link to={`/login/${role}`}>Sign in</Link></>}</div></header>{children}</section></main>
  );
}

function SellerWorkspace({ title, subtitle, children, user, onSignOut }) {
  const location = useLocation();
  const sellerLanguage = getSellerLanguage(user?.id);
  const sellerNavLabels = SELLER_SELLER_NAV_LABELS[sellerLanguage] || SELLER_SELLER_NAV_LABELS.en;
  const isShopRoute = ["/seller/profile", "/seller/verification"].includes(location.pathname);
  const isMoreRoute = ["/seller/subscription", "/seller/healthcare", "/seller/settings", "/seller/returns", "/seller/offers", "/seller/reviews", "/seller/support"].includes(location.pathname);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [popover, setPopover] = useState("");
  const sellerName = user?.name?.trim() || "Seller";
  const initials = sellerName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  useEffect(() => {
    setMobileMenuOpen(false);
    setShopOpen(false);
    setMoreOpen(false);
    setPopover("");
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen && !popover) return;
    const dismiss = event => {
      if (event.key === "Escape") {
        closeNavigation();
        setPopover("");
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [mobileMenuOpen, popover]);

  function closeNavigation() {
    setMobileMenuOpen(false);
    setShopOpen(false);
    setMoreOpen(false);
  }

  function togglePopover(nextPopover) {
    closeNavigation();
    setPopover((current) => current === nextPopover ? "" : nextPopover);
  }

  return (
    <main className="workspace seller">
      <section className="workspace-main seller-main">
        <div className="seller-sticky-shell">
          <header className="seller-header">
            <div className="seller-header-brand">
              <button type="button" className="seller-menu-button" aria-label={mobileMenuOpen ? "Close seller menu" : "Open seller menu"} aria-controls="seller-primary-navigation" aria-expanded={mobileMenuOpen} onClick={() => { setPopover(""); setMobileMenuOpen((open) => !open); }}>
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
              <Logo className="seller-header-logo" to="/seller" ariaLabel="DailyMrt Seller Hub dashboard" />
              <span className="seller-header-divider" />
              <strong>Seller Hub</strong>
            </div>
            <div className="seller-header-actions">
              <div className="seller-header-popover-wrap">
                <button type="button" className={`seller-header-icon-button${popover === "notifications" ? " is-open" : ""}`} aria-label="Notifications" aria-expanded={popover === "notifications"} onClick={() => togglePopover("notifications")}>
                  <Bell size={20} /><span>Notifications</span>
                </button>
                {popover === "notifications" && <div className="seller-popover seller-notifications-popover" role="status">
                  <strong>Notifications</strong><p>Notifications aren't connected yet. New updates will appear here when available.</p>
                </div>}
              </div>
              <div className="seller-header-popover-wrap">
                <button type="button" className={`seller-account-button${popover === "account" ? " is-open" : ""}`} aria-label={`Account: ${sellerName}`} aria-expanded={popover === "account"} onClick={() => togglePopover("account")}>
                  <span className="seller-avatar" aria-hidden="true">{initials}</span>
                  <span className="seller-account-name">{sellerName}</span>
                  <ChevronDown size={17} />
                </button>
                {popover === "account" && <div className="seller-popover seller-account-popover">
                  <div className="seller-account-summary"><span className="seller-avatar" aria-hidden="true">{initials}</span><div><strong>{sellerName}</strong><span>{user?.email || "Seller account"}</span></div></div>
                  <NavLink to="/seller/profile" onClick={() => setPopover("")}><Store size={17} />Business profile</NavLink>
                  <NavLink to="/seller/settings" onClick={() => setPopover("")}><Settings size={17} />Settings</NavLink>
                  {user?.role === "seller"
                    ? <button type="button" onClick={onSignOut}><Icon name="logout" size={17} />Sign out</button>
                    : <Link to="/login/seller" onClick={() => setPopover("")}><UserRound size={17} />Seller sign in</Link>}
                </div>}
              </div>
            </div>
          </header>
          <nav className={`seller-top-nav${mobileMenuOpen ? " is-open" : ""}`} id="seller-primary-navigation" aria-label="Seller primary navigation">
            <NavLink to="/seller" end onClick={closeNavigation} className={({ isActive }) => `seller-top-nav-link${isActive ? " is-active" : ""}`}>
              <House size={19} /><span>{sellerNavLabels.home}</span>
            </NavLink>
            <div className={`seller-top-nav-group${isShopRoute ? " is-current" : ""}`}>
              <button type="button" className="seller-top-nav-link" aria-expanded={shopOpen} onClick={() => { setMoreOpen(false); setShopOpen((open) => !open); }}>
                <Store size={19} /><span>{sellerNavLabels.shop}</span><ChevronDown size={16} className={shopOpen ? "is-open" : ""} />
              </button>
              {shopOpen && <div className="seller-top-nav-dropdown" role="group" aria-label="My Shop pages">
                <NavLink to="/seller/profile" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Business profile</NavLink>
                <NavLink to="/seller/verification" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Verification</NavLink>
              </div>}
            </div>
            <NavLink to="/seller/products" onClick={closeNavigation} className={({ isActive }) => `seller-top-nav-link${isActive ? " is-active" : ""}`}>
              <Package size={19} /><span>{sellerNavLabels.products}</span>
            </NavLink>
            <NavLink to="/seller/products/new" onClick={closeNavigation} className="seller-top-nav-link seller-compact-add">
              <PackagePlus size={19} /><span>Add Product</span>
            </NavLink>
            <NavLink to="/seller/inventory" onClick={closeNavigation} className={({ isActive }) => `seller-top-nav-link${isActive ? " is-active" : ""}`}>
              <Boxes size={19} /><span>{sellerNavLabels.stock}</span>
            </NavLink>
            <NavLink to="/seller/orders" onClick={closeNavigation} className={({ isActive }) => `seller-top-nav-link${isActive ? " is-active" : ""}`}>
              <ClipboardList size={19} /><span>{sellerNavLabels.orders}</span>
            </NavLink>
            <NavLink to="/seller/money" onClick={closeNavigation} className={({ isActive }) => `seller-top-nav-link${isActive ? " is-active" : ""}`}>
              <Wallet size={19} /><span>{sellerNavLabels.money}</span>
            </NavLink>
            <div className={`seller-top-nav-group${isMoreRoute ? " is-current" : ""}`}>
              <button type="button" className="seller-top-nav-link" aria-expanded={moreOpen} onClick={() => { setShopOpen(false); setMoreOpen((open) => !open); }}>
                <MoreHorizontal size={19} /><span>{sellerNavLabels.more}</span><ChevronDown size={16} className={moreOpen ? "is-open" : ""} />
              </button>
              {moreOpen && <div className="seller-top-nav-dropdown" role="group" aria-label="More seller pages">
                <NavLink to="/seller/subscription" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Subscription</NavLink>
                <NavLink to="/seller/healthcare" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Healthcare demo</NavLink>
                <NavLink to="/seller/settings" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Settings</NavLink>
                <NavLink to="/seller/returns" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Returns &amp; Refunds</NavLink>
                <NavLink to="/seller/offers" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Offers &amp; Promotions</NavLink>
                <NavLink to="/seller/reviews" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Reviews</NavLink>
                <NavLink to="/seller/support" onClick={closeNavigation} className={({ isActive }) => isActive ? "is-active" : ""}>Seller Support</NavLink>
              </div>}
            </div>
          </nav>
        </div>
        <div className="seller-workspace-layout">
          <aside className="seller-sidebar" aria-label="Seller dashboard navigation">
            <span className="seller-sidebar-heading">SELLER TOOLS</span>
            <nav>
              {[
                ["/seller", "Dashboard", House, true],
                ["/seller/products", "My Products", Package],
                ["/seller/products/new", "Add Product", PackagePlus, true],
                ["/seller/inventory", "Inventory", Boxes],
                ["/seller/orders", "Orders", ClipboardList],
                ["/seller/returns", "Returns & Refunds", RotateCcw],
                ["/seller/money", "Earnings & Settlements", Wallet],
                ["/seller/offers", "Offers & Promotions", BadgePercent],
                ["/seller/reviews", "Reviews", Star],
                ["/seller/profile", "Store Settings", Store],
                ["/seller/support", "Seller Support", CircleHelp],
              ].map(([to, label, ItemIcon, exact]) => <NavLink key={to} to={to} end={Boolean(exact)} className={({ isActive }) => {
                const editingProduct = to === "/seller/products" && location.pathname.startsWith("/seller/products/") && location.pathname !== "/seller/products/new";
                return `seller-sidebar-link${isActive || editingProduct ? " is-active" : ""}`;
              }}>
                <ItemIcon size={18} /><span>{label}</span>
              </NavLink>)}
            </nav>
            <button type="button" className="seller-sidebar-logout" onClick={onSignOut}><Power size={18} /><span>Logout</span></button>
          </aside>
          <div className="seller-workspace-main-column">
            <div className="seller-page-body">
              <div className="seller-page-heading">
                <div><span className="seller-page-eyebrow">Seller workspace</span><h1>{title}</h1><p>{subtitle}</p></div>
                {user?.role !== "seller" && <Link className="seller-sign-in-link" to="/login/seller">Seller sign in</Link>}
              </div>
              {children}
            </div>
          </div>
        </div>
      </section>

      <nav className="seller-mobile-nav" aria-label="Seller quick navigation">
        <NavLink to="/seller" end className={({ isActive }) => `seller-mobile-nav-link${isActive ? " is-active" : ""}`}><House size={20} /><span>{sellerNavLabels.home}</span></NavLink>
        <NavLink to="/seller/products" className={({ isActive }) => `seller-mobile-nav-link${isActive ? " is-active" : ""}`}><Package size={20} /><span>{sellerNavLabels.products}</span></NavLink>
        <NavLink to="/seller/orders" className={({ isActive }) => `seller-mobile-nav-link${isActive ? " is-active" : ""}`}><ClipboardList size={20} /><span>{sellerNavLabels.orders}</span></NavLink>
        <NavLink to="/seller/money" className={({ isActive }) => `seller-mobile-nav-link${isActive ? " is-active" : ""}`}><Wallet size={20} /><span>{sellerNavLabels.money}</span></NavLink>
        <button type="button" className="seller-mobile-nav-link" aria-expanded={mobileMenuOpen} onClick={() => { setPopover(""); setMobileMenuOpen((open) => !open); }}><MoreHorizontal size={20} /><span>{sellerNavLabels.more}</span></button>
      </nav>
    </main>
  );
}

function PrescriptionHistory({ user, requests, onSignOut }) {
  if (user?.role !== "customer") return <main className="inner-page"><div className="empty-state"><h1>Sign in to view prescriptions</h1><p>Prescription demo requests are associated with your customer session.</p><Link className="button primary" to="/login/customer" state={{ returnTo: "/prescriptions" }}>Customer sign in</Link></div></main>;
  const mine = requests.filter((item) => item.customerId === user.id);
  return <Workspace title="My prescriptions" subtitle="View mock prescription requests" role="customer" nav={CUSTOMER_NAV} user={user} onSignOut={onSignOut}>
    <section className="panel prescription-demo-banner"><h2>Demo workflow only</h2><p>No real prescription files or patient information are accepted or stored. Every review status is simulated. No real medicine can be purchased or dispensed through this demo.</p></section>
    {mine.length ? <div className="prescription-request-list">{mine.map((item) => <article className="panel prescription-request-card" key={item.id}><header><div><span className="eyebrow">{item.reference}</span><h2>{item.productName}</h2></div><span className="prescription-status">{item.status}</span></header><p>Submitted {new Date(item.createdAt).toLocaleString("en-IN")} · Fictional preview only</p>{item.approvedQuantity && <p>Simulated quantity: {item.approvedQuantity}</p>}{item.feedback && <p>{item.feedback}</p>}<small>Status is not an actual pharmacist decision.</small></article>)}</div> : <section className="panel"><div className="empty-state compact"><p>No mock requests submitted yet. Start from a prescription-required demo product.</p><Link className="button secondary" to="/healthcare">Browse healthcare</Link></div></section>}
  </Workspace>;
}

function SellerHealthcareDemo({ products, requests, user }) {
  const rx = products.filter((item) => item.categoryId === HEALTHCARE_CATEGORY_ID && item.prescriptionRequired);
  return <div className="seller-healthcare-demo"><section className="panel prescription-demo-banner"><h2>Unverified demo storefront</h2><p>Healthcare sellers remain unverified. These listings cannot be published or sold. Prescription request statuses are simulated and sellers cannot approve prescriptions.</p></section><section className="panel"><h2>Sample Rx listings</h2>{rx.length ? rx.map((item) => <p key={item.id}>{item.name} · Draft / demo only</p>) : <p>Pharmacy specific production data is not connected. Sample listings remain unavailable.</p>}</section><section className="panel"><h2>Mock prescription requests</h2>{requests.length ? requests.map((item) => <p key={item.id}>{item.reference} · {item.productName} · {item.status} (simulated)</p>) : <p>No mock requests yet.</p>}</section></div>;
}

function SellerInventoryManagement({ user }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [drafts, setDrafts] = useState({});
  const [operations, setOperations] = useState({});
  const [updating, setUpdating] = useState("");

  useEffect(() => {
    let active = true;
    if (user?.role !== "seller" || !hasApiSession()) {
      setLoading(false);
      setError("Sign in with a backend seller account to manage inventory.");
      return undefined;
    }
    getSellerInventory()
      .then((inventory) => {
        if (active) setItems(Array.isArray(inventory) ? inventory : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load inventory.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, user?.role]);

  async function saveQuantity(item) {
    setError("");
    setMessage("");
    try {
      const input = buildInventoryUpdate(
        drafts[item.productId] ?? item.quantity,
        operations[item.productId] ?? "set",
      );
      setUpdating(item.productId);
      const updated = await updateSellerInventoryItem(item.productId, input);
      setItems((current) => current.map((entry) =>
        entry.productId === item.productId ? updated : entry
      ));
      setMessage(`${item.name} stock updated.`);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update stock.");
    } finally {
      setUpdating("");
    }
  }

  if (user?.role !== "seller") {
    return <section className="panel"><h2>Inventory</h2><p>Sign in as a seller to manage inventory.</p><Link className="button primary" to="/login/seller">Seller sign in</Link></section>;
  }

  return (
    <section className="panel table-panel">
      <div className="panel-head"><h2>Your inventory</h2></div>
      {loading && <p role="status">Loading inventory…</p>}
      {error && <p className="seller-form-error" role="alert">{error}</p>}
      {message && <p className="seller-form-success" role="status">{message}</p>}
      {!loading && !error && items.length === 0 && <div className="empty-state compact"><p>No products are available for inventory management.</p></div>}
      {!loading && items.length > 0 && (
        <div className="responsive-table">
          <table>
            <thead><tr><th>Product</th><th>Stock</th><th>Status</th><th>Update stock</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId}>
                  <td><div className="seller-inventory-product"><ProductThumbnail product={item} placeholderClassName="seller-inventory-image" /><div><strong>{item.name}</strong><small>{item.seller}</small></div></div></td>
                  <td><strong>{item.availableQuantity}</strong><small> of {item.quantity} available · {item.reserved} reserved</small></td>
                  <td><Badge tone={item.stockStatus === "in_stock" ? "approved" : item.stockStatus === "low_stock" ? "pending" : "rejected"}>{item.stockStatus === "low_stock" ? "Low stock" : item.stockStatus === "out_of_stock" ? "Out of stock" : "In stock"}</Badge></td>
                  <td>
                    <div className="seller-inventory-update">
                      <select aria-label={`Stock update operation for ${item.name}`} value={operations[item.productId] ?? "set"} onChange={(event) => setOperations((current) => ({ ...current, [item.productId]: event.target.value }))}>
                        <option value="set">Set quantity</option>
                        <option value="increase">Increase by</option>
                        <option value="decrease">Reduce by</option>
                      </select>
                      <input aria-label={`Stock quantity for ${item.name}`} type="number" min="0" max="2147483647" step="1" value={drafts[item.productId] ?? item.quantity} onChange={(event) => setDrafts((current) => ({ ...current, [item.productId]: event.target.value }))} />
                      <Button variant="secondary" disabled={updating === item.productId} onClick={() => saveQuantity(item)}>{updating === item.productId ? "Updating…" : "Update"}</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function SellerDashboard({ user, onSignOut }) {
  const submission = useSellerSubmissions().find((item) => item.sellerId === user?.id);
  const licenceStatus = getLicenceExpiryStatus(submission?.healthFields?.licenceValidityDate);
  if (user?.role !== "seller") {
    return <Navigate to="/login/seller" replace state={{ message: "Sign in with your seller account to continue.", returnTo: "/seller" }} />;
  }
  if (user.verificationStatus !== "approved") {
    return <main className="auth-page auth-page-seller"><section className="auth-panel"><h2>Seller dashboard access is pending</h2><p>Complete the required seller verification and wait for admin approval before managing your shop.</p><Link className="button primary" to="/seller/verification">Continue your seller application</Link></section></main>;
  }

  return (
    <Workspace
      title="Your dashboard"
      subtitle="A clear view of your shop and business performance"
      role="seller"
      user={user}
      onSignOut={onSignOut}
    >
      <SellerDashboardPage user={user} licenceStatus={licenceStatus} />
    </Workspace>
  );
}

function SellerOrderManagement({ user }) {
  return isBackendSession()
    ? <SellerOrdersPortal />
    : <DemoSellerOrderManagement user={user} />;
}

function DemoSellerOrderManagement({ user }) {
  const snapshot = useSyncExternalStore(orderTrackingService.subscribe, orderTrackingService.getSnapshot, orderTrackingService.getSnapshot);
  const allOrders = useMemo(() => orderTrackingService.getOrders(), [snapshot]);
  const location = useLocation();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [packingOpen, setPackingOpen] = useState(null);
  const [pickupOpen, setPickupOpen] = useState(null);

  function normalizedStatus(order) {
    const status = String(order.fulfilmentStatus || order.status || "confirmed").toLowerCase();
    if (status.includes("cancel")) return "cancelled";
    if (status.includes("return")) return "returns";
    if (status.includes("deliver")) return "delivered";
    if (status.includes("out")) return "out";
    if (status.includes("ready")) return "ready";
    if (status.includes("collect")) return "ready";
    if (status.includes("ship")) return "shipped";
    if (status.includes("pack")) return "packed";
    if (status.includes("process") || status.includes("prepar")) return "preparing";
    if (status.includes("confirm") || status.includes("placed") || status.includes("pending") || status.includes("new")) return "new";
    return "new";
  }

  function update(order, nextStatus, reason = "") {
    setFeedback("");
    try {
      orderTrackingService.updateOrderStatus(order.id, nextStatus, reason, user);
      setConfirmAction(null);
      setRejectionReason("");
      setFeedback(nextStatus === "cancelled"
        ? `Demo order ${order.orderNumber || ""} was rejected and marked cancelled.`
        : `Demo order ${order.orderNumber || ""} moved to ${nextStatus === "ready" ? "Ready for Pickup" : nextStatus === "packed" ? "Packed" : nextStatus === "confirmed" ? "Confirmed" : "Preparing"}.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not update the demo order.");
    }
  }

  const ownOrders = getOrdersForSeller(allOrders, user);
  const orderIdFromPath = location.pathname.match(/^\/seller\/orders\/([^/?]+)$/)?.[1];
  const selectedOrder = orderIdFromPath ? ownOrders.find((order) => order.id === orderIdFromPath || order.orderNumber === orderIdFromPath) : null;

  if (selectedOrder) {
    return <SellerOrderDetails order={selectedOrder} onBack={() => navigate("/seller/orders")} />;
  }

  const counts = ownOrders.reduce((result, order) => {
    const status = normalizedStatus(order);
    if (status === "new") result.new += 1;
    if (["preparing", "packed", "shipped"].includes(status)) result.preparing += 1;
    if (status === "ready") result.ready += 1;
    if (status === "delivered") result.delivered += 1;
    return result;
  }, { new: 0, preparing: 0, ready: 0, delivered: 0 });

  const filteredOrders = ownOrders.filter((order) => {
    const status = normalizedStatus(order);
    const tabMatches = activeTab === "all"
      || (activeTab === "preparing" && ["preparing", "packed", "shipped"].includes(status))
      || (activeTab === "returns" && status === "returns")
      || status === activeTab;
    const statusMatches = !statusFilter
      || (statusFilter === "preparing" && ["preparing", "packed", "shipped"].includes(status))
      || status === statusFilter;
    const query = search.trim().toLowerCase();
    const searchable = [order.orderNumber, order.customerName, order.deliveryCity, order.address, ...(order.items || []).map((item) => `${item.name} ${item.productCode || ""} ${item.selectedOption || ""}`)].filter(Boolean).join(" ").toLowerCase();
    const placed = order.placedAt ? new Date(order.placedAt) : null;
    return tabMatches && statusMatches && (!query || searchable.includes(query))
      && (!dateFrom || (placed && placed >= new Date(`${dateFrom}T00:00:00`)))
      && (!dateTo || (placed && placed <= new Date(`${dateTo}T23:59:59`)));
  });

  const tabs = [
    ["all", "All Orders", ownOrders.length],
    ["new", "New Orders", counts.new],
    ["preparing", "Preparing", counts.preparing],
    ["ready", "Ready for Pickup", counts.ready],
    ["out", "Out for Delivery", ownOrders.filter((order) => normalizedStatus(order) === "out").length],
    ["delivered", "Delivered", counts.delivered],
    ["cancelled", "Cancelled", ownOrders.filter((order) => normalizedStatus(order) === "cancelled").length],
    ["returns", "Returns", ownOrders.filter((order) => normalizedStatus(order) === "returns").length],
  ];

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setDateFrom("");
    setDateTo("");
    setActiveTab("all");
  }

  return <section className="seller-orders-page">
    <div className="seller-orders-demo-note" role="note"><CircleHelp size={18} /><p>Only browser-demo orders with an explicit matching seller account ID are shown. Live seller order feeds and logistics updates are not connected.</p></div>
    {feedback && <div className="seller-orders-feedback" role="status"><CheckCircle2 size={18} /><p>{feedback}</p><button type="button" aria-label="Dismiss message" onClick={() => setFeedback("")}>×</button></div>}
    <div className="seller-orders-summary-grid" aria-label="Order summary">
      {[["New Orders", counts.new, PackagePlus, "orange"],["Preparing Orders", counts.preparing, Package, "blue"],["Ready for Pickup", counts.ready, ClipboardList, "lavender"],["Delivered Orders", counts.delivered, CheckCircle2, "green"]].map(([label, count, SummaryIcon, tone]) => <article className={`seller-orders-summary-card tone-${tone}`} key={label}><span><SummaryIcon size={21} /></span><div><small>{label}</small><strong>{count}</strong></div></article>)}
    </div>

    <section className="seller-orders-list-panel">
      <div className="seller-orders-list-heading"><div><span>Order management</span><h2>Customer orders</h2></div><Button variant="secondary" onClick={() => setFeedback(`Orders refreshed — ${ownOrders.length} matching order${ownOrders.length === 1 ? "" : "s"} found.`)}><RefreshCw size={16} />Refresh Orders</Button></div>
      <div className="seller-orders-tools">
        <label className="seller-orders-search"><Search size={19} /><span className="sr-only">Search orders</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order ID, customer or product" /></label>
        <label className="seller-orders-date-filter"><span>From</span><input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
        <label className="seller-orders-date-filter"><span>To</span><input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
        <label className="seller-orders-status-filter"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="new">New</option><option value="preparing">Preparing</option><option value="ready">Ready for Pickup</option><option value="out">Out for Delivery</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option><option value="returns">Returns</option></select></label>
      </div>
      <div className="seller-orders-tabs" role="group" aria-label="Filter by order status">
        {tabs.map(([key, label, count]) => <button type="button" key={key} aria-pressed={activeTab === key} className={activeTab === key ? "is-active" : ""} onClick={() => setActiveTab(key)}>{label}<span>{count}</span></button>)}
      </div>

      {ownOrders.length === 0
        ? <div className="seller-orders-empty"><span className="seller-orders-empty-bag"><ShoppingBagIllustration /></span><h3>Your customer orders will appear here.</h3><p>When a customer places an order for a product you sell, it will show in this list.</p><Link to="/seller/products" className="seller-orders-products-link">View My Products<ChevronRight size={17} /></Link></div>
        : filteredOrders.length === 0
          ? <div className="seller-orders-empty seller-orders-no-match"><span><Search size={27} /></span><h3>No orders match these filters</h3><p>Try another search, date range or status.</p><Button variant="secondary" onClick={clearFilters}>Clear filters</Button></div>
          : <div className="seller-orders-card-grid">{filteredOrders.map((order) => {
            const status = normalizedStatus(order);
            const pickup = order.deliveryOption === "pickup";
            const firstItem = order.items?.[0];
            const itemName = firstItem?.name || "Product unavailable";
            const sizeColour = [firstItem?.selectedOption, firstItem?.fashionAttributes?.fashionSizes ? `Size: ${firstItem.fashionAttributes.fashionSizes}` : "", firstItem?.fashionAttributes?.fashionColors ? `Colour: ${firstItem.fashionAttributes.fashionColors}` : ""].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(" · ");
            const itemImage = firstItem?.image || firstItem?.photos?.find((photo) => photo.id === firstItem.primaryPhotoId)?.src || firstItem?.photos?.[0]?.src;
            const amount = Number(order.summary?.grandTotal ?? order.summary?.total ?? order.items?.reduce((total, item) => total + Number(item.price || 0) * Number(item.quantity || 0), 0) ?? 0);
            return <article className="seller-order-card" key={order.id}>
              <header className="seller-order-card-header"><div><span>Order ID</span><strong>{order.orderNumber || order.id}</strong></div><span className={`seller-order-status status-${status}`}>{status === "new" ? "New Order" : status === "ready" ? "Ready for Pickup" : status === "out" ? "Out for Delivery" : status === "cancelled" ? "Cancelled" : ["preparing","packed","shipped"].includes(status) ? "Preparing" : status === "delivered" ? "Delivered" : "In Progress"}</span></header>
              <div className="seller-order-card-meta"><time>{order.placedAt ? new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Date unavailable"}</time><span>{pickup ? "Customer pickup" : "Seller delivery"}</span></div>
              <div className="seller-order-product"><span className="seller-order-product-image">{itemImage ? <img src={itemImage} alt="" /> : <Package size={26} />}</span><div><h3>{itemName}{order.items?.length > 1 ? ` +${order.items.length - 1} more` : ""}</h3>{sizeColour && <p>{sizeColour}</p>}<small>Quantity: {order.items?.reduce((total, item) => total + Number(item.quantity || 0), 0) || 0}</small></div></div>
              <div className="seller-order-detail-grid"><div><span>Order amount</span><strong>{amount > 0 ? formatCurrency(amount) : "Amount unavailable"}</strong></div><div><span>Payment</span><strong>{order.paymentStatus || "Status unavailable"}</strong></div><div><span>Customer</span><strong>{order.customerName || "Name unavailable"}</strong></div><div><span>Delivery locality</span><strong>{[order.deliveryCity, order.pincode].filter(Boolean).join(" · ") || "Locality unavailable"}</strong></div></div>
              <div className="seller-order-card-actions">
                {status === "new" && <><Button onClick={() => setConfirmAction({ type: "accept", order })}><Check size={17} />{String(order.fulfilmentStatus || order.status || "").toLowerCase().includes("place") ? "Confirm Order" : "Start Preparing"}</Button><Button variant="secondary" onClick={() => { setRejectionReason(""); setConfirmAction({ type: "reject", order }); }}><X size={17} />Reject Order</Button></>}
                {status === "preparing" && <><Button variant="secondary" onClick={() => setPackingOpen(order)}><ClipboardList size={16} />View Packing Details</Button>{pickup ? <Button onClick={() => setConfirmAction({ type: "ready", order })}><CheckCircle2 size={16} />Mark Ready for Pickup</Button> : <Button onClick={() => setConfirmAction({ type: "packed", order })}><Boxes size={16} />Mark Packed</Button>}</>}
                {status === "packed" && <><Button variant="secondary" onClick={() => setPackingOpen(order)}><ClipboardList size={16} />View Packing Details</Button><Button variant="secondary" disabled title="Carrier pickup updates are not connected."><Truck size={16} />Carrier pickup unavailable</Button></>}
                {status === "ready" && <><Button variant="secondary" onClick={() => setPickupOpen(order)}><ReceiptText size={16} />View Pickup Details</Button><Button variant="secondary" onClick={() => setPickupOpen(order)}><Truck size={16} />Delivery Partner</Button></>}
                {status === "out" && <Button variant="secondary" onClick={() => navigate(`/track-order/${encodeURIComponent(order.id)}`)}><Truck size={16} />Track Delivery</Button>}
                {status === "delivered" && <><Button variant="secondary" onClick={() => navigate(`/seller/orders/${encodeURIComponent(order.id)}`)}><ReceiptText size={16} />View Order Summary</Button><Button variant="secondary" onClick={() => navigate(`/seller/orders/${encodeURIComponent(order.id)}`)}><IndianRupee size={16} />View Invoice</Button></>}
                {status === "cancelled" && <Button variant="secondary" onClick={() => setConfirmAction({ type: "cancellation", order })}><CircleHelp size={16} />View Cancellation Reason</Button>}
                {status === "returns" && <Button variant="secondary" onClick={() => navigate(`/seller/orders/${encodeURIComponent(order.id)}`)}><RotateCcw size={16} />View Return Details</Button>}
                <Link className="seller-order-details-link" to={`/seller/orders/${encodeURIComponent(order.id)}`}>View Order Details<ChevronRight size={16} /></Link>
              </div>
            </article>;
          })}</div>}
    </section>
    <Modal open={Boolean(confirmAction)} onClose={() => { setConfirmAction(null); setRejectionReason(""); }} title={confirmAction?.type === "reject" ? "Reject this order?" : confirmAction?.type === "cancellation" ? "Cancellation reason" : confirmAction?.type === "ready" ? "Mark order ready for pickup?" : confirmAction?.type === "packed" ? "Mark order packed?" : "Accept this order?"}>
      {confirmAction && <>
        {confirmAction.type === "cancellation"
          ? <div className="seller-order-confirmation-copy"><p>{confirmAction.order.cancellationReason || "No cancellation reason was recorded in this demo."}</p></div>
          : confirmAction.type === "reject"
            ? <form className="seller-order-reject-form" onSubmit={(event) => {
              event.preventDefault();
              if (!rejectionReason.trim()) {
                setFeedback("Enter a clear reason before rejecting this demo order.");
                return;
              }
              update(confirmAction.order, "cancelled", rejectionReason.trim());
            }}>
              <p>Choose a clear reason. This only rejects the shared browser-demo order.</p>
              <label htmlFor="seller-order-rejection">Reason<textarea id="seller-order-rejection" rows={3} maxLength={240} value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} placeholder="Example: Item is not available" required /></label>
              <div className="seller-order-modal-actions"><Button type="button" variant="secondary" onClick={() => setConfirmAction(null)}>Cancel</Button><Button type="submit">Reject Demo Order</Button></div>
            </form>
            : <div className="seller-order-confirmation-copy"><p>{confirmAction.type === "accept"
              ? `${String(confirmAction.order.fulfilmentStatus || confirmAction.order.status || "").toLowerCase().includes("place") ? "Confirm" : "Start preparing"} ${confirmAction.order.orderNumber || "this order"}? This is a demo status update.`
              : confirmAction.type === "ready"
                ? "Mark this pickup order as ready? Actual pickup confirmation must come from the authorized pickup or customer flow."
                : "Mark this delivery order as packed? This does not create a real shipment."}</p><div className="seller-order-modal-actions"><Button type="button" variant="secondary" onClick={() => setConfirmAction(null)}>Cancel</Button><Button onClick={() => update(confirmAction.order, confirmAction.type === "accept" ? (String(confirmAction.order.fulfilmentStatus || confirmAction.order.status || "").toLowerCase().includes("place") ? "confirmed" : "preparing") : confirmAction.type === "ready" ? "ready" : "packed")}>{confirmAction.type === "accept" ? (String(confirmAction.order.fulfilmentStatus || confirmAction.order.status || "").toLowerCase().includes("place") ? "Confirm Demo Order" : "Start Preparing") : confirmAction.type === "ready" ? "Mark Ready" : "Mark Packed"}</Button></div></div>}
      </>}
    </Modal>
    <Modal open={Boolean(packingOpen)} onClose={() => setPackingOpen(null)} title="Packing details">
      {packingOpen && <div className="seller-order-info-modal"><p className="seller-order-modal-product-name"><strong>{packingOpen.items?.map((item) => item.name).join(", ") || "Products unavailable"}</strong></p><dl><div><dt>Item quantity</dt><dd>{packingOpen.items?.reduce((total, item) => total + Number(item.quantity || 0), 0) || 0}</dd></div><div><dt>Packing instructions</dt><dd>{packingOpen.packingInstructions || "Pack safely and check the item, quantity and customer address."}</dd></div><div><dt>Delivery type</dt><dd>{packingOpen.deliveryOption === "pickup" ? "Customer pickup" : "Seller delivery"}</dd></div></dl><div className="seller-order-modal-actions"><Button onClick={() => setPackingOpen(null)}>Close</Button></div></div>}
    </Modal>
    <Modal open={Boolean(pickupOpen)} onClose={() => setPickupOpen(null)} title="Pickup and delivery information">
      {pickupOpen && <div className="seller-order-info-modal"><dl><div><dt>Pickup status</dt><dd>{normalizedStatus(pickupOpen) === "ready" ? "Ready for demo pickup" : "Pickup information pending"}</dd></div><div><dt>Tracking ID</dt><dd>{pickupOpen.trackingId || "Not available"}</dd></div><div><dt>Delivery partner</dt><dd>{pickupOpen.deliveryPartner || "Not connected"}</dd></div><div><dt>Estimated delivery</dt><dd>{pickupOpen.estimatedDelivery || "Not available"}</dd></div></dl><p className="seller-order-modal-note">No real logistics service is connected. This section is for future integration only.</p><div className="seller-order-modal-actions"><Button onClick={() => setPickupOpen(null)}>Close</Button></div></div>}
    </Modal>
  </section>;
}

function ShoppingBagIllustration() {
  return <svg viewBox="0 0 74 74" width="74" height="74" fill="none" aria-hidden="true"><path d="M19 27h36l4 34H15l4-34Z" fill="#E3F2E5" stroke="#455B32" strokeWidth="3" strokeLinejoin="round"/><path d="M27 31v-7a10 10 0 0 1 20 0v7" stroke="#455B32" strokeWidth="3" strokeLinecap="round"/><path d="M27 44l7 7 13-14" stroke="#F6D77E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function SellerOrderDetails({ order, onBack }) {
  const amount = Number(order.summary?.grandTotal ?? order.summary?.total ?? order.items?.reduce((total, item) => total + Number(item.price || 0) * Number(item.quantity || 0), 0) ?? 0);
  const statusHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const currentStatus = String(order.fulfilmentStatus || order.status || "Confirmed");
  const isReturn = String(order.returnStatus || "").trim();
  return <section className="seller-order-details-page">
    <button type="button" className="seller-order-back-button" onClick={onBack}><ArrowLeft size={17} />Back to Orders</button>
    <div className="seller-order-details-heading"><div><span>Order details</span><h2>{order.orderNumber || order.id}</h2><time>{order.placedAt ? new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" }) : "Date unavailable"}</time></div><span className="seller-order-details-status">{order.status || currentStatus}</span></div>
    <div className="seller-order-details-layout">
      <div className="seller-order-details-main">
        <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><Package size={19} /></span><h3>Products</h3></div><div className="seller-order-details-items">{order.items?.length ? order.items.map((item, index) => {
          const image = item.image || item.photos?.find((photo) => photo.id === item.primaryPhotoId)?.src || item.photos?.[0]?.src;
          const sizeColour = [item.selectedOption, item.fashionAttributes?.fashionSizes ? `Size: ${item.fashionAttributes.fashionSizes}` : "", item.fashionAttributes?.fashionColors ? `Colour: ${item.fashionAttributes.fashionColors}` : ""].filter(Boolean).join(" · ");
          return <article key={`${item.id || item.name}-${index}`}><span className="seller-order-details-item-image">{image ? <img src={image} alt="" /> : <Package size={24} />}</span><div><strong>{item.name || "Product unavailable"}</strong>{sizeColour && <small>{sizeColour}</small>}<small>Quantity: {item.quantity || 0}</small></div><b>{formatCurrency(Number(item.price || 0) * Number(item.quantity || 0))}</b></article>;
        }) : <p className="seller-order-details-empty-copy">Product details unavailable.</p>}</div></section>
        <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><ClipboardList size={19} /></span><h3>Order status timeline</h3></div>{statusHistory.length ? <ol className="seller-order-timeline">{statusHistory.map((step, index) => <li key={`${step.key}-${step.at || index}`}><span>{index === statusHistory.length - 1 ? <Check size={15} /> : <Check size={12} />}</span><div><strong>{step.label || step.key}</strong>{step.at && <time>{new Date(step.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>}{step.reason && <p>{step.reason}</p>}</div></li>)}</ol> : <p className="seller-order-details-empty-copy">No status history is available.</p>}</section>
        {isReturn && <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><RotateCcw size={19} /></span><h3>Return request</h3></div><dl className="seller-order-details-facts"><div><dt>Reason</dt><dd>{order.returnReason || "Not provided"}</dd></div><div><dt>Request date</dt><dd>{order.returnRequestedAt ? new Date(order.returnRequestedAt).toLocaleString("en-IN") : "Not available"}</dd></div><div><dt>Return status</dt><dd>{order.returnStatus}</dd></div><div><dt>Refund status</dt><dd>{order.refundStatus || "Not available"}</dd></div></dl><p className="seller-order-details-note">No real refund or financial transaction is initiated here.</p></section>}
      </div>
      <aside className="seller-order-details-side">
        <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><IndianRupee size={19} /></span><h3>Payment and summary</h3></div><dl className="seller-order-details-facts"><div><dt>Payment method</dt><dd>{order.paymentMethod || "Not available"}</dd></div><div><dt>Payment status</dt><dd>{order.paymentStatus || "Status unavailable"}</dd></div><div><dt>Order total</dt><dd><strong>{amount > 0 ? formatCurrency(amount) : "Unavailable"}</strong></dd></div></dl></section>
        <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><MapPin size={19} /></span><h3>Delivery information</h3></div><dl className="seller-order-details-facts"><div><dt>Customer</dt><dd>{order.customerName || "Name unavailable"}</dd></div><div><dt>Address</dt><dd>{order.address || "Address unavailable"}</dd></div><div><dt>Locality</dt><dd>{[order.deliveryCity, order.pincode].filter(Boolean).join(" · ") || "Unavailable"}</dd></div><div><dt>Delivery type</dt><dd>{order.deliveryOption === "pickup" ? "Customer pickup" : "Seller delivery"}</dd></div></dl></section>
        <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><Truck size={19} /></span><h3>Delivery tracking</h3></div><dl className="seller-order-details-facts"><div><dt>Pickup status</dt><dd>{order.pickupStatus || "Not available"}</dd></div><div><dt>Delivery status</dt><dd>{order.deliveryStatus || "Not available"}</dd></div><div><dt>Tracking ID</dt><dd>{order.trackingId || "Not available"}</dd></div><div><dt>Estimated delivery</dt><dd>{order.estimatedDelivery || "Not available"}</dd></div><div><dt>Delivery partner</dt><dd>{order.deliveryPartner || "Not connected"}</dd></div></dl></section>
        {String(order.status || "").toLowerCase().includes("deliver") && <section className="seller-order-details-card"><div className="seller-order-details-card-heading"><span><ReceiptText size={19} /></span><h3>Invoice preview</h3></div><dl className="seller-order-details-facts"><div><dt>Invoice</dt><dd>Invoice is available only when an existing payment or billing provider supplies it.</dd></div><div><dt>Order total</dt><dd><strong>{amount > 0 ? formatCurrency(amount) : "Unavailable"}</strong></dd></div></dl><p className="seller-order-details-note">No invoice is generated or downloaded by this demo.</p></section>}
      </aside>
    </div>
  </section>;
}

function SellerMoneyManagement({ user }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [withdrawError, setWithdrawError] = useState("");
  const [transactionSearch, setTransactionSearch] = useState("");
  const [transactionType, setTransactionType] = useState("");
  const [transactionStatus, setTransactionStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [bankEditorOpen, setBankEditorOpen] = useState(false);
  const [bankDraft, setBankDraft] = useState({ holder: "", bank: "", account: "", ifsc: "" });
  const [bankError, setBankError] = useState("");
  const [bankPreview, setBankPreview] = useState(null);
  const [statementPeriod, setStatementPeriod] = useState("");

  // Financial values are intentionally unavailable until a settlement provider is connected.
  const availableBalance = null;
  const dailyLimit = null;
  const transactions = [];
  const settlements = [];

  const tabs = [
    ["overview", "Overview"],
    ["withdraw", "Withdrawals"],
    ["weekly", "Weekly Payments"],
    ["bank", "Bank Account"],
    ["transactions", "Transactions"],
    ["statements", "Statements"],
  ];

  function openWithdrawalPreview(event) {
    event.preventDefault();
    setWithdrawError("");
    if (availableBalance === null || dailyLimit === null) {
      setWithdrawError("A withdrawal limit and available balance are not connected yet.");
      return;
    }
    const amount = Number(withdrawAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setWithdrawError("Enter a whole withdrawal amount greater than zero.");
      return;
    }
    if (amount > availableBalance) {
      setWithdrawError("The amount is higher than the available balance.");
      return;
    }
    if (amount > dailyLimit) {
      setWithdrawError("The amount is higher than the daily withdrawal limit.");
      return;
    }
    setPreviewOpen(true);
  }

  function saveBankDraft(event) {
    event.preventDefault();
    setBankError("");
    if (!bankDraft.holder.trim() || !bankDraft.bank.trim() || !bankDraft.account.trim() || !bankDraft.ifsc.trim()) {
      setBankError("Add the account holder, bank name, account number and IFSC code.");
      return;
    }
    if (!/^\d{9,18}$/.test(bankDraft.account)) {
      setBankError("Enter a valid account number with 9 to 18 digits.");
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(bankDraft.ifsc.trim())) {
      setBankError("Enter a valid IFSC code, for example ABCD0123456.");
      return;
    }
    setBankPreview({
      holder: bankDraft.holder.trim(),
      bank: bankDraft.bank.trim(),
      account: `XXXX XXXX ${bankDraft.account.slice(-4)}`,
      ifsc: bankDraft.ifsc.trim().toUpperCase(),
    });
    setBankEditorOpen(false);
  }

  const filteredTransactions = transactions.filter((transaction) => {
    const search = transactionSearch.trim().toLowerCase();
    const searchable = [transaction.id, transaction.type, transaction.status].join(" ").toLowerCase();
    return (!search || searchable.includes(search))
      && (!transactionType || transaction.type === transactionType)
      && (!transactionStatus || transaction.status === transactionStatus);
  });

  return <section className="seller-money-page">
    <div className="seller-money-demo-note" role="note"><ShieldCheck size={18} /><p>Financial integrations are not connected. Balances, limits, transfers and settlements are not real. No bank or payment details are stored in browser storage.</p></div>
    <div className="seller-money-tabs" role="group" aria-label="My Money sections">
      {tabs.map(([key, label]) => <button type="button" key={key} aria-pressed={activeTab === key} className={activeTab === key ? "is-active" : ""} onClick={() => setActiveTab(key)}>{label}</button>)}
    </div>

    {activeTab === "overview" && <>
      <section className="seller-money-balance-card">
        <div><span>Available Balance</span><strong>{availableBalance === null ? "—" : formatCurrency(availableBalance)}</strong><p>Balance shown only when a settlement service is connected.</p></div>
        <Button className="seller-money-withdraw-button" onClick={() => setActiveTab("withdraw")}><Wallet size={18} />Withdraw Money</Button>
      </section>
      <div className="seller-money-summary-grid">
        {[
          ["Today's Earnings", null, "green"],
          ["Pending Earnings", null, "orange"],
          ["Total Earnings", null, "blue"],
          ["Total Withdrawn", null, "lavender"],
          ["Next Weekly Payment", null, "yellow"],
        ].map(([label, value, tone]) => <article className={`seller-money-summary-card tone-${tone}`} key={label}><span>{tone === "yellow" ? <CalendarDays size={20} /> : tone === "lavender" ? <Wallet size={20} /> : tone === "orange" ? <Clock3 size={20} /> : tone === "blue" ? <ReceiptText size={20} /> : <IndianRupee size={20} />}</span><div><small>{label}</small><strong>{value === null ? "—" : formatCurrency(value)}</strong></div></article>)}
      </div>
      <div className="seller-money-overview-grid">
        <section className="seller-money-panel"><div className="seller-money-panel-heading"><span><Wallet size={19} /></span><div><h2>Daily withdrawal</h2><p>Check how much may be withdrawn today.</p></div></div><dl className="seller-money-facts"><div><dt>Available balance</dt><dd>{availableBalance === null ? "Not available" : formatCurrency(availableBalance)}</dd></div><div><dt>Daily limit</dt><dd>{dailyLimit === null ? "Not configured" : formatCurrency(dailyLimit)}</dd></div><div><dt>Remaining today</dt><dd>{availableBalance === null || dailyLimit === null ? "Not available" : formatCurrency(Math.max(0, Math.min(availableBalance, dailyLimit)))}</dd></div></dl><button type="button" className="seller-money-panel-link" onClick={() => setActiveTab("withdraw")}>Open Withdrawal Preview<ChevronRight size={16} /></button></section>
        <section className="seller-money-panel"><div className="seller-money-panel-heading"><span><CalendarDays size={19} /></span><div><h2>Weekly automatic payment</h2><p>Your next settlement will appear here.</p></div></div><div className="seller-money-empty-inline"><CalendarDays size={23} /><div><strong>No upcoming payment date</strong><p>A settlement schedule has not been connected.</p></div></div><button type="button" className="seller-money-panel-link" onClick={() => setActiveTab("weekly")}>View Weekly Payments<ChevronRight size={16} /></button></section>
      </div>
    </>}

    {activeTab === "withdraw" && <section className="seller-money-withdraw-layout">
      <div className="seller-money-panel seller-money-withdraw-main">
        <div className="seller-money-panel-heading"><span><Wallet size={19} /></span><div><h2>Daily withdrawal</h2><p>Preview a withdrawal before a financial provider is connected.</p></div></div>
        <dl className="seller-money-withdraw-facts"><div><dt>Available balance</dt><dd>{availableBalance === null ? "Not available" : formatCurrency(availableBalance)}</dd></div><div><dt>Daily withdrawal limit</dt><dd>{dailyLimit === null ? "Not configured" : formatCurrency(dailyLimit)}</dd></div><div><dt>Remaining daily limit</dt><dd>{availableBalance === null || dailyLimit === null ? "Not available" : formatCurrency(Math.max(0, Math.min(availableBalance, dailyLimit)))}</dd></div></dl>
        <form className="seller-money-withdraw-form" onSubmit={openWithdrawalPreview}>
          <label htmlFor="seller-withdraw-amount">Withdrawal amount<input id="seller-withdraw-amount" type="number" min="1" step="1" inputMode="numeric" value={withdrawAmount} onChange={(event) => { setWithdrawAmount(event.target.value); setWithdrawError(""); }} placeholder={availableBalance === null ? "Amount unavailable" : "Enter amount"} disabled={availableBalance === null || dailyLimit === null} /><small>Use whole rupees. Actual transfer is disabled.</small></label>
          {withdrawError && <p className="seller-money-error" role="alert">{withdrawError}</p>}
          <Button type="submit" className="seller-money-preview-button" disabled={availableBalance === null || dailyLimit === null}><Eye size={17} />Preview Withdrawal</Button>
        </form>
      </div>
      <aside className="seller-money-panel seller-money-bank-summary">
        <div className="seller-money-panel-heading"><span><Building2 size={19} /></span><div><h2>Receiving bank account</h2><p>Masked bank details only.</p></div></div>
        {bankPreview
          ? <div className="seller-money-bank-card"><strong>{bankPreview.holder}</strong><p>{bankPreview.bank}</p><b>{bankPreview.account}</b><small>IFSC {bankPreview.ifsc}</small><span>Local preview · not submitted</span></div>
          : <div className="seller-money-empty-inline"><Building2 size={23} /><div><strong>No bank account connected</strong><p>Account details are unavailable.</p></div></div>}
        <button type="button" className="seller-money-panel-link" onClick={() => setActiveTab("bank")}>Manage Bank Account<ChevronRight size={16} /></button>
      </aside>
    </section>}

    {activeTab === "weekly" && <section className="seller-money-weekly-layout">
      <section className="seller-money-panel seller-money-weekly-next"><div className="seller-money-panel-heading"><span><CalendarDays size={19} /></span><div><h2>Next weekly payment</h2><p>Automatic weekly settlement of eligible remaining earnings.</p></div></div><div className="seller-money-weekly-empty"><CalendarDays size={30} /><strong>No settlement date available</strong><p>The approved weekly schedule and eligible amount will appear after financial settlement is configured.</p></div></section>
      <section className="seller-money-panel"><div className="seller-money-panel-heading"><span><ReceiptText size={19} /></span><div><h2>Previous weekly payments</h2><p>No payment records are available.</p></div></div><div className="seller-money-empty-list"><History size={26} /><strong>No previous payments</strong><p>Completed settlements will appear here when available.</p></div></section>
      <section className="seller-money-panel seller-money-breakdown"><div className="seller-money-panel-heading"><span><IndianRupee size={19} /></span><div><h2>Settlement breakdown</h2><p>Available only when settlement data is connected.</p></div></div><dl className="seller-money-facts"><div><dt>Eligible settlement amount</dt><dd>—</dd></div><div><dt>Settlement status</dt><dd>Not connected</dd></div></dl></section>
    </section>}

    {activeTab === "bank" && <section className="seller-money-bank-layout">
      <section className="seller-money-panel"><div className="seller-money-panel-heading"><span><Building2 size={19} /></span><div><h2>Bank account</h2><p>Use this page to prepare masked account details.</p></div></div>
        {bankPreview
          ? <div className="seller-money-bank-card is-large"><strong>{bankPreview.holder}</strong><p>{bankPreview.bank}</p><b>{bankPreview.account}</b><small>IFSC {bankPreview.ifsc}</small><span><ShieldCheck size={14} />Frontend preview · verification pending</span></div>
          : <div className="seller-money-bank-empty"><ShieldCheck size={28} /><strong>No bank account details added</strong><p>Add a masked local preview. It will not be saved or sent to DailyMrt.</p></div>}
        <button type="button" className="seller-money-primary-action" onClick={() => { setBankDraft(bankPreview ? { holder: bankPreview.holder, bank: bankPreview.bank, account: "", ifsc: bankPreview.ifsc } : { holder: "", bank: "", account: "", ifsc: "" }); setBankError(""); setBankEditorOpen(true); }}><Pencil size={16} />{bankPreview ? "Edit Bank Details" : "Add Bank Details"}</button>
        <p className="seller-money-security-note"><LockKeyhole size={15} />Sensitive bank details are not stored in browser storage.</p>
      </section>
    </section>}

    {activeTab === "transactions" && <section className="seller-money-panel">
      <div className="seller-money-panel-heading"><span><History size={19} /></span><div><h2>Transaction history</h2><p>No settlement transaction records are available.</p></div></div>
      <div className="seller-money-transaction-tools"><label><Search size={17} /><input value={transactionSearch} onChange={(event) => setTransactionSearch(event.target.value)} placeholder="Search transaction" /></label><select value={transactionType} onChange={(event) => setTransactionType(event.target.value)} aria-label="Transaction type"><option value="">All types</option><option value="Withdrawal">Withdrawal</option><option value="Weekly payment">Weekly payment</option><option value="Refund">Refund</option></select><select value={transactionStatus} onChange={(event) => setTransactionStatus(event.target.value)} aria-label="Payment status"><option value="">All statuses</option><option value="Pending">Pending</option><option value="Completed">Completed</option><option value="Failed">Failed</option></select><input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} aria-label="From date" /><input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} aria-label="To date" /></div>
      {filteredTransactions.length
        ? <div className="seller-money-transaction-list">{filteredTransactions.map((transaction) => <button type="button" key={transaction.id} onClick={() => setSelectedTransaction(transaction)}><div><strong>{transaction.id}</strong><small>{transaction.date}</small></div><span>{transaction.type}</span><strong>{formatCurrency(transaction.amount)}</strong><b>{transaction.status}</b><ChevronRight size={16} /></button>)}</div>
        : <div className="seller-money-empty-list"><History size={26} /><strong>No transactions to show</strong><p>Withdrawal and settlement records will appear only after a financial service is connected.</p></div>}
    </section>}

    {activeTab === "statements" && <section className="seller-money-panel seller-money-statements">
      <div className="seller-money-panel-heading"><span><ReceiptText size={19} /></span><div><h2>Payment statement</h2><p>Choose a statement period when settlement data is available.</p></div></div>
      <label className="seller-money-statement-filter" htmlFor="seller-money-period">Statement period<select id="seller-money-period" value={statementPeriod} onChange={(event) => setStatementPeriod(event.target.value)}><option value="">Choose a period</option></select></label>
      <dl className="seller-money-statement-list"><div><dt>Product sales</dt><dd>—</dd></div><div><dt>Marketplace commission</dt><dd>—</dd></div><div><dt>Delivery charges</dt><dd>—</dd></div><div><dt>Refund deductions</dt><dd>—</dd></div><div><dt>Applicable taxes</dt><dd>—</dd></div><div className="is-net"><dt>Net seller earnings</dt><dd>—</dd></div></dl>
    </section>}

    <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Withdrawal confirmation preview">
      <div className="seller-money-confirm-preview"><p>This is a preview only. No money will be transferred.</p><dl><div><dt>Withdrawal amount</dt><dd>{withdrawAmount ? formatCurrency(Number(withdrawAmount)) : "—"}</dd></div><div><dt>Bank account</dt><dd>{bankPreview ? `${bankPreview.bank} · ${bankPreview.account}` : "Not connected"}</dd></div><div><dt>Status</dt><dd>Not submitted</dd></div></dl><div className="seller-money-modal-actions"><Button type="button" variant="secondary" onClick={() => setPreviewOpen(false)}>Close</Button><Button type="button" disabled>Submit Withdrawal</Button></div></div>
    </Modal>

    <Modal open={bankEditorOpen} onClose={() => setBankEditorOpen(false)} title={bankPreview ? "Edit bank account preview" : "Add bank account preview"}>
      <form className="seller-money-bank-form" onSubmit={saveBankDraft}>
        <label>Account holder name<input value={bankDraft.holder} onChange={(event) => setBankDraft((current) => ({ ...current, holder: event.target.value }))} maxLength={100} required /></label>
        <label>Bank name<input value={bankDraft.bank} onChange={(event) => setBankDraft((current) => ({ ...current, bank: event.target.value }))} maxLength={100} required /></label>
        <label>Account number<input type="password" inputMode="numeric" value={bankDraft.account} onChange={(event) => setBankDraft((current) => ({ ...current, account: event.target.value.replace(/\D/g, "").slice(0, 18) }))} maxLength={18} required /><small>Used only for this page preview and cleared on refresh.</small></label>
        <label>IFSC code<input value={bankDraft.ifsc} onChange={(event) => setBankDraft((current) => ({ ...current, ifsc: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11) }))} maxLength={11} required /></label>
        {bankError && <p className="seller-money-error" role="alert">{bankError}</p>}
        <div className="seller-money-modal-actions"><Button type="button" variant="secondary" onClick={() => setBankEditorOpen(false)}>Cancel</Button><Button type="submit">Save Local Preview</Button></div>
      </form>
    </Modal>

    <Modal open={Boolean(selectedTransaction)} onClose={() => setSelectedTransaction(null)} title="Transaction details">
      {selectedTransaction && <div className="seller-money-confirm-preview"><dl><div><dt>Transaction ID</dt><dd>{selectedTransaction.id}</dd></div><div><dt>Type</dt><dd>{selectedTransaction.type}</dd></div><div><dt>Amount</dt><dd>{formatCurrency(selectedTransaction.amount)}</dd></div><div><dt>Status</dt><dd>{selectedTransaction.status}</dd></div></dl><div className="seller-money-modal-actions"><Button onClick={() => setSelectedTransaction(null)}>Close</Button></div></div>}
    </Modal>
  </section>;
}

function getSellerStockDetails(product) {
  const parsedQuantity = Number(product.quantity);
  const hasQuantity = product.quantity !== null && product.quantity !== undefined && product.quantity !== "" && Number.isSafeInteger(parsedQuantity) && parsedQuantity >= 0;
  const thresholdValue = Number(product.lowStockAlert);
  const threshold = product.lowStockAlert !== null && product.lowStockAlert !== undefined && product.lowStockAlert !== "" && Number.isInteger(thresholdValue) && thresholdValue >= 0
    ? thresholdValue
    : 5;
  const status = !hasQuantity ? "not-set" : parsedQuantity === 0 ? "out" : parsedQuantity <= threshold ? "low" : "in";
  const statusLabel = { "not-set": "Stock not set", out: "Out of Stock", low: "Low Stock", in: "In Stock" }[status];
  return { quantity: hasQuantity ? parsedQuantity : null, threshold, status, statusLabel };
}

function getSellerStockOptions(product) {
  const options = [];
  const sizes = product.fashionAttributes?.fashionSizes;
  const colours = product.fashionAttributes?.fashionColors;
  if (sizes) options.push(`Sizes: ${sizes}`);
  if (colours) options.push(`Colours: ${colours}`);
  if (product.options?.label && product.options?.values?.length) {
    options.push(`${product.options.label}: ${product.options.values.join(", ")}`);
  }
  if (product.productAttributes) options.push(product.productAttributes);
  return [...new Set(options)];
}

function SellerStockManagement({ user }) {
  const marketplace = useContext(MarketplaceDemoContext);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalProductId, setModalProductId] = useState("");
  const [updateMode, setUpdateMode] = useState("add");
  const [amount, setAmount] = useState("1");
  const [reason, setReason] = useState("");
  const [reasonNote, setReasonNote] = useState("");
  const [formError, setFormError] = useState("");
  const [alertDrafts, setAlertDrafts] = useState({});
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState([]);
  const sellerProducts = (marketplace?.sellerProducts || []).filter((product) => product.sellerId === user?.id);
  const productBeingUpdated = sellerProducts.find((product) => product.id === modalProductId);
  const visibleProducts = sellerProducts.filter((product) => {
    const category = marketplace.categories.find((item) => item.id === product.categoryId);
    const searchText = [
      product.name,
      product.productCode,
      category?.name,
      product.subcategory,
      ...getSellerStockOptions(product),
    ].filter(Boolean).join(" ").toLowerCase();
    const matchesSearch = searchText.includes(search.trim().toLowerCase());
    const matchesCategory = !categoryFilter || product.categoryId === categoryFilter;
    const status = getSellerStockDetails(product).status;
    const matchesStatus = statusFilter === "all" || status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });
  const summary = sellerProducts.reduce((counts, product) => {
    const status = getSellerStockDetails(product).status;
    counts.total += 1;
    if (status === "in") counts.inStock += 1;
    if (status === "low") counts.lowStock += 1;
    if (status === "out") counts.outOfStock += 1;
    return counts;
  }, { total: 0, inStock: 0, lowStock: 0, outOfStock: 0 });
  const currentStock = productBeingUpdated ? getSellerStockDetails(productBeingUpdated).quantity ?? 0 : 0;
  const enteredAmount = amount === "" ? NaN : Number(amount);
  const calculatedQuantity = !Number.isInteger(enteredAmount) || enteredAmount < 0
    ? null
    : updateMode === "add" ? currentStock + enteredAmount
      : updateMode === "reduce" ? currentStock - enteredAmount
        : enteredAmount;
  const productCategoryName = (product) => marketplace.categories.find((item) => item.id === product.categoryId)?.name || "Category unavailable";

  function openUpdateDialog(product) {
    setModalProductId(product.id);
    setUpdateMode("add");
    setAmount("1");
    setReason("");
    setReasonNote("");
    setFormError("");
    setNotice("");
  }

  function closeUpdateDialog() {
    setModalProductId("");
    setFormError("");
  }

  function saveStockUpdate(event) {
    event.preventDefault();
    if (!productBeingUpdated) {
      setFormError("This product is no longer available. Close this window and try again.");
      return;
    }
    if (!Number.isSafeInteger(enteredAmount) || enteredAmount < (updateMode === "set" ? 0 : 1)) {
      setFormError(updateMode === "set" ? "Enter a whole number of zero or more." : "Enter a whole number greater than zero.");
      return;
    }
    if (enteredAmount > 1000000) {
      setFormError("Enter a quantity of 1,000,000 or less for one update.");
      return;
    }
    if (!Number.isSafeInteger(calculatedQuantity) || calculatedQuantity < 0) {
      setFormError("Enter a safe whole-number quantity that is not below zero.");
      return;
    }
    if (updateMode === "reduce" && enteredAmount > currentStock) {
      setFormError(`You can reduce at most ${currentStock} items. Change the quantity and try again.`);
      return;
    }
    if (!reason) {
      setFormError("Choose a reason for this stock update.");
      return;
    }
    if (reason === "Other" && !reasonNote.trim()) {
      setFormError("Add a short note for this stock update.");
      return;
    }
    const now = new Date();
    const record = {
      id: crypto.randomUUID(),
      productId: productBeingUpdated.id,
      productName: productBeingUpdated.name || "Untitled product",
      previousQuantity: currentStock,
      updatedQuantity: calculatedQuantity,
      reason: reason === "Other" ? reasonNote.trim() : reason,
      updatedAt: now.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
    };
    marketplace.setSellerProducts((products) => products.map((product) => (
      product.id === productBeingUpdated.id
        ? { ...product, quantity: calculatedQuantity }
        : product
    )));
    setHistory((records) => [record, ...records]);
    setNotice(`Stock changed for ${record.productName}. This update is shared with Products in this browser session only.`);
    closeUpdateDialog();
  }

  function saveLowStockAlert(product) {
    const rawValue = alertDrafts[product.id] ?? String(getSellerStockDetails(product).threshold);
    if (!/^\d+$/.test(rawValue) || !Number.isSafeInteger(Number(rawValue))) {
      setNotice("Enter a whole-number low-stock alert quantity of zero or more.");
      return;
    }
    const lowStockAlert = Number(rawValue);
    marketplace.setSellerProducts((products) => products.map((item) => (
      item.id === product.id ? { ...item, lowStockAlert } : item
    )));
    setAlertDrafts((drafts) => ({ ...drafts, [product.id]: String(lowStockAlert) }));
    setNotice(`Low-stock alert saved for ${product.name || "this product"} in this browser session.`);
  }

  const stockTabs = [
    ["all", "All Products", summary.total],
    ["in", "In Stock", summary.inStock],
    ["low", "Low Stock", summary.lowStock],
    ["out", "Out of Stock", summary.outOfStock],
  ];

  if (user?.role !== "seller") {
    return <section className="seller-stock-access">
      <span><Boxes size={27} /></span>
      <h2>Sign in to manage stock</h2>
      <p>Use your seller account to view and update your product quantities.</p>
      <Link to="/login/seller" className="seller-stock-primary-button">Seller sign in</Link>
    </section>;
  }

  return <section className="seller-stock-page">
    <div className="seller-stock-demo-note" role="note"><CircleHelp size={18} /><p>Stock and alert changes update your shared Products list in this browser session. They are temporary and clear when you refresh; nothing is sent to DailyMrt.</p></div>
    {notice && <div className="seller-stock-notice" role="status"><CheckCircle2 size={18} /><p>{notice}</p><button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}

    <div className="seller-stock-summary-grid" aria-label="Stock summary">
      {[
        ["Total Products", summary.total, Package, "blue"],
        ["In Stock", summary.inStock, PackageCheck, "green"],
        ["Low Stock", summary.lowStock, CircleAlert, "orange"],
        ["Out of Stock", summary.outOfStock, Boxes, "red"],
      ].map(([label, count, SummaryIcon, tone]) => <article className={`seller-stock-summary-card tone-${tone}`} key={label}>
        <span><SummaryIcon size={21} /></span><div><small>{label}</small><strong>{count}</strong></div>
      </article>)}
    </div>

    <section className="seller-stock-alert-panel">
      <div className="seller-stock-section-heading"><span className="seller-stock-heading-icon tone-orange"><CircleAlert size={20} /></span><div><h2>Needs restocking</h2><p>Items at or below their alert quantity. Unset alerts default to 5; change them below.</p></div><strong>{summary.lowStock}</strong></div>
      {sellerProducts.filter((product) => getSellerStockDetails(product).status === "low").length > 0
        ? <div className="seller-stock-alert-list">{sellerProducts.filter((product) => getSellerStockDetails(product).status === "low").map((product) => {
          const stock = getSellerStockDetails(product);
          const photo = product.photos?.find((item) => item.id === product.primaryPhotoId) || product.photos?.[0];
          return <article className="seller-stock-alert-row" key={product.id}>
            <div className="seller-stock-alert-product"><span className="seller-stock-small-image">{photo?.src ? <img src={photo.src} alt="" /> : <Package size={18} />}</span><div><strong>{product.name || "Untitled product"}</strong><small>{stock.quantity} left · alert at {stock.threshold}</small></div></div>
            <button type="button" onClick={() => openUpdateDialog(product)}><Plus size={16} />Restock</button>
          </article>;
        })}</div>
        : <div className="seller-stock-alert-empty"><span><CheckCircle2 size={20} /></span><p>No products need restocking right now.</p></div>}
    </section>

    <section className="seller-stock-list-panel" aria-label="Product stock list">
      <div className="seller-stock-list-heading"><div><h2>Product stock</h2><p>Search products and change quantities.</p></div></div>
      <div className="seller-stock-tools">
        <label className="seller-stock-search"><Search size={19} /><span className="sr-only">Search stock products</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products, code or options" /></label>
        <label className="seller-stock-category-filter"><span>Category</span><select aria-label="Filter stock by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">All categories</option>{marketplace.categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
      </div>
      <div className="seller-stock-tabs" role="group" aria-label="Filter stock by status">
        {stockTabs.map(([key, label, count]) => <button type="button" key={key} aria-pressed={statusFilter === key} className={statusFilter === key ? "is-active" : ""} onClick={() => setStatusFilter(key)}>{label}<span>{count}</span></button>)}
      </div>

      {sellerProducts.length === 0
        ? <div className="seller-stock-empty"><span><PackageOpen size={31} /></span><h3>Add your first product to start managing stock</h3><p>Your products will appear here so you can track quantities and restocking needs.</p><Link to="/seller/products/new" className="seller-stock-primary-button"><PackagePlus size={18} />Add Product</Link></div>
        : visibleProducts.length === 0
          ? <div className="seller-stock-empty seller-stock-no-match"><span><Search size={27} /></span><h3>No matching products</h3><p>Try another search or clear the filters.</p><Button variant="secondary" onClick={() => { setSearch(""); setCategoryFilter(""); setStatusFilter("all"); }}>Clear filters</Button></div>
          : <div className="seller-stock-product-grid">{visibleProducts.map((product) => {
            const stock = getSellerStockDetails(product);
            const photo = product.photos?.find((item) => item.id === product.primaryPhotoId) || product.photos?.[0];
            const optionDetails = getSellerStockOptions(product);
            const alertValue = alertDrafts[product.id] ?? String(stock.threshold);
            return <article className="seller-stock-product-card" key={product.id}>
              <div className="seller-stock-product-top">
                <span className="seller-stock-product-image">{photo?.src ? <img src={photo.src} alt={product.name || "Product"} /> : <Package size={28} />}</span>
                <span className={`seller-stock-status status-${stock.status}`}>{stock.statusLabel}</span>
              </div>
              <div className="seller-stock-product-copy">
                <small>{productCategoryName(product)}{product.subcategory ? ` · ${product.subcategory}` : ""}</small>
                <h3>{product.name || "Untitled product"}</h3>
                {product.productCode && <span className="seller-stock-product-code">Code: {product.productCode}</span>}
                {optionDetails.length > 0 && <p className="seller-stock-variations">{optionDetails.join(" · ")}</p>}
              </div>
              <div className="seller-stock-quantity-row"><span>Available quantity</span><strong>{stock.quantity === null ? "Not set" : stock.quantity}</strong></div>
              <div className="seller-stock-alert-control">
                <label htmlFor={`stock-alert-${product.id}`}>Low-stock alert at</label>
                <div><input id={`stock-alert-${product.id}`} type="number" min="0" step="1" inputMode="numeric" value={alertValue} onChange={(event) => setAlertDrafts((drafts) => ({ ...drafts, [product.id]: event.target.value }))} /><span>items</span><button type="button" onClick={() => saveLowStockAlert(product)}>Save alert</button></div>
              </div>
              <Button className="seller-stock-update-button" onClick={() => openUpdateDialog(product)}><Boxes size={17} />Update Stock</Button>
            </article>;
          })}</div>}
    </section>

    <section className="seller-stock-history-panel">
      <div className="seller-stock-section-heading"><span className="seller-stock-heading-icon tone-blue"><History size={20} /></span><div><h2>Stock history</h2><p>Updates made during this page session.</p></div></div>
      {history.length > 0
        ? <div className="seller-stock-history-list">{history.map((record) => <article className="seller-stock-history-row" key={record.id}>
          <div className="seller-stock-history-product"><span><History size={17} /></span><div><strong>{record.productName}</strong><small>{record.reason}</small></div></div>
          <div className="seller-stock-history-change"><span>Previous</span><strong>{record.previousQuantity}</strong><ArrowRight size={17} /><span>Updated</span><strong>{record.updatedQuantity}</strong></div>
          <time>{record.updatedAt}</time>
        </article>)}</div>
        : <div className="seller-stock-history-empty"><span><History size={22} /></span><div><strong>No stock changes yet</strong><p>After you update a quantity, its previous and new amount will appear here for this page session.</p></div></div>}
    </section>

    <Modal open={Boolean(productBeingUpdated)} onClose={closeUpdateDialog} title="Update product stock">
      {productBeingUpdated && <form className="seller-stock-update-form" onSubmit={saveStockUpdate} noValidate>
        <div className="seller-stock-modal-product">
          <span>{(() => { const photo = productBeingUpdated.photos?.find((item) => item.id === productBeingUpdated.primaryPhotoId) || productBeingUpdated.photos?.[0]; return photo?.src ? <img src={photo.src} alt="" /> : <Package size={25} />; })()}</span>
          <div><strong>{productBeingUpdated.name || "Untitled product"}</strong><small>{productCategoryName(productBeingUpdated)}</small></div>
        </div>
        <div className="seller-stock-current-quantity"><span>Current available quantity</span><strong>{getSellerStockDetails(productBeingUpdated).quantity ?? "Not set"}{getSellerStockDetails(productBeingUpdated).quantity === null && <small> · calculations start at 0</small>}</strong></div>
        <fieldset className="seller-stock-mode-options"><legend>How would you like to update the quantity?</legend>
          {[["add", "Add stock", Plus], ["reduce", "Reduce stock", Minus], ["set", "Set stock to", Package]].map(([mode, label, ModeIcon]) => <label className={updateMode === mode ? "is-selected" : ""} key={mode}><input type="radio" name="seller-stock-mode" value={mode} checked={updateMode === mode} onChange={() => { setUpdateMode(mode); setFormError(""); }} /><ModeIcon size={18} /><span>{label}</span></label>)}
        </fieldset>
        <div className="seller-stock-quantity-input-group">
          <label htmlFor="seller-stock-quantity">Quantity</label>
          <div><button type="button" aria-label="Decrease quantity" disabled={Number(amount) <= (updateMode === "set" ? 0 : 1)} onClick={() => setAmount(String(Math.max(updateMode === "set" ? 0 : 1, (Number(amount) || 0) - 1)))}><Minus size={18} /></button><input id="seller-stock-quantity" type="number" inputMode="numeric" min={updateMode === "set" ? 0 : 1} max={updateMode === "reduce" ? currentStock : 1000000} step="1" value={amount} onChange={(event) => { setAmount(event.target.value); setFormError(""); }} aria-describedby="seller-stock-quantity-help" /><button type="button" aria-label="Increase quantity" disabled={Number(amount) >= 1000000} onClick={() => setAmount(String(Math.min(1000000, (Number(amount) || 0) + 1)))}><Plus size={18} /></button></div>
          <small id="seller-stock-quantity-help">{updateMode === "set" ? "Enter the new total quantity. Use 0 if none are available." : "Enter a whole number greater than zero."}</small>
        </div>
        <div className={`seller-stock-calculation${calculatedQuantity !== null && (!Number.isSafeInteger(calculatedQuantity) || calculatedQuantity < 0) ? " is-invalid" : ""}`} role="status" aria-live="polite"><span>New available quantity</span><strong>{calculatedQuantity === null || !Number.isSafeInteger(calculatedQuantity) || calculatedQuantity < 0 ? "Check quantity" : calculatedQuantity}</strong></div>
        <label className="seller-stock-reason-field" htmlFor="seller-stock-reason">Reason for update<select id="seller-stock-reason" value={reason} onChange={(event) => { setReason(event.target.value); setFormError(""); }}><option value="">Choose a reason</option><option value="Restock received">Restock received</option><option value="Sale or order">Sale or order</option><option value="Damaged or expired">Damaged or expired</option><option value="Stock count correction">Stock count correction</option><option value="Other">Other</option></select></label>
        {reason === "Other" && <label className="seller-stock-reason-field" htmlFor="seller-stock-reason-note">Add a short note<textarea id="seller-stock-reason-note" rows={2} maxLength={180} value={reasonNote} onChange={(event) => { setReasonNote(event.target.value); setFormError(""); }} placeholder="Tell us why the quantity changed" /></label>}
        {formError && <p className="seller-stock-form-error" role="alert">{formError}</p>}
        <p className="seller-stock-modal-note"><CircleHelp size={16} />This change updates only this browser's temporary product draft. It is not sent to DailyMrt.</p>
        <div className="seller-stock-modal-actions"><Button type="button" variant="secondary" onClick={closeUpdateDialog}>Cancel</Button><Button type="submit"><Check size={17} />Save Changes</Button></div>
      </form>}
    </Modal>
  </section>;
}

export const SELLER_SUBSCRIPTION_PLAN_PREVIEW = [
  {
    id: "starter",
    name: "Starter",
    monthlyPrice: 0,
    listingLimit: "50 product listings",
    description: "A simple starting option for a small shop.",
    benefits: ["50 product listings", "Order management", "Stock management", "Basic sales reports", "Standard support"],
  },
  {
    id: "growth",
    name: "Growth",
    monthlyPrice: 299,
    listingLimit: "500 product listings",
    description: "More tools for a growing local business.",
    benefits: ["500 product listings", "Detailed sales reports", "Promotional tools", "Priority support"],
  },
  {
    id: "premium",
    name: "Premium",
    monthlyPrice: 799,
    listingLimit: "Unlimited product listings",
    description: "A complete option for larger selling plans.",
    benefits: ["Unlimited product listings", "Advanced business reports", "Promotional tools", "Featured placement eligibility", "Priority support"],
  },
];

export const SELLER_LANGUAGE_OPTIONS = [
  { id: "en", label: "English" },
  { id: "te", label: "Telugu (తెలుగు)" },
  { id: "hi", label: "Hindi (हिन्दी)" },
];

export const SELLER_SELLER_NAV_LABELS = {
  en: { home: "Home", shop: "My Shop", products: "Products", stock: "Stock", orders: "Orders", money: "My Money", more: "More", settings: "Settings" },
  te: { home: "హోమ్", shop: "నా షాప్", products: "ఉత్పత్తులు", stock: "స్టాక్", orders: "ఆర్డర్లు", money: "నా డబ్బు", more: "మరిన్ని", settings: "సెట్టింగ్స్" },
  hi: { home: "होम", shop: "मेरी दुकान", products: "उत्पाद", stock: "स्टॉक", orders: "ऑर्डर", money: "मेरा पैसा", more: "और", settings: "सेटिंग्स" },
};

function getSellerLanguage(userId) {
  try {
    const saved = localStorage.getItem(`dailymrt:seller-language:${userId || "guest"}`);
    return SELLER_LANGUAGE_OPTIONS.some((item) => item.id === saved) ? saved : "en";
  } catch {
    return "en";
  }
}

function SellerSubscriptionPage({ user }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [billingPeriod, setBillingPeriod] = useState("monthly");
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [previewMessage, setPreviewMessage] = useState("");
  const [cancelPreviewOpen, setCancelPreviewOpen] = useState(false);
  const [cancelConfirmed, setCancelConfirmed] = useState(false);

  if (user?.role !== "seller") {
    return <section className="seller-subscription-access"><span><ShieldCheck size={27} /></span><h2>Sign in to view subscriptions</h2><p>Use your seller account to explore subscription plans.</p><Link className="seller-subscription-primary" to="/login/seller">Seller sign in</Link></section>;
  }

  const tabs = [
    ["overview", "Overview"],
    ["plans", "Explore Plans"],
    ["compare", "Compare Plans"],
    ["manage", "Manage"],
  ];
  const actualSubscription = user?.subscription && typeof user.subscription === "object" ? user.subscription : null;

  function openPlan(plan) {
    setPreviewMessage("");
    setSelectedPlan(plan);
  }

  function continuePlanPreview() {
    setPreviewMessage(`No payment was taken and no subscription was changed. ${selectedPlan?.name} remains a proposed plan preview.`);
  }

  return <section className="seller-subscription-page">
    <div className="seller-subscription-demo-note" role="note"><CircleHelp size={18} /><p>All plans and prices on this page are proposed previews until DailyMrt approves pricing. Payment and subscription activation are not connected.</p></div>
    <div className="seller-subscription-tabs" role="group" aria-label="Subscription sections">
      {tabs.map(([key, label]) => <button type="button" key={key} aria-pressed={activeTab === key} className={activeTab === key ? "is-active" : ""} onClick={() => { setActiveTab(key); setPreviewMessage(""); }}>{label}</button>)}
    </div>

    {activeTab === "overview" && <>
      <section className="seller-current-subscription-card">
        <div className="seller-current-subscription-copy"><span>CURRENT SUBSCRIPTION</span><h2>{actualSubscription?.planName || "No active paid subscription"}</h2><p>{actualSubscription ? "Connected subscription details are shown below." : "Subscription status is not connected. Essential seller tools remain available."}</p><div className="seller-current-subscription-status"><span>Status</span><strong>{actualSubscription?.status || "Preview only"}</strong></div></div>
        <div className="seller-current-subscription-price"><span>Monthly price</span><strong>{actualSubscription?.monthlyPrice != null ? formatCurrency(actualSubscription.monthlyPrice) : "—"}</strong></div>
        <div className="seller-current-subscription-dates"><div><span>Plan start</span><strong>{actualSubscription?.startDate ? new Date(actualSubscription.startDate).toLocaleDateString("en-IN") : "Not available"}</strong></div><div><span>Next renewal</span><strong>{actualSubscription?.renewalDate ? new Date(actualSubscription.renewalDate).toLocaleDateString("en-IN") : "Not available"}</strong></div></div>
        <div className="seller-current-subscription-actions"><Button onClick={() => setActiveTab("plans")}>Explore Plans</Button><Button variant="secondary" onClick={() => setActiveTab("manage")}>Manage Subscription</Button></div>
      </section>
      <div className="seller-subscription-overview-grid">
        <section className="seller-subscription-panel"><div className="seller-subscription-panel-heading"><span><Package size={19} /></span><div><h2>Plan benefits</h2><p>Preview benefits available under proposed plans.</p></div></div><ul className="seller-subscription-benefit-list">{SELLER_SUBSCRIPTION_PLAN_PREVIEW[1].benefits.slice(0, 4).map((benefit) => <li key={benefit}><Check size={15} />{benefit}</li>)}</ul></section>
        <section className="seller-subscription-panel"><div className="seller-subscription-panel-heading"><span><CalendarDays size={19} /></span><div><h2>Renewal status</h2><p>Automatic renewal is not connected.</p></div></div><div className="seller-subscription-empty-inline"><Clock3 size={22} /><div><strong>No renewal details</strong><p>A real renewal date will appear only after a billing service is connected.</p></div></div></section>
      </div>
    </>}

    {activeTab === "plans" && <>
      <div className="seller-subscription-section-heading"><div><span>PREVIEW PLANS</span><h2>Choose the right plan for your shop</h2><p>These prices are proposed and are not approved or active.</p></div><div className="seller-subscription-billing-toggle" role="group" aria-label="Billing period"><button type="button" aria-pressed={billingPeriod === "monthly"} className={billingPeriod === "monthly" ? "is-active" : ""} onClick={() => setBillingPeriod("monthly")}>Monthly</button><button type="button" aria-pressed={billingPeriod === "yearly"} className={billingPeriod === "yearly" ? "is-active" : ""} onClick={() => setBillingPeriod("yearly")}>Yearly</button></div></div>
      {billingPeriod === "yearly" && <p className="seller-subscription-yearly-note" role="note">Annual pricing is not approved. No annual discount or final annual amount is shown.</p>}
      <div className="seller-subscription-plan-grid">{SELLER_SUBSCRIPTION_PLAN_PREVIEW.map((plan) => <article className={`seller-subscription-plan-card plan-${plan.id}`} key={plan.id}>
        {plan.id === "growth" && <span className="seller-subscription-popular">Popular preview</span>}
        <span className="seller-subscription-plan-icon"><Package size={22} /></span><h3>{plan.name}</h3><p>{plan.description}</p>
        <div className="seller-subscription-plan-price"><strong>{billingPeriod === "monthly" ? plan.monthlyPrice === 0 ? "₹0" : `₹${plan.monthlyPrice.toLocaleString("en-IN")}` : "Not available"}</strong>{billingPeriod === "monthly" && <span>/ month</span>}</div>
        <span className="seller-subscription-list-limit">{plan.listingLimit}</span>
        <ul>{plan.benefits.map((benefit) => <li key={benefit}><Check size={15} />{benefit}</li>)}</ul>
        <Button type="button" variant={plan.id === "starter" ? "secondary" : "primary"} onClick={() => openPlan(plan)} disabled={billingPeriod === "yearly"}>{plan.id === "starter" ? "View Plan" : "Upgrade Plan"}</Button>
      </article>)}</div>
    </>}

    {activeTab === "compare" && <section className="seller-subscription-compare-panel">
      <div className="seller-subscription-section-heading"><div><span>PLAN COMPARISON</span><h2>Compare simple plan benefits</h2><p>Choose a period to view the proposed monthly price.</p></div><div className="seller-subscription-billing-toggle" role="group" aria-label="Comparison billing period"><button type="button" aria-pressed={billingPeriod === "monthly"} className={billingPeriod === "monthly" ? "is-active" : ""} onClick={() => setBillingPeriod("monthly")}>Monthly</button><button type="button" aria-pressed={billingPeriod === "yearly"} className={billingPeriod === "yearly" ? "is-active" : ""} onClick={() => setBillingPeriod("yearly")}>Yearly</button></div></div>
      {billingPeriod === "yearly" && <p className="seller-subscription-yearly-note" role="note">Annual prices are not approved and are intentionally not displayed.</p>}
      <div className="seller-subscription-comparison" role="table" aria-label="Subscription plan comparison">
        <div className="seller-subscription-comparison-head" role="row"><div role="columnheader">Feature</div>{SELLER_SUBSCRIPTION_PLAN_PREVIEW.map((plan) => <div role="columnheader" key={plan.id}><strong>{plan.name}</strong><span>{billingPeriod === "monthly" ? `${formatCurrency(plan.monthlyPrice)}/month` : "Price not available"}</span></div>)}</div>
        {[
          ["Product listings", "50", "500", "Unlimited"],
          ["Order management", true, true, true],
          ["Stock management", true, true, true],
          ["Basic sales reports", true, false, false],
          ["Detailed or advanced reports", false, "Detailed", "Advanced"],
          ["Promotional tools", false, true, true],
          ["Standard support", true, false, false],
          ["Priority support", false, true, true],
          ["Featured placement eligibility", false, false, true],
        ].map(([feature, ...values]) => <div className="seller-subscription-comparison-row" role="row" key={feature}><div role="rowheader">{feature}</div>{values.map((value, index) => <div role="cell" key={SELLER_SUBSCRIPTION_PLAN_PREVIEW[index].id}>{value === true ? <span className="seller-subscription-check"><Check size={16} />Included</span> : value === false ? <span className="seller-subscription-not-included">Not included</span> : <span>{value}</span>}</div>)}</div>)}
      </div>
    </section>}

    {activeTab === "manage" && <div className="seller-subscription-manage-grid">
      <section className="seller-subscription-panel"><div className="seller-subscription-panel-heading"><span><ShieldCheck size={19} /></span><div><h2>Current subscription</h2><p>Connected subscription details are not available.</p></div></div><dl className="seller-subscription-facts"><div><dt>Plan</dt><dd>Not connected</dd></div><div><dt>Status</dt><dd>Preview only</dd></div><div><dt>Renewal</dt><dd>Not available</dd></div></dl><button type="button" className="seller-subscription-panel-link" onClick={() => setActiveTab("plans")}>Change Plan<ChevronRight size={16} /></button></section>
      <section className="seller-subscription-panel"><div className="seller-subscription-panel-heading"><span><RotateCcw size={19} /></span><div><h2>Renewal and cancellation</h2><p>Real billing controls are not connected.</p></div></div><div className="seller-subscription-empty-inline"><Clock3 size={22} /><div><strong>No cancellation policy applied</strong><p>Essential seller access is not restricted by these preview plans.</p></div></div><button type="button" className="seller-subscription-danger-link" onClick={() => { setCancelConfirmed(false); setCancelPreviewOpen(true); }}>Preview Cancellation</button></section>
      <section className="seller-subscription-panel"><div className="seller-subscription-panel-heading"><span><ReceiptText size={19} /></span><div><h2>Billing history</h2><p>No billing provider is connected.</p></div></div><div className="seller-subscription-empty-list"><History size={25} /><strong>No billing records</strong><p>No fake invoices or payments are displayed.</p></div></section>
      <section className="seller-subscription-panel"><div className="seller-subscription-panel-heading"><span><CreditCard size={19} /></span><div><h2>Payment methods</h2><p>Payment details are not available.</p></div></div><div className="seller-subscription-empty-list"><CreditCard size={25} /><strong>No payment method</strong><p>Sensitive payment information is not stored.</p></div></section>
    </div>}

    <section className="seller-subscription-faq"><div className="seller-subscription-panel-heading"><span><CircleHelp size={19} /></span><div><h2>Common questions</h2><p>Policies below describe proposed plans and clear demo limits.</p></div></div>
      {[
        ["Can I sell products without a paid subscription?", "Yes. These preview plans do not restrict existing products, orders, stock, earnings or withdrawals."],
        ["What is included in each plan?", "Starter proposes basic listing and shop tools, Growth proposes more listings and reports, and Premium proposes unlimited listings plus advanced and promotional tools."],
        ["How can I change my plan?", "You can open the plan preview now. A real plan change needs billing approval and payment integration."],
        ["How does subscription renewal work?", "Renewal is not connected. No real date, charge or automatic renewal is being configured."],
        ["Can I cancel my subscription?", "A real cancellation service is not connected. Use the cancellation preview to understand the intended screen only."],
        ["Does my subscription affect seller withdrawals?", "No. Withdrawals are not restricted by these proposed subscription plans."],
      ].map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={16} /></summary><p>{answer}</p></details>)}
    </section>

    <Modal open={Boolean(selectedPlan)} onClose={() => { setSelectedPlan(null); setPreviewMessage(""); }} title="Subscription plan preview">
      {selectedPlan && <div className="seller-subscription-confirm-preview"><p className="seller-subscription-confirm-note">Payment integration is not available. No payment will be taken and no subscription will be activated.</p><dl><div><dt>Selected plan</dt><dd>{selectedPlan.name}</dd></div><div><dt>Billing period</dt><dd>{billingPeriod === "monthly" ? "Monthly preview" : "Annual — price not approved"}</dd></div><div><dt>Monthly price</dt><dd>{formatCurrency(selectedPlan.monthlyPrice)}</dd></div><div><dt>Applicable charges</dt><dd>{billingPeriod === "monthly" ? "Not confirmed" : "Not available"}</dd></div><div><dt>Total amount</dt><dd>{billingPeriod === "monthly" ? selectedPlan.monthlyPrice === 0 ? formatCurrency(0) : "Not final / approval required" : "Not available"}</dd></div></dl><h3>Included benefits</h3><ul>{selectedPlan.benefits.map((benefit) => <li key={benefit}><Check size={14} />{benefit}</li>)}</ul>{previewMessage && <p className="seller-subscription-preview-message" role="status">{previewMessage}</p>}<div className="seller-subscription-modal-actions"><Button type="button" variant="secondary" onClick={() => { setSelectedPlan(null); setPreviewMessage(""); }}>Cancel</Button><Button type="button" onClick={continuePlanPreview} disabled={Boolean(previewMessage)}>Continue Preview</Button></div></div>}
    </Modal>

    <Modal open={cancelPreviewOpen} onClose={() => setCancelPreviewOpen(false)} title="Cancellation preview">
      <div className="seller-subscription-confirm-preview"><p className="seller-subscription-confirm-note">This is a preview only. No real subscription is cancelled and no data is stored.</p><label className="seller-subscription-cancel-check"><input type="checkbox" checked={cancelConfirmed} onChange={(event) => setCancelConfirmed(event.target.checked)} /><span>I understand this would only cancel a real subscription when the billing service is connected.</span></label><div className="seller-subscription-modal-actions"><Button type="button" variant="secondary" onClick={() => setCancelPreviewOpen(false)}>Close</Button><Button type="button" disabled={!cancelConfirmed} onClick={() => setCancelPreviewOpen(false)}>Preview Complete</Button></div></div>
    </Modal>
  </section>;
}

function readSellerSettingsPreferences(user) {
  try {
    const saved = JSON.parse(localStorage.getItem(`dailymrt:seller-settings:${user?.id || "guest"}`) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function SellerSettingsPage({ user, onSignOut }) {
  const sellerSubmissions = useSellerSubmissions();
  const sellerSubmission = sellerSubmissions.find((item) => item.sellerId === user?.id);
  const preferencesKey = `dailymrt:seller-settings:${user?.id || "guest"}`;
  const [savedPreferences, setSavedPreferences] = useState(() => readSellerSettingsPreferences(user));
  const [activeSection, setActiveSection] = useState("profile");
  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phoneNumber || "",
  });
  const [profilePhoto, setProfilePhoto] = useState("");
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [language, setLanguage] = useState(() => getSellerLanguage(user?.id));
  const [textSize, setTextSize] = useState(savedPreferences.textSize || "normal");
  const [highContrast, setHighContrast] = useState(Boolean(savedPreferences.highContrast));
  const [reduceMotion, setReduceMotion] = useState(Boolean(savedPreferences.reduceMotion));
  const [notificationPreferences, setNotificationPreferences] = useState(savedPreferences.notifications || {
    newOrders: true,
    cancellations: true,
    lowStock: true,
    payments: true,
    weeklyPayments: true,
    subscriptions: true,
    promotions: false,
  });
  const [notificationChannels, setNotificationChannels] = useState(savedPreferences.channels || {
    inApp: true,
    email: true,
    sms: false,
    whatsapp: false,
  });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [permissionNotice, setPermissionNotice] = useState("");

  useEffect(() => {
    const root = document.querySelector(".workspace.seller");
    if (!root) return undefined;
    root.classList.toggle("seller-text-large", textSize === "large");
    root.classList.toggle("seller-text-extra-large", textSize === "extra");
    root.classList.toggle("seller-high-contrast", highContrast);
    root.classList.toggle("seller-reduce-motion", reduceMotion);
    return () => {
      root.classList.remove("seller-text-large", "seller-text-extra-large", "seller-high-contrast", "seller-reduce-motion");
    };
  }, [textSize, highContrast, reduceMotion]);

  if (user?.role !== "seller") {
    return <section className="seller-settings-access"><span><Settings size={27} /></span><h2>Sign in to manage settings</h2><p>Use your seller account to update profile and seller preferences.</p><Link className="seller-settings-primary" to="/login/seller">Seller sign in</Link></section>;
  }

  function persistPreferences(nextPreferences) {
    try {
      localStorage.setItem(preferencesKey, JSON.stringify(nextPreferences));
      setSavedPreferences(nextPreferences);
      return "";
    } catch {
      return "Your browser could not save this preference.";
    }
  }

  function saveDisplayPreference(nextTextSize = textSize, nextHighContrast = highContrast, nextReduceMotion = reduceMotion) {
    const error = persistPreferences({
      ...savedPreferences,
      textSize: nextTextSize,
      highContrast: nextHighContrast,
      reduceMotion: nextReduceMotion,
    });
    setProfileNotice(error || "Appearance preference saved on this browser only.");
  }

  function resetAppearance() {
    setTextSize("normal");
    setHighContrast(false);
    setReduceMotion(false);
    const error = persistPreferences({
      ...savedPreferences,
      textSize: "normal",
      highContrast: false,
      reduceMotion: false,
    });
    setProfileNotice(error || "Appearance reset to the default for this browser.");
  }

  function selectLanguage(nextLanguage) {
    setLanguage(nextLanguage);
    try {
      localStorage.setItem(`dailymrt:seller-language:${user.id}`, nextLanguage);
      setProfileNotice(nextLanguage === "en"
        ? "Seller language set to English."
        : "Seller language preference saved. Some existing screens may still use English.");
    } catch {
      setProfileNotice("Your browser could not save the language preference.");
    }
  }

  function saveNotifications(nextNotifications, nextChannels) {
    const error = persistPreferences({
      ...savedPreferences,
      notifications: nextNotifications,
      channels: nextChannels,
      textSize,
      highContrast,
      reduceMotion,
    });
    setProfileNotice(error || "Notification preferences saved on this browser only. No messages will be sent.");
  }

  async function selectProfilePhoto(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProfileError("Choose an image file for your profile photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError("Choose a profile photo smaller than 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfilePhoto(String(reader.result || ""));
      setProfileError("");
    };
    reader.onerror = () => setProfileError("Could not preview this profile photo.");
    reader.readAsDataURL(file);
  }

  function saveProfile(event) {
    event.preventDefault();
    setProfileError("");
    if (!profile.name.trim()) {
      setProfileError("Enter the seller's full name.");
      return;
    }
    setProfileEditing(false);
    setProfileNotice("Name preview updated on this page only. Registered email and phone changes require verification.");
  }

  async function requestLocationPermission() {
    if (!navigator.geolocation) {
      setPermissionNotice("Location access is not supported by this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setPermissionNotice("Location permission was granted for this browser session."),
      (permissionError) => setPermissionNotice(permissionError.code === 1
        ? "Location permission was denied. You can change it in browser settings."
        : "Location could not be requested right now."),
      { maximumAge: 600000, timeout: 10000 }
    );
  }

  async function requestCameraPermission() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionNotice("Camera access is not supported by this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      setPermissionNotice("Camera permission was checked and then closed.");
    } catch {
      setPermissionNotice("Camera permission was denied or could not be opened.");
    }
  }

  const initials = (profile.name || user.name || "Seller").split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const sections = [
    ["profile", "Account profile", UserRound],
    ["security", "Password and security", LockKeyhole],
    ["language", "Language", AtSign],
    ["accessibility", "Easy Reading", Eye],
    ["notifications", "Notifications", Bell],
    ["shop", "Shop preferences", Store],
    ["agreements-documents", "Agreements & Documents", FileText],
    ["privacy", "Privacy and permissions", ShieldCheck],
    ["support", "Help and support", CircleHelp],
  ];

  return <section className="seller-settings-page">
    <article className="seller-settings-profile-banner">
      <div className="seller-settings-avatar">{profilePhoto ? <img src={profilePhoto} alt="" /> : <span>{initials}</span>}</div>
      <div className="seller-settings-profile-copy"><span>SELLER ACCOUNT</span><h2>{profile.name || "Seller"}</h2><p>{profile.email || "Registered email unavailable"}</p><small>{profile.phone || "Registered phone unavailable"}</small></div>
      <div className="seller-settings-status"><span>Account status</span><strong>{user?.status || "Active demo session"}</strong></div>
      <button type="button" className="seller-settings-edit-profile" onClick={() => { setActiveSection("profile"); setProfileEditing(true); }}><Pencil size={16} />Edit Profile</button>
    </article>

    {profileNotice && <div className="seller-settings-notice" role="status"><CheckCircle2 size={17} /><p>{profileNotice}</p><button type="button" aria-label="Dismiss message" onClick={() => setProfileNotice("")}>×</button></div>}

    <div className="seller-settings-layout">
      <nav className="seller-settings-menu" aria-label="Settings sections">
        {sections.map(([key, label, SectionIcon]) => <button type="button" key={key} aria-pressed={activeSection === key} className={activeSection === key ? "is-active" : ""} onClick={() => { setProfileNotice(""); setActiveSection(key); }}><SectionIcon size={18} /><span>{label}</span><ChevronRight size={16} /></button>)}
      </nav>

      <div className="seller-settings-content">
        {activeSection === "profile" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><UserRound size={20} /></span><div><h2>Personal information</h2><p>Your seller account details.</p></div></div>{profileEditing ? <form className="seller-settings-profile-form" onSubmit={saveProfile}><label>Full name<input value={profile.name} onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))} required maxLength={100} /></label><label>Profile photo<span className="seller-settings-photo-actions"><input type="file" accept="image/*" onChange={selectProfilePhoto} /><small>Preview only · maximum 5 MB</small></span></label><label>Mobile number<input value={profile.phone} readOnly /><small>Phone changes require the existing authorized verification process.</small></label><label>Email address<input type="email" value={profile.email} readOnly /><small>Email changes require the existing authorized verification process.</small></label>{profileError && <p className="seller-settings-error" role="alert">{profileError}</p>}<div className="seller-settings-form-actions"><Button type="button" variant="secondary" onClick={() => { setProfileEditing(false); setProfileError(""); setProfile({ name: user?.name || "", email: user?.email || "", phone: user?.phoneNumber || "" }); }}>Cancel</Button><Button type="submit">Save Changes</Button></div></form> : <div className="seller-settings-info-grid"><div><span>Full name</span><strong>{profile.name || "Not provided"}</strong></div><div><span>Email address</span><strong>{profile.email || "Not provided"}</strong></div><div><span>Mobile number</span><strong>{profile.phone || "Not provided"}</strong></div></div>}</section>}

        {activeSection === "agreements-documents" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><FileText size={20} /></span><div><h2>Agreements &amp; Documents</h2><p>Review agreement consent and seller verification documents.</p></div></div><div className="seller-settings-info-grid"><div><span>Agreement version</span><strong>{sellerSubmission?.agreementAcceptance?.version || user?.agreementVersion || "Not accepted"}</strong></div><div><span>Consent recorded</span><strong>{sellerSubmission?.agreementAcceptance?.acceptedAt ? new Date(sellerSubmission.agreementAcceptance.acceptedAt).toLocaleString("en-IN") : "Not recorded"}</strong></div><div><span>Signature verification</span><strong>{user?.signatureStatus === "VERIFIED" ? "Verified" : "Not verified"}</strong></div><div><span>Signed agreement</span><strong>Unavailable until a signing provider is configured</strong></div></div><p className="seller-form-hint">Agreement acceptance is not a verified signature. Seller approval remains blocked until signing is verified.</p><h3>Submitted documents</h3>{sellerSubmission?.documents?.length ? <ul>{sellerSubmission.documents.map((document) => <li key={document.id}>{document.documentName || document.label} \u00b7 {document.status || "pending"}</li>)}</ul> : <p>No documents have been submitted yet.</p>}<Link className="button secondary" to="/seller/verification">Review verification requirements</Link></section>}

        {activeSection === "security" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><LockKeyhole size={20} /></span><div><h2>Password and security</h2><p>Use existing account security services.</p></div></div><div className="seller-settings-action-list"><Link to="/forgot-password"><span><LockKeyhole size={18} /></span><div><strong>Change Password</strong><small>Open the existing password recovery and account security flow.</small></div><ChevronRight size={17} /></Link><Link to="/forgot-password"><span><Mail size={18} /></span><div><strong>Forgot Password</strong><small>Request account recovery through the existing sign-in process.</small></div><ChevronRight size={17} /></Link><button type="button" disabled><span><ShieldCheck size={18} /></span><div><strong>Two-step verification</strong><small>Not connected. No fake verification status is shown.</small></div><ChevronRight size={17} /></button><button type="button" disabled><span><History size={18} /></span><div><strong>Active login sessions</strong><small>Session management is not available in this seller frontend.</small></div><ChevronRight size={17} /></button><button type="button" onClick={onSignOut}><span><Power size={18} /></span><div><strong>Sign Out</strong><small>End this seller session using existing authentication.</small></div><ChevronRight size={17} /></button></div></section>}

        {activeSection === "language" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><AtSign size={20} /></span><div><h2>Language</h2><p>Choose the seller interface language. Translation is currently partial.</p></div></div><div className="seller-settings-language-grid">{SELLER_LANGUAGE_OPTIONS.map((option) => <button type="button" key={option.id} className={language === option.id ? "is-active" : ""} aria-pressed={language === option.id} onClick={() => selectLanguage(option.id)}><span>{option.id === "en" ? "A" : option.id === "te" ? "తె" : "हि"}</span><div><strong>{option.label}</strong><small>{option.id === "en" ? "English seller interface" : option.id === "te" ? "తెలుగు కోసం భాగిక మద్దతు" : "हिन्दी के लिए आंशिक समर्थन"}</small></div>{language === option.id && <Check size={17} />}</button>)}</div><p className="seller-settings-field-note"><CircleHelp size={16} />Core seller navigation uses your selected language where translations are available. Existing screens may continue to display English until translations are completed.</p></section>}

        {activeSection === "accessibility" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><Eye size={20} /></span><div><h2>Easy Reading Mode</h2><p>Preview and save supported appearance preferences.</p></div></div><fieldset className="seller-settings-fieldset"><legend>Text size</legend><div>{[["normal","Normal"],["large","Large"],["extra","Extra-large"]].map(([id,label]) => <button type="button" key={id} className={textSize === id ? "is-active" : ""} aria-pressed={textSize === id} onClick={() => { setTextSize(id); saveDisplayPreference(id, highContrast, reduceMotion); }}>{label}</button>)}</div></fieldset><div className="seller-settings-toggle-list"><label><div><strong>High contrast mode</strong><small>Use stronger borders and colours.</small></div><input type="checkbox" checked={highContrast} onChange={(event) => { setHighContrast(event.target.checked); saveDisplayPreference(textSize, event.target.checked, reduceMotion); }} /></label><label><div><strong>Reduce animations</strong><small>Reduce hover and movement effects.</small></div><input type="checkbox" checked={reduceMotion} onChange={(event) => { setReduceMotion(event.target.checked); saveDisplayPreference(textSize, highContrast, event.target.checked); }} /></label></div><div className={`seller-settings-appearance-preview text-${textSize}${highContrast ? " is-high-contrast" : ""}`}><span>Live appearance preview</span><strong>Manage your shop with clear, readable text.</strong><p>Buttons, cards and important actions remain easy to see.</p></div><button type="button" className="seller-settings-reset" onClick={resetAppearance}>Reset to Default</button></section>}

        {activeSection === "notifications" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><Bell size={20} /></span><div><h2>Notification preferences</h2><p>Choose preferences for this browser preview. No messages are sent.</p></div></div><div className="seller-settings-toggle-list seller-settings-notification-list">{[
          ["newOrders","New order alerts",true],
          ["cancellations","Order cancellation alerts",true],
          ["lowStock","Low-stock alerts",true],
          ["payments","Payment and withdrawal alerts",true],
          ["weeklyPayments","Weekly payment reminders",true],
          ["subscriptions","Subscription reminders",true],
          ["promotions","Promotional messages",false],
        ].map(([key,label,essential]) => <label key={key}><div><strong>{label}</strong><small>{essential ? "Essential seller update" : "Optional promotional message"}</small></div><input type="checkbox" checked={Boolean(notificationPreferences[key])} onChange={(event) => { const next = { ...notificationPreferences, [key]: event.target.checked }; setNotificationPreferences(next); saveNotifications(next, notificationChannels); }} /></label>)}</div><fieldset className="seller-settings-channel-options"><legend>Preference channels</legend><div>{[["inApp","In-app"],["email","Email"],["sms","SMS"],["whatsapp","WhatsApp"]].map(([key,label]) => <label key={key}><input type="checkbox" checked={Boolean(notificationChannels[key])} onChange={(event) => { const next = { ...notificationChannels, [key]: event.target.checked }; setNotificationChannels(next); saveNotifications(notificationPreferences, next); }} /><span>{label}</span></label>)}</div></fieldset><p className="seller-settings-field-note"><LockKeyhole size={16} />No notification or messaging service is connected.</p></section>}

        {activeSection === "shop" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><Store size={20} /></span><div><h2>Shop preferences</h2><p>Open existing seller tools instead of duplicate settings.</p></div></div><div className="seller-settings-action-list"><Link to="/seller/profile"><span><Clock3 size={18} /></span><div><strong>Shop opening hours</strong><small>Manage the weekly schedule on Business Profile.</small></div><ChevronRight size={16} /></Link><Link to="/seller/profile"><span><Store size={18} /></span><div><strong>Shop availability</strong><small>Review shop profile and availability information.</small></div><ChevronRight size={16} /></Link><Link to="/seller/orders"><span><ClipboardList size={18} /></span><div><strong>Order preferences</strong><small>Open existing order management.</small></div><ChevronRight size={16} /></Link><Link to="/seller/profile"><span><MapPin size={18} /></span><div><strong>Pickup address</strong><small>Manage address details on Business Profile.</small></div><ChevronRight size={16} /></Link><Link to="/seller/inventory"><span><Boxes size={18} /></span><div><strong>Low-stock alert settings</strong><small>Manage stock alerts on the Stock page.</small></div><ChevronRight size={16} /></Link></div></section>}

        {activeSection === "privacy" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><ShieldCheck size={20} /></span><div><h2>Privacy and permissions</h2><p>Review permission information without sending data.</p></div></div><div className="seller-settings-action-list"><button type="button" disabled><span><Eye size={18} /></span><div><strong>Privacy preferences</strong><small>Backend privacy controls are not connected.</small></div><ChevronRight size={16} /></button><button type="button" onClick={() => setPermissionNotice("Browser notifications require a supported notification service. No notifications are sent in this demo.")}><span><Bell size={18} /></span><div><strong>Notification permissions</strong><small>Check your browser permission settings.</small></div><ChevronRight size={16} /></button><button type="button" onClick={requestCameraPermission}><span><Camera size={18} /></span><div><strong>Camera and photo permissions</strong><small>Request camera access only when you choose.</small></div><ChevronRight size={16} /></button><button type="button" onClick={requestLocationPermission}><span><MapPin size={18} /></span><div><strong>Location permissions</strong><small>Use browser location only when requested.</small></div><ChevronRight size={16} /></button><Link to="/privacy-policy"><span><FileCheck2 size={18} /></span><div><strong>Privacy policy</strong><small>Open the existing DailyMrt privacy page.</small></div><ChevronRight size={16} /></Link><button type="button" className="is-danger" onClick={() => { setDeleteConfirmed(false); setDeleteOpen(true); }}><span><Trash2 size={18} /></span><div><strong>Account deletion request</strong><small>Preview a request interface. No account is deleted.</small></div><ChevronRight size={16} /></button></div>{permissionNotice && <p className="seller-settings-field-note" role="status"><ShieldCheck size={16} />{permissionNotice}</p>}</section>}

        {activeSection === "support" && <section className="seller-settings-card"><div className="seller-settings-card-heading"><span><CircleHelp size={20} /></span><div><h2>Help and support</h2><p>Find existing help resources.</p></div></div><div className="seller-settings-action-list"><Link to="/help-center"><span><CircleHelp size={18} /></span><div><strong>Frequently asked questions</strong><small>Open the existing Help Center.</small></div><ChevronRight size={16} /></Link><Link to="/help-center"><span><Mail size={18} /></span><div><strong>Contact Support</strong><small>Use the existing support request flow.</small></div><ChevronRight size={16} /></Link><Link to="/help-center"><span><FileUp size={18} /></span><div><strong>Report a Problem</strong><small>Open the existing problem report options.</small></div><ChevronRight size={16} /></Link><Link to="/help-center"><span><ShieldCheck size={18} /></span><div><strong>Seller Guide</strong><small>Open available seller help topics.</small></div><ChevronRight size={16} /></Link></div></section>}
      </div>
    </div>

    <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Account deletion request preview">
      <div className="seller-settings-delete-preview"><p>This preview does not delete your account or any records.</p><label><input type="checkbox" checked={deleteConfirmed} onChange={(event) => setDeleteConfirmed(event.target.checked)} /><span>I understand that no account data will be deleted by this demo.</span></label><div className="seller-settings-modal-actions"><Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button><Button type="button" disabled={!deleteConfirmed} onClick={() => { setDeleteOpen(false); setProfileNotice("Account deletion preview closed. No account or records were deleted."); }}>Preview Complete</Button></div></div>
    </Modal>
  </section>;
}

function SellerPage({ view, user, onSignOut, productMode = "list", productId }) {
  const healthcareState = useContext(MarketplaceDemoContext);
  const sellerSubmission = useSellerSubmissions().find((item) => item.sellerId === user?.id);
  const licenceStatus = getLicenceExpiryStatus(sellerSubmission?.healthFields?.licenceValidityDate);
  useEffect(() => {
    if (licenceStatus !== "expired" || !healthcareState?.setSellerProducts) return;
    healthcareState.setSellerProducts((current) => current.map((product) => (
      product.sellerId === user?.id && (product.categoryId === HEALTHCARE_CATEGORY_ID || product.category?.toLowerCase().includes("health"))
        ? { ...product, status: "Paused", statusMessage: "Your drug licence has expired. Upload a renewed licence to resume selling." }
        : product
    )));
  }, [licenceStatus, healthcareState?.setSellerProducts, user?.id]);
  const titles = {
    verification:["Seller verification","Review or submit verification information"],
    products: productMode === "create"
      ? ["Add Product","Follow four simple steps to prepare your product listing."]
      : productMode === "edit"
        ? ["Edit Product","Update your product details."]
        : ["Products","View and manage your product catalogue."],
    healthcare:["Healthcare demo","Sample pharmacy listings and prescription requests"],
    inventory:["Stock","Track quantities and restocking needs"],
    orders:["Orders","Manage received orders"],
    money:["My Money","View earnings, withdrawals and payments"],
    subscription:["Subscription","Review the available subscription status"],
    settings:["Settings","Manage your seller account preferences"],
    returns:["Returns & Refunds","Review seller return requests and refund updates"],
    offers:["Offers & Promotions","Manage product discounts and eligible campaigns"],
    reviews:["Reviews","Read and respond to customer reviews"],
    support:["Seller Support","Get help with your seller account and store"],
  };
  const [title, subtitle] = titles[view] || ["Seller portal","Manage your business"];
  const nav = [["Overview","/seller"],["Business profile","/seller/profile"],["Verification","/seller/verification"],["Products","/seller/products"],["Inventory","/seller/inventory"],["Orders","/seller/orders"],["My Money","/seller/money"],["Subscription","/seller/subscription"]];
  const content = view === "orders"
    ? <SellerOrderManagement user={user} />
    : view === "inventory"
      ? <SellerInventoryManagement user={user} />
    : view === "products"
    ? <SellerProductManagement user={user} mode={productMode} productId={productId} />
    : view === "money"
      ? <SellerMoneyManagement user={user} />
    : view === "subscription"
      ? <SellerSubscriptionPage user={user} />
    : view === "settings"
      ? <SellerSettingsPage user={user} onSignOut={onSignOut} />
    : view === "profile"
      ? <SellerBusinessProfile user={user} />
    : view === "healthcare"
      ? <SellerHealthcareDemo products={healthcareState?.healthcareProducts || []} requests={healthcareState?.prescriptionRequests || []} user={user} />
      : view === "verification"
      ? isBackendSession()
        ? <SellerVerificationErrorBoundary><SellerVerificationPage /></SellerVerificationErrorBoundary>
        : <SellerVerificationStatusPage user={user} />
      : <section className="seller-feature-unavailable">
          <span><CircleHelp size={24} /></span><h2>{title}</h2>
          <p>{({
            profile: "Manage your shop details, contact information and setup.",
            inventory: "Stock updates are not connected in this frontend demo yet.",
            returns: "Seller return and refund APIs are not connected. No requests, refund amounts or statuses are fabricated.",
            offers: "Seller promotions are not connected to a campaign API. No discounts are published from this page.",
            reviews: "Verified buyer reviews and seller replies are not available through the current backend APIs.",
            support: "Seller-specific tickets are not connected. You can still browse the existing customer Help Center.",
          })[view] || "This seller feature is not available in the frontend demo yet."}</p>
          {view === "support" && <Link to="/help-center" className="seller-continue-setup">Open Help Center<ChevronRight size={18} /></Link>}
          <Link to="/seller" className="seller-continue-setup">Back to Seller Home<ChevronRight size={18} /></Link>
        </section>;
  if (user?.role !== "seller") {
    return <Navigate to="/login/seller" replace state={{ message: "Sign in with your seller account to continue.", returnTo: `/seller/${view || ""}` }} />;
  }
  return <Workspace title={title} subtitle={subtitle} role="seller" nav={nav} user={user} onSignOut={onSignOut}>{licenceStatus !== "none" && licenceStatus !== "valid" && <section className="seller-licence-banner" role="status"><b>{licenceStatus === "expired" ? "Your drug licence has expired. Upload a renewed licence to resume selling." : "Your drug licence expires within 30 days. Upload a renewed licence before it expires."}</b></section>}{content}</Workspace>;
}

const SELLER_PROFILE_DAYS = [
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
  ["sunday", "Sunday"],
];
const SELLER_PROFILE_PHOTOS = [
  ["logo", "Shop logo"],
  ["cover", "Cover photo"],
  ["exterior", "Shop exterior"],
  ["interior", "Shop interior"],
];

function SellerBusinessProfile({ user }) {
  const backendSession = isBackendSession();
  const [profile, setProfile] = useState(() => mapSellerBusinessProfile(null, user));
  const [savedProfile, setSavedProfile] = useState(() => mapSellerBusinessProfile(null, user));
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState("");
  const [categoryLoadError, setCategoryLoadError] = useState("");
  const [profileLoadAttempt, setProfileLoadAttempt] = useState(0);
  const [categoryLoadAttempt, setCategoryLoadAttempt] = useState(0);
  const [categoriesChanged, setCategoriesChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activationSubmitting, setActivationSubmitting] = useState(false);
  const [activationError, setActivationError] = useState("");
  const [activationNotice, setActivationNotice] = useState("");
  const [photoUploading, setPhotoUploading] = useState({});
  const [activeSection, setActiveSection] = useState("overview");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [formError, setFormError] = useState("");
  const [photoErrors, setPhotoErrors] = useState({});
  const photoInputs = useRef({});
  useEffect(() => {
    let active = true;
    if (user?.role !== "seller" || !backendSession) {
      setProfileLoading(false);
      return () => { active = false; };
    }

    setProfileLoading(true);
    setProfileLoadError("");
    getSellerBusinessProfile()
      .then((result) => {
        if (!active) return;
        const nextProfile = mapSellerBusinessProfile(result, user);
        setProfile(nextProfile);
        setSavedProfile(nextProfile);
      })
      .catch((error) => {
        if (active) setProfileLoadError(error instanceof Error ? error.message : "Could not load your business profile.");
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => { active = false; };
  }, [
    backendSession,
    profileLoadAttempt,
    user?.id,
    user?.role,
    user?.businessName,
    user?.name,
    user?.email,
    user?.phoneNumber,
    user?.sellerType,
  ]);
  useEffect(() => {
    let active = true;
    if (user?.role !== "seller" || !backendSession) {
      setCategoriesLoading(false);
      return () => { active = false; };
    }
    setCategoriesLoading(true);
    setCategoryLoadError("");
    getSellerProductCategories()
      .then((result) => {
        if (!active) return;
        if (!Array.isArray(result)) throw new Error("The category service returned an invalid response.");
        setCategoryOptions(result);
      })
      .catch((error) => {
        if (active) setCategoryLoadError(error instanceof Error ? error.message : "Could not load business categories.");
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => { active = false; };
  }, [backendSession, categoryLoadAttempt, user?.id, user?.role]);
  const verificationStatus = String(profile.verificationStatus || user?.verificationStatus || "not_submitted").toLowerCase();
  const verificationLabel = VERIFICATION_STATUSES[verificationStatus] || (verificationStatus === "suspended" ? "Suspended" : "Status unavailable");
  const businessStatus = String(profile.businessStatus || "not_submitted").toLowerCase();
  const businessStatusLabel = {
    draft: "Draft",
    active: "Active",
    inactive: "Inactive",
    suspended: "Suspended",
  }[businessStatus] || "Status unavailable";
  const verificationDocuments = [];
  const categoryById = new Map([
    ...profile.categories.map((category) => [category.id, category]),
    ...categoryOptions.map((category) => [category.id, category]),
  ]);
  const categories = profile.categoryIds.map((id) => categoryById.get(id)?.name).filter(Boolean);
  const addressSummary = [profile.addressLine, profile.area, profile.city].filter(Boolean).join(", ") || "Shop address not added";
  const contactSummary = profile.businessPhone || profile.ownerPhone || profile.email || "Contact details not added";
  const photoCount = Object.values(profile.photos).filter(Boolean).length;
  const setupComplete = profile.completion.completed;
  const setupTotal = profile.completion.total;
  const setupPercent = profile.completion.percent;
  const setupLabel = profile.completion.isComplete ? "Profile ready" : setupComplete === 0 ? "Not started" : "In progress";

  function updateProfile(key, value) {
    setProfile((current) => ({ ...current, [key]: value }));
    setFeedback("");
    setFormError("");
  }

  function updateHours(day, key, value) {
    setProfile((current) => ({
      ...current,
      hours: { ...current.hours, [day]: { ...current.hours[day], [key]: value } },
    }));
    setFeedback("");
    setFormError("");
  }

  function updateCategory(categoryId, selected) {
    setProfile((current) => ({
      ...current,
      categoryIds: selected
        ? [...new Set([...current.categoryIds, categoryId])]
        : current.categoryIds.filter((id) => id !== categoryId),
    }));
    setCategoriesChanged(true);
    setFeedback("");
  }

  async function updateShopPhoto(key, event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setPhotoErrors((current) => ({ ...current, [key]: "" }));
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoErrors((current) => ({ ...current, [key]: "Choose a JPG, PNG or WEBP image." }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoErrors((current) => ({ ...current, [key]: "Choose an image smaller than 5 MB." }));
      return;
    }
    setPhotoUploading((current) => ({ ...current, [key]: true }));
    try {
      const [photo] = await uploadSellerProductImages([file]);
      if (!photo?.url) throw new Error("The image upload did not return a URL.");
      setProfile((current) => ({ ...current, photos: { ...current.photos, [key]: photo.url } }));
      setFeedback("");
    } catch (error) {
      setPhotoErrors((current) => ({ ...current, [key]: error instanceof Error ? error.message : "Could not upload this photo." }));
    } finally {
      setPhotoUploading((current) => ({ ...current, [key]: false }));
    }
  }

  function removeShopPhoto(key) {
    setProfile((current) => ({ ...current, photos: { ...current.photos, [key]: "" } }));
    setFeedback("");
  }

  async function saveDraft(event) {
    event.preventDefault();
    setFormError("");
    if (activeSection === "hours") {
      const incompleteDay = SELLER_PROFILE_DAYS.find(([day]) => {
        const hours = profile.hours[day];
        return !hours.closed && Boolean(hours.open) !== Boolean(hours.close);
      });
      if (incompleteDay) {
        setFormError(`Add both opening and closing times for ${incompleteDay[1]}, or mark the shop closed.`);
        return;
      }
    }
    setSaving(true);
    try {
      const activeCategoryIds = categoryOptions
        .filter((category) => category.active !== false)
        .map((category) => category.id);
      const payload = buildSellerBusinessProfilePayload(profile, activeSection, {
        categoriesChanged,
        create: !profile.id,
        activeCategoryIds,
      });
      const result = profile.id
        ? await updateSellerBusinessProfile(payload)
        : await createSellerBusinessProfile(payload);
      const nextProfile = mapSellerBusinessProfile(result, user);
      setProfile(nextProfile);
      setSavedProfile(nextProfile);
      setCategoriesChanged(false);
      setActiveSection("overview");
      setFeedback("Business profile saved.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save your business profile. Your changes are still here.");
    } finally {
      setSaving(false);
    }
  }

  async function submitActivationRequest() {
    if (activationSubmitting) return;
    setActivationSubmitting(true);
    setActivationError("");
    setActivationNotice("");
    try {
      const result = await requestSellerBusinessActivation();
      const nextProfile = mapSellerBusinessProfile(result, user);
      setProfile(nextProfile);
      setSavedProfile(nextProfile);
      setActivationNotice("Business activation request submitted for Admin review.");
    } catch (error) {
      setActivationError(
        error instanceof Error
          ? error.message
          : "Could not submit the business activation request.",
      );
    } finally {
      setActivationSubmitting(false);
    }
  }

  function cancelEdit() {
    setProfile(savedProfile);
    setCategoriesChanged(false);
    setFormError("");
    setPhotoErrors({});
    setActiveSection("overview");
  }

  function editSection(section) {
    setPreviewOpen(false);
    setCategoriesChanged(false);
    setFormError("");
    setActiveSection(section);
  }

  if (user?.role !== "seller") {
    return <section className="seller-profile-access">
      <span><Store size={27} /></span>
      <h2>Sign in to manage your shop</h2>
      <p>Use your seller account to view and edit your business profile.</p>
      <Link to="/login/seller" className="seller-profile-primary-button">Seller sign in</Link>
    </section>;
  }

  if (!backendSession) {
    return <section className="seller-profile-access">
      <span><Store size={27} /></span>
      <h2>Connect your seller account</h2>
      <p>Business profile editing requires a backend-connected seller account so changes can be saved securely.</p>
      <Link to="/login/seller" className="seller-profile-primary-button">Seller sign in</Link>
    </section>;
  }

  if (profileLoading) {
    return <section className="seller-profile-access" role="status"><p>Loading your saved business profile…</p></section>;
  }

  if (profileLoadError) {
    return <section className="seller-profile-access" role="alert">
      <h2>Could not load your business profile</h2>
      <p>{profileLoadError}</p>
      <Button onClick={() => setProfileLoadAttempt((attempt) => attempt + 1)}>Try again</Button>
    </section>;
  }

  const activeCategories = categoryOptions.filter((category) => category.active !== false);
  const parentCategoryById = new Map(categoryOptions.map((category) => [category.id, category]));
  const unavailableSelectedCategories = profile.categories.filter((category) =>
    !category.active && profile.categoryIds.includes(category.id));
  const availableCategories = [
    ...activeCategories.map((category) => ({
      ...category,
      label: category.parentId
        ? `${category.parentName || parentCategoryById.get(category.parentId)?.name || "Category"} / ${category.name}`
        : category.name,
    })),
    ...unavailableSelectedCategories.map((category) => ({
      ...category,
      label: `${category.parentName ? `${category.parentName} / ` : ""}${category.name} (inactive — deselect to remove)`,
    })),
  ];
  const activeSectionLabel = {
    details: "Shop details",
    address: "Shop address",
    contact: "Contact details",
    hours: "Opening hours",
    photos: "Shop photos",
  }[activeSection];
  const shopInitial = profile.shopName.trim().slice(0, 1).toUpperCase();
  const activationStatus = String(profile.activationStatus || profile.businessStatus || "draft").toLowerCase();
  const activationStatusLabel = {
    draft: "Draft",
    pending: "Pending review",
    active: "Active",
    approved: "Approved",
    rejected: "Rejected",
  }[activationStatus] || "Status unavailable";

  if (previewOpen) {
    return <section className="seller-business-profile">
      <div className="seller-profile-private-preview" role="note"><Eye size={18} /><p>This is a private preview of your business profile. It is not published to customers.</p><Button variant="secondary" onClick={() => setPreviewOpen(false)}>Close preview</Button></div>
      <article className="seller-profile-preview-card">
        <div className="seller-profile-preview-cover">
          {profile.photos.cover && <img src={resolveApiAssetUrl(profile.photos.cover)} alt="" />}
          {!profile.photos.cover && <span><ImagePlus size={25} />Cover photo not added</span>}
        </div>
        <div className="seller-profile-preview-body">
          <div className="seller-profile-preview-logo">{profile.photos.logo ? <img src={resolveApiAssetUrl(profile.photos.logo)} alt={`${profile.shopName || "Shop"} logo`} /> : <span>{shopInitial || <Store size={27} />}</span>}</div>
          <h2>{profile.shopName || "Shop name not added"}</h2>
          <p>{categories.join(", ") || "Business category not added"}</p>
          <p className="seller-profile-preview-address"><MapPin size={16} />{addressSummary}</p>
          <p>{profile.description || "Add a short description to tell customers about your shop."}</p>
          <Button variant="secondary" onClick={() => setPreviewOpen(false)}>Back to profile</Button>
        </div>
      </article>
    </section>;
  }

  if (activeSection !== "overview") {
    return <section className="seller-business-profile">
      <div className="seller-profile-editor-heading">
        <button type="button" className="seller-profile-back-button" onClick={cancelEdit}><ArrowLeft size={17} />Back to Business Profile</button>
        <span>Changes save to your business profile</span>
      </div>
      <div className="seller-profile-edit-card">
        <div className="seller-profile-edit-title"><span>{activeSection === "details" ? <Building2 size={21} /> : activeSection === "address" ? <MapPin size={21} /> : activeSection === "contact" ? <Phone size={21} /> : activeSection === "hours" ? <Clock3 size={21} /> : <ImagePlus size={21} />}</span><div><h2>{activeSectionLabel}</h2><p>Update the information for your shop. Changes are saved to your business profile.</p></div></div>
        <form className="seller-profile-form" onSubmit={saveDraft}>
          {activeSection === "details" && <>
            <div className="seller-profile-form-grid">
              <label className="seller-profile-field" htmlFor="shop-name">Shop name <span>Required</span><input id="shop-name" value={profile.shopName} onChange={(event) => updateProfile("shopName", event.target.value)} required maxLength={100} placeholder="Enter your shop name" /></label>
              <label className="seller-profile-field" htmlFor="shop-owner">Owner name<input id="shop-owner" value={profile.ownerName} onChange={(event) => updateProfile("ownerName", event.target.value)} maxLength={100} placeholder="Enter the owner's name" /></label>
              <label className="seller-profile-field" htmlFor="business-type">Business type<select id="business-type" value={profile.businessType} onChange={(event) => updateProfile("businessType", event.target.value)}><option value="">Choose business type</option>{Object.entries(SELLER_TYPES).map(([id, type]) => <option value={id} key={id}>{type.label}</option>)}</select></label>
              <label className="seller-profile-field" htmlFor="shop-subcategory">Subcategory<input id="shop-subcategory" value={profile.subcategory} onChange={(event) => updateProfile("subcategory", event.target.value)} maxLength={80} placeholder="Example: home goods" /></label>
              <label className="seller-profile-field" htmlFor="shop-established">Year established<input id="shop-established" type="number" min="1800" max={new Date().getFullYear()} value={profile.yearEstablished} onChange={(event) => updateProfile("yearEstablished", event.target.value)} placeholder="Example: 2018" /></label>
              <label className="seller-profile-field seller-profile-wide" htmlFor="shop-description">Shop description<textarea id="shop-description" rows={4} maxLength={800} value={profile.description} onChange={(event) => updateProfile("description", event.target.value)} placeholder="Tell people what makes your shop special." /></label>
            </div>
            <fieldset className="seller-profile-category-options"><legend>Business categories</legend><p>Choose the categories your shop sells.</p>{categoriesLoading && <p role="status">Loading active categories…</p>}{categoryLoadError && <p className="seller-profile-error" role="alert">{categoryLoadError} <button type="button" onClick={() => setCategoryLoadAttempt((attempt) => attempt + 1)}>Retry</button></p>}{!categoriesLoading && availableCategories.length === 0 && !categoryLoadError && <p>No active product categories are available yet.</p>}<div>{availableCategories.map((category) => <label key={category.id}><input type="checkbox" checked={profile.categoryIds.includes(category.id)} onChange={(event) => updateCategory(category.id, event.target.checked)} /><span>{category.label}</span></label>)}</div></fieldset>
          </>}

          {activeSection === "address" && <div className="seller-profile-form-grid">
            <label className="seller-profile-field seller-profile-wide" htmlFor="shop-address-line">Shop number and street<input id="shop-address-line" value={profile.addressLine} onChange={(event) => updateProfile("addressLine", event.target.value)} maxLength={180} placeholder="Shop number, building and street" /></label>
            <label className="seller-profile-field" htmlFor="shop-area">Area or locality<input id="shop-area" value={profile.area} onChange={(event) => updateProfile("area", event.target.value)} maxLength={100} placeholder="Area or locality" /></label>
            <label className="seller-profile-field" htmlFor="shop-landmark">Landmark<input id="shop-landmark" value={profile.landmark} onChange={(event) => updateProfile("landmark", event.target.value)} maxLength={120} placeholder="Nearby landmark" /></label>
            <label className="seller-profile-field" htmlFor="shop-city">City<input id="shop-city" value={profile.city} onChange={(event) => updateProfile("city", event.target.value)} maxLength={80} placeholder="City" /></label>
            <label className="seller-profile-field" htmlFor="shop-district">District<input id="shop-district" value={profile.district} onChange={(event) => updateProfile("district", event.target.value)} maxLength={80} placeholder="District" /></label>
            <label className="seller-profile-field" htmlFor="shop-state">State<input id="shop-state" value={profile.state} onChange={(event) => updateProfile("state", event.target.value)} maxLength={80} placeholder="State" /></label>
            <label className="seller-profile-field" htmlFor="shop-pin">PIN code<input id="shop-pin" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={profile.postalCode} onChange={(event) => updateProfile("postalCode", event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit PIN code" /><small>Enter six digits.</small></label>
            <label className="seller-profile-field seller-profile-wide" htmlFor="shop-pickup-address">Pickup address<textarea id="shop-pickup-address" rows={3} value={profile.pickupAddress} onChange={(event) => updateProfile("pickupAddress", event.target.value)} placeholder="Leave blank if pickup uses the shop address." /></label>
          </div>}

          {activeSection === "contact" && <div className="seller-profile-form-grid">
            <label className="seller-profile-field" htmlFor="shop-owner-phone">Owner phone number<input id="shop-owner-phone" type="tel" pattern="(?=(?:.*[0-9]){8})[+0-9() -]{8,18}" maxLength={18} value={profile.ownerPhone} onChange={(event) => updateProfile("ownerPhone", event.target.value)} placeholder="Phone number with area code" /></label>
            <label className="seller-profile-field" htmlFor="shop-business-phone">Business phone number<input id="shop-business-phone" type="tel" pattern="(?=(?:.*[0-9]){8})[+0-9() -]{8,18}" maxLength={18} value={profile.businessPhone} onChange={(event) => updateProfile("businessPhone", event.target.value)} placeholder="Shop phone number" /></label>
            <label className="seller-profile-field" htmlFor="shop-email">Business email<input id="shop-email" type="email" maxLength={150} value={profile.email} onChange={(event) => updateProfile("email", event.target.value)} placeholder="shop@example.com" /></label>
            <label className="seller-profile-field" htmlFor="shop-whatsapp">WhatsApp business number<input id="shop-whatsapp" type="tel" pattern="(?=(?:.*[0-9]){8})[+0-9() -]{8,18}" maxLength={18} value={profile.whatsapp} onChange={(event) => updateProfile("whatsapp", event.target.value)} placeholder="WhatsApp number" /></label>
          </div>}

          {activeSection === "hours" && <div className="seller-profile-hours">
            <p>Set your usual hours. Choose "Closed" for days when the shop does not open.</p>
            {SELLER_PROFILE_DAYS.map(([day, label]) => {
              const hours = profile.hours[day];
              return <div className={`seller-profile-hours-row${hours.closed ? " is-closed" : ""}`} key={day}>
                <strong>{label}</strong>
                <label className="seller-profile-time-field" htmlFor={`hours-open-${day}`}>Opens<input id={`hours-open-${day}`} type="time" value={hours.open} disabled={hours.closed} onChange={(event) => updateHours(day, "open", event.target.value)} /></label>
                <label className="seller-profile-time-field" htmlFor={`hours-close-${day}`}>Closes<input id={`hours-close-${day}`} type="time" value={hours.close} disabled={hours.closed} onChange={(event) => updateHours(day, "close", event.target.value)} /></label>
                <label className="seller-profile-closed-toggle"><input type="checkbox" checked={hours.closed} onChange={(event) => updateHours(day, "closed", event.target.checked)} /><span>Closed</span></label>
              </div>;
            })}
          </div>}

          {activeSection === "photos" && <div className="seller-profile-photo-grid">
            {SELLER_PROFILE_PHOTOS.map(([key, label]) => <article className="seller-profile-photo-card" key={key}>
              <div className={`seller-profile-photo-preview is-${key}`}>{profile.photos[key] ? <img src={resolveApiAssetUrl(profile.photos[key])} alt={`${label} preview`} /> : <span><ImagePlus size={27} />No {label.toLowerCase()} added</span>}</div>
              <div className="seller-profile-photo-copy"><h3>{label}</h3><p>Upload an image, then save this section to attach it to your business profile.</p></div>
              <input ref={(element) => { photoInputs.current[key] = element; }} className="seller-profile-file-input" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" aria-label={`${profile.photos[key] ? "Replace" : "Upload"} ${label.toLowerCase()}`} onChange={(event) => updateShopPhoto(key, event)} />
              {photoErrors[key] && <p className="seller-profile-error" role="alert">{photoErrors[key]}</p>}
              <div className="seller-profile-photo-actions"><Button type="button" variant="secondary" disabled={photoUploading[key]} onClick={() => photoInputs.current[key]?.click()}><Camera size={16} />{photoUploading[key] ? "Uploading…" : profile.photos[key] ? "Replace photo" : "Upload photo"}</Button>{profile.photos[key] && <Button type="button" variant="secondary" onClick={() => removeShopPhoto(key)}><X size={16} />Remove</Button>}</div>
            </article>)}
          </div>}

          {formError && <p className="seller-profile-error" role="alert">{formError}</p>}
          <div className="seller-profile-form-actions"><Button type="button" variant="secondary" onClick={cancelEdit} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving || Object.values(photoUploading).some(Boolean)}><Check size={17} />{saving ? "Saving…" : "Save Changes"}</Button></div>
        </form>
      </div>
    </section>;
  }

  return <section className="seller-business-profile">
    <div className="seller-profile-demo-notice" role="note"><CircleHelp size={18} /><p>Business profile changes are saved to your seller account. Activation is a separate Admin review; saving this profile does not publish your products.</p></div>
    {feedback && <div className="seller-profile-feedback" role="status"><CheckCircle2 size={18} /><p>{feedback}</p><button type="button" aria-label="Dismiss message" onClick={() => setFeedback("")}>×</button></div>}
    <article className="seller-business-hero">
      <div className="seller-business-cover">
        {profile.photos.cover ? <img src={resolveApiAssetUrl(profile.photos.cover)} alt="" /> : <div className="seller-business-cover-empty"><ImagePlus size={25} /><span>Cover photo not added</span></div>}
        <button type="button" onClick={() => editSection("photos")}><Camera size={16} />Add cover photo</button>
      </div>
      <div className="seller-business-identity">
        <div className="seller-business-logo">{profile.photos.logo ? <img src={resolveApiAssetUrl(profile.photos.logo)} alt={`${profile.shopName || "Shop"} logo`} /> : <span>{shopInitial || <Store size={29} />}</span>}</div>
        <button type="button" className="seller-business-logo-edit" onClick={() => editSection("photos")}><Camera size={15} />{profile.photos.logo ? "Change logo" : "Upload logo"}</button>
        <div className="seller-business-title">
          <h2>{profile.shopName || "Shop name not added"}</h2>
          <p>{categories.join(", ") || "Business category not added"}</p>
          <span className={`seller-profile-setup-status${profile.completion.isComplete ? " is-ready" : ""}`}>{setupLabel}</span>
          <span className={`seller-profile-setup-status${businessStatus === "active" ? " is-ready" : ""}`}>Business status: {businessStatusLabel}</span>
        </div>
        <div className="seller-business-hero-actions"><Button onClick={() => editSection("details")}><Pencil size={16} />Edit Shop</Button><Button variant="secondary" onClick={() => setPreviewOpen(true)}><Eye size={17} />Preview Shop</Button></div>
      </div>
      <div className="seller-business-meta"><span><MapPin size={17} />{addressSummary}</span><span><Building2 size={17} />{profile.businessType ? SELLER_TYPES[normalizeSellerType(profile.businessType)]?.label || "Business type" : "Business type not selected"}</span><span><CalendarDays size={17} />{profile.yearEstablished ? `Established ${profile.yearEstablished}` : "Year not added"}</span></div>
      <div className="seller-profile-completion"><div><strong>Shop setup</strong><span>{profile.id ? `${setupComplete} of ${setupTotal} details added` : "Save your profile to calculate setup progress"}</span>{profile.completion.missingRequiredFields.length > 0 && <span>Missing: {profile.completion.missingRequiredFields.join(", ")}</span>}</div><div className="seller-profile-progress" role="progressbar" aria-label="Shop profile completeness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={setupPercent}><span style={{ width: `${setupPercent}%` }} /></div><strong>{setupPercent}%</strong></div>
    </article>

    <section className="seller-profile-verification-card" aria-labelledby="seller-business-activation-heading">
      <div className="seller-profile-verification-heading">
        <span><Building2 size={21} /></span>
        <div><h2 id="seller-business-activation-heading">Business activation</h2><p>Admin activation is separate from seller verification and product approval.</p></div>
        <span className={`seller-profile-verification-status status-${activationStatus}`}>{activationStatusLabel}</span>
      </div>
      {activationStatus === "rejected" && profile.activationReviewReason && <p className="seller-profile-error" role="alert">Admin reason: {profile.activationReviewReason}</p>}
      {activationStatus === "pending" && <p role="status">Your request was submitted{profile.activationRequestedAt ? ` on ${new Date(profile.activationRequestedAt).toLocaleString()}` : ""}. Profile changes and duplicate requests are locked until Admin review.</p>}
      {activationStatus === "active" && <p role="status">Your business is active. You can activate each approved product individually from My Products.</p>}
      {activationStatus === "approved" && profile.businessStatus !== "active" && <p className="seller-profile-error" role="note">Business activation was approved previously, but the current business status is {profile.businessStatus || "unavailable"}. Products remain blocked until an Admin resolves the current status.</p>}
      {activationStatus !== "active" && activationStatus !== "pending" && !profile.completion.isComplete && <p className="seller-profile-error" role="note">Complete these profile requirements first: {profile.completion.missingRequiredFields.join(", ")}.</p>}
      {activationStatus !== "active" && activationStatus !== "pending" && verificationStatus !== "approved" && <p className="seller-profile-error" role="note">Seller verification is {verificationLabel.toLowerCase()}. Complete verification and wait for Admin approval before requesting business activation. <Link to="/seller/verification">Open Seller Verification</Link></p>}
      {activationError && <p className="seller-profile-error" role="alert">{activationError}</p>}
      {activationNotice && <p className="seller-profile-feedback" role="status">{activationNotice}</p>}
      {activationStatus !== "active" && activationStatus !== "pending" && <Button
        type="button"
        disabled={
          activationSubmitting ||
          !profile.id ||
          !profile.completion.isComplete ||
          verificationStatus !== "approved"
        }
        onClick={submitActivationRequest}
      >
        {activationSubmitting ? "Submitting…" : activationStatus === "rejected" ? "Resubmit for activation" : "Request business activation"}
      </Button>}
    </section>

    <div className="seller-profile-section-heading"><div><span>Manage your shop</span><h2>Business profile</h2><p>Choose a card to update that part of your shop profile.</p></div></div>
    <div className="seller-profile-management-grid">
      {[
        { key: "details", label: "Shop details", value: profile.shopName || "Name and category", icon: Store },
        { key: "address", label: "Shop address", value: addressSummary, icon: MapPin },
        { key: "contact", label: "Contact details", value: contactSummary, icon: Phone },
        { key: "hours", label: "Opening hours", value: SELLER_PROFILE_DAYS.some(([day]) => profile.hours[day].open || profile.hours[day].closed) ? "Weekly schedule" : "Hours not added", icon: Clock3 },
        { key: "photos", label: "Shop photos", value: `${photoCount} of ${SELLER_PROFILE_PHOTOS.length} photos added`, icon: ImagePlus },
      ].map(({ key, label, value, icon: SectionIcon }) => <button type="button" className="seller-profile-management-card" key={key} onClick={() => editSection(key)}>
        <span className="seller-profile-management-icon"><SectionIcon size={21} /></span><span className="seller-profile-management-copy"><strong>{label}</strong><small>{value}</small></span><ChevronRight size={19} />
      </button>)}
      <Link to="/seller/verification" className="seller-profile-management-card seller-profile-verification-link">
        <span className="seller-profile-management-icon"><ShieldCheck size={21} /></span><span className="seller-profile-management-copy"><strong>Business verification</strong><small>{verificationLabel} · View requirements</small></span><ChevronRight size={19} />
      </Link>
    </div>

    <section className="seller-profile-verification-card" aria-labelledby="seller-profile-verification-heading">
      <div className="seller-profile-verification-heading"><span><FileCheck2 size={21} /></span><div><h2 id="seller-profile-verification-heading">Business verification</h2><p>Requirements and statuses from your existing verification record.</p></div><span className={`seller-profile-verification-status status-${verificationStatus}`}>{verificationLabel}</span></div>
      <p className="seller-profile-security-note"><ShieldCheck size={16} />Identity and business documents are managed only in Seller Verification. This page does not upload or store document files.</p>
      {verificationDocuments.length > 0
        ? <ul className="seller-profile-document-list">{verificationDocuments.map(({ id, label, required, record }) => {
          const submitted = Array.isArray(record?.files) && record.files.length > 0;
          const docStatus = record?.status === "approved" ? "Approved"
            : record?.status === "rejected" ? "Rejected"
              : record?.status === "changes_requested" ? "Changes requested"
                : submitted || record?.status === "pending" ? "Pending review"
                  : !record?.status || record.status === "not_uploaded" ? "Not submitted"
                    : "Status unavailable";
          return <li key={id}><span><FileCheck2 size={17} /><strong>{label}</strong>{required && <small>Required</small>}</span><b className={`seller-profile-document-status doc-${record?.status || "not_uploaded"}`}>{docStatus}</b></li>;
        })}</ul>
        : <div className="seller-profile-no-documents"><p>Choose your business type and product categories in Seller Verification to see the documents that apply.</p></div>}
      <Link to="/seller/verification" className="seller-profile-verification-action"><ShieldCheck size={17} />Open Seller Verification<ChevronRight size={17} /></Link>
    </section>
  </section>;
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
  const submission = submissions.find((item) => item.sellerId === user?.id);
  const status = submission?.status || user?.verificationStatus || "not_submitted";
  const [step, setStep] = useState(status === "rejected" || status === "changes_requested" ? 2 : 0);
  const [editing, setEditing] = useState(status !== "pending");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [declaration, setDeclaration] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [personal, setPersonal] = useState({
    fullName: submission?.sellerName || user?.name || "",
    mobile: submission?.phoneNumber || user?.phoneNumber || "",
    email: submission?.email || user?.email || "",
  });
  const sellerType = normalizeSellerType(submission?.sellerType || user?.sellerType || "");
  const selectedProductTypes = submission?.selectedProductTypes || user?.selectedProductTypes || [];
  const selectedHealthTypes = submission?.selectedHealthTypes || user?.selectedHealthTypes || [];
  const conditionalIds = submission?.conditionalIds || [];
  const gstStatus = conditionalIds.find((id) => ["gst_registered", "gst_enrolment"].includes(id)) || "";
  const gstNumber = submission?.gstNumber || "";
  const [business, setBusiness] = useState({
    shopName: submission?.businessName || user?.businessName || "",
    businessType: sellerType,
    categoryIds: Array.isArray(selectedProductTypes) ? selectedProductTypes : [],
    address: submission?.businessAddress || user?.businessAddress || "",
    registration: submission?.businessRegistration || "",
  });
  const requirements = useMemo(() => sellerDocumentRequirements(
    business.businessType,
    [...conditionalIds, ...(gstStatus ? [gstStatus] : [])],
    business.categoryIds,
    selectedHealthTypes,
    { gstStatus, healthBusinessType: submission?.healthBusinessType || user?.healthBusinessType }
  ), [business.businessType, business.categoryIds, conditionalIds, gstStatus, selectedHealthTypes, submission, user]);
  const [documentFiles, setDocumentFiles] = useState({});
  const [documentErrors, setDocumentErrors] = useState({});
  const [bank, setBank] = useState({ holder: "", bankName: "", accountNumber: "", confirmAccountNumber: "", ifsc: "" });

  if (user?.role !== "seller") {
    return <section className="seller-verification-access"><span><ShieldCheck size={27} /></span><h2>Sign in to verify your shop</h2><p>Use your seller account to view or complete verification.</p><Link className="seller-verification-primary" to="/login/seller">Seller sign in</Link></section>;
  }

  function statusLabel(nextStatus) {
    if (nextStatus === "approved") return "Approved (demo)";
    if (nextStatus === "changes_requested") return "Changes Required";
    return {
      not_submitted: "Not Started",
      pending: "Under Review",
      submitted: "Submitted",
      rejected: "Rejected",
    }[nextStatus] || "Incomplete";
  }

  const personalComplete = Boolean(personal.fullName.trim() && /^[6-9]\d{9}$/.test(personal.mobile.replace(/\D/g, "").slice(-10)) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personal.email));
  const businessComplete = Boolean(business.shopName.trim() && business.businessType && business.categoryIds.length && business.address.trim());
  const existingDocuments = new Map((submission?.documents || []).map((document) => [document.id, document]));
  const requiredDocuments = requirements.filter((document) => document.required);
  const documentsComplete = requiredDocuments.length === 0
    ? requirements.every((document) => documentFiles[document.id]?.length || existingDocuments.get(document.id)?.files?.length)
    : requiredDocuments.every((document) => documentFiles[document.id]?.length || (existingDocuments.get(document.id)?.files?.length && !["rejected", "changes_requested"].includes(existingDocuments.get(document.id)?.status)));
  const bankComplete = Boolean(bank.holder.trim() && bank.bankName.trim() && /^\d{9,18}$/.test(bank.accountNumber) && bank.accountNumber === bank.confirmAccountNumber && /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(bank.ifsc.trim()));
  const completedSteps = [personalComplete, businessComplete, documentsComplete, bankComplete].filter(Boolean).length;
  const progress = Math.round(completedSteps / 4 * 100);

  async function handleDocumentUpload(documentId, event) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    setDocumentErrors((current) => ({ ...current, [documentId]: "" }));
    if (!files.length) return;
    const invalidType = files.find((file) => !["application/pdf", "image/jpeg", "image/png"].includes(file.type));
    if (invalidType) {
      setDocumentErrors((current) => ({ ...current, [documentId]: "Use a PDF, JPG or PNG file." }));
      return;
    }
    const oversized = files.find((file) => file.size > 5 * 1024 * 1024);
    if (oversized) {
      setDocumentErrors((current) => ({ ...current, [documentId]: "Each file must be 5 MB or smaller." }));
      return;
    }
    const previews = await Promise.all(files.map((file) => new Promise((resolve) => {
      if (!file.type.startsWith("image/")) {
        resolve({ name: file.name, type: file.type, size: file.size, preview: "" });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, type: file.type, size: file.size, preview: String(reader.result || "") });
      reader.onerror = () => resolve({ name: file.name, type: file.type, size: file.size, preview: "" });
      reader.readAsDataURL(file);
    })));
    setDocumentFiles((current) => ({ ...current, [documentId]: [...(current[documentId] || []), ...previews] }));
  }

  function removeDocument(documentId) {
    setDocumentFiles((current) => ({ ...current, [documentId]: [] }));
  }

  function continueStep() {
    setError("");
    if (step === 0 && !personalComplete) {
      setError("Add a valid name, 10-digit mobile number and email address.");
      return;
    }
    if (step === 1 && !businessComplete) {
      setError("Add the shop name, business type, category and shop address.");
      return;
    }
    if (step === 2 && !documentsComplete) {
      setError("Upload every required document before continuing. Optional documents are not required.");
      return;
    }
    if (step === 3 && !bankComplete) {
      setError("Complete all bank account fields and make sure the account numbers match.");
      return;
    }
    setStep((current) => Math.min(current + 1, 4));
  }

  function previewSubmission() {
    if (!personalComplete || !businessComplete || !documentsComplete || !bankComplete || !declaration) {
      setError("Complete every verification step and accept the declaration before previewing.");
      return;
    }
    setError("");
    setPreviewOpen(true);
  }

  const steps = [
    ["Personal details", "Name and contact"],
    ["Business details", "Shop and category"],
    ["Business documents", "Required proof"],
    ["Bank account", "Masked payout details"],
  ];
  const stepComplete = [personalComplete, businessComplete, documentsComplete, bankComplete];
  const reviewReason = submission?.reviewReason || user?.verificationReason;
  const maskedAccount = bank.accountNumber ? `XXXX XXXX ${bank.accountNumber.slice(-4)}` : "Not added";

  return <section className="seller-verification-page">
    <section className="seller-verification-welcome">
      <div className="seller-verification-welcome-copy"><span>SELLER VERIFICATION</span><h2>Verify Your Business</h2><p>Complete four simple steps before your shop can receive full seller access.</p><div className="seller-verification-status-row"><span>Status</span><strong>{statusLabel(status)}</strong></div></div>
      <div className="seller-verification-shield" aria-hidden="true"><ShieldCheck size={58} strokeWidth={1.7} /></div>
      <div className="seller-verification-progress"><div><strong>{completedSteps} of 4 steps complete</strong><span>{progress}%</span></div><div role="progressbar" aria-label="Verification progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div></div>
    </section>

    {(status === "rejected" || status === "changes_requested" || reviewReason) && <section className="seller-verification-review-alert" role="status"><span>{status === "rejected" ? <X size={19} /> : <CircleHelp size={19} />}</span><div><h3>{status === "rejected" ? "Resubmit verification" : "Changes are required"}</h3><p>{reviewReason || "Review the available document comments and upload replacements."}</p></div>{status !== "approved" && <Button variant="secondary" onClick={() => { setEditing(true); setStep(2); }}>Resubmit documents</Button>}</section>}
    {status === "approved" && <section className="seller-verification-approved-note"><CheckCircle2 size={18} /><p><strong>Approved (demo).</strong> This is simulated status only. No real business documents or permissions have been verified.</p></section>}
    {status === "pending" && !editing && <section className="seller-verification-approved-note tone-pending"><Clock3 size={18} /><p><strong>Under review.</strong> This demo submission has pending metadata. No documents have been uploaded to a real service.</p></section>}

    {editing ? <>
      <ol className="seller-verification-stepper" aria-label="Verification steps">
        {steps.map(([label, detail], index) => <li key={label} className={index === step ? "is-current" : stepComplete[index] ? "is-complete" : ""} aria-current={index === step ? "step" : undefined}><button type="button" onClick={() => { setError(""); setStep(index); }}><span>{stepComplete[index] ? <Check size={16} /> : index + 1}</span><div><strong>{label}</strong><small>{detail}</small></div></button></li>)}
      </ol>

      <form className="seller-verification-form" onSubmit={(event) => event.preventDefault()}>
        {step === 0 && <section className="seller-verification-step-card"><div className="seller-verification-step-heading"><span><UserRound size={21} /></span><div><h2>Personal details</h2><p>Use the name and contact details for the shop owner or authorised person.</p></div></div><div className="seller-verification-form-grid"><label>Full name <span>Required</span><input value={personal.fullName} onChange={(event) => setPersonal((current) => ({ ...current, fullName: event.target.value }))} maxLength={100} required placeholder="Example: Rani Sharma" /></label><label>Mobile number <span>Required</span><input type="tel" inputMode="numeric" value={personal.mobile} onChange={(event) => setPersonal((current) => ({ ...current, mobile: event.target.value.replace(/\D/g, "").slice(0, 13) }))} maxLength={13} required placeholder="10-digit mobile number" /></label><label>Email address <span>Required</span><input type="email" value={personal.email} onChange={(event) => setPersonal((current) => ({ ...current, email: event.target.value }))} maxLength={150} required placeholder="seller@example.com" /></label></div><p className="seller-verification-field-note"><ShieldCheck size={16} />These details identify the person managing the seller account. Identity documents are shown only in Step 3.</p></section>}

        {step === 1 && <section className="seller-verification-step-card"><div className="seller-verification-step-heading"><span><Building2 size={21} /></span><div><h2>Business details</h2><p>Information is taken from the existing seller account and My Shop profile when available.</p></div></div><div className="seller-verification-form-grid"><label>Shop name <span>Required</span><input value={business.shopName} onChange={(event) => setBusiness((current) => ({ ...current, shopName: event.target.value }))} required /></label><label>Business type <span>Required</span><select value={business.businessType} onChange={(event) => setBusiness((current) => ({ ...current, businessType: event.target.value }))} required><option value="">Choose business type</option>{Object.entries(SELLER_TYPES).map(([id, item]) => <option value={id} key={id}>{item.label}</option>)}</select></label><label>Shop address <span>Required</span><input value={business.address} onChange={(event) => setBusiness((current) => ({ ...current, address: event.target.value }))} required placeholder="Shop number, area and city" /></label><label>Business registration <span>Optional</span><input value={business.registration} onChange={(event) => setBusiness((current) => ({ ...current, registration: event.target.value }))} placeholder="Registration number, if available" /></label></div><fieldset className="seller-verification-categories"><legend>Business categories <span>Required</span></legend><div>{Object.entries(PRODUCT_TYPES).map(([id, item]) => <label key={id}><input type="checkbox" checked={business.categoryIds.includes(id)} onChange={(event) => setBusiness((current) => ({ ...current, categoryIds: event.target.checked ? [...new Set([...current.categoryIds, id])] : current.categoryIds.filter((categoryId) => categoryId !== id) }))} /><span>{item.label}</span></label>)}</div></fieldset></section>}

        {step === 2 && <section className="seller-verification-step-card"><div className="seller-verification-step-heading"><span><FileUp size={21} /></span><div><h2>Business documents</h2><p>Only documents applicable to the seller profile and selected categories are listed.</p></div></div>
          {requirements.length
            ? <div className="seller-verification-document-grid">{requirements.map((document) => {
              const existing = existingDocuments.get(document.id);
              const files = documentFiles[document.id] || [];
              const rejected = ["rejected", "changes_requested"].includes(existing?.status);
              const statusText = existing?.status === "approved" ? "Approved (demo)"
                : existing?.status === "rejected" ? "Rejected"
                  : existing?.status === "changes_requested" ? "Changes required"
                    : existing?.status === "pending" ? "Under review"
                      : files.length ? "Sample file selected" : "Not uploaded";
              return <article className="seller-verification-document-card" key={document.id}><div className="seller-verification-document-heading"><span><FileText size={20} /></span><div><h3>{document.label}</h3><p>{document.required ? "Required for this seller profile or category." : "Optional document."}</p></div><strong className={rejected ? "is-rejected" : existing?.status === "approved" ? "is-approved" : ""}>{statusText}</strong></div>
                {existing?.adminRemarks && <p className="seller-verification-reason">{existing.adminRemarks}</p>}
                {existing?.requestReason && <p className="seller-verification-reason">{existing.requestReason}</p>}
                {files.length
                  ? <div className="seller-verification-file-preview"><div>{files[0].preview ? <img src={files[0].preview} alt={`${document.label} preview`} /> : <span><FileText size={28} /></span>}<div><strong>{files[0].name}</strong><small>{files[0].size ? `${Math.round(files[0].size / 1024)} KB · ` : ""}Page-local sample preview</small></div></div><div><label><Camera size={15} />Replace<input type="file" accept=".pdf,.jpg,.jpeg,.png" capture="environment" onChange={(event) => handleDocumentUpload(document.id, event)} /></label><button type="button" onClick={() => removeDocument(document.id)}><Trash2 size={15} />Remove</button></div></div>
                  : <label className="seller-verification-upload"><Upload size={23} /><strong>Upload Document</strong><span>PDF, JPG or PNG · maximum 5 MB</span><span>Camera or gallery may be available</span><input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple={Boolean(document.multiple)} capture="environment" onChange={(event) => handleDocumentUpload(document.id, event)} /></label>}
                {documentErrors[document.id] && <p className="seller-verification-error" role="alert">{documentErrors[document.id]}</p>}
              </article>;
            })}</div>
            : <div className="seller-verification-empty-docs"><ShieldCheck size={27} /><h3>Select a business type and category</h3><p>Applicable document requirements will appear here.</p></div>}
          <p className="seller-verification-field-note"><LockKeyhole size={16} />Do not upload real identity documents in this demo. Files remain only on this page and clear on refresh.</p>
        </section>}

        {step === 3 && <section className="seller-verification-step-card"><div className="seller-verification-step-heading"><span><CreditCard size={21} /></span><div><h2>Bank account</h2><p>Use only fictional information for this frontend preview. Reuse the masked format from My Money.</p></div></div><div className="seller-verification-form-grid"><label>Account holder name <span>Required</span><input value={bank.holder} onChange={(event) => setBank((current) => ({ ...current, holder: event.target.value }))} placeholder="Example: Rani Sharma" /></label><label>Bank name <span>Required</span><input value={bank.bankName} onChange={(event) => setBank((current) => ({ ...current, bankName: event.target.value }))} placeholder="Example: DailyMrt Sample Bank" /></label><label>Account number <span>Required</span><input type="password" inputMode="numeric" value={bank.accountNumber} onChange={(event) => setBank((current) => ({ ...current, accountNumber: event.target.value.replace(/\D/g, "").slice(0, 18) }))} maxLength={18} placeholder="9 to 18 digits" /></label><label>Confirm account number <span>Required</span><input type="password" inputMode="numeric" value={bank.confirmAccountNumber} onChange={(event) => setBank((current) => ({ ...current, confirmAccountNumber: event.target.value.replace(/\D/g, "").slice(0, 18) }))} maxLength={18} placeholder="Enter the same account number" /></label><label>IFSC code <span>Required</span><input value={bank.ifsc} onChange={(event) => setBank((current) => ({ ...current, ifsc: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11) }))} maxLength={11} placeholder="ABCD0123456" /></label></div><div className="seller-verification-bank-preview"><span>Masked preview</span><strong>{bank.bankName || "Bank name not added"}</strong><b>{maskedAccount}</b><small>Account verification status: <strong>Not submitted</strong></small></div></section>}

        {step === 4 && <section className="seller-verification-step-card"><div className="seller-verification-step-heading"><span><CheckCircle2 size={21} /></span><div><h2>Review and submit</h2><p>Check your details before creating a demo submission preview.</p></div></div><div className="seller-verification-review-grid"><section><div><h3>Personal details</h3><button type="button" onClick={() => setStep(0)}>Edit</button></div><dl><div><dt>Full name</dt><dd>{personal.fullName || "Not added"}</dd></div><div><dt>Mobile</dt><dd>{personal.mobile || "Not added"}</dd></div><div><dt>Email</dt><dd>{personal.email || "Not added"}</dd></div></dl></section><section><div><h3>Business information</h3><button type="button" onClick={() => setStep(1)}>Edit</button></div><dl><div><dt>Shop</dt><dd>{business.shopName || "Not added"}</dd></div><div><dt>Type</dt><dd>{SELLER_TYPES[business.businessType]?.label || "Not selected"}</dd></div><div><dt>Categories</dt><dd>{business.categoryIds.map((id) => PRODUCT_TYPES[id]?.label).filter(Boolean).join(", ") || "Not selected"}</dd></div><div><dt>Address</dt><dd>{business.address || "Not added"}</dd></div></dl></section><section><div><h3>Document checklist</h3><button type="button" onClick={() => setStep(2)}>Edit</button></div><ul>{requiredDocuments.map((document) => <li key={document.id}><span>{documentFiles[document.id]?.length || existingDocuments.get(document.id)?.files?.length ? <Check size={15} /> : <CircleHelp size={15} />}</span><strong>{document.label}</strong><small>{documentFiles[document.id]?.length ? "Selected in preview" : existingDocuments.get(document.id)?.files?.length ? "Existing demo record" : "Required"}</small></li>)}</ul></section><section><div><h3>Bank account</h3><button type="button" onClick={() => setStep(3)}>Edit</button></div><dl><div><dt>Account holder</dt><dd>{bank.holder || "Not added"}</dd></div><div><dt>Bank</dt><dd>{bank.bankName || "Not added"}</dd></div><div><dt>Account</dt><dd>{maskedAccount}</dd></div><div><dt>IFSC</dt><dd>{bank.ifsc || "Not added"}</dd></div></dl></section></div><label className="seller-verification-declaration"><input type="checkbox" checked={declaration} onChange={(event) => setDeclaration(event.target.checked)} /><span>I confirm these details are accurate for this frontend demo and I understand no real documents or money accounts are being submitted or verified.</span></label></section>}

        {error && <p className="seller-verification-error" role="alert">{error}</p>}
        {notice && <p className="seller-verification-success" role="status">{notice}</p>}
        <nav className="seller-verification-actions" aria-label="Verification form actions">{step > 0 && <Button type="button" variant="secondary" onClick={() => { setError(""); setStep((current) => current - 1); }}><ArrowLeft size={16} />Back</Button>}<span />{step < 3 ? <Button type="button" onClick={continueStep}>Continue<ChevronRight size={16} /></Button> : step === 3 ? <Button type="button" onClick={() => { if (!bankComplete) { setError("Complete every bank account field and confirm the account number."); return; } setError(""); setStep(4); }}>Review<ChevronRight size={16} /></Button> : <Button type="button" onClick={previewSubmission}><ShieldCheck size={16} />Preview Demo Submission</Button>}</nav>
      </form>
    </> : <section className="seller-verification-paused"><h2>Verification status</h2><p>{status === "pending" ? "Under review. No real document verification has occurred." : "This existing status has been preserved. Continue Verification can reopen the demo verification process."}</p><Button onClick={() => setEditing(true)}>Continue Verification</Button></section>}

    <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Demo verification submission preview">
      <div className="seller-verification-preview-dialog"><ShieldCheck size={28} /><p><strong>Nothing was submitted.</strong> This preview demonstrates how the verification data would appear. No real documents, bank details or verification permissions were sent or stored.</p><dl><div><dt>Personal details</dt><dd>Complete</dd></div><div><dt>Business details</dt><dd>Complete</dd></div><div><dt>Required documents</dt><dd>{requiredDocuments.filter((document) => documentFiles[document.id]?.length || existingDocuments.get(document.id)?.files?.length).length} of {requiredDocuments.length} provided</dd></div><div><dt>Bank account</dt><dd>{maskedAccount}</dd></div><div><dt>Existing verification status</dt><dd>{statusLabel(status)}</dd></div></dl><div className="seller-verification-modal-actions"><Button variant="secondary" onClick={() => setPreviewOpen(false)}>Close</Button><Button onClick={() => { setPreviewOpen(false); setNotice("Demo preview prepared. No real submission was sent."); }}>Done</Button></div></div>
    </Modal>
  </section>;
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
    return <section className="panel"><h2>Seller verification</h2><p>This tool is available to authorized marketplace staff.</p></section>;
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
            <Button type="submit" disabled={saving || (reviewAction !== "approved" && !reason.trim())}>{saving ? "Saving..." : "Confirm"}</Button>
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
    return <section className="panel"><h2>Manage Categories</h2><p>This tool is available to authorized marketplace staff.</p></section>;
  }
  return (
    <section className="panel table-panel">
      <div className="demo-notice" role="note">Category changes are demo-only and apply in this browser session.</div>
      <h2>Manage Categories</h2>
      <div className="responsive-table">
        <table>
          <thead><tr><th>Category</th><th>Subcategories</th><th>Additional review</th><th>Requires FSSAI</th></tr></thead>
          <tbody>
            {marketplace.categories.map((category) => (
              <tr key={category.id}>
                <td>{category.name}</td>
                <td>{category.subcategories?.join(", ") || "?"}</td>
                <td>{category.requiresHealthcareReview ? "Health & Wellness compliance review" : "?"}</td>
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
    return <section className="panel"><h2>Product moderation</h2><p>This tool is available to authorized marketplace staff.</p></section>;
  }
  return (
    <section className="panel table-panel">
      <h2>Product moderation</h2>
      {marketplace.sellerProducts.length === 0 ? (
        <div className="empty-state compact"><p>No seller products are waiting for moderation.</p></div>
      ) : (
        <div className="responsive-table">
          <table>
            <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>Subcategory</th><th>Additional review</th><th>FSSAI on file</th><th>Status</th></tr></thead>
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
                      ? "On file ? pending"
                      : "Not on file";
                return <tr key={product.id}><td>{product.name}</td><td>{product.sellerName}</td><td>{category?.name || "Category unavailable"}</td><td>{product.subcategory || "?"}</td><td>{category?.requiresHealthcareReview ? "Health & Wellness compliance review" : "?"}</td><td>{fssaiLabel}</td><td><Badge tone="pending">{product.status}</Badge></td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const SELLER_PRODUCT_STEPS = ["Product photos", "Product details", "Price and stock", "Review product"];

function getSellerProductAvailability(product) {
  const status = String(product.status || "").toLowerCase();
  if (status === "draft") return { key: "draft", label: "Draft" };
  if (status === "archived") return { key: "archived", label: "Archived" };
  if (status === "rejected") return { key: "rejected", label: "Rejected" };
  const quantity = product.availableQuantity ?? product.quantity;
  if (quantity !== undefined && quantity !== null && quantity !== "" && Number(quantity) <= 0) {
    return { key: "out", label: "Out of stock" };
  }
  if (status === "paused" || status === "inactive") return { key: "inactive", label: "Inactive" };
  if (status === "pending approval" || status === "pending_approval" || status === "pending-approval") return { key: "pending", label: "Pending approval" };
  if (status === "pending" || status.includes("moderation")) return { key: "pending", label: "Pending review (demo)" };
  if (status === "approved" || status === "active") {
    return { key: "active", label: product.isDemoListing ? "Active (demo)" : "Active" };
  }
  return { key: "pending", label: "Not published" };
}

function readSellerImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      id: crypto.randomUUID(),
      name: file.name,
      src: String(reader.result || ""),
      uploading: true,
    });
    reader.onerror = () => reject(reader.error || new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function SellerProductManagement({ user, mode = "list", productId }) {
  const marketplace = useContext(MarketplaceDemoContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [hasBackendCategories, setHasBackendCategories] = useState(false);
  const [categoriesReady, setCategoriesReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [actionBusy, setActionBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [openActionsId, setOpenActionsId] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [productMessage, setProductMessage] = useState(() => location.state?.sellerProductMessage || "");
  const productsForSeller = marketplace.sellerProducts.filter((product) => product.sellerId === user?.id);
  const ownsSellerAccount = user?.role === "seller" && hasApiSession();

  useEffect(() => {
    let active = true;
    if (!ownsSellerAccount) {
      setLoading(false);
      setLoadError("Sign in with a backend seller account to manage products.");
      return undefined;
    }
    setLoading(true);
    setLoadError("");
    marketplace.setSellerProducts([]);
    Promise.all([getSellerProducts(), getSellerProductCategories()])
      .then(([products, availableCategories]) => {
        if (!active) return;
        marketplace.setSellerProducts(
          Array.isArray(products) ? products.map(mapSellerProduct) : [],
        );
        const backendCategories = mapSellerProductCategories(
          Array.isArray(availableCategories) ? availableCategories : [],
        );
        setCategories(backendCategories);
        setHasBackendCategories(backendCategories.length > 0);
        setCategoriesReady(true);
      })
      .catch((error) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Could not load your products.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, ownsSellerAccount, loadAttempt, marketplace.setSellerProducts]);

  function updateProduct(productIdToUpdate, updater) {
    marketplace.setSellerProducts((current) => current.map((product) => {
      if (product.id !== productIdToUpdate) return product;
      return typeof updater === "function" ? updater(product) : { ...product, ...updater };
    }));
  }

  function saveMessage(message) {
    navigate("/seller/products", { state: { sellerProductMessage: message } });
  }

  async function performProductAction(action, product) {
    setOpenActionsId("");
    setActionError("");
    if (action === "duplicate") {
      const selectedCategory = categories.find((category) => category.id === product.categoryId);
      const childCategory = selectedCategory?.childCategories?.find(
        (category) => category.name === product.subcategory,
      );
      setActionBusy(true);
      try {
        const copy = await createSellerProduct({
          name: `${product.name} (copy)`.slice(0, 180),
          description: product.description,
          categoryId: childCategory?.id || selectedCategory?.id || product.categoryId,
          price: Number(product.sellingPrice) || 0,
          quantity: 0,
          productCode: null,
          brand: product.brand || null,
          mrp: product.mrp === "" ? null : Number(product.mrp),
          lowStockAlert: product.lowStockAlert === "" ? null : Number(product.lowStockAlert),
          productAttributes: product.productAttributes || null,
          fashionAttributes: product.fashionAttributes || {},
          images: product.photos.map((photo) => ({ url: photo.url, altText: photo.name })),
          submitForReview: false,
        });
        const savedCopy = mapSellerProduct(copy);
        marketplace.setSellerProducts((current) => [savedCopy, ...current]);
        const refreshed = await marketplace.refreshCatalogue();
        setProductMessage(refreshed
          ? "A draft copy was saved to your products."
          : "The draft copy was saved, but the storefront could not be refreshed.");
      } catch (error) {
        setActionError(error instanceof Error ? error.message : "Could not duplicate this product.");
      } finally {
        setActionBusy(false);
      }
      return;
    }
    setConfirmAction({ action, product });
  }

  async function confirmProductAction() {
    if (!confirmAction || actionBusy) return;
    const { action, product } = confirmAction;
    setActionBusy(true);
    setActionError("");
    try {
      const updated = action === "archive"
        ? await archiveSellerProduct(product.id)
        : await setSellerProductStatus(product.id, action === "activate" ? "active" : "inactive");
      const savedProduct = mapSellerProduct(updated);
      updateProduct(product.id, savedProduct);
      const refreshed = await marketplace.refreshCatalogue();
      const message = action === "archive"
        ? `${product.name} was archived. Its order history is preserved.`
        : `${product.name} is now ${action === "activate" ? "active" : "inactive"}.`;
      setProductMessage(refreshed ? message : `${message} The storefront could not be refreshed.`);
      setConfirmAction(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update this product.");
    } finally {
      setActionBusy(false);
    }
  }

  if (!ownsSellerAccount) {
    return <section className="seller-product-access panel">
      <span className="seller-product-empty-icon"><PackageOpen size={28} /></span>
      <h2>Sign in to manage products</h2>
      <p>Use your backend seller account to add or update products for your shop.</p>
      <Link className="button primary" to="/login/seller">Seller sign in</Link>
    </section>;
  }

  if (mode !== "list") {
    const product = mode === "edit" ? productsForSeller.find((item) => item.id === productId) : null;
    if (loading) return <section className="seller-product-access panel" role="status"><p>Loading your products…</p></section>;
    if (loadError) return <section className="seller-product-access panel" role="alert">
      <h2>Could not load product management</h2>
      <p>{loadError}</p>
      <Button variant="secondary" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry</Button>
      <Link className="button primary" to="/seller/products">Back to My Products</Link>
    </section>;
    if (!categoriesReady) return <section className="seller-product-access panel" role="status"><p>Loading product categories…</p></section>;
    if (mode === "edit" && !product) {
      return <section className="seller-product-access panel">
        <span className="seller-product-empty-icon"><PackageOpen size={28} /></span>
        <h2>Product not found</h2>
        <p>{loadError || "This product is not available in your seller account."}</p>
        <Link className="button primary" to="/seller/products">Back to My Products</Link>
      </section>;
    }
    return <SellerProductEditor
      key={`${mode}-${product?.id || "new"}`}
      product={product}
      user={user}
      categories={categories}
      hasBackendCategories={hasBackendCategories}
      onCancel={() => navigate("/seller/products")}
      onSave={async (nextProduct, message) => {
        marketplace.setSellerProducts((current) => product
          ? current.map((item) => item.id === product.id ? nextProduct : item)
          : [nextProduct, ...current]);
        const refreshed = await marketplace.refreshCatalogue();
        saveMessage(refreshed ? message : `${message} Refresh the storefront to see current catalogue data.`);
      }}
    />;
  }

  const filteredProducts = productsForSeller.filter((product) => {
    const categoryName = categories.find((category) => category.id === product.categoryId)?.name || "";
    const availability = getSellerProductAvailability(product);
    const query = search.trim().toLowerCase();
    const matchesQuery = !query || [product.name, product.productCode, product.subcategory, categoryName].some((value) => String(value || "").toLowerCase().includes(query));
    const matchesCategory = !categoryFilter || product.categoryId === categoryFilter;
    const matchesStatus = statusFilter === "all" || availability.key === statusFilter;
    return matchesQuery && matchesCategory && matchesStatus;
  });
  const activeCount = productsForSeller.filter((product) => getSellerProductAvailability(product).key === "active").length;
  const outOfStockCount = productsForSeller.filter((product) => getSellerProductAvailability(product).key === "out").length;
  const counts = [
    { key: "all", label: "All Products", count: productsForSeller.length, icon: Package, tone: "blue" },
    { key: "active", label: "Active Products", count: activeCount, icon: CheckCircle2, tone: "green" },
    { key: "out", label: "Out of Stock", count: outOfStockCount, icon: Boxes, tone: "orange" },
  ];

  return (
    <section className="seller-product-page">
      <div className="seller-product-page-heading">
        <div><h2>My Products</h2><p>Keep your product details and stock up to date.</p></div>
        <Link to="/seller/products/new" className="seller-product-add-button"><PackagePlus size={19} />Add Product</Link>
      </div>
      {productMessage && <div className="seller-product-feedback" role="status"><CheckCircle2 size={19} /><p>{productMessage}</p><button type="button" aria-label="Dismiss message" onClick={() => setProductMessage("")}>×</button></div>}
      {actionError && <div className="seller-product-form-error" role="alert">{actionError}</div>}
      {loadError && <div className="seller-product-form-error" role="alert">{loadError}<Button variant="secondary" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry</Button></div>}

      <div className="seller-product-summary">
        {counts.map(({ key, label, count, icon: SummaryIcon, tone }) => (
          <button type="button" aria-pressed={statusFilter === key} className={`seller-product-summary-card tone-${tone}${statusFilter === key ? " is-selected" : ""}`} key={key} onClick={() => setStatusFilter(key)}>
            <span className="seller-product-summary-icon"><SummaryIcon size={21} /></span><span className="seller-product-summary-label">{label}</span><strong>{count}</strong>
          </button>
        ))}
      </div>

      <section className="seller-product-list-panel" id="seller-product-list" aria-label="Product list">
        <div className="seller-product-tools">
          <label className="seller-product-search"><Search size={19} /><span className="sr-only">Search products</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products by name or code" /></label>
          <label className="seller-product-category-filter"><span>Category</span><select aria-label="Filter by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select></label>
        </div>
        <div className="seller-product-tabs" role="group" aria-label="Filter products by status">
          {[["all","All Products"],["active","Active"],["draft","Drafts"],["out","Out of Stock"]].map(([key,label]) => (
            <button type="button" aria-pressed={statusFilter === key} className={statusFilter === key ? "is-active" : ""} key={key} onClick={() => setStatusFilter(key)}>{label}<span>{key === "all" ? productsForSeller.length : productsForSeller.filter((product) => getSellerProductAvailability(product).key === key).length}</span></button>
          ))}
        </div>

        {loading ? (
          <div className="seller-products-empty" role="status"><h3>Loading your products</h3><p>Your saved products are being retrieved.</p></div>
        ) : loadError ? (
          <div className="seller-products-empty" role="alert"><h3>Products could not be loaded</h3><p>{loadError}</p><Button variant="secondary" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry</Button></div>
        ) : productsForSeller.length === 0 ? (
          <div className="seller-products-empty">
            <span className="seller-product-empty-icon"><PackageOpen size={32} /></span>
            <h3>Your product list is empty</h3>
            <p>Add your first product to start building your shop catalogue.</p>
            <Link to="/seller/products/new" className="seller-product-add-button"><PackagePlus size={19} />Add Your First Product</Link>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="seller-products-empty seller-products-no-match">
            <span className="seller-product-empty-icon"><Search size={27} /></span>
            <h3>No matching products</h3>
            <p>Try a different search or category filter.</p>
            <Button variant="secondary" onClick={() => { setSearch(""); setCategoryFilter(""); setStatusFilter("all"); }}>Clear filters</Button>
          </div>
        ) : (
          <div className="seller-product-grid">
            {filteredProducts.map((product) => {
              const category = categories.find((item) => item.id === product.categoryId);
              const availability = getSellerProductAvailability(product);
              const photos = Array.isArray(product.photos) ? product.photos : [];
              const primaryPhoto = photos.find((photo) => photo.id === product.primaryPhotoId) || photos[0];
              const mrp = Number(product.mrp);
              const price = Number(product.sellingPrice);
              const hasSellingPrice = product.sellingPrice !== undefined && product.sellingPrice !== null && product.sellingPrice !== "" && Number.isFinite(price);
              const discount = mrp > 0 && hasSellingPrice && price < mrp ? Math.round((mrp - price) / mrp * 100) : 0;
              return <article className="seller-product-card" key={product.id}>
                <div className="seller-product-card-top">
                  <div className="seller-product-photo">
                    {primaryPhoto?.src ? <img src={primaryPhoto.src} alt={product.name} /> : <span><ImagePlus size={27} /><small>No photo added</small></span>}
                    {discount > 0 && <span className="seller-product-discount"><BadgePercent size={14} />{discount}% off</span>}
                  </div>
                  <span className={`seller-product-status status-${availability.key}`}>{availability.label}</span>
                </div>
                <div className="seller-product-card-copy">
                  <span className="seller-product-category">{category?.name || "Category unavailable"}{product.subcategory ? ` · ${product.subcategory}` : ""}</span>
                  <h3>{product.name || "Untitled product"}</h3>
                  {product.brand && <p className="seller-product-brand">{product.brand}</p>}
                  {product.status === "rejected" && product.reviewReason && <p className="seller-product-restriction">Admin feedback: {product.reviewReason}</p>}
                  <div className="seller-product-price-row">
                    <strong>{Number.isFinite(price) && product.sellingPrice !== "" && product.sellingPrice != null ? formatCurrency(price) : "Price not added"}</strong>
                    {mrp > price && <del>{formatCurrency(mrp)}</del>}
                  </div>
                  <div className="seller-product-stock-row">
                    <span><Boxes size={16} />Stock</span>
                    <strong>{product.availableQuantity === undefined || product.availableQuantity === null ? "Not added" : `${product.availableQuantity} available`}</strong>
                  </div>
                  {product.restricted && <p className="seller-product-restriction">Restricted: {product.restrictionReason || "Flagged for review"}</p>}
                </div>
                <div className="seller-product-card-actions">
                  <Link to={`/seller/products/${encodeURIComponent(product.id)}/edit`} className="seller-product-edit-button"><Pencil size={16} />Edit Product</Link>
                  <div className="seller-product-more-wrap">
                    <button type="button" className="seller-product-more-button" aria-label={`More actions for ${product.name}`} aria-expanded={openActionsId === product.id} onClick={() => setOpenActionsId((current) => current === product.id ? "" : product.id)}><MoreVertical size={19} /><span>More actions</span></button>
                    {openActionsId === product.id && <div className="seller-product-action-menu" role="group" aria-label={`Actions for ${product.name}`}>
                      <button type="button" disabled={actionBusy} onClick={() => performProductAction("duplicate", product)}><Copy size={16} />Duplicate</button>
                      {(() => {
                        const status = String(product.status || "").toLowerCase();
                        const canDeactivate = status === "approved";
                        const canActivate = status === "paused";
                        return <button type="button" disabled={actionBusy || (!canDeactivate && !canActivate)} title={!canDeactivate && !canActivate ? "Only approved or seller-paused products can be changed here." : undefined} onClick={() => performProductAction(canDeactivate ? "deactivate" : "activate", product)}><Power size={16} />{canDeactivate ? "Deactivate" : "Activate"}</button>;
                      })()}
                      <button type="button" className="is-danger" disabled={actionBusy} onClick={() => performProductAction("archive", product)}><Trash2 size={16} />Archive</button>
                    </div>}
                  </div>
                </div>
              </article>;
            })}
          </div>
        )}
      </section>
      <Modal
        open={Boolean(confirmAction)}
        onClose={() => {
          if (!actionBusy) setConfirmAction(null);
        }}
        title={confirmAction?.action === "archive" ? "Archive this product?" : `${confirmAction?.action === "deactivate" ? "Deactivate" : "Activate"} this product?`}
      >
        <div className="seller-product-delete-confirm">
          <p><strong>{confirmAction?.product.name}</strong> {confirmAction?.action === "archive"
            ? "will be archived. Its product record and historical order references will be retained."
            : `will be ${confirmAction?.action === "deactivate" ? "deactivated" : "activated"} in the catalogue.`}</p>
          {actionError && <div className="seller-product-form-error" role="alert">{actionError}</div>}
          {actionError && confirmAction?.action === "activate" && <div className="seller-product-modal-actions">
            <Link className="button secondary" to="/seller/verification">Open Seller Verification</Link>
            <Link className="button secondary" to="/seller/profile">Open Business Profile</Link>
          </div>}
          <div>
            <Button variant="secondary" disabled={actionBusy} onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button variant={confirmAction?.action === "archive" || confirmAction?.action === "deactivate" ? "danger" : "primary"} disabled={actionBusy} onClick={confirmProductAction}>{actionBusy ? "Saving…" : confirmAction?.action === "archive" ? "Archive Product" : confirmAction?.action === "deactivate" ? "Deactivate Product" : "Activate Product"}</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

function SellerProductEditor({ product, user, categories, hasBackendCategories, onCancel, onSave }) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoUploadProgress, setPhotoUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => ({
    name: product?.name || "",
    description: product?.description || "",
    categoryId: product?.categoryId || "",
    subcategory: product?.subcategory || "",
    brand: product?.brand || "",
    photos: Array.isArray(product?.photos) ? product.photos : [],
    primaryPhotoId: product?.primaryPhotoId || product?.photos?.[0]?.id || "",
    mrp: product?.mrp ?? "",
    sellingPrice: product?.sellingPrice ?? "",
    quantity: product?.quantity ?? "",
    lowStockAlert: product?.lowStockAlert ?? "",
    productCode: product?.productCode || "",
    productAttributes: product?.productAttributes || "",
    fashionAttributes: product?.fashionAttributes || {},
  }));
  const formRef = useRef(null);
  const galleryInput = useRef(null);
  const category = categories.find((item) => item.id === form.categoryId);
  const isFashion = isSellerFashionCategory(category);
  const discount = form.mrp !== "" && form.sellingPrice !== "" && Number(form.mrp) > 0 && Number(form.sellingPrice) < Number(form.mrp)
    ? Math.round((Number(form.mrp) - Number(form.sellingPrice)) / Number(form.mrp) * 100)
    : 0;

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function updateFashionField(key, value) {
    setForm((current) => ({ ...current, fashionAttributes: { ...current.fashionAttributes, [key]: value } }));
  }

  async function addPhotos(files) {
    if (!files.length || uploadingPhotos) return;
    setPhotoError("");
    if (files.length > 5 - form.photos.length) {
      setPhotoError("You can add up to 5 product photos.");
      return;
    }
    const extensionsByType = {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    };
    const invalidFile = files.find((file) => {
      const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
      return !file.size
        || file.size > 5 * 1024 * 1024
        || !extensionsByType[file.type]?.includes(extension);
    });
    if (invalidFile) {
      setPhotoError("Choose JPG, PNG or WebP photos with matching file extensions, each under 5 MB.");
      return;
    }
    setUploadingPhotos(true);
    setPhotoUploadProgress(0);
    try {
      const uploaded = await uploadSellerProductImages(files, setPhotoUploadProgress);
      if (uploaded.length !== files.length) {
        throw new Error("The server did not save every selected photo.");
      }
      const nextPhotos = uploaded.map((photo, index) => ({
        ...photo,
        id: photo.url,
        name: files[index].name,
      }));
      setForm((current) => ({
        ...current,
        photos: [...current.photos, ...nextPhotos],
        primaryPhotoId: current.primaryPhotoId || nextPhotos[0]?.id || "",
      }));
    } catch (uploadError) {
      setPhotoError(uploadError instanceof Error ? uploadError.message : "Could not upload the selected photos.");
    } finally {
      setUploadingPhotos(false);
      setPhotoUploadProgress(0);
    }
  }

  function removePhoto(photoId) {
    setForm((current) => {
      const photos = current.photos.filter((photo) => photo.id !== photoId);
      return { ...current, photos, primaryPhotoId: current.primaryPhotoId === photoId ? photos[0]?.id || "" : current.primaryPhotoId };
    });
  }

  function advanceStep() {
    const invalidField = formRef.current?.querySelector(":invalid");
    if (invalidField) {
      invalidField.focus();
      invalidField.reportValidity();
      return;
    }
    setError("");
    setStep((current) => Math.min(current + 1, SELLER_PRODUCT_STEPS.length - 1));
  }

  async function saveProduct(intent) {
    const name = form.name.trim();
    const description = form.description.trim();
    const selectedCategory = categories.find((item) => item.id === form.categoryId);
    if (!hasBackendCategories) {
      setStep(1);
      setError("No active backend categories are available. Product creation is unavailable until categories are configured in the backend.");
      return;
    }
    if (!name || !description || !selectedCategory || (selectedCategory.subcategories?.length && !form.subcategory)) {
      setStep(1);
      setError("Add the product name, category, subcategory (if shown) and description before saving.");
      return;
    }
    if (intent === "publish") {
      const mrp = Number(form.mrp);
      const sellingPrice = Number(form.sellingPrice);
      const quantity = Number(form.quantity);
      if (!(mrp > 0) || !(sellingPrice > 0) || sellingPrice > mrp || !Number.isInteger(quantity) || quantity < 0) {
        setStep(2);
        setError("Enter a valid MRP, a selling price no higher than the MRP, and a whole-number stock quantity.");
        return;
      }
    }
    if (form.lowStockAlert !== "" && (!Number.isInteger(Number(form.lowStockAlert)) || Number(form.lowStockAlert) < 0)) {
      setStep(2);
      setError("Enter a whole number of zero or more for the low-stock alert.");
      return;
    }
    if (selectedCategory.requiresHealthcareReview && !selectedCategory.subcategories?.includes(form.subcategory)) {
      setStep(1);
      setError("Choose a Health & Wellness subcategory. Listings remain subject to review.");
      return;
    }
    if (intent === "publish" && !form.photos.length) {
      setStep(0);
      setError("Add at least one product photo before requesting review.");
      return;
    }
    const orderedPhotos = [...form.photos].sort(
      (left, right) =>
        Number(right.id === form.primaryPhotoId) -
        Number(left.id === form.primaryPhotoId),
    );
    const input = {
      name,
      description,
      categoryId: getSellerProductCategoryId(selectedCategory, form.subcategory),
      parentCategoryId: getSellerParentCategoryId(selectedCategory, form.subcategory),
      price: form.sellingPrice === "" ? 0 : Number(form.sellingPrice),
      quantity: form.quantity === "" ? 0 : Number(form.quantity),
      productCode: form.productCode.trim() || null,
      brand: form.brand.trim() || null,
      mrp: form.mrp === "" ? null : Number(form.mrp),
      lowStockAlert: form.lowStockAlert === "" ? null : Number(form.lowStockAlert),
      productAttributes: form.productAttributes.trim() || null,
      fashionAttributes: form.fashionAttributes,
      images: orderedPhotos.map((photo) => ({
        url: photo.url,
        altText: photo.name || name,
      })),
      submitForReview: intent === "publish",
    };
    setSaving(true);
    setError("");
    try {
      const saved = product
        ? await updateSellerProduct(product.id, input)
        : await createSellerProduct(input);
      const message = intent === "draft"
        ? "Draft saved to your products."
        : "Product submitted for approval. It will appear in the customer catalogue after approval.";
      await onSave(mapSellerProduct(saved), message);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="seller-product-editor">
      <div className="seller-product-editor-top">
        <Link to="/seller/products" onClick={(event) => { event.preventDefault(); onCancel(); }}><ArrowLeft size={17} />Back to My Products</Link>
        <span>{product ? "Editing existing product" : "New product"}</span>
      </div>
      <div className="seller-product-stepper" aria-label="Product setup progress">
        {SELLER_PRODUCT_STEPS.map((label, index) => (
          <button type="button" key={label} className={`${index === step ? "is-current" : ""}${index < step ? " is-complete" : ""}`} aria-current={index === step ? "step" : undefined} disabled={index > step} onClick={() => { setError(""); setStep(index); }}>
            <span>{index < step ? <Check size={16} /> : index + 1}</span><strong>{label}</strong>
          </button>
        ))}
      </div>
      <form className="seller-product-editor-form" ref={formRef} onSubmit={(event) => event.preventDefault()}>
        <div className="seller-product-step-card" role="tabpanel">
          {step === 0 && <>
            <div className="seller-product-step-heading"><span className="seller-product-step-icon"><ImagePlus size={22} /></span><div><h2>Product photos</h2><p>Add clear photos so customers can see what you sell.</p></div></div>
            <div className="seller-product-upload-area">
              <ImagePlus size={30} />
              <strong>Choose photos of your product</strong>
              <span>JPG, PNG or WebP · up to 5 MB each. Choose one as the main photo.</span>
              <div className="seller-product-upload-actions">
                <input ref={galleryInput} className="seller-product-file-input" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple disabled={uploadingPhotos} onChange={(event) => {
                  addPhotos(Array.from(event.currentTarget.files || []));
                  event.currentTarget.value = "";
                }} aria-label="Choose photos from gallery" />
                <ProductCamera onPhoto={(file) => addPhotos([file])} onGallery={() => galleryInput.current?.click()} />
                <Button type="button" disabled={uploadingPhotos} onClick={() => galleryInput.current?.click()}><ImagePlus size={17} />{uploadingPhotos ? "Uploading…" : "Choose from gallery"}</Button>
              </div>
              {uploadingPhotos && <div className="seller-product-upload-progress" role="status"><span>Uploading product photos: {photoUploadProgress}%</span><progress aria-label="Uploading product photos" max="100" value={photoUploadProgress} /></div>}
              {photoError && <p className="seller-product-form-error" role="alert">{photoError}</p>}
            </div>
            {form.photos.length > 0 && <div className="seller-product-photo-grid" aria-label="Selected product photos">
              {form.photos.map((photo) => <article className="seller-product-photo-card" key={photo.id}>
                <img src={photo.src} alt={`Preview of ${photo.name}`} />
                <span className="seller-product-photo-name">{photo.name}</span>
                {form.primaryPhotoId === photo.id
                  ? <span className="seller-product-primary-label"><CheckCircle2 size={15} />Main photo</span>
                  : <Button type="button" variant="secondary" onClick={() => updateField("primaryPhotoId", photo.id)}>Set as main photo</Button>}
                <button type="button" className="seller-product-photo-remove" aria-label={`Remove ${photo.name}`} onClick={() => removePhoto(photo.id)}><Trash2 size={16} />Remove</button>
              </article>)}
            </div>}
          </>}

          {step === 1 && <>
            <div className="seller-product-step-heading"><span className="seller-product-step-icon"><Tag size={22} /></span><div><h2>Product details</h2><p>Tell customers what this product is and which shop category it belongs to.</p></div></div>
            <div className="seller-product-form-grid">
              <Input id="seller-product-name" label="Product name" hint="Example: Cotton everyday shirt" value={form.name} onChange={(event) => updateField("name", event.target.value)} required maxLength={120} />
              <Select id="seller-product-category" label="Category" value={form.categoryId} onChange={(event) => setForm((current) => ({
                ...current,
                categoryId: event.target.value,
                subcategory: "",
                ...(isSellerFashionCategory(categories.find((item) => item.id === event.target.value)) ? { productAttributes: "" } : { fashionAttributes: {} }),
              }))} options={[{ value: "", label: hasBackendCategories ? "Choose a category" : "No active categories available" }, ...categories.map((item) => ({ value: item.id, label: item.name }))]} required />
              {!hasBackendCategories && <p className="seller-product-field-note" role="status">No active backend categories are available. Product creation is unavailable until categories are configured in the backend.</p>}
              {category?.subcategories?.length > 0 && <Select id="seller-product-subcategory" label="Subcategory" value={form.subcategory} onChange={(event) => updateField("subcategory", event.target.value)} options={[{ value: "", label: "Choose a subcategory" }, ...category.subcategories.map((item) => ({ value: item, label: item }))]} required />}
              <Input id="seller-product-brand" label="Brand name (optional)" value={form.brand} onChange={(event) => updateField("brand", event.target.value)} placeholder="Example: DailyMrt Local" maxLength={80} />
              <label className="ui-field seller-product-description" htmlFor="seller-product-description">Product description <span className="ui-required">Required</span><textarea id="seller-product-description" value={form.description} onChange={(event) => updateField("description", event.target.value)} placeholder="Describe the product in a few simple sentences." rows={4} required maxLength={1200} /></label>
            </div>
            {isFashion ? <fieldset className="seller-product-category-fields">
              <legend><Shirt size={18} />Fashion product details</legend>
              <div className="seller-product-form-grid">
                <label className="ui-field" htmlFor="seller-product-sizes">Available sizes<input id="seller-product-sizes" value={form.fashionAttributes.fashionSizes || ""} onChange={(event) => updateFashionField("fashionSizes", event.target.value)} placeholder="Example: S, M, L or 28, 30, 32" /></label>
                <label className="ui-field" htmlFor="seller-product-colors">Available colours<input id="seller-product-colors" value={form.fashionAttributes.fashionColors || ""} onChange={(event) => updateFashionField("fashionColors", event.target.value)} placeholder="Example: Blue, black" /></label>
                <label className="ui-field" htmlFor="seller-product-fabric">Fabric composition<input id="seller-product-fabric" value={form.fashionAttributes.fashionFabric || ""} onChange={(event) => updateFashionField("fashionFabric", event.target.value)} placeholder="Example: 100% cotton" /></label>
                <label className="ui-field" htmlFor="seller-product-fit">Fit<input id="seller-product-fit" value={form.fashionAttributes.fashionFit || ""} onChange={(event) => updateFashionField("fashionFit", event.target.value)} placeholder="Example: Regular fit" /></label>
                <label className="ui-field" htmlFor="seller-product-measurements">Measurements<input id="seller-product-measurements" value={form.fashionAttributes.fashionMeasurements || ""} onChange={(event) => updateFashionField("fashionMeasurements", event.target.value)} placeholder="Chest, waist or garment length" /></label>
                <label className="ui-field" htmlFor="seller-product-wash">Wash care<input id="seller-product-wash" value={form.fashionAttributes.fashionWashCare || ""} onChange={(event) => updateFashionField("fashionWashCare", event.target.value)} placeholder="Example: Hand wash" /></label>
                {/(saree|sari)/i.test(form.subcategory) && <>
                  <label className="ui-field" htmlFor="seller-product-saree-length">Saree length<input id="seller-product-saree-length" value={form.fashionAttributes.fashionSareeLength || ""} onChange={(event) => updateFashionField("fashionSareeLength", event.target.value)} /></label>
                  <label className="ui-field" htmlFor="seller-product-blouse-length">Blouse-piece length<input id="seller-product-blouse-length" value={form.fashionAttributes.fashionBlouseLength || ""} onChange={(event) => updateFashionField("fashionBlouseLength", event.target.value)} /></label>
                </>}
                {/(jean|denim|trouser|chino|pant)/i.test(form.subcategory) && <>
                  <label className="ui-field" htmlFor="seller-product-waist">Waist measurement<input id="seller-product-waist" value={form.fashionAttributes.fashionWaist || ""} onChange={(event) => updateFashionField("fashionWaist", event.target.value)} /></label>
                  <label className="ui-field" htmlFor="seller-product-inseam">Inseam<input id="seller-product-inseam" value={form.fashionAttributes.fashionInseam || ""} onChange={(event) => updateFashionField("fashionInseam", event.target.value)} /></label>
                </>}
                {/(shirt|t-shirt|top|kurti|dress)/i.test(`${form.subcategory} ${form.name}`) && <label className="ui-field" htmlFor="seller-product-chest">Bust/chest measurement<input id="seller-product-chest" value={form.fashionAttributes.fashionChest || ""} onChange={(event) => updateFashionField("fashionChest", event.target.value)} /></label>}
                <label className="ui-field seller-product-description" htmlFor="seller-product-package">Package contents<textarea id="seller-product-package" value={form.fashionAttributes.fashionPackageContents || ""} onChange={(event) => updateFashionField("fashionPackageContents", event.target.value)} rows={2} placeholder="What comes with this product?" /></label>
              </div>
              <p className="seller-product-field-note"><Palette size={16} />Add sizes and colours separated by commas.</p>
            </fieldset> : <label className="ui-field seller-product-variations" htmlFor="seller-product-attributes">Product options or details (optional)<textarea id="seller-product-attributes" value={form.productAttributes} onChange={(event) => updateField("productAttributes", event.target.value)} placeholder="Example: Pack of 2, 1 litre, or available model names" rows={3} maxLength={4000} /></label>}
            {category?.requiresHealthcareReview && <p className="seller-product-field-note"><CircleHelp size={16} />Health & Wellness products require approved seller compliance information before saving.</p>}
            {category?.requiresFssai && <p className="seller-product-field-note"><CircleHelp size={16} />Food products need an approved FSSAI document before they can be published.</p>}
          </>}

          {step === 2 && <>
            <div className="seller-product-step-heading"><span className="seller-product-step-icon"><BadgePercent size={22} /></span><div><h2>Price and stock</h2><p>Enter the price and the quantity currently available.</p></div></div>
            <p className="seller-product-field-note"><CircleHelp size={16} />Prices and stock are required to publish. You can leave them blank when saving a draft.</p>
            <div className="seller-product-form-grid">
              <label className="ui-field" htmlFor="seller-product-mrp">MRP<input id="seller-product-mrp" type="number" step="any" value={form.mrp} onChange={(event) => updateField("mrp", event.target.value)} placeholder="Example: 499" /><small>Maximum retail price in rupees.</small></label>
              <label className="ui-field" htmlFor="seller-product-price">Selling price<input id="seller-product-price" type="number" step="any" value={form.sellingPrice} onChange={(event) => updateField("sellingPrice", event.target.value)} placeholder="Example: 399" /><small>{discount ? `${discount}% discount calculated automatically.` : "Selling price should not be higher than MRP."}</small></label>
              <label className="ui-field" htmlFor="seller-product-quantity">Available quantity<input id="seller-product-quantity" type="number" step="1" min="0" value={form.quantity} onChange={(event) => updateField("quantity", event.target.value)} placeholder="Example: 20" /></label>
              <label className="ui-field" htmlFor="seller-product-low-stock">Low-stock alert quantity<input id="seller-product-low-stock" type="number" step="1" value={form.lowStockAlert} onChange={(event) => updateField("lowStockAlert", event.target.value)} placeholder="Example: 5" /><small>Saved with this product's inventory details.</small></label>
              <Input id="seller-product-code" label="Product code (optional)" value={form.productCode} onChange={(event) => updateField("productCode", event.target.value)} placeholder="Example: SHIRT-001" maxLength={60} />
            </div>
            <div className="seller-product-price-preview"><span><BadgePercent size={18} />Discount</span><strong>{discount}%</strong></div>
          </>}

          {step === 3 && <>
            <div className="seller-product-step-heading"><span className="seller-product-step-icon"><CheckCircle2 size={22} /></span><div><h2>Review product</h2><p>Check the details before saving this product to your shop.</p></div></div>
            <div className="seller-product-review-card">
              <div className="seller-product-review-image">
                {form.photos.length ? <img src={(form.photos.find((photo) => photo.id === form.primaryPhotoId) || form.photos[0]).src} alt={`Main photo of ${form.name || "your product"}`} /> : <span><ImagePlus size={28} />No photo added</span>}
              </div>
              <div className="seller-product-review-details">
                <span>{category?.name || "Category not selected"}{form.subcategory ? ` · ${form.subcategory}` : ""}</span>
                <h3>{form.name || "Product name not added"}</h3>
                <p>{form.description || "Product description not added"}</p>
                <div className="seller-product-review-price"><strong>{form.sellingPrice ? formatCurrency(Number(form.sellingPrice)) : "Selling price not added"}</strong>{form.mrp && Number(form.mrp) > Number(form.sellingPrice) && <del>{formatCurrency(Number(form.mrp))}</del>}{discount > 0 && <span>{discount}% off</span>}</div>
                <p className="seller-product-review-stock">Available quantity: <strong>{form.quantity || "Not added"}</strong></p>
                {form.productCode && <p className="seller-product-review-stock">Product code: <strong>{form.productCode}</strong></p>}
              </div>
              <div className="seller-product-review-edits">
                <Button type="button" variant="secondary" onClick={() => setStep(0)}>Edit photos</Button>
                <Button type="button" variant="secondary" onClick={() => setStep(1)}>Edit details</Button>
                <Button type="button" variant="secondary" onClick={() => setStep(2)}>Edit price and stock</Button>
              </div>
            </div>
            <p className="seller-product-review-note"><CircleHelp size={17} />New and edited products are sent for approval before they appear in the customer catalogue.</p>
          </>}
        </div>
        {error && <p className="seller-product-form-error" role="alert">{error}</p>}
        <div className="seller-product-form-actions">
          <Button type="button" variant="secondary" disabled={saving} onClick={() => step === 0 ? onCancel() : setStep((current) => Math.max(0, current - 1))}>{step === 0 ? "Cancel" : "Back"}</Button>
          {step < SELLER_PRODUCT_STEPS.length - 1
            ? <Button type="button" onClick={advanceStep}>Next Step<ArrowRight size={17} /></Button>
            : <div className="seller-product-save-actions"><Button type="button" variant="secondary" disabled={saving} onClick={() => saveProduct("draft")}>{saving ? "Saving…" : "Save as Draft"}</Button><Button type="button" disabled={saving} onClick={() => saveProduct("publish")}>{saving ? "Saving…" : "Submit for Review"}</Button></div>}
        </div>
      </form>
    </section>
  );
}

function AdminDashboard({ user, onSignOut }) {
  const nav = [["Overview","/admin"],["Users","/admin/users"],["Sellers","/admin/sellers"],["Verification","/admin/verification"],["Products","/admin/products"],["Categories","/admin/categories"],["Orders","/admin/orders"],["Complaints","/admin/complaints"],["Subscriptions","/admin/subscriptions"]];
  const metrics = [["Customers","?"],["Sellers","?"],["Pending verification","?"],["Open complaints","?"]];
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
  return <main className="inner-page"><section className="empty-state" aria-labelledby="not-found-title">
    <Logo ariaLabel="DailyMrt home" />
    <span className="eyebrow">404 - PAGE NOT FOUND</span>
    <h1 id="not-found-title">This page is off the map</h1>
    <p>The page you are looking for may have moved or is no longer available.</p>
    <Link className="button primary" to="/">Return to DailyMrt</Link>
  </section></main>;
}

function PolicyPlaceholder({ title }) {
  return <main className="inner-page"><div className="empty-state"><span className="eyebrow">DailyMrt policies</span><h1>{title}</h1><p>This document is not available right now. Please contact <Link to={SUPPORT_ROUTE}>Customer Support</Link> for assistance.</p><Link className="button primary" to="/">Return to the marketplace</Link></div></main>;
}

function readPersistentArray(key, label) {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return { items: [], error: "", readFailed: false };
    const parsed = repairMojibakeData(JSON.parse(stored));
    if (!Array.isArray(parsed)) throw new Error("Stored data is not a list.");
    return { items: parsed, error: "", readFailed: false };
  } catch (error) {
    return { items: [], error: `Could not restore ${label}: ${error.message}`, readFailed: true };
  }
}

function usePersistentArray(key, label) {
  const [state, setState] = useState(() => readPersistentArray(key, label));
  useEffect(() => {
    if (state.readFailed) return;
    try {
      localStorage.setItem(key, JSON.stringify(state.items));
    } catch (error) {
      setState((current) => ({ ...current, error: `Could not save ${label}: ${error.message}` }));
    }
  }, [key, label, state.items, state.readFailed]);

  const updateItems = useCallback((updater) => {
    setState((current) => ({
      items: typeof updater === "function" ? updater(current.items) : updater,
      error: "",
      readFailed: false,
    }));
  }, []);
  return [state.items, updateItems, state.error];
}

function MobileBottomNavigation({ cartCount, wishlistCount }) {
  const location = useLocation();
  const hiddenRoutes = ["/seller", "/admin", "/login", "/register", "/checkout", "/cart"];
  if (hiddenRoutes.some((route) => location.pathname.startsWith(route))) return null;
  return (
    <>
      {cartCount > 0 && <NavLink className="mobile-floating-cart" to="/cart"><span className="mobile-floating-cart-count">{cartCount}</span><span>View Cart</span><Icon name="arrow" size={18} /></NavLink>}
      <nav className="mobile-bottom-navigation" aria-label="Mobile navigation">
        <NavLink to="/" end><Icon name="home" size={21} /><span>Home</span></NavLink>
        <NavLink to="/categories"><Icon name="grid" size={21} /><span>Categories</span></NavLink>
        <NavLink to="/wishlist"><span className="mobile-bottom-badge-wrap"><Icon name="heart" size={21} />{wishlistCount > 0 && <b>{wishlistCount}</b>}</span><span>Wishlist</span></NavLink>
        <NavLink to="/orders"><Icon name="package" size={21} /><span>Orders</span></NavLink>
        <NavLink to="/account"><Icon name="user" size={21} /><span>Profile</span></NavLink>
      </nav>
    </>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [guestCart, setGuestCart, cartStorageError] = usePersistentArray(CART_STORAGE_KEY, "your cart");
  const [backendCart, setBackendCart] = useState({ updatedAt: null, items: [], subtotal: 0, discount: 0, total: 0 });
  const backendCartRef = useRef(backendCart);
  const serverCartQuantityQueueRef = useRef(Promise.resolve());
  const [sizeRequests, setSizeRequests] = useState([]);
  const [cartSyncStatus, setCartSyncStatus] = useState("idle");
  const [cartApiError, setCartApiError] = useState("");
  const [cartRestrictionNotice, setCartRestrictionNotice] = useState("");
  const [cartSyncRequest, setCartSyncRequest] = useState(0);
  const [cartAvailability, setCartAvailability] = useState(() => new Map());
  const [savedItems, setSavedItems, savedItemsStorageError] = usePersistentArray(SAVED_CART_STORAGE_KEY, "saved items");
  const [orders, setOrders, ordersStorageError] = usePersistentArray(ORDER_HISTORY_STORAGE_KEY, "order history");
  const [couponCode, setCouponCode] = useState("");
  const [checkoutStep, setCheckoutStep] = useState("Address");
  const [checkoutDraft, setCheckoutDraft] = useState({ ownerId: "", selectedAddressId: "", recipientName: "", recipientPhone: "" });
  const [guestWishlistEntries, setGuestWishlistEntries, wishlistStorageError] = usePersistentArray(WISHLIST_STORAGE_KEY, "your wishlist");
  const [backendWishlistEntries, setBackendWishlistEntries] = useState([]);
  const [wishlistApiError, setWishlistApiError] = useState("");
  const [actionToast, setActionToast] = useState("");
  const [deliveryState, setDeliveryState] = useState(readDeliveryLocation);
  const [deliveryPickerRequest, setDeliveryPickerRequest] = useState(0);
  const [managedCategories, setManagedCategories] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [categoryLoadError, setCategoryLoadError] = useState("");
  const [sellerProducts, setSellerProducts] = useState([]);
  const [prescriptionRequests, setPrescriptionRequests] = useState([]);
  const actionToastTimer = useRef(null);
  const [authState, setAuthState] = useState(() => {
    try {
      return { user: getDemoSession(), error: "" };
    } catch (error) {
      return { user: null, error: error instanceof Error ? error.message : "Could not restore the demo session." };
    }
  });
  const [elitePolicy, setElitePolicy] = useState({ accessMode: "RESTRICTED", loading: true });
  const [shoppingPreferences, setShoppingPreferences] = useState({
    shoppingMode: DEFAULT_SHOPPING_MODE,
    eliteMembershipStatus: "NOT_ENROLLED",
    eliteActivatedAt: null,
    accessMode: "RESTRICTED",
  });
  const [shoppingPreferencesLoading, setShoppingPreferencesLoading] = useState(true);
  const [shoppingPreferenceError, setShoppingPreferenceError] = useState("");
  useEffect(() => {
    let active = true;
    getEliteAccessPolicy()
      .then((policy) => {
        if (!["OPEN", "RESTRICTED"].includes(policy?.accessMode)) {
          throw new Error("The Elite access policy response is invalid.");
        }
        if (active) setElitePolicy({ accessMode: policy.accessMode, loading: false });
      })
      .catch(() => {
        if (active) setElitePolicy({
          accessMode: hasApiSession() ? "RESTRICTED" : "OPEN",
          loading: false,
        });
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const userId = authState.user?.id || "";
    setShoppingPreferencesLoading(true);
    if (authState.user?.role === "customer" && isBackendSession()) {
      getCustomerShoppingPreferences()
        .then((preferences) => {
          if (!active) return;
          setShoppingPreferences({
            shoppingMode: preferences.shoppingMode || DEFAULT_SHOPPING_MODE,
            eliteMembershipStatus: preferences.eliteMembershipStatus || "NOT_ENROLLED",
            eliteActivatedAt: preferences.eliteActivatedAt || null,
            accessMode: preferences.accessMode || elitePolicy.accessMode,
          });
          setShoppingPreferenceError("");
        })
        .catch((error) => {
          if (!active) return;
          setShoppingPreferences((current) => ({ ...current, accessMode: elitePolicy.accessMode }));
          setShoppingPreferenceError(error instanceof Error ? error.message : "Could not load shopping preferences.");
        })
        .finally(() => {
          if (active) setShoppingPreferencesLoading(false);
        });
    } else {
      try {
        const membershipKey = `dailymrt:elite-status:${userId || "guest"}`;
        const localStatus = localStorage.getItem(membershipKey);
        setShoppingPreferences({
          shoppingMode: readShoppingMode(localStorage, userId),
          eliteMembershipStatus: elitePolicy.accessMode === "OPEN" && localStatus === "ACTIVE"
            ? "ACTIVE"
            : "NOT_ENROLLED",
          eliteActivatedAt: null,
          accessMode: elitePolicy.accessMode,
        });
        setShoppingPreferenceError("");
        setShoppingPreferencesLoading(false);
      } catch (error) {
        setShoppingPreferenceError(error instanceof Error ? error.message : "Could not load shopping preferences.");
        setShoppingPreferencesLoading(false);
      }
    }
    return () => { active = false; };
  }, [authState.user?.id, authState.user?.role, elitePolicy.accessMode]);

  useEffect(() => {
    let active = true;
    getProductCategories()
      .then((records) => {
        if (!Array.isArray(records)) {
          throw new Error("The category service returned an invalid response.");
        }
        if (!active) return;
        setManagedCategories(mapSellerProductCategories(records));
        setCategoryLoadError("");
      })
      .catch((error) => {
        if (active) {
          setManagedCategories([]);
          setCategoryLoadError(
            error instanceof Error ? error.message : "Could not load product categories.",
          );
        }
      })
      .finally(() => {
        if (active) setCategoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const apiCartSession = isBackendSession() && authState.user?.role === "customer";
  const apiCartReady = apiCartSession && cartSyncStatus === "ready";
  const cart = apiCartReady
    ? [...backendCart.items, ...guestCart.filter((item) => !isDatabaseCartItem(item))]
    : guestCart;
  function setCart(updater) {
    if (!apiCartReady) {
      setGuestCart(updater);
      return;
    }
    const nextItems = typeof updater === "function" ? updater(cart) : updater;
    setBackendCart((current) => ({
      ...current,
      items: nextItems.filter(isDatabaseCartItem),
    }));
    setGuestCart(nextItems.filter((item) => !isDatabaseCartItem(item)));
  }
  const apiWishlistSession = isBackendSession() && authState.user?.role === "customer";
  const wishlistEntries = apiWishlistSession
    ? [...backendWishlistEntries, ...guestWishlistEntries.filter((entry) => !isDatabaseProductId(entry.id))]
    : guestWishlistEntries;
  const wishlist = wishlistEntries.map((entry) => entry.id);
  function setWishlistEntries(updater) {
    if (apiWishlistSession) {
      const nextEntries = typeof updater === "function" ? updater(wishlistEntries) : updater;
      setBackendWishlistEntries(nextEntries.filter((entry) => isDatabaseProductId(entry.id)));
      setGuestWishlistEntries(nextEntries.filter((entry) => !isDatabaseProductId(entry.id)));
      return;
    }
    setGuestWishlistEntries(updater);
  }
  const [catalogueState, setCatalogueState] = useState({ status: "success", items: [], error: "" });
  const navigate = useNavigate();
  const location = useLocation();

  async function saveShoppingPreference(shoppingMode) {
    setShoppingPreferenceError("");
    if (authState.user?.role === "customer" && isBackendSession()) {
      try {
        const updated = await updateCustomerShoppingPreferences(shoppingMode);
        setShoppingPreferences((current) => ({ ...current, ...updated }));
        return updated;
      } catch (error) {
        setShoppingPreferenceError(error instanceof Error ? error.message : "Could not save shopping preferences.");
        throw error;
      }
    }
    try {
      saveShoppingMode(localStorage, authState.user?.id || "", shoppingMode);
      setShoppingPreferences((current) => ({ ...current, shoppingMode }));
      return { shoppingMode };
    } catch (error) {
      setShoppingPreferenceError(error instanceof Error ? error.message : "Could not save shopping preferences.");
      throw error;
    }
  }

  async function activateEliteMembership() {
    if (authState.user?.role !== "customer") {
      throw new Error("Sign in with a customer account to join DailyMrt Elite.");
    }
    if (isBackendSession()) {
      const updated = await activateCustomerEliteMembership();
      setShoppingPreferences((current) => ({ ...current, ...updated }));
      return updated;
    }
    if (elitePolicy.accessMode !== "OPEN") {
      throw new Error("Membership requests require an authenticated backend account.");
    }
    localStorage.setItem(`dailymrt:elite-status:${authState.user.id}`, "ACTIVE");
    const updated = {
      shoppingMode: shoppingPreferences.shoppingMode,
      eliteMembershipStatus: "ACTIVE",
      eliteActivatedAt: new Date().toISOString(),
      accessMode: "OPEN",
    };
    setShoppingPreferences(updated);
    return updated;
  }

  useEffect(() => () => window.clearTimeout(actionToastTimer.current), []);
  useEffect(() => setSizeRequests([]), [location.key]);

  useEffect(() => {
    let active = true;
    restoreDemoSession()
      .then((user) => {
        if (active && user) setAuthState({ user, error: "" });
      })
      .catch((error) => {
        if (active) {
          const storedUser = getDemoSession();
          if (storedUser && error?.status !== 401) {
            setAuthState((current) => ({
              ...current,
              user: storedUser,
              error: "We could not refresh account details. The saved session is still being used.",
            }));
          } else {
            setAuthState({
              user: null,
              error: error instanceof Error ? error.message : "Could not restore your account session.",
            });
          }
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!apiCartSession) {
      setBackendCart({ updatedAt: null, items: [], subtotal: 0, discount: 0, total: 0 });
      setCartSyncStatus("idle");
      setCartApiError("");
      setCartRestrictionNotice("");
      return undefined;
    }

    let active = true;
    setCartSyncStatus("loading");
    setCartApiError("");
    const guestDatabaseItems = readPersistentArray(CART_STORAGE_KEY, "your cart").items
      .filter(isDatabaseCartItem);
    const guestItems = guestDatabaseItems.map((item) => ({
      productId: String(item.id),
      quantity: item.quantity,
    }));
    fetchAndMergeGuestCart(guestItems, {
      getCart: getCustomerCart,
      synchronize: synchronizeGuestCart,
    })
      .then(({ cart: response, mergedProductIds }) => {
        if (!active) return;
        const updatedCart = cartFromApi(response);
        const mergedIds = new Set(mergedProductIds);
        setBackendCart(updatedCart);
        setCartRestrictionNotice(updatedCart.restrictedItemsHidden
          ? `${updatedCart.restrictedItemsHidden} Luxury ${updatedCart.restrictedItemsHidden === 1 ? "item was" : "items were"} hidden from your cart because your account does not currently have Elite access.`
          : "");
        setGuestCart((items) => items.filter((item) => !mergedIds.has(String(item.id))));
        setCartSyncStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        setCartApiError(error instanceof Error ? error.message : "Could not synchronize your cart.");
        setCartSyncStatus("error");
      });

    return () => {
      active = false;
    };
  }, [apiCartSession, authState.user?.id, cartSyncRequest, setGuestCart]);

  useEffect(() => {
    if (!apiWishlistSession) {
      setBackendWishlistEntries([]);
      setWishlistApiError("");
      return undefined;
    }
    let active = true;
    setBackendWishlistEntries([]);
    setWishlistApiError("");
    const guestEntries = readPersistentArray(WISHLIST_STORAGE_KEY, "your wishlist").items;
    const guestDatabaseEntries = guestEntries.filter((entry) => isDatabaseProductId(entry.id));
    const guestDemoEntries = guestEntries.filter((entry) => !isDatabaseProductId(entry.id));
    const mergedDatabaseIds = new Set();
    getCustomerWishlist()
      .then(async (items) => {
        const backendEntries = Array.isArray(items) ? items.map(wishlistEntryFromApi) : [];
        const backendIds = new Set(backendEntries.map((entry) => String(entry.id)));
        const preservedGuestEntries = [];
        for (const guestEntry of guestDatabaseEntries) {
          if (backendIds.has(String(guestEntry.id))) {
            mergedDatabaseIds.add(String(guestEntry.id));
            continue;
          }
          try {
            const item = await addCustomerWishlistItem(guestEntry.id);
            backendEntries.push(wishlistEntryFromApi(item));
            mergedDatabaseIds.add(String(guestEntry.id));
          } catch (error) {
            if (error?.status === 409) {
              mergedDatabaseIds.add(String(guestEntry.id));
            } else {
              preservedGuestEntries.push(guestEntry);
              setWishlistApiError(error instanceof Error ? error.message : "Could not merge your guest wishlist.");
            }
          }
        }
        if (active) {
          setBackendWishlistEntries([...backendEntries, ...guestDemoEntries, ...preservedGuestEntries]);
          setGuestWishlistEntries((items) => items.filter((entry) =>
            !mergedDatabaseIds.has(String(entry.id))
          ));
        }
      })
      .catch((error) => {
        if (active) {
          setBackendWishlistEntries([...guestDatabaseEntries, ...guestDemoEntries]);
          setWishlistApiError(error instanceof Error ? error.message : "Could not load your wishlist.");
        }
      });
    return () => {
      active = false;
    };
  }, [apiWishlistSession, authState.user?.id]);

  function showActionToast(message) {
    window.clearTimeout(actionToastTimer.current);
    setActionToast(message);
    actionToastTimer.current = window.setTimeout(() => setActionToast(""), 2600);
  }

  function applyCustomerCart(response) {
    const updatedCart = cartFromApi(response);
    setCartRestrictionNotice(updatedCart.restrictedItemsHidden
      ? `${updatedCart.restrictedItemsHidden} Luxury ${updatedCart.restrictedItemsHidden === 1 ? "item was" : "items were"} hidden from your cart because your account does not currently have Elite access.`
      : "");
    backendCartRef.current = updatedCart;
    setBackendCart((current) => {
      const currentVersion = current.updatedAt ? new Date(current.updatedAt).getTime() : -1;
      const nextVersion = updatedCart.updatedAt ? new Date(updatedCart.updatedAt).getTime() : -1;
      if (nextVersion < currentVersion) return current;
      const selectedByProductId = new Map(
        current.items.map((item) => [String(item.id), item.selected !== false]),
      );
      return {
        ...updatedCart,
        items: updatedCart.items.map((item) => ({
          ...item,
          selected: selectedByProductId.get(String(item.id)) ?? true,
        })),
      };
    });
    setCartApiError("");
    return updatedCart;
  }

  async function refreshCustomerCart() {
    try {
      applyCustomerCart(await getCustomerCart());
      return true;
    } catch (error) {
      setCartApiError(error instanceof Error ? error.message : "Could not refresh your cart.");
      return false;
    }
  }

  async function updateServerCartQuantity(item, quantity) {
    if (!backendCartRef.current.updatedAt || !item.cartItemId) {
      showActionToast("Your cart is still syncing. Please try again.");
      return false;
    }
    const request = serverCartQuantityQueueRef.current
      .catch(() => undefined)
      .then(async () => {
        try {
          const latestCart = backendCartRef.current;
          if (!latestCart.updatedAt) return false;
          const response = await updateCustomerCartItem(
            item.cartItemId,
            quantity,
            latestCart.updatedAt,
          );
          applyCustomerCart({
            ...response,
            items: Array.isArray(response?.items)
              ? response.items.map((entry) =>
                String(entry.id) === String(item.cartItemId)
                  ? { ...entry, quantity }
                  : entry
              )
              : response?.items,
          });
          return true;
        } catch (error) {
          setCartApiError(error instanceof Error ? error.message : "Could not update your cart.");
          showActionToast(error instanceof Error ? error.message : "Could not update your cart.");
          if (error?.status === 409) await refreshCustomerCart();
          return false;
        }
      });
    serverCartQuantityQueueRef.current = request;
    return request;
  }

  async function removeServerCartItems(items) {
    const removed = [];
    if (
      items.length > 0
      && items.length === backendCart.items.length
      && items.every((item) => backendCart.items.some((entry) => entry.cartItemId === item.cartItemId))
    ) {
      try {
        applyCustomerCart(await clearCustomerCart(backendCart.updatedAt));
        return items;
      } catch (error) {
        setCartApiError(error instanceof Error ? error.message : "Could not clear your cart.");
        showActionToast(error instanceof Error ? error.message : "Could not clear your cart.");
        if (error?.status === 409) await refreshCustomerCart();
        return removed;
      }
    }
    for (const item of items) {
      if (!item.cartItemId) continue;
      try {
        applyCustomerCart(await removeCustomerCartItem(item.cartItemId));
        removed.push(item);
      } catch (error) {
        setCartApiError(error instanceof Error ? error.message : "Could not remove this cart item.");
        showActionToast(error instanceof Error ? error.message : "Could not remove this cart item.");
        if (error?.status === 409) await refreshCustomerCart();
      }
    }
    return removed;
  }

  async function restoreServerCartItems(items) {
    for (const item of items) {
      try {
        applyCustomerCart(await addCustomerCartItem(item.id, item.quantity));
      } catch (error) {
        setCartApiError(error instanceof Error ? error.message : "Could not restore this cart item.");
        showActionToast(error instanceof Error ? error.message : "Could not restore this cart item.");
      }
    }
  }

  async function ensureWishlisted(productId, productSnapshot) {
    if (wishlistEntries.some((entry) => String(entry.id) === String(productId))) {
      return true;
    }
    if (apiWishlistSession && isDatabaseProductId(productId)) {
      try {
        const item = await addCustomerWishlistItem(productId);
        setBackendWishlistEntries((items) => [
          ...items.filter((entry) => String(entry.id) !== String(productId)),
          wishlistEntryFromApi(item),
        ]);
        return true;
      } catch (error) {
        if (error?.status === 409) return true;
        showActionToast(error instanceof Error ? error.message : "Could not update your wishlist.");
        return false;
      }
    }
    const product = allProducts.find((item) => String(item.id) === String(productId)) || productSnapshot;
    if (!product) return false;
    setWishlistEntries((items) => items.some((entry) => String(entry.id) === String(productId))
      ? items
      : [...items, createWishlistEntry(product)]);
    return true;
  }

  async function moveCartItemsToWishlist(items) {
    const removedFromCart = [];
    for (const item of items) {
      if (!(await ensureWishlisted(item.id, item))) continue;
      if (item.cartItemId) {
        const removed = await removeServerCartItems([item]);
        removedFromCart.push(...removed);
      } else {
        setGuestCart((current) => current.filter((entry) =>
          !(String(entry.id) === String(item.id)
            && (entry.selectedOption || "") === (item.selectedOption || "")),
        ));
        removedFromCart.push(item);
      }
    }
    return removedFromCart;
  }

  function retryCartSync() {
    setCartSyncRequest((request) => request + 1);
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

  function requestDeliveryPicker() {
    setDeliveryPickerRequest((request) => request + 1);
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

  useEffect(() => {
    setCheckoutStep(location.pathname === "/cart" ? "Bag" : "Address");
  }, [location.pathname]);

  async function signOut() {
    try {
      if (isBackendSession()) setBackendWishlistEntries([]);
      await clearDemoSession();
      setAuthState({ user: null, error: "" });
      navigate("/");
    } catch (error) {
      setAuthState({ user: null, error: error instanceof Error ? error.message : "Could not sign out." });
      navigate("/");
    }
  }

  const pendingSize = sizeRequests[0];
  useEffect(() => setSizeRequests([]), [location.key]);

  async function addToCart(product, quantity = 1, sourceElement, { buyNow = false, onAdded } = {}) {
    const details = CART_PRODUCT_DETAILS[product.id] || {};
    const catalogueProduct = { ...product, ...details };
    const sizes = productSizes(catalogueProduct);
    const colors = productColors(catalogueProduct);
    const selectedOption = product.selectedOption || (!sizes ? details?.options?.defaultValue || "" : "");
    const selectedColor = product.selectedColor || initialProductColor(catalogueProduct);
    const requestedQuantity = Math.max(1, quantity);
    if (catalogueProduct.isPurchaseRestricted) {
      showActionToast("This product is unavailable.");
      return false;
    }
    if (!validSize(sizes, selectedOption) || !validColor(colors, selectedColor)) {
      setSizeRequests((queue) => [...queue, {
        product: { ...catalogueProduct, selectedOption, selectedColor },
        quantity: requestedQuantity,
        onAdded,
      }]);
      return false;
    }
    if (apiCartSession && isDatabaseProductId(product.id)) {
      if (!apiCartReady) {
        showActionToast("Your cart is syncing. Please try again in a moment.");
        return false;
      }
      try {
        applyCustomerCart(await addCustomerCartItem(product.id, requestedQuantity));
        showActionToast(`${product.name} added to cart.`);
        onAdded?.();
        return true;
      } catch (error) {
        setCartApiError(error instanceof Error ? error.message : "Could not add this product to your cart.");
        showActionToast(error instanceof Error ? error.message : "Could not add this product to your cart.");
        return false;
      }
    }
    if (catalogueProduct.inStock === false
      || catalogueProduct.availability === "out_of_stock"
      || (catalogueProduct.stock ?? details?.stock) <= 0) {
      showActionToast("This product is unavailable.");
      return false;
    }
    const selectedVariant = selectedProductVariant(catalogueProduct, selectedOption, selectedColor);
    const newItem = {
      originalPrice: product.price, deliveryDays: 3, returnPolicy: "7-day returns",
      ...product, ...details,
      basePrice: product.basePrice ?? product.price ?? catalogueProduct.price,
      stock: catalogueProduct.stock ?? details?.stock ?? 10,
      options: sizes || details?.options || product.options,
      selectedOption,
      selectedColor,
      variantId: selectedVariant.variantId,
      selectedVariantStock: selectedVariant.stock,
      price: selectedVariant.price ?? catalogueProduct.price,
      selected: true,
    };
    const availableQuantity = itemStock(newItem);
    if (availableQuantity <= 0) {
      showActionToast("This product variant is out of stock.");
      return false;
    }
    setCart(items => {
      const newItemKey = productVariantKey(newItem);
      const matches = row => productVariantKey(row) === newItemKey;
      const existing = items.find(matches);
      const next = { ...newItem, quantity: Math.min(availableQuantity, Math.max(1, quantity) + (existing?.quantity || 0)) };
      const rows = buyNow ? items.map(row => ({ ...row, selected: false })) : items;
      return existing ? rows.map(row => matches(row) ? next : row) : [...rows, next];
    });
    showActionToast(`${product.name} added to cart.`);
    onAdded?.();
    return true;
  }

  function submitMockPrescription(product, requestedQuantity = 1) {
    if (!isPrescriptionDemoProduct(product) || authState.user?.role !== "customer") {
      navigate("/login/customer", { state: { message: "Sign in to submit a mock prescription request", returnTo: location.pathname } });
      return;
    }
    const createdAt = new Date().toISOString();
    const request = createPendingMockPrescription({ id: crypto.randomUUID(), reference: `RX-DEMO-${Math.floor(100000 + Math.random() * 900000)}`, product, customer: authState.user, createdAt });
    if (!request) return;
    setPrescriptionRequests((items) => [...items, { ...request, requestedQuantity }]);
    showActionToast("Pending Verification · demo only. No pharmacist review occurs.");
  }

  function simulatePrescriptionStatus(requestId, status) {
    setPrescriptionRequests((items) => items.map((item) => item.id === requestId ? withSimulatedPrescriptionStatus(item, status) : item));
  }

  async function changeCartQuantity(product, delta) {
    if (delta > 0) {
      await addToCart(product, 1);
      return;
    }
    if (apiCartReady && isDatabaseProductId(product.id)) {
      const key = productVariantKey(product);
      const item = backendCart.items.find((entry) => productVariantKey(entry) === key)
        || backendCart.items.find((entry) => String(entry.id) === String(product.id));
      if (!item) return;
      if (item.quantity <= 1) {
        await removeServerCartItems([item]);
      } else {
        await updateServerCartQuantity(item, item.quantity - 1);
      }
      return;
    }
    const key = productVariantKey(product);
    setCart((items) => items.flatMap((item) => {
      if (productVariantKey(item) !== key) return [item];
      return item.quantity <= 1 ? [] : [{ ...item, quantity: item.quantity - 1 }];
    }));
  }

  async function toggleWishlist(productId, productSnapshot) {
    const isAdding = !wishlistEntries.some((entry) => String(entry.id) === String(productId));
    if (isBackendSession() && isDatabaseProductId(productId)) {
      try {
        if (isAdding) {
          const item = await addCustomerWishlistItem(productId);
          setBackendWishlistEntries((items) => [...items.filter((entry) => String(entry.id) !== String(productId)), wishlistEntryFromApi(item)]);
        } else {
          await removeCustomerWishlistItem(productId);
          setBackendWishlistEntries((items) => items.filter((entry) => String(entry.id) !== String(productId)));
        }
        showActionToast(isAdding ? "Added to your wishlist." : "Removed from your wishlist.");
        return true;
      } catch (error) {
        showActionToast(error instanceof Error ? error.message : "Could not update your wishlist.");
        return false;
      }
    }
    const product = allProducts.find((item) => String(item.id) === String(productId)) || productSnapshot;
    if (!product) return false;
    setWishlistEntries((items) => items.some((entry) => String(entry.id) === String(productId))
      ? items.filter((entry) => String(entry.id) !== String(productId))
      : [...items, createWishlistEntry(product)]);
    showActionToast(isAdding ? "Added to your wishlist." : "Removed from your wishlist.");
    return true;
  }

  async function refreshCatalogue() {
    try {
      const items = await getCatalogue();
      setCatalogueState({ status: "success", items, error: "" });
      return true;
    } catch (error) {
      setCatalogueState((current) => ({
        ...current,
        error: error instanceof Error ? error.message : "Could not refresh the database catalogue.",
      }));
      return false;
    }
  }

  async function refreshCartAvailability(productIds) {
    const ids = [...new Set(productIds.map(String).filter((id) => isDatabaseProductId(id)))];
    if (!ids.length) return new Map();
    const checking = new Map(ids.map((id) => [id, { status: "checking", stock: null }]));
    setCartAvailability((current) => new Map([...current, ...checking]));
    setCart((items) => markCartAvailability(items, ids));
    const latestAvailability = await fetchCartAvailability(ids, getProductById);
    setCartAvailability((current) => new Map([...current, ...latestAvailability]));
    setCart((items) => mergeCartAvailability(items, latestAvailability));
    return latestAvailability;
  }

  async function placeOrder(order, purchasedItems = order.items) {
    if (isScratchRewardCode(order.summary?.couponCode)) {
      try {
        markCustomerScratchRewardUsed(authState.user?.id, order.summary.couponCode, order.id);
      } catch (error) {
        showActionToast(error instanceof Error ? error.message : "Could not redeem this demo coupon.");
        return;
      }
    } else if (isDemoVoucherCode(order.summary?.couponCode)) {
      try {
        markCustomerDemoVoucherUsed(authState.user?.id, order.summary.couponCode, order.id);
      } catch (error) {
        showActionToast(error instanceof Error ? error.message : "Could not redeem this demo voucher.");
        return;
      }
    }
    setOrders((items) => [order, ...items]);
    if (order.isBackendOrder) {
      if (order.supportsCancellation) {
        const placedProductIds = new Set(order.items.map((item) => String(item.id)));
        setBackendCart((current) => ({
          ...current,
          items: current.items.filter((item) => !placedProductIds.has(String(item.id))),
        }));
        try {
          applyCustomerCart(await getCustomerCart());
        } catch (error) {
          setCartApiError(error instanceof Error ? error.message : "The order was placed, but your cart could not be refreshed.");
        }
      } else {
        const placedKeys = new Set(purchasedItems.map(productVariantKey));
        const persistentItems = backendCart.items.filter((item) => placedKeys.has(productVariantKey(item)));
        await removeServerCartItems(persistentItems);
      }
    } else {
      const placedItemKeys = new Set(purchasedItems.map(productVariantKey));
      setCart((items) => items.filter((item) => !placedItemKeys.has(productVariantKey(item))));
    }
    setCouponCode("");
    navigate(`/order-confirmation/${order.id}`);
  }

  function cancelOrder(orderId) {
    setOrders((items) => items.map((order) =>
      order.id === orderId
        ? { ...order, status: "Cancelled", fulfilmentStatus: "cancelled", paymentStatus: "Payment pending" }
        : order
    ));
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlistEntries.length;
  const { products: catalogueProducts, isDemoFallback } = resolveCatalogueDisplay(catalogueState, allProducts, true);
  const catalogueStatus = isDemoFallback ? "demo" : catalogueState.status;
  const canAccessEliteCollections = canAccessLuxury(
    shoppingPreferences.accessMode || elitePolicy.accessMode,
    shoppingPreferences.eliteMembershipStatus,
  );
  const displayCatalogueProducts = filterProductsForAccess(
    catalogueProducts,
    canAccessEliteCollections,
  );
  const demoCollectionProducts = useMemo(
    () => filterProductsForAccess(
      createDemoCollectionProducts(catalogueProducts),
      canAccessEliteCollections,
    ),
    [catalogueProducts, canAccessEliteCollections],
  );
  const displayCategories = categories;
  const persistenceErrors = [cartStorageError, savedItemsStorageError, ordersStorageError, wishlistStorageError, wishlistApiError].filter(Boolean);
  const isCheckoutFlowPage = location.pathname === "/checkout" || (location.pathname === "/cart" && cart.length > 0);
  const isAdminRoute = /^\/admin(?:\/|$)/.test(location.pathname);
  const isSellerRoute = /^\/seller(?:\/|$)/.test(location.pathname);
  const isEliteRoute = /^\/elite(?:\/|$)/.test(location.pathname);
  const isMarketplacePortal = !/^\/(seller|admin|elite)(\/|$)/.test(location.pathname);
  const isVirtualTryOnRoute = /^\/virtual-try-on(?:\/|$)/.test(location.pathname);
  const isCartOrCheckoutRoute = /^\/(cart|checkout)(?:\/|$)/.test(location.pathname);
  const showMobileBottomNav = isMarketplacePortal && !isVirtualTryOnRoute && !isCartOrCheckoutRoute && !menuOpen;
  return (
    <MarketplaceDemoContext.Provider value={{
      categories: managedCategories,
      storefrontCategories: displayCategories,
      categoryLoading: isAdminRoute || isSellerRoute ? categoryLoading : false,
      categoryLoadError: isAdminRoute || isSellerRoute ? categoryLoadError : "",
      isDemoFallback,
      catalogueDemoFallback: isDemoFallback,
      setCategories: setManagedCategories,
      sellerProducts,
      setSellerProducts,
      refreshCatalogue,
      healthcareProducts: allProducts.filter((product) => product.categoryId === HEALTHCARE_CATEGORY_ID),
      deliveryLocation: deliveryState.location,
      deliveryLocationError: deliveryState.error,
      persistDeliveryLocation,
      requestDeliveryPicker,
      shoppingPreferences,
      shoppingPreferenceError,
      elitePolicy,
      canAccessEliteCollections,
      saveShoppingPreference,
      activateEliteMembership,
    }}>
    <>
      {isMarketplacePortal && catalogueState.error && !isDemoFallback && <div className="session-error" role="alert">Product catalogue request failed: {catalogueState.error} The last successful catalogue snapshot remains visible.</div>}
      {isMarketplacePortal && categoryLoadError && !displayCategories.length && <div className="session-error" role="alert">{categoryLoadError}</div>}
      {isAdminRoute || isSellerRoute || isEliteRoute ? null : isCheckoutFlowPage
        ? <><CheckoutHeader activeStep={location.pathname === "/cart" ? "Bag" : checkoutStep} /><Navbar cartCount={cartCount} wishlistCount={wishlistCount} onMenu={() => setMenuOpen(true)} user={authState.user} onSignOut={signOut} deliveryPickerRequest={deliveryPickerRequest} pickerOnly catalogueProducts={displayCatalogueProducts} catalogueStatus={catalogueStatus} demoCollectionProducts={demoCollectionProducts} /></>
        : <Navbar cartCount={cartCount} wishlistCount={wishlistCount} onMenu={() => setMenuOpen(true)} user={authState.user} onSignOut={signOut} deliveryPickerRequest={deliveryPickerRequest} catalogueProducts={displayCatalogueProducts} catalogueStatus={catalogueStatus} demoCollectionProducts={demoCollectionProducts} />}
      {!isAdminRoute && authState.error && <p className="auth-feedback" role="alert">{authState.error}</p>}
      {!isAdminRoute && persistenceErrors.map((error) => <p key={error} className="auth-feedback" role="alert">{error}</p>)}
      {!isAdminRoute && !isSellerRoute && !isEliteRoute && !isCheckoutFlowPage && <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} />}
      {!isAdminRoute && !isSellerRoute && !isEliteRoute && <IntroSplash />}
      {actionToast && <div className="action-toast" role="status" aria-live="polite"><span aria-hidden="true"><CheckCircle2 size={14} /></span>{actionToast}</div>}
      {pendingSize && <SizeDialog key={productVariantKey(pendingSize.product)} product={pendingSize.product}
        onClose={() => setSizeRequests([])}
        onConfirm={({ selectedOption, selectedColor }) => {
          setSizeRequests(queue => queue.slice(1));
          addToCart({ ...pendingSize.product, selectedOption, selectedColor }, pendingSize.quantity, null, { onAdded: pendingSize.onAdded });
        }} />}
      <CartQuantityContext.Provider value={{ cart, changeQuantity: changeCartQuantity, user: authState.user }}>
      <div key={location.pathname} className={`route-transition${isCheckoutFlowPage ? " checkout-flow-transition" : ""}`}>
        <Routes location={location}>
          {isEliteRoute && <Route path="/elite/*" element={
            <EliteExperience
              catalogueProducts={displayCatalogueProducts}
              onAdd={addToCart}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              user={authState.user}
              cartCount={cartCount}
              canAccessEliteCollections={canAccessEliteCollections}
              eliteAccessLoading={elitePolicy.loading || shoppingPreferencesLoading}
            />
          } />}
          <Route path="/" element={<Home onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} catalogueProducts={displayCatalogueProducts} catalogueStatus={catalogueStatus} catalogueDemoFallback={isDemoFallback} />} />
          {CATEGORY_LANDING_PAGES.map((page) => (
            <Route
              key={page.route}
              path={page.route}
              element={<CategoryLandingPage config={page} businesses={businesses} products={displayCatalogueProducts} catalogueStatus={catalogueStatus} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />}
            />
          ))}
          {CATEGORY_LANDING_PAGES.filter((page) => page.subcategoryRoute).map((page) => (
            <Route
              key={page.subcategoryRoute}
              path={page.subcategoryRoute}
              element={<CategoryLandingPage config={page} businesses={businesses} products={displayCatalogueProducts} catalogueStatus={catalogueStatus} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />}
            />
          ))}
          <Route
            path={HANDMADE_SUBCATEGORY_ROUTE}
            element={<CategoryLandingPage config={CATEGORY_LANDING_PAGES.find((page) => page.route === "/handmade-products")} businesses={businesses} products={displayCatalogueProducts} catalogueStatus={catalogueStatus} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />}
          />
          <Route path="/image-search" element={<VisualResults products={displayCatalogueProducts} businesses={businesses}
              loading={false} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
<Route path="/shop" element={<Shop onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} catalogueProducts={displayCatalogueProducts} catalogueStatus={catalogueStatus} />} />
<Route path="/brands" element={<BrandDiscoveryPage mode="directory" products={displayCatalogueProducts} demoProducts={catalogueStatus === "demo" ? demoCollectionProducts : []} catalogueStatus={catalogueStatus} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
<Route path="/brand/:brandSlug" element={<BrandDiscoveryPage mode="brand" products={displayCatalogueProducts} demoProducts={catalogueStatus === "demo" ? demoCollectionProducts : []} catalogueStatus={catalogueStatus} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
<Route path="/premium" element={<BrandDiscoveryPage mode="premium" products={displayCatalogueProducts} demoProducts={catalogueStatus === "demo" ? demoCollectionProducts : []} catalogueStatus={catalogueStatus} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
<Route path="/luxe" element={<BrandDiscoveryPage mode="luxe" products={displayCatalogueProducts} demoProducts={catalogueStatus === "demo" ? demoCollectionProducts : []} catalogueStatus={catalogueStatus} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
<Route path="/shopping-preferences" element={authState.user?.role === "customer" ? <Navigate to="/account#shopping-preferences" replace /> : <ShoppingPreferencesSection />} />
<Route path="/scratch-and-win" element={<ScratchAndWinPage user={authState.user} setCouponCode={setCouponCode} />} />
<Route path="/rewards" element={authState.user?.role === "customer" ? <RewardsHubPage user={authState.user} onSignOut={signOut} AccountIcon={Icon} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view your Rewards Hub.", returnTo: "/rewards" }} />} />
<Route path="/reward-history" element={authState.user?.role === "customer" ? <RewardHistoryPage user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view your reward history.", returnTo: "/reward-history" }} />} />
<Route path="/vouchers" element={authState.user?.role === "customer" ? <VouchersPage user={authState.user} setCouponCode={setCouponCode} onSignOut={signOut} AccountIcon={Icon} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view your vouchers.", returnTo: "/vouchers" }} />} />
<Route path="/exclusive-offers" element={authState.user?.role === "customer" ? <ExclusiveOffersPage user={authState.user} products={allProducts} businesses={businesses} salesSlides={salesSlides} homeCampaigns={homeCampaigns} setCouponCode={setCouponCode} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view exclusive offers.", returnTo: "/exclusive-offers" }} />} />
<Route path="/gift-cards" element={authState.user?.role === "customer" ? <GiftCardsPage user={authState.user} onAdd={addToCart} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view demo gift cards.", returnTo: "/gift-cards" }} />} />
<Route path="/refer-and-earn" element={authState.user?.role === "customer" ? <ReferAndEarnPage user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view Refer & Earn.", returnTo: "/refer-and-earn" }} />} />
<Route path="/health-wellness" element={<HealthcareLandingPage onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} catalogueProducts={displayCatalogueProducts} catalogueStatus={catalogueStatus} />} />
          <Route path="/healthcare" element={<Navigate to="/health-wellness" replace />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/businesses" element={<Businesses />} />
          <Route path="/business/:slug" element={<BusinessProfile onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} catalogueProducts={displayCatalogueProducts} user={authState.user} />} />
          <Route path="/product/:id" element={<ProductDetails catalogueProducts={displayCatalogueProducts} demoCollectionProducts={catalogueStatus === "demo" ? demoCollectionProducts : []} onAdd={addToCart} wishlist={wishlist} onToggleWishlist={toggleWishlist} />} />
          <Route path="/virtual-try-on/:productId" element={<VirtualTryOnPage products={displayCatalogueProducts} user={authState.user} onAdd={addToCart} />} />
          <Route path="/cart" element={<Cart catalogueProducts={displayCatalogueProducts} cart={cart} setCart={setCart} savedItems={savedItems} setSavedItems={setSavedItems} wishlist={wishlist} couponCode={couponCode} setCouponCode={setCouponCode} onAdd={addToCart} onToggleWishlist={toggleWishlist} user={authState.user} cartAvailability={cartAvailability} onRefreshAvailability={refreshCartAvailability} cartSyncStatus={apiCartSession ? cartSyncStatus : "idle"} cartApiError={cartApiError} cartRestrictionNotice={cartRestrictionNotice} onRetryCartSync={retryCartSync} onRefreshCustomerCart={refreshCustomerCart} onUpdateCartItem={updateServerCartQuantity} onRemoveCartItems={removeServerCartItems} onRestoreCartItems={restoreServerCartItems} onMoveItemsToWishlist={moveCartItemsToWishlist} />} />
          <Route path="/wishlist" element={<Wishlist catalogueProducts={displayCatalogueProducts} wishlist={wishlist} wishlistEntries={wishlistEntries} setWishlistEntries={setWishlistEntries} onAdd={addToCart} onToggleWishlist={toggleWishlist} />} />
          <Route path="/shopping-circles" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to use Shopping Circles.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/create" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to use Shopping Circles.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/join" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to join a shopping circle.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/discover" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to discover shopping circles.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/orders" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view group orders.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/savings" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view group savings.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/:groupId" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view this shopping circle.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/:groupId/cart" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view this shared cart.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/:groupId/polls" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view circle polls.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/:groupId/deals" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view circle deals.", returnTo: location.pathname }} />} />
          <Route path="/shopping-circles/:groupId/checkout" element={authState.user?.role === "customer" ? <ShoppingCircles user={authState.user} /> : <Navigate to="/login/customer" replace state={{ message: "Please sign in to check out a circle order.", returnTo: location.pathname }} />} />
          <Route path="/checkout" element={authState.user?.role === "customer"
            ? <Checkout cart={cart.filter((item) => item.selected !== false)} setCart={setCart} user={authState.user} couponCode={couponCode} setCouponCode={setCouponCode} onPlaceOrder={placeOrder} prescriptionRequests={prescriptionRequests} cartAvailability={cartAvailability} onRefreshAvailability={refreshCartAvailability} onUpdateCartItem={updateServerCartQuantity} cartUpdatedAt={backendCart.updatedAt} isApiCustomer={apiCartSession} isPersistentCart={apiCartReady && cart.filter((item) => item.selected !== false).length > 0 && cart.filter((item) => item.selected !== false).every((item) => item.cartItemId)} cartSyncStatus={cartSyncStatus} cartSyncError={cartApiError} onRefreshCustomerCart={refreshCustomerCart} />
            : <Navigate to="/login/customer" replace state={{ message: "Please sign in to place your order", returnTo: "/checkout" }} />} />
          <Route path="/order-confirmation/:orderId" element={authState.user?.role === "customer"
            ? <OrderConfirmation orders={orders.filter((order) => order.customerId === authState.user.id)} onCancelOrder={cancelOrder} />
            : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view your order", returnTo: location.pathname }} />} />
          <Route path="/login" element={<Navigate to="/login/customer" replace />} />
          <Route path="/login/admin" element={<Navigate to="/admin/login" replace />} />
          <Route path="/login/:role" element={<AuthPage mode="login" onAuthenticated={(user) => setAuthState({ user, error: "" })} />} />
          <Route path="/register" element={<Navigate to="/register/customer" replace />} />
          <Route path="/register/admin" element={<Navigate to="/login/admin" replace />} />
          <Route path="/register/:role" element={<AuthPage mode="register" onAuthenticated={(user) => setAuthState({ user, error: "" })} />} />
          <Route path="/terms-of-use" element={<PolicyPlaceholder title="Terms of Use" />} />
          <Route path="/privacy-policy" element={<PolicyPlaceholder title="Privacy Policy" />} />
          <Route path="/admin/invite/:token" element={<AdminInviteAcceptance onAuthenticated={(user) => setAuthState({ user, error: "" })} />} />
          <Route path="/admin/login" element={<AdminRenderErrorBoundary><AdminLogin user={authState.user} onAuthenticated={(user) => setAuthState({ user, error: "" })} /></AdminRenderErrorBoundary>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/account" element={<AccountRouteErrorBoundary>{authState.user?.role === "customer"
            ? <Account user={authState.user} orders={orders} onSignOut={signOut} onUserUpdated={(user) => setAuthState({ user, error: "" })} wishlistEntries={wishlistEntries} setWishlistEntries={setWishlistEntries} onAdd={addToCart} onToggleWishlist={toggleWishlist} />
            : <Navigate to="/login/customer" replace state={{ message: "Please sign in to view your account.", returnTo: "/account" }} />}</AccountRouteErrorBoundary>} />
          <Route path="/addresses" element={<SavedAddresses user={authState.user} onSignOut={signOut} onUserUpdated={(user) => setAuthState({ user, error: "" })} />} />
          <Route path="/coupons" element={authState.user?.role === "customer" ? <Navigate to="/vouchers" replace /> : <Coupons user={authState.user} onSignOut={signOut} />} />
          <Route path="/contact" element={<Navigate to={SUPPORT_ROUTE} replace state={createSupportState({ section: "contact" })} />} />
          <Route path="/help-center" element={<HelpCenterExperience user={authState.user} orders={orders} />} />
          <Route path="/orders/:orderId" element={authState.user?.role === "customer" && isBackendSession() ? <CustomerOrdersPage /> : <Navigate to="/orders" replace />} />
          <Route path="/orders" element={authState.user?.role === "customer" && isBackendSession() ? <CustomerOrdersPage /> : <OrderHistory user={authState.user} orders={orders} onAdd={addToCart} onSignOut={signOut} />} />
          <Route path="/track-order" element={authState.user?.role === "customer" && isBackendSession() ? <Navigate to="/orders" replace /> : <TrackOrder user={authState.user} orders={orders} />} />
          <Route path="/track-order/:orderId" element={authState.user?.role === "customer" && isBackendSession() ? <CustomerOrdersPage /> : <TrackOrder user={authState.user} orders={orders} />} />
          <Route path="/seller/products/new" element={<SellerPage view="products" productMode="create" user={authState.user} onSignOut={signOut} />} />
          <Route path="/seller/products/:productId/edit" element={<SellerProductEditRoute user={authState.user} onSignOut={signOut} />} />
          <Route path="/seller/orders/:orderId" element={<SellerPage view="orders" user={authState.user} onSignOut={signOut} />} />
          <Route path="/seller" element={<SellerDashboard user={authState.user} onSignOut={signOut} />} />
          <Route path="/seller/:view" element={<SellerRoute user={authState.user} onSignOut={signOut} />} />
          <Route path="/admin" element={<AdminRenderErrorBoundary><AdminPortal user={authState.user} onSignOut={signOut} prescriptionRequests={prescriptionRequests} onPrescriptionStatusChange={simulatePrescriptionStatus} /></AdminRenderErrorBoundary>} />
          <Route path="/admin/:view" element={<AdminRenderErrorBoundary><AdminPortal user={authState.user} onSignOut={signOut} prescriptionRequests={prescriptionRequests} onPrescriptionStatusChange={simulatePrescriptionStatus} /></AdminRenderErrorBoundary>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      </CartQuantityContext.Provider>
      {isMarketplacePortal && <Footer />}
      {showMobileBottomNav && <div className="mobile-bottom-nav-spacer" aria-hidden="true" />}
      {showMobileBottomNav && <MobileNavigation cartCount={cartCount} wishlistCount={wishlistCount} user={authState.user} />}
    </>
    </MarketplaceDemoContext.Provider>
  );
}


function SellerRoute({ user, onSignOut }) {
  const { view } = useParams();
  return <SellerPage view={view} user={user} onSignOut={onSignOut} />;
}

function SellerProductEditRoute({ user, onSignOut }) {
  const { productId } = useParams();
  return <SellerPage view="products" productMode="edit" productId={productId} user={user} onSignOut={onSignOut} />;
}

function AdminRoute({ user, onSignOut }) {
  const { view } = useParams();
  return <AdminPage view={view} user={user} onSignOut={onSignOut} />;
}
