import { getCategoryGroup, matchesCategoryGroupProduct } from "../categoryNavigation";
import { FeaturedProductCard } from "./FeaturedProducts";

export default function ProductCollection({ title, groupIds, products, onAdd, wishlist = [], onToggleWishlist }) {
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
      <div className="shop-product-grid category-product-grid">
        {collection.map((product) => (
          <FeaturedProductCard
            key={product.id}
            product={product}
            onAdd={onAdd}
            isWishlisted={wishlist.some((id) => String(id) === String(product.id))}
            onToggleWishlist={onToggleWishlist}
          />
        ))}
      </div>
    </section>
  );
}
