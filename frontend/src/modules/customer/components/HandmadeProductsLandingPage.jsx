import { Link, useParams, useSearchParams } from "react-router-dom";
import { buildHandmadeSubcategoryUrl } from "../categoryLandingPages";
import CategoryBreadcrumb from "./CategoryBreadcrumb";
import CategoryHeroBanner from "./CategoryHeroBanner";
import { FeaturedProductCard } from "./FeaturedProducts";

export default function HandmadeProductsLandingPage({ config, businesses, onAdd, wishlist, onToggleWishlist }) {
  const { subcategory: routeSubcategoryId } = useParams();
  const [searchParams] = useSearchParams();
  const selectedSubcategoryId = routeSubcategoryId || searchParams.get("subcategory");
  const items = config.sections.flatMap((section) => section.items);
  const selectedItem = items.find((item) => item.subcategoryId === selectedSubcategoryId);
  const hero = {
    ...config.hero,
    actionHref: buildHandmadeSubcategoryUrl("handmade-paintings-artwork"),
  };

  if (selectedSubcategoryId) {
    return (
      <main className="category-landing-page">
        <CategoryBreadcrumb title={selectedItem?.name || config.title} />
        <div className="category-landing-content">
          <Link className="button secondary" to="/handmade-products">← Back to Handmade Products</Link>
          {selectedItem ? (
            <section className="category-product-collection" aria-labelledby="handmade-products-heading">
              <div className="category-landing-section-heading">
                <div>
                  <span className="eyebrow">Handmade collection</span>
                  <h2 id="handmade-products-heading">{selectedItem.name}</h2>
                </div>
              </div>
              {selectedItem.products.length ? (
                <div className="category-product-grid">
                  {selectedItem.products.map((product) => (
                    <FeaturedProductCard
                      key={product.id}
                      product={product}
                      businesses={businesses}
                      onAdd={onAdd}
                      isWishlisted={wishlist.includes(product.id)}
                      onToggleWishlist={onToggleWishlist}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state compact" role="status">
                  <h2>No products available</h2>
                  <p>No products are available in this handmade subcategory yet.</p>
                </div>
              )}
            </section>
          ) : (
            <div className="empty-state compact" role="status">
              <h2>Handmade subcategory unavailable</h2>
              <p>Choose a subcategory from the Handmade Products listing.</p>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="category-landing-page">
      <CategoryBreadcrumb title={config.title} />
      <div className="category-landing-content">
        <CategoryHeroBanner hero={hero} />
        {config.sections.map((section) => (
          <section className="category-landing-section" key={section.id} aria-labelledby={`category-section-${section.id}`}>
            <div className="category-landing-section-heading">
              <div>
                <span className="eyebrow">{section.eyebrow}</span>
                <h2 id={`category-section-${section.id}`}>{section.title}</h2>
              </div>
            </div>
            <div className="category-shopping-grid">
              {section.items.map((item) => (
                <Link
                  className="category-shopping-card"
                  key={item.name}
                  aria-label={item.name}
                  aria-current={selectedSubcategoryId === item.subcategoryId ? "page" : undefined}
                  to={buildHandmadeSubcategoryUrl(item.subcategoryId)}
                >
                  <span className="category-shopping-image">
                    <img src={item.image} alt={item.alt} loading="lazy" />
                  </span>
                  <span className="category-shopping-copy">
                    <strong>{item.name}</strong>
                    <span>View All <span aria-hidden="true">→</span></span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
