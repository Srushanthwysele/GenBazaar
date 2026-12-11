import { Link } from "react-router-dom";
import "./HomeHero.css";

const categories = [
  { label: "Grocery", category: "Grocery & Essentials", icon: "grocery" },
  { label: "Fashion", category: "Fashion – Women", icon: "fashion" },
  { label: "Electronics", category: "Electronics", icon: "electronics" },
  { label: "Home essentials", category: "Home & Furniture", icon: "home" },
  { label: "Local products", category: "Local & Handmade Products", icon: "local" },
];

function CategoryIcon({ name }) {
  const iconPaths = {
    grocery: <><path d="M4 9h16l-1.5 11h-13L4 9Z" /><path d="M8 9V6a4 4 0 0 1 8 0v3M8 13v3m4-3v3m4-3v3" /></>,
    fashion: <><path d="m8 4 4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3Z" /><path d="M10 6c0 2 4 2 4 0" /></>,
    electronics: <><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M10 6h4m-3 12h2" /></>,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10m-9 10v-6h4v6" /></>,
    local: <><path d="M12 3 14.4 9.6 21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z" /><path d="m19 3 .8 2.2L22 6l-2.2.8L19 9l-.8-2.2L16 6l2.2-.8L19 3Z" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{iconPaths[name]}</svg>;
}

export default function HomeHero() {
  return (
    <section className="gb-home-hero" aria-labelledby="gb-home-hero-title">
      <div className="gb-home-hero-art" aria-hidden="true" />
      <div className="gb-home-hero-glow" aria-hidden="true" />
      <div className="gb-home-hero-content">
        <img className="gb-home-hero-logo" src="/logo.svg" alt="GenBazaar" fetchPriority="high" />
        <span className="gb-home-hero-tagline">YOUR COMMUNITY, ALL IN ONE PLACE</span>
        <h1 id="gb-home-hero-title"><strong>Your Bazaar.</strong><em>Your Choice.</em></h1>
        <h2>Discover Local. Shop Smart.</h2>
        <p>Explore trusted local stores, discover amazing products and support the small businesses around you. Everything you need, closer to home.</p>
        <nav className="gb-home-hero-categories" aria-label="Shop by category">
          {categories.map(({ label, category, icon }) => (
            <Link key={category} to={`/shop?category=${encodeURIComponent(category)}`}>
              <CategoryIcon name={icon} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="gb-home-hero-actions">
          <Link className="gb-home-hero-primary" to="/shop">Start Shopping <span aria-hidden="true">→</span></Link>
          <Link className="gb-home-hero-secondary" to="/categories">Explore Categories</Link>
        </div>
      </div>
    </section>
  );
}
