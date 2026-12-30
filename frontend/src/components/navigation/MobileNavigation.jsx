import {
  ClipboardList,
  House,
  LayoutGrid,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { CATEGORY_LANDING_PAGES } from "../../modules/customer/categoryLandingPages";

const rewardRoutes = new Set([
  "/rewards",
  "/scratch-and-win",
  "/reward-history",
  "/vouchers",
  "/gift-cards",
  "/refer-and-earn",
  "/exclusive-offers",
  "/coupons",
]);

function getActiveItem(pathname) {
  if (pathname === "/") return "home";
  if (pathname === "/categories"
    || pathname.startsWith("/product/")
    || pathname === "/shop"
    || pathname === "/health-wellness"
    || pathname === "/brands"
    || pathname === "/premium"
    || pathname === "/luxe"
    || pathname.startsWith("/brand/")
    || CATEGORY_LANDING_PAGES.some((page) => page.route === pathname)) return "categories";
  if (["/orders", "/order-confirmation", "/track-order"]
    .some((route) => pathname === route || pathname.startsWith(`${route}/`))) return "orders";
  if (
    pathname === "/wishlist"
    || pathname.startsWith("/wishlist/")
    || rewardRoutes.has(pathname)
    || ["/account", "/addresses", "/help-center", "/login/customer", "/register/customer"]
      .some((route) => pathname === route || pathname.startsWith(`${route}/`))
  ) return "account";
  return "";
}

export default function MobileNavigation({ cartCount = 0, wishlistCount = 0, user }) {
  const location = useLocation();
  const activeItem = getActiveItem(location.pathname);
  const accountTo = user?.role === "customer" ? "/account#profile" : "/login/customer";
  const items = [
    { id: "home", label: "Home", to: "/", Icon: House },
    { id: "categories", label: "Categories", to: "/categories", Icon: LayoutGrid },
    { id: "orders", label: "Orders", to: "/orders", Icon: ClipboardList },
    { id: "account", label: "Account", to: accountTo, Icon: UserRound },
  ];

  return (
    <div className="mobile-nav-dock">
      <Link
        className="mobile-floating-cart"
        to="/cart"
        aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
      >
        <ShoppingCart size={22} strokeWidth={2} aria-hidden="true" />
        <span>Cart</span>
        <span className="mobile-floating-cart-count" aria-live="polite">{cartCount}</span>
      </Link>
      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        {items.map(({ id, label, to, Icon }) => {
          const isActive = activeItem === id;
          return (
            <Link
              className={`mobile-bottom-nav-item${isActive ? " is-active" : ""}`}
              to={to}
              key={id}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="mobile-bottom-nav-icon" size={23} strokeWidth={1.8} aria-hidden="true" />
              <span className="mobile-bottom-nav-label">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
