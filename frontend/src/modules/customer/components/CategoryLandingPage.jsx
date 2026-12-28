import { getCategoryGroup, matchesCategoryGroupProduct } from "../categoryNavigation";
import CategoryHeroBanner from "./CategoryHeroBanner";
import CategoryBreadcrumb from "./CategoryBreadcrumb";
import ProductCollection from "./ProductCollection";
import ShopByCategoryGrid from "./ShopByCategoryGrid";
import ViewAllProductsButton from "./ViewAllProductsButton";
import HandmadeProductsLandingPage from "./HandmadeProductsLandingPage";
import "./CategoryLandingPage.css";

export default function CategoryLandingPage({ config, businesses, products = [], catalogueStatus = "success", catalogueDemoFallback = false, onAdd, wishlist = [], onToggleWishlist }) {
  if (config.kind === "handmade") {
    return <HandmadeProductsLandingPage config={config} businesses={businesses} onAdd={onAdd} wishlist={wishlist} onToggleWishlist={onToggleWishlist} />;
  }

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
        {catalogueStatus === "loading" ? (
          <div className="empty-state compact" role="status"><p>Loading category products…</p></div>
        ) : (
          <>
            {config.sections.map((section) => (
              <ShopByCategoryGrid key={section.id} section={section} groupId={config.groupId} products={availableProducts} />
            ))}
            {catalogueStatus === "error" ? <p className="auth-feedback" role="alert">Products are temporarily unavailable. Please try again later.</p>
              : catalogueStatus === "success" && !categoryProducts.length && <div className="empty-state compact" role="status"><h2>No products available</h2><p>Explore other categories or check back later.</p></div>}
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
