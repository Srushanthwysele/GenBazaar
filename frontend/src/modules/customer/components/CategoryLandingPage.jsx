import { Link, useParams } from "react-router-dom";
import {
  buildCategoryBrowseUrl,
  getCategoryGroup,
  getCategorySubcategory,
  matchesCategoryGroupProduct,
  matchesCategorySubcategoryProduct,
} from "../categoryNavigation";
import CategoryHeroBanner from "./CategoryHeroBanner";
import CategoryBreadcrumb from "./CategoryBreadcrumb";
import ProductCollection from "./ProductCollection";
import ShopByCategoryGrid from "./ShopByCategoryGrid";
import ViewAllProductsButton from "./ViewAllProductsButton";
import { FeaturedProductCard } from "./FeaturedProducts";
import SubcategoryProductGrid from "./SubcategoryProductGrid";
import HandmadeProductsLandingPage from "./HandmadeProductsLandingPage";
import "./CategoryLandingPage.css";

function SubcategoryProductsPage({ config, businesses, products, catalogueStatus, onAdd, wishlist, onToggleWishlist }) {
  const { subcategory: routeSubcategory } = useParams();
  const itemEntry = config.sections
    .flatMap((section) => section.items.map((item) => ({ section, item })))
    .find(({ item }) => item.routeKey === routeSubcategory || item.subcategoryId === routeSubcategory);
  const selectedItem = itemEntry?.item;
  const selectedSection = itemEntry?.section;
  const groupId = selectedItem?.groupId || selectedSection?.groupId || config.groupId;
  const subcategoryId = selectedItem?.subcategoryId || selectedSection?.subcategoryId || selectedSection?.id;
  const subcategory = getCategorySubcategory(groupId, subcategoryId);
  const productTypes = [selectedItem?.filter].flat().filter(Boolean);
  const matchingProducts = selectedItem && subcategory
    ? products.filter((product) =>
      matchesCategorySubcategoryProduct(subcategory, product, productTypes)
    )
    : [];

  return (
    <main className="category-landing-page">
      <CategoryBreadcrumb title={selectedItem?.name || config.title} />
      <div className="category-landing-content">
        <Link className="button secondary" to={config.route}>← Back to {config.title}</Link>
        {catalogueStatus === "loading" ? (
          <div className="empty-state compact" role="status"><p>Loading subcategory products…</p></div>
        ) : selectedItem && subcategory ? (
          <>
            <section className="category-product-collection" aria-labelledby="subcategory-products-heading">
              <div className="category-landing-section-heading">
                <div>
                  <span className="eyebrow">Browse subcategory</span>
                  <h2 id="subcategory-products-heading">{selectedItem.name}</h2>
                </div>
              </div>
              {catalogueStatus === "error" ? (
                <p className="auth-feedback" role="alert">Products are temporarily unavailable. Please try again later.</p>
              ) : matchingProducts.length ? (
                <SubcategoryProductGrid products={matchingProducts} />
              ) : (
                <div className="empty-state compact" role="status">
                  <h2>No products available</h2>
                  <p>No products are available in this subcategory yet.</p>
                </div>
              )}
            </section>
            <ViewAllProductsButton
              href={buildCategoryBrowseUrl(groupId, subcategoryId, productTypes)}
              label="View All Products"
            />
          </>
        ) : (
          <div className="empty-state compact" role="status">
            <h2>Subcategory unavailable</h2>
            <p>Choose a subcategory from the category listing.</p>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CategoryLandingPage({ config, businesses, products = [], catalogueStatus = "success", catalogueDemoFallback = false, onAdd, wishlist = [], onToggleWishlist }) {
  const { subcategory } = useParams();

  if (config.kind === "handmade") {
    return <HandmadeProductsLandingPage config={config} businesses={businesses} onAdd={onAdd} wishlist={wishlist} onToggleWishlist={onToggleWishlist} />;
  }
  if (config.kind === "subcategory" && subcategory) {
    return (
      <SubcategoryProductsPage
        config={config}
        businesses={businesses}
        products={Array.isArray(products) ? products : []}
        catalogueStatus={catalogueStatus}
        onAdd={onAdd}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
      />
    );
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
              <ShopByCategoryGrid
                key={section.id}
                section={section}
                groupId={config.groupId}
                products={availableProducts}
                landingRoute={config.route}
                forceLink={config.kind === "subcategory"}
              />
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
