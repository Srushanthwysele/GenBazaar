import { getCategoryGroup, matchesCategoryGroupProduct } from "../categoryNavigation";
import CategoryHeroBanner from "./CategoryHeroBanner";
import CategoryBreadcrumb from "./CategoryBreadcrumb";
import ProductCollection from "./ProductCollection";
import ShopByCategoryGrid from "./ShopByCategoryGrid";
import ViewAllProductsButton from "./ViewAllProductsButton";
import "./CategoryLandingPage.css";

export default function CategoryLandingPage({ config, products = [], catalogueStatus = "success", catalogueDemoFallback = false, onAdd, wishlist = [], onToggleWishlist }) {
  const availableProducts = Array.isArray(products) ? products : [];
  const categoryGroups = config.productGroupIds.map(getCategoryGroup).filter(Boolean);
  const categoryProducts = availableProducts.filter((product) =>
    categoryGroups.some((group) => matchesCategoryGroupProduct(group, product))
  );

  return (
    <main className="category-landing-page">
      <CategoryBreadcrumb title={config.title} />
      <div className="category-landing-content">
        <CategoryHeroBanner hero={config.hero} />
        {catalogueDemoFallback && <p className="auth-feedback" role="status">Showing local demo products because no live product listings are available.</p>}
        {catalogueStatus === "loading" ? (
          <div className="empty-state compact" role="status"><p>Loading category products…</p></div>
        ) : (
          <>
            {config.sections.map((section) => (
              <ShopByCategoryGrid key={section.id} section={section} groupId={config.groupId} products={availableProducts} />
            ))}
            <ProductCollection
              title={config.collectionHeading || "Popular Products"}
              groupIds={config.productGroupIds}
              products={categoryProducts}
              onAdd={onAdd}
              wishlist={wishlist}
              onToggleWishlist={onToggleWishlist}
            />
            <ViewAllProductsButton href={config.viewAllHref} label={config.viewAllLabel} />
          </>
        )}
      </div>
    </main>
  );
}
