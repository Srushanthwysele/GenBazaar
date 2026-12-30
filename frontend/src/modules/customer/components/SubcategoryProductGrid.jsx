import { Link } from "react-router-dom";
import "./SubcategoryProductGrid.css";

export default function SubcategoryProductGrid({ products = [] }) {
  return (
    <div className="subcategory-product-grid">
      {products.map((product) => (
        <Link
          className="subcategory-product-card"
          key={product.id}
          to={`/product/${product.id}`}
          aria-label={`View ${product.name}`}
        >
          <span className="subcategory-product-image">
            {product.image
              ? <img src={product.image} alt={product.name} loading="lazy" />
              : <span className="subcategory-product-placeholder" aria-hidden="true">DailyMrt</span>}
          </span>
          <span className="subcategory-product-name">{product.name}</span>
          {Number(product.price) > 0 && <strong className="subcategory-product-price">
            {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(product.price))}
          </strong>}
        </Link>
      ))}
    </div>
  );
}
