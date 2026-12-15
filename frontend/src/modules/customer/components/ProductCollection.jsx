import { Link } from "react-router-dom";
import { getCategoryGroup, matchesCategoryGroupProduct } from "../categoryNavigation";

const formatPrice = (price) => Number(price).toLocaleString("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export default function ProductCollection({ title, groupIds, products, businesses }) {
  const groups = groupIds.map(getCategoryGroup).filter(Boolean);
  const collection = products
    .filter((product) => product.image && groups.some((group) => matchesCategoryGroupProduct(group, product)))
    .slice(0, 8);

  if (!collection.length) return null;

  return (
    <section className="category-product-collection" aria-labelledby="category-product-collection-heading">
      <div className="category-landing-section-heading">
        <div>
          <span className="eyebrow">Discover popular finds</span>
          <h2 id="category-product-collection-heading">{title}</h2>
        </div>
      </div>
      <div className="category-product-grid">
        {collection.map((product) => {
          const business = businesses.find((item) => item.id === product.businessId);
          return (
            <Link className="category-product-card" key={product.id} to={`/product/${product.id}`}>
              <span className="category-product-photo">
                <img src={product.image} alt={product.name} loading="lazy" />
              </span>
              <span className="category-product-details">
                <strong>{product.name}</strong>
                <span>{formatPrice(product.price)}</span>
                {business?.name && <small>From {business.name}</small>}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
