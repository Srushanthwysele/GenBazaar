import { Gift, House, LayoutGrid, ShoppingCart, UserRound } from "lucide-react";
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
    || pathname === "/shop"
    || pathname === "/health-wellness"
    || CATEGORY_LANDING_PAGES.some((page) => page.route === pathname)) return "categories";
  if (rewardRoutes.has(pathname)) return "rewards";
  if (pathname === "/cart" || pathname === "/checkout") return "cart";
  if (["/account", "/orders", "/addresses", "/help-center", "/login/customer", "/register/customer"]
    .some((route) => pathname === route || pathname.startsWith(`${route}/`))) return "account";
  return "";
}

export default function MobileNavigation({ cartCount = 0, user }) {
  const location = useLocation();
  const activeItem = getActiveItem(location.pathname);
  const accountTo = user?.role === "customer" ? "/account#profile" : "/login/customer";
  const cartLabel = cartCount > 99 ? "99+" : String(cartCount);

  const items = [
    { id: "home", label: "Home", to: "/", Icon: House },
    { id: "categories", label: "Categories", to: "/categories", Icon: LayoutGrid },
    { id: "rewards", label: "Rewards", to: "/rewards", Icon: Gift },
    { id: "cart", label: "Cart", to: "/cart", Icon: ShoppingCart, badge: cartCount > 0 ? cartLabel : null },
    { id: "account", label: "Account", to: accountTo, Icon: UserRound },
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
            aria-label={id === "cart" ? `Cart, ${cartCount} items` : label}
          >
            <span className="mobile-bottom-nav-icon-wrap">
              <Icon className="mobile-bottom-nav-icon" size={22} strokeWidth={1.8} aria-hidden="true" />
              {badge && <span className="mobile-bottom-nav-badge" aria-hidden="true">{badge}</span>}
            </span>
            <span className="mobile-bottom-nav-label">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
