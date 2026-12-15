import { createContext, useContext } from "react";
import "./CartQuantityControl.css";

export const CartQuantityContext = createContext(null);
export function useCartQuantity() { return useContext(CartQuantityContext); }
export default function CartQuantityControl({ product, quantity, onAdd, className = "", sourceElement, maxQuantity }) {
  if (!quantity) return <button type="button" className={`cart-quantity-add ${className}`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onAdd(product, 1, sourceElement); }}>Add to cart</button>;
  return <div className={`cart-quantity-control ${className}`} aria-label={`${product.name} quantity`} onClick={(event) => event.stopPropagation()}>
    <button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => onAdd(product, -1)}>{"−"}</button><span aria-live="polite">{quantity}</span><button type="button" aria-label={`Increase ${product.name} quantity`} disabled={Number.isFinite(maxQuantity) && quantity >= maxQuantity} onClick={() => onAdd(product, 1)}>{"+"}</button>
  </div>;
}
