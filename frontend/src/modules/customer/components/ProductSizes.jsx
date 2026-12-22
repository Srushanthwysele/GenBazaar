import { useState } from "react";
import { Modal } from "../../../components/Ui";
import { productSizes, validSize } from "../productSizes";
import "./ProductSizes.css";

export const sizeMessage = "Please select a size before continuing.";

export function SizeButtons({ sizes, selected, choose, invalid, chart }) {
  return <section className="size-picker" aria-label={sizes.label} aria-invalid={invalid}>
    <div className="size-heading"><strong>{sizes.label}</strong>{chart}</div>
    <div className="size-choices">
      {sizes.values.map(value => <button key={value} type="button"
        aria-pressed={selected === value} disabled={sizes.stock[value] === 0}
        title={sizes.stock[value] === 0 ? "Out of stock" : undefined}
        onClick={() => choose(value)}>{value}</button>)}
    </div>
    {sizes.values.every(value => sizes.stock[value] === 0)
      ? <p role="alert">All sizes are out of stock.</p>
      : invalid && <p role="alert">{sizeMessage}</p>}
  </section>;
}

export function SizeDialog({ product, onConfirm, onClose }) {
  const sizes = productSizes(product);
  const [selected, choose] = useState("");
  return <Modal open onClose={onClose} title="Select a size">
    <div className="size-dialog">
      <strong>{product.name}</strong>
      <SizeButtons sizes={sizes} selected={selected} choose={choose} />
      <button type="button" className="button primary wide" disabled={!validSize(sizes, selected)}
        onClick={() => onConfirm(selected)}>Add to cart</button>
    </div>
  </Modal>;
}
