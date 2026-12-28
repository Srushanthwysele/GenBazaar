import { useState } from "react";
import { Modal } from "../../../components/Ui";
import { productColors, productSizes, validColor, validSize } from "../productSizes";
import { initialProductColor } from "../productVariants.js";
import "./ProductSizes.css";

export const sizeMessage = "Please select a size before continuing.";
export const colorMessage = "Please select a colour before continuing.";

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

export function ColorButtons({ colors, selected, choose, invalid }) {
  if (!colors.length) return null;
  const selectedColor = colors.find((color) => color.value === selected);
  const swatchColors = {
    charcoal: "#36454f", navy: "#1f3a5f", olive: "#6b7337", rust: "#a44a2f",
    ivory: "#f6f0dc", wine: "#722f37", teal: "#008080", black: "#111111",
    white: "#ffffff", blue: "#2563eb", red: "#dc2626", green: "#15803d",
    pink: "#ec4899", brown: "#795548", beige: "#d8c3a5",
  };
  const swatchFor = (color) => color.swatch
    || Object.entries(swatchColors).find(([name]) => new RegExp(`\\b${name}\\b`, "i").test(color.value))?.[1]
    || "#e5e7eb";
  return <section className="size-picker color-picker" aria-label="Colour" aria-invalid={invalid}>
    <div className="size-heading"><strong>Colour{selectedColor ? `: ${selectedColor.label}` : ""}</strong></div>
    <div className="size-choices">
      {colors.map((color) => <button key={color.id} type="button"
        className="color-choice" aria-label={color.label} aria-pressed={selected === color.value}
        disabled={color.unavailable} title={color.unavailable ? "Out of stock" : color.label}
        onClick={() => choose(color.value)}>
        <span className="color-swatch" aria-hidden="true" style={{ backgroundColor: swatchFor(color) }} />
        {color.label}
      </button>)}
    </div>
    {invalid && <p role="alert">{colorMessage}</p>}
  </section>;
}

export function SizeDialog({ product, onConfirm, onClose }) {
  const colors = productColors(product);
  const [selected, choose] = useState("");
  const [selectedColor, chooseColor] = useState(() => product.selectedColor || initialProductColor(product));
  const sizes = productSizes({ ...product, selectedColor });
  return <Modal open onClose={onClose} title="Select product options">
    <div className="size-dialog">
      <strong>{product.name}</strong>
      {sizes && <SizeButtons sizes={sizes} selected={selected} choose={choose} />}
      <ColorButtons colors={colors} selected={selectedColor} choose={chooseColor} />
      <button type="button" className="button primary wide"
        disabled={!validSize(sizes, selected) || !validColor(colors, selectedColor)}
        onClick={() => onConfirm({ selectedOption: selected, selectedColor })}>Add to cart</button>
    </div>
  </Modal>;
}
