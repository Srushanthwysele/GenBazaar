import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { buildCategoryBrowseUrl, getCategorySubcategory, matchesCategorySubcategoryProduct } from "../categoryNavigation";

export default function CategoryShoppingCard({ item, groupId, defaultSubcategoryId, products = [], href, forceLink = false }) {
  const resolvedGroupId = item.groupId || groupId;
  const subcategoryId = item.subcategoryId || defaultSubcategoryId;
  const subcategory = getCategorySubcategory(resolvedGroupId, subcategoryId);
  const productTypes = [item.filter].flat().filter(Boolean);
  const matchingProduct = products.find((product) =>
    product.image && subcategory && matchesCategorySubcategoryProduct(subcategory, product, productTypes)
  );
  const image = item.preferMatchingImage
    ? matchingProduct?.image || item.image || item.fallbackImage
    : item.image || matchingProduct?.image || item.fallbackImage;
  const available = Boolean(subcategory)
    && products.some((product) => matchesCategorySubcategoryProduct(subcategory, product, productTypes));

  return (
    forceLink || available
      ? (
        <Link className="category-shopping-card" to={href || buildCategoryBrowseUrl(resolvedGroupId, subcategoryId, productTypes)}>
          <span className="category-shopping-image">
            {image ? <img src={image} alt={item.alt || ""} loading="lazy" /> : <ShoppingBag aria-hidden="true" />}
          </span>
          <span className="category-shopping-copy">
            <strong>{item.name}</strong>
            <span>Shop Now <span aria-hidden="true">→</span></span>
          </span>
        </Link>
      )
      : (
        <article className="category-shopping-card is-unavailable" aria-label={`${item.name}: no products available`}>
          <span className="category-shopping-image">
            {image && <img src={image} alt="" loading="lazy" />}
          </span>
          <span className="category-shopping-copy">
            <strong>{item.name}</strong>
            <span>No products available</span>
          </span>
        </article>
      )
  );
}
