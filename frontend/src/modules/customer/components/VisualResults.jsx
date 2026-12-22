import { Link, useLocation } from "react-router-dom";
import { FeaturedProductCard } from "./FeaturedProducts";
import { searchable } from "../visualSearch/search";

export default function VisualResults({ products, businesses, loading, ...actions }) {
  const {state} = useLocation();
  // History holds only product identifiers. Always resolve prices, availability
  // and seller details from the current catalogue.
  const byId = new Map(products.filter(searchable).map(product => [product.id, product]));
  const matches = (state?.visualIds || []).map(id => byId.get(id)).filter(Boolean);
  return <main className="inner-page visual-results">
    {loading ? <p role="status">Loading products...</p> : matches.length ? <>
      <h1>Similar products</h1>
      <div className="shop-product-grid">
        {matches.map(product => <FeaturedProductCard key={product.id} product={product}
          businesses={businesses} isWishlisted={actions.wishlist.includes(product.id)}
          onAdd={actions.onAdd} onToggleWishlist={actions.onToggleWishlist} />)}
      </div>
    </> : <div className="empty-state compact">
      <h1>No similar products found</h1>
      <p>Try a clear photo with the product centred, or crop out the background.</p>
      <Link className="button secondary" to="/shop">Browse products</Link>
    </div>}
  </main>;
}
