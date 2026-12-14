import { Link } from "react-router-dom";
import "./HomeHero.css";

const benefits = [
  { title: "Nearby Stores", detail: "Shop from local businesses", icon: "pin" },
  { title: "Trusted Sellers", detail: "Verified & reliable", icon: "shield" },
  { title: "Support Local", detail: "Grow our community", icon: "heart" },
];

function BenefitIcon({ name }) {
  const paths = {
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    shield: <><path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Z" /><path d="m8.5 12 2.2 2.2 4.8-4.8" /></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  };

  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}

export default function HomeHero() {
  return (
    <section className="gb-home-hero" aria-labelledby="gb-home-hero-title">
      <div className="gb-home-hero-inner">
        <div className="gb-home-hero-content">
          <span className="gb-home-hero-tagline">LOCAL SHOPPING, MADE SIMPLE</span>
          <h1 id="gb-home-hero-title">
            <span>Your Neighborhood.</span>
            <em>Your Marketplace.</em>
          </h1>
          <p>Discover unique products, trusted local stores and everything your community has to offer.</p>
          <div className="gb-home-hero-actions">
            <Link className="gb-home-hero-primary" to="/shop">
              Shop Now <span aria-hidden="true">→</span>
            </Link>
            <Link className="gb-home-hero-secondary" to="/businesses">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M3 10h18l-1.6-6H4.6L3 10Z" />
                <path d="M5 10v10h14V10M9 20v-6h6v6" />
              </svg>
              Explore Local Stores
            </Link>
          </div>
          <ul className="gb-home-hero-benefits" aria-label="Why shop with GenBazaar">
            {benefits.map(({ title, detail, icon }) => (
              <li key={title}>
                <BenefitIcon name={icon} />
                <span><strong>{title}</strong><small>{detail}</small></span>
              </li>
            ))}
          </ul>
        </div>
        <svg
          className="gb-home-hero-art"
          viewBox="830 173 770 490"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="A local storefront with produce, homeware and handmade textiles"
        >
          <image href="/home-page-reference.png" width="1622" height="768" />
        </svg>
      </div>
    </section>
  );
}
