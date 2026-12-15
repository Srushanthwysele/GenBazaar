import { Link } from "react-router-dom";

export default function ViewAllProductsButton({ href, label }) {
  return (
    <section className="category-view-all">
      <span className="eyebrow">Discover more from neighbourhood sellers</span>
      <h2>Everyday essentials. Local discoveries.</h2>
      <Link className="button primary" to={href}>{label}</Link>
    </section>
  );
}
