import { useNavigate } from "react-router-dom";
import { isVirtualTryOnEligible } from "./virtualTryOnEligibility.js";
import "../../../styles/VirtualTryOn.css";

export function supportsVirtualTryOn(product) {
  return isVirtualTryOnEligible(product);
}

export default function VirtualTryOn({ product }) {
  const navigate = useNavigate();

  if (!supportsVirtualTryOn(product)) return null;

  return (
    <button
      type="button"
      className="virtual-try-on-trigger"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        navigate(`/virtual-try-on/${product.id}`, { state: { product } });
      }}
      aria-label={`See ${product.name} on you`}
    >
      <span aria-hidden="true">✦</span>See it on you
    </button>
  );
}
