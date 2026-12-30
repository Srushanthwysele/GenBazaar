import CategoryShoppingCard from "./CategoryShoppingCard";
import { buildCategorySubcategoryUrl } from "../categoryLandingPages";

export default function ShopByCategoryGrid({ section, groupId, products, landingRoute, forceLink = false }) {
  return (
    <section className="category-landing-section" aria-labelledby={`category-section-${section.id}`}>
      <div className="category-landing-section-heading">
        <div>
          <span className="eyebrow">{section.eyebrow}</span>
          <h2 id={`category-section-${section.id}`}>{section.title}</h2>
        </div>
      </div>
      <div className="category-shopping-grid">
        {section.items.map((item) => (
          <CategoryShoppingCard
            key={item.name}
            item={item}
            groupId={item.groupId || section.groupId || groupId}
            defaultSubcategoryId={item.subcategoryId || section.subcategoryId || section.id}
            products={products}
            href={landingRoute ? buildCategorySubcategoryUrl(landingRoute, item) : undefined}
            forceLink={forceLink}
          />
        ))}
      </div>
    </section>
  );
}
