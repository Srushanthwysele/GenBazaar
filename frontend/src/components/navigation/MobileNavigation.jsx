import { Heart, House, LayoutGrid, ShoppingCart, UserRound } from "lucide-react";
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
    || CATEGORY_LANDING_PAGES.some((page) => page.route === pathname)) return "categories";
  if (pathname === "/wishlist" || pathname.startsWith("/wishlist/")) return "wishlist";
  if (rewardRoutes.has(pathname)) return "account";
  if (pathname === "/cart" || pathname === "/checkout") return "cart";
  if (["/account", "/orders", "/order-confirmation", "/addresses", "/help-center", "/login/customer", "/register/customer"]
    .some((route) => pathname === route || pathname.startsWith(`${route}/`))) return "account";
  return "";
}

export default function MobileNavigation({ cartCount = 0, wishlistCount = 0, user }) {
  const location = useLocation();
  const activeItem = getActiveItem(location.pathname);
  const accountTo = user?.role === "customer" ? "/account#profile" : "/login/customer";
  const items = [
    { id: "home", label: "Home", to: "/", Icon: House },
    { id: "categories", label: "Categories", to: "/categories", Icon: LayoutGrid },
    { id: "wishlist", label: "Wishlist", to: "/wishlist", Icon: Heart, badge: wishlistCount },
    { id: "cart", label: "Cart", to: "/cart", Icon: ShoppingCart, badge: cartCount },
    { id: "account", label: "My Account", to: accountTo, Icon: UserRound },
  ];

  return (
    <nav className="mobile-bottom-nav" aria-label="Main navigation">
      {items.map(({ id, label, to, Icon, badge }) => {
        const isActive = activeItem === id;
        return (
          <Link
            className={`mobile-bottom-nav-item${isActive ? " is-active" : ""}`}
            to={to}
            key={id}
            aria-current={isActive ? "page" : undefined}
            aria-label={badge != null ? `${label}, ${badge} ${badge === 1 ? "item" : "items"}` : undefined}
          >
            <span className="mobile-bottom-nav-icon-wrap">
              <Icon className="mobile-bottom-nav-icon" size={22} strokeWidth={1.8} aria-hidden="true" />
              {badge > 0 && <span className="mobile-bottom-nav-badge" aria-live="polite">{badge > 99 ? "99+" : badge}</span>}
            </span>
            <span className="mobile-bottom-nav-label">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
