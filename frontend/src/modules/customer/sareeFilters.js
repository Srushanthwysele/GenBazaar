import {
  getAvailableFormalShirtPrices,
  getFormalShirtFilterValues,
  getFormalShirtProducts,
} from "./formalShirtFilters.js";

const checkboxSection = (key, label, values, options = {}) => ({
  key,
  label,
  options: values.map(([value, optionLabel]) => ({ value, label: optionLabel || value })),
  ...options,
});

const optionValues = (values) => values.map((value) => [value]);

export const SAREE_FILTER_SECTIONS = [
  checkboxSection("sareeType", "SAREE TYPE", optionValues([
    "Jamdani", "Banarasi", "Bollywood", "Kanjivaram", "Sambalpuri", "Daily Wear", "Bandhani",
    "Mekhela Chador", "Paithani", "Kalamkari", "Mysore", "Patola", "Maheshwari", "Handloom",
    "Chanderi", "Assam Silk", "Ikkat", "Kota Doria", "Hand Batik", "Chettinadu", "Pochampally",
    "Tant", "Arani Pattu", "Pre Draped Saree", "Lucknow Chikankari", "Leheria", "Mangalagiri",
    "Baluchari", "Gadwal", "Bhagalpuri", "Narayanpet", "Kantha", "Kasavu", "Dharmavaram",
    "Madhubani", "Ilkal", "Madurai", "Dokhona", "Manipuri", "Venkatagiri",
    "Mundum Neriyathum", "Garad", "Saree with Attached Blouse", "Berhampuri", "Kovai",
    "Chinnalapattu", "Murshidabad", "Garara Saree", "Sharara Saree", "Pant Saree",
    "Palazzo Saree", "Regular Sari", "Konrad", "Taant", "Jainsem Khasi Dhara",
    "Khasi Dhara Mukhli", "Jaintia Dhara Toh Hyndai", "Solid/Plain", "Blouse Material",
  ]), { expandable: true }),
  checkboxSection("fabric", "FABRIC", optionValues([
    "Georgette", "Pure Cotton", "Silk Blend", "Art Silk", "Cotton Silk", "Satin", "Pure Silk",
    "Chiffon", "Cotton Blend", "Cotton Linen", "Jacquard", "Organza", "Linen", "Net", "Tissue",
    "Jimmy Jimmy", "Crepe", "Khadi", "Lycra Blend", "Tussar Silk", "Mulmul", "Polyester",
    "Chanderi", "Brasso", "Viscose Rayon", "Dupion Silk", "Muslin", "Lace", "Supernet",
    "Velvet", "Lycra", "Nylon", "Jute Silk", "Raw Silk", "Semi-Pashmina", "Cotton Jute",
    "Brocade", "Kerala Cotton", "Kanchi Cotton", "Kalyani Cotton", "Jimm",
  ]), { expandable: true }),
  checkboxSection("pattern", "PATTERN", optionValues([
    "Woven", "Printed", "Embroidered", "Floral Print", "Embellished", "Self Design",
    "Solid/Plain", "Striped", "Geometric Print", "Digital Print", "Temple Border", "Paisley",
    "Checkered", "Tie-Dye", "Blocked Printed", "Color Block", "Dyed", "Polka Print",
    "Animal Print", "Ombre", "Graphic Print", "Applique", "Hand Painted",
  ]), { expandable: true }),
  checkboxSection("sareeStyle", "SAREE STYLE", optionValues([
    "Regular Sari", "Half & Half Sari", "Ready to Wear", "Lehenga Sari", "9 Yards Sari",
    "Stitched Sari",
  ])),
  checkboxSection("pack", "PACK OF", [
    ["1", "Pack of 1"], ["2", "Pack of 2"], ["3-6", "3–6"], ["7-10", "7–10"],
  ]),
  { key: "price", label: "PRICE", options: [] },
  {
    key: "rating",
    label: "CUSTOMER RATINGS",
    options: [
      { value: "4", label: "4★ & above" },
      { value: "3", label: "3★ & above" },
    ],
  },
  {
    key: "delivery",
    label: "DELIVERY",
    options: [{ value: "one-day", label: "Delivery in 1 day" }],
  },
  {
    key: "discount",
    label: "DISCOUNT",
    options: ["30", "40", "50", "60", "70"].map((value) => ({
      value,
      label: `${value}% or more`,
    })),
  },
  checkboxSection("newArrival", "NEW ARRIVALS", [["new-arrivals", "New Arrivals"]]),
  checkboxSection("blouseIncluded", "BLOUSE INCLUDED", [
    ["without-blouse-piece", "Without Blouse Piece"],
  ]),
  checkboxSection("offer", "OFFERS", [["special-price", "Special Price"]]),
  checkboxSection("availability", "AVAILABILITY", [
    ["include-out-of-stock", "Include Out of Stock"],
  ]),
];

const SAREE_PRICE_RANGES = [
  { value: "under-300", label: "Under ₹300", min: "", max: 299 },
  { value: "300-499", label: "₹300–₹499", min: 300, max: 499 },
  { value: "500-699", label: "₹500–₹699", min: 500, max: 699 },
  { value: "700-999", label: "₹700–₹999", min: 700, max: 999 },
  { value: "1000-1499", label: "₹1,000–₹1,499", min: 1000, max: 1499 },
  { value: "1500-plus", label: "₹1,500+", min: 1500, max: "" },
];

export function getSareeFilterSections(products) {
  const deliveryOptions = [{ value: "one-day", label: "Delivery in 1 day" }];
  const hasOneDayDelivery = getFormalShirtFilterValues(products, "delivery", deliveryOptions).length > 0;
  const sections = SAREE_FILTER_SECTIONS.filter((section) => section.key !== "delivery");
  return hasOneDayDelivery
    ? [...sections.slice(0, 7), { key: "delivery", label: "DELIVERY", options: deliveryOptions }, ...sections.slice(7)]
    : sections;
}

export function getSareePricePresets(products, filters = {}) {
  const prices = getAvailableFormalShirtPrices(products);
  return SAREE_PRICE_RANGES.map((preset) => ({
    value: preset.value,
    label: preset.label,
    min: preset.min,
    max: preset.max,
    available: prices.some((price) =>
      (preset.min === "" || price >= preset.min)
      && (preset.max === "" || price <= preset.max)
    ),
    selected: String(filters.minPrice || "") === String(preset.min)
      && String(filters.maxPrice || "") === String(preset.max),
  }));
}

export function getSareeProducts(products, filters = {}, sections = SAREE_FILTER_SECTIONS) {
  return getFormalShirtProducts(products, filters, sections);
}
