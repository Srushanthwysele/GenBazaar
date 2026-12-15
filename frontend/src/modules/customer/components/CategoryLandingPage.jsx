import { getCategoryGroup, matchesCategoryGroupProduct } from "../categoryNavigation";
import CategoryHeroBanner from "./CategoryHeroBanner";
import CategoryBreadcrumb from "./CategoryBreadcrumb";
import ProductCollection from "./ProductCollection";
import ShopByCategoryGrid from "./ShopByCategoryGrid";
import ViewAllProductsButton from "./ViewAllProductsButton";
import "./CategoryLandingPage.css";

export default function CategoryLandingPage({ config, businesses, products }) {
  const categoryGroups = config.productGroupIds.map(getCategoryGroup).filter(Boolean);
  const categoryProducts = products.filter((product) =>
    categoryGroups.some((group) => matchesCategoryGroupProduct(group, product))
  );

  return (
    <main className="category-landing-page">
      <CategoryBreadcrumb title={config.title} />
      <div className="category-landing-content">
        <CategoryHeroBanner hero={config.hero} />
        {config.sections.map((section) => (
          <ShopByCategoryGrid key={section.id} section={section} groupId={config.groupId} products={products} />
        ))}
        <ProductCollection
          title={config.collectionHeading || "Popular Products"}
          groupIds={config.productGroupIds}
          products={categoryProducts}
          businesses={businesses}
        />
        <ViewAllProductsButton href={config.viewAllHref} label={config.viewAllLabel} />
      </div>
    </main>
  );
}
