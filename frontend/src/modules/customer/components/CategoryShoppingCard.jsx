import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { buildCategoryBrowseUrl, getCategorySubcategory, matchesCategorySubcategoryProduct } from "../categoryNavigation";

export default function CategoryShoppingCard({ item, groupId, defaultSubcategoryId, products = [] }) {
  const group = item.groupId || groupId;
  const id = item.subcategoryId || defaultSubcategoryId;
  const filters = [item.filter].flat().filter(Boolean);
  const subcategory = getCategorySubcategory(group, id);
  const image = item.image || products.find((product) =>
    product.image && matchesCategorySubcategoryProduct(subcategory, product, filters)
  )?.image;

  return (
    <Link className="category-shopping-card" to={buildCategoryBrowseUrl(group, id, filters)}>
      <span className="category-shopping-image">
        {image ? <img src={image} alt={item.alt || ""} loading="lazy" /> : <ShoppingBag aria-hidden="true" />}
      </span>
      <span className="category-shopping-copy">
        <strong>{item.name}</strong>
        <span>Shop Now <span aria-hidden="true">&rarr;</span></span>
      </span>
    </Link>
  );
}
