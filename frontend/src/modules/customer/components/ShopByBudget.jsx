import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../../services/cartPricing";
import { getShopByBudgetUrl, SHOP_BY_BUDGET_LIMITS } from "../shopByBudget";

export default function ShopByBudget() {
  return (
    <section className="section shop-budget-section" aria-labelledby="shop-budget-heading">
      <h2 id="shop-budget-heading">Shop by Budget</h2>
      <div className="shop-budget-row">
        {SHOP_BY_BUDGET_LIMITS.map((limit, index) => (
          <Link
            className={`shop-budget-card shop-budget-card--${index + 1}`}
            key={limit}
            to={getShopByBudgetUrl(limit)}
            aria-label={`Shop products priced at ${formatCurrency(limit)} or less`}
          >
            <span className="shop-budget-card-label">UNDER</span>
            <strong>{formatCurrency(limit)}</strong>
            <ArrowRight className="shop-budget-card-arrow" size={18} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
