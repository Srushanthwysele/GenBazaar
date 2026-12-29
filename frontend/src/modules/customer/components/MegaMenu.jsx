import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./MegaMenu.css";
import {
  buildCategoryBrowseUrl,
  getProductTypesForSubcategory,
} from "../categoryNavigation";

function renderWomensMenuItem(categoryGroup, parentSubcategory, item, key, onClose, parentSubcategoryId = parentSubcategory.id) {
  const subcategoryId = item.subcategoryId || parentSubcategoryId;
  const href = buildCategoryBrowseUrl(
    categoryGroup.id,
    subcategoryId,
    item.productType || undefined
  );
  const hasChildren = item.children?.length > 0;

  return (
    <li className={hasChildren ? "has-children" : ""} key={key}>
      <Link
        className={`mega-menu-menu-link${hasChildren ? " is-parent" : ""}`}
        to={href}
        onClick={onClose}
      >
        {item.name}
      </Link>
      {hasChildren && (
        <ul>
          {item.children.map((child, index) => renderWomensMenuItem(
            categoryGroup,
            parentSubcategory,
            child,
            `${key}-${index}`,
            onClose,
            subcategoryId
          ))}
        </ul>
      )}
    </li>
  );
}

function Subcategories({ categoryGroup, products, onClose }) {
  return (
    <div className="mega-menu-subcategories">
      {categoryGroup.subcategories.filter((subcategoryItem) => !subcategoryItem.menuHidden).map((subcategoryItem) => {
        const productTypes = subcategoryItem.href ? [] : getProductTypesForSubcategory(subcategoryItem, products, 6);
        return (
          <section className="mega-menu-subcategory" key={`${categoryGroup.id}-${subcategoryItem.id}`}>
            <Link
              className="mega-menu-subcategory-heading"
              to={subcategoryItem.href || buildCategoryBrowseUrl(categoryGroup.id, subcategoryItem.id)}
              onClick={onClose}
            >
              {subcategoryItem.name}
            </Link>
            {subcategoryItem.menuItems ? (
              <ul className="mega-menu-menu-items">
                {subcategoryItem.menuItems.map((item, index) => renderWomensMenuItem(
                  categoryGroup,
                  subcategoryItem,
                  item,
                  `${subcategoryItem.id}-${index}`,
                  onClose
                ))}
              </ul>
            ) : productTypes.length > 0 ? (
              <ul>
                {productTypes.map((productType) => (
                  <li key={productType}>
                    <Link
                      to={buildCategoryBrowseUrl(categoryGroup.id, subcategoryItem.id, productType)}
                      onClick={onClose}
                    >
                      {productType}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

export default function MegaMenu({ groups, products, heading, departmentHeading, shortcutLinks = [], variant = "navigation", onClose, onPointerEnter, onPointerLeave, panelId, landingRoute, viewAllHref, viewAllLabel = "View All Products" }) {
  const panelRef = useRef(null);
  const isDialog = variant === "category";
  const isMoreMenu = variant === "more";
  const [activeMoreCategory, setActiveMoreCategory] = useState("");
  const moreHoverTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(moreHoverTimer.current), []);

  useEffect(() => {
    if (!isDialog) return undefined;
    const panel = panelRef.current;
    const previousFocus = document.activeElement;
    const focusableElements = () => [...panel.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )];

    focusableElements()[0]?.focus();

    function trapFocus(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableElements();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [isDialog]);

  if (isMoreMenu) {
    const activeCategory = groups.find((group) => group.name === activeMoreCategory) || groups[0];
    const viewAll = activeCategory.viewAllHref || buildCategoryBrowseUrl(
      activeCategory.id,
      activeCategory.subcategories.length === 1 ? activeCategory.subcategories[0].id : undefined
    );

    function handleMoreCategoryKeyDown(event, index) {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (index + direction + groups.length) % groups.length;
      const nextCategory = groups[nextIndex];
      setActiveMoreCategory(nextCategory.name);
      panelRef.current?.querySelector(`[data-more-category="${nextCategory.name}"]`)?.focus();
    }

    return (
      <div
        className="mega-menu-overlay mega-menu-overlay--more"
        onClick={onClose}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        role="presentation"
      >
        <section
          ref={panelRef}
          className="mega-menu-panel mega-menu-panel--more"
          id={panelId}
          aria-label="More categories"
          role="region"
          onClick={(event) => event.stopPropagation()}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
        >
          <div className="more-menu-shortcuts">
            {shortcutLinks.map((shortcut) => (
              <Link key={shortcut.href} className="more-menu-shortcut" to={shortcut.href}>
                <span className="more-menu-shortcut-icon" aria-hidden="true">{shortcut.label === "Rewards Hub" ? "◆" : "✦"}</span>
                <span><strong>{shortcut.label}</strong><small>{shortcut.description}</small></span>
              </Link>
            ))}
            <button type="button" className="more-menu-close" aria-label="Close more menu" onClick={onClose}>×</button>
          </div>

          <div className="more-menu-layout">
            <nav className="more-menu-categories" aria-label="Additional categories">
              {groups.map((category, index) => (
                <button
                  type="button"
                  key={category.name}
                  data-more-category={category.name}
                  className={activeCategory === category ? "is-active" : ""}
                  aria-current={activeCategory === category ? "true" : undefined}
                  onPointerEnter={() => {
                    // Crossing adjacent rows on the way to a product should keep its link in place.
                    window.clearTimeout(moreHoverTimer.current);
                    moreHoverTimer.current = window.setTimeout(() => setActiveMoreCategory(category.name), 140);
                  }}
                  onPointerLeave={() => window.clearTimeout(moreHoverTimer.current)}
                  onClick={() => setActiveMoreCategory(category.name)}
                  onKeyDown={(event) => handleMoreCategoryKeyDown(event, index)}
                >
                  <span>{category.name}</span><span aria-hidden="true">›</span>
                </button>
              ))}
            </nav>

            <div key={activeCategory.name} className="more-menu-content" aria-live="polite">
              <div className="more-menu-content-heading">
                <div><span>Browse</span><h2>{activeCategory.name}</h2></div>
                <Link to={viewAll} onClick={onClose}>View All Products</Link>
              </div>
              <Subcategories categoryGroup={activeCategory} products={products} onClose={onClose} />
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div
      className={`mega-menu-overlay mega-menu-overlay--${variant}`}
      onClick={onClose}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      role={isDialog ? undefined : "presentation"}
    >
      <section
        ref={panelRef}
        className="mega-menu-panel"
        id={panelId}
        aria-labelledby="mega-menu-heading"
        aria-modal={isDialog ? "true" : undefined}
        role={isDialog ? "dialog" : "region"}
        onClick={(event) => event.stopPropagation()}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
      >
        <header className="mega-menu-header">
          <div className="mega-menu-header-copy">
            <span className="eyebrow">{departmentHeading || (isDialog ? "Explore by category" : "Shop by category")}</span>
            <h2 id="mega-menu-heading">{heading}</h2>
          </div>
          {landingRoute && <Link className="mega-menu-landing-link" to={landingRoute} onClick={onClose}>Women's Collection</Link>}
          <button type="button" className="mega-menu-back" onClick={onClose}>
            <span aria-hidden="true">←</span> Categories
          </button>
          <button type="button" className="mega-menu-close" aria-label="Close category menu" onClick={onClose}>×</button>
        </header>

        {shortcutLinks.length > 0 && (
          <nav className="mega-menu-shortcuts" aria-label={`${heading} shortcuts`}>
            {shortcutLinks.map((shortcut) => (
              <Link key={shortcut.href} to={shortcut.href} onClick={onClose}>
                <strong>{shortcut.label}</strong><span>{shortcut.description}</span>
              </Link>
            ))}
          </nav>
        )}

        <div className={`mega-menu-groups${groups.every((group) => group.subcategories.every((item) => item.href)) ? " is-link-only" : ""}`}>
          {groups.map((categoryGroup, groupIndex) => (
            <section
              className={`mega-menu-group${groups.length === 1 ? " is-wide" : groups.length <= 3 ? " is-double" : ""}${categoryGroup.id === "womens-fashion" ? " mega-menu-group--women" : ""}`}
              key={`${categoryGroup.id}-${categoryGroup.name}`}
              aria-labelledby={`mega-group-${categoryGroup.id}-${categoryGroup.subcategories[0]?.id}`}
            >
              <div className="mega-menu-group-heading">
                <h3 id={`mega-group-${categoryGroup.id}-${categoryGroup.subcategories[0]?.id}`}>{categoryGroup.name}</h3>
                {viewAllHref && groupIndex === 0 ? (
                  <Link to={viewAllHref} onClick={onClose}>{viewAllLabel}</Link>
                ) : !viewAllHref && categoryGroup.viewAllHref ? (
                  <Link to={categoryGroup.viewAllHref} onClick={onClose}>{categoryGroup.viewAllLabel || "View All Products"}</Link>
                ) : !viewAllHref && categoryGroup.listingsEnabled && categoryGroup.categoryIds.length > 0 && !categoryGroup.hideViewAll ? (
                  <Link to={buildCategoryBrowseUrl(categoryGroup.id)} onClick={onClose}>View All Products</Link>
                ) : !viewAllHref && !categoryGroup.hideViewAll ? (
                  <span className="mega-menu-disabled-label">Unavailable</span>
                ) : null}
              </div>
              {!categoryGroup.listingsEnabled ? (
                <p className="mega-menu-disabled-note">{categoryGroup.disabledReason}</p>
              ) : (
                <Subcategories categoryGroup={categoryGroup} products={products} onClose={onClose} />
              )}
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
