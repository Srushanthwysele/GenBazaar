import { Link } from "react-router-dom";
import {
  buildCategoryBrowseUrl,
  getCategorySubcategory,
  matchesCategorySubcategoryProduct,
} from "../categoryNavigation";

export default function CategoryShoppingCard({ item, groupId, defaultSubcategoryId, products }) {
  const resolvedGroupId = item.groupId || groupId;
  const subcategoryId = item.subcategoryId || defaultSubcategoryId;
  const subcategory = getCategorySubcategory(resolvedGroupId, subcategoryId);
  const productTypes = Array.isArray(item.filter) ? item.filter : item.filter ? [item.filter] : [];
  const available = !item.comingSoon && Boolean(subcategory)
    && products.some((product) => matchesCategorySubcategoryProduct(subcategory, product, productTypes));

  return (
    available
      ? (
        <Link className="category-shopping-card" to={buildCategoryBrowseUrl(resolvedGroupId, subcategoryId, productTypes)}>
          <span className="category-shopping-image">
            <img src={item.image} alt={item.alt} loading="lazy" />
          </span>
          <span className="category-shopping-copy">
            <strong>{item.name}</strong>
            <span>Shop Now <span aria-hidden="true">→</span></span>
          </span>
        </Link>
      )
      : (
        <article className="category-shopping-card is-coming-soon" aria-label={`${item.name}: coming soon`}>
          <span className="category-coming-soon-image" aria-hidden="true">
            {item.image && <img src={item.image} alt="" loading="lazy" />}
            <span>Coming Soon</span>
          </span>
          <span className="category-shopping-copy">
            <strong>{item.name}</strong>
            <span>Coming Soon</span>
          </span>
        </article>
      )
  );
}
