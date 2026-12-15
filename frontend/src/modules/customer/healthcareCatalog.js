export const HEALTHCARE_CATEGORY_ID = "medicines-healthcare";
export const HEALTHCARE_CATEGORY_NAME = "Medicines & Healthcare";

const image = (photoId) => `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=720&q=85`;

export const HEALTHCARE_SUBCATEGORIES = [
  { name: "Medicines", menuGroup: "Medicines", menuLabel: "Non-Prescription Medicines", menuOrder: 2, image: image("photo-1584308666744-24d5c474f2ae") },
  { name: "Vitamins & Supplements", menuGroup: "Health & Wellness", menuOrder: 1, image: image("photo-1570172619644-dfd03ed5d881") },
  { name: "Ayurvedic & Herbal Care", menuGroup: "Medicines", menuOrder: 3, image: image("photo-1608571423902-eed4a5ad8108") },
  { name: "Medical Devices", menuGroup: "Medical Devices", menuOrder: 1, image: image("photo-1584982751601-97dcc096659c") },
  { name: "First Aid Supplies", menuGroup: "Healthcare Essentials", image: image("photo-1603398938378-e54eab446dde") },
  { name: "Diabetes Care", menuGroup: "Medical Devices", menuOrder: 2, image: image("photo-1576091160399-112ba8d25d1d") },
  { name: "Mother & Baby Healthcare", menuGroup: "Personal Healthcare", menuOrder: 1, image: image("photo-1516627145497-ae6968895b74") },
  { name: "Elderly Care", menuGroup: "Personal Healthcare", menuOrder: 2, image: image("photo-1576765608535-5f04d1e3f289") },
  { name: "Orthopaedic Care", menuGroup: "Personal Healthcare", menuOrder: 3, image: image("photo-1584515933487-779824d29309") },
  { name: "Oral Care", menuGroup: "Health & Wellness", menuOrder: 4, image: image("photo-1609840114035-3c981b782dfe") },
  { name: "Personal Hygiene", menuGroup: "Health & Wellness", menuOrder: 3, image: image("photo-1556228720-195a672e8a03") },
  { name: "Health & Wellness", menuGroup: "Health & Wellness", menuLabel: "Health & Wellness Products", menuOrder: 2, image: image("photo-1506126613408-eca07ce68773") },
  { name: "Masks & Sanitizers", menuGroup: "Healthcare Essentials", menuOrder: 2, image: image("photo-1584634731339-252c581abfc5") },
  { name: "Healthcare Accessories", menuGroup: "Medical Devices", menuOrder: 3, image: image("photo-1584515933487-779824d29309") },
  { name: "Prescription Medicines", menuGroup: "Medicines", menuOrder: 1, image: image("photo-1584308666744-24d5c474f2ae") },
];

export const HEALTHCARE_DEMO_PRODUCTS = [
  { name: "Demo-Rx Medicine", subcategory: "Prescription Medicines", price: 150, originalPrice: 150, image: HEALTHCARE_SUBCATEGORIES[0].image, manufacturer: "Fictional demonstration maker", stock: 2, prescriptionRequired: true, classificationSource: "Explicit fictional demonstration product", saleRestrictions: ["Fictional demonstration product", "No real dispensing", "Simulated approval only"] },
  { name: "Demo non-prescription medicine sample (fictional)", subcategory: "Medicines", price: 89, originalPrice: 109, image: HEALTHCARE_SUBCATEGORIES[0].image, manufacturer: "Fictional demonstration maker", stock: 5, prescriptionRequired: false, classificationSource: "Explicit fictional demo classification", saleRestrictions: ["Fictional demo product", "No real medicine fulfillment"] },
  { name: "Demo Vitamins & Supplements Sample Pack", subcategory: "Vitamins & Supplements", price: 399, originalPrice: 499, image: HEALTHCARE_SUBCATEGORIES[1].image },
  { name: "Demo Ayurvedic & Herbal Care Kit", subcategory: "Ayurvedic & Herbal Care", price: 449, originalPrice: 599, image: HEALTHCARE_SUBCATEGORIES[2].image },
  { name: "Demo Digital Thermometer", subcategory: "Medical Devices", price: 299, originalPrice: 399, image: HEALTHCARE_SUBCATEGORIES[3].image },
  { name: "Demo First Aid Supplies Kit", subcategory: "First Aid Supplies", price: 349, originalPrice: 449, image: HEALTHCARE_SUBCATEGORIES[4].image },
  { name: "Demo Diabetes Care Storage Kit", subcategory: "Diabetes Care", price: 299, originalPrice: 399, image: HEALTHCARE_SUBCATEGORIES[5].image },
  { name: "Demo Mother & Baby Care Set", subcategory: "Mother & Baby Healthcare", price: 549, originalPrice: 699, image: HEALTHCARE_SUBCATEGORIES[6].image },
  { name: "Demo Elderly Care Support Cane", subcategory: "Elderly Care", price: 799, originalPrice: 999, image: HEALTHCARE_SUBCATEGORIES[7].image },
  { name: "Demo Orthopaedic Wrist Support", subcategory: "Orthopaedic Care", price: 299, originalPrice: 399, image: HEALTHCARE_SUBCATEGORIES[8].image },
  { name: "Demo Oral Care Kit", subcategory: "Oral Care", price: 249, originalPrice: 329, image: HEALTHCARE_SUBCATEGORIES[9].image },
  { name: "Demo Personal Hygiene Travel Set", subcategory: "Personal Hygiene", price: 299, originalPrice: 399, image: HEALTHCARE_SUBCATEGORIES[10].image },
  { name: "Demo Health & Wellness Journal", subcategory: "Health & Wellness", price: 199, originalPrice: 249, image: HEALTHCARE_SUBCATEGORIES[11].image },
  { name: "Demo Mask & Sanitizer Carry Kit", subcategory: "Masks & Sanitizers", price: 199, originalPrice: 279, image: HEALTHCARE_SUBCATEGORIES[12].image },
  { name: "Demo Healthcare Accessories Organizer", subcategory: "Healthcare Accessories", price: 349, originalPrice: 449, image: HEALTHCARE_SUBCATEGORIES[13].image },
  { name: "Demo Vitamin Organizer Case", subcategory: "Vitamins & Supplements", price: 249, originalPrice: 329, image: HEALTHCARE_SUBCATEGORIES[1].image },
  { name: "Demo Herbal Care Storage Set", subcategory: "Ayurvedic & Herbal Care", price: 299, originalPrice: 399, image: HEALTHCARE_SUBCATEGORIES[2].image },
  { name: "Demo Pulse Oximeter Sample", subcategory: "Medical Devices", price: 699, originalPrice: 899, image: HEALTHCARE_SUBCATEGORIES[3].image },
  { name: "Demo First Aid Travel Pouch", subcategory: "First Aid Supplies", price: 199, originalPrice: 279, image: HEALTHCARE_SUBCATEGORIES[4].image },
  { name: "Demo Glucose Monitor Carry Case", subcategory: "Diabetes Care", price: 249, originalPrice: 329, image: HEALTHCARE_SUBCATEGORIES[5].image },
  { name: "Demo Baby Care Organizer", subcategory: "Mother & Baby Healthcare", price: 399, originalPrice: 499, image: HEALTHCARE_SUBCATEGORIES[6].image },
  { name: "Demo Daily Living Grabber Tool", subcategory: "Elderly Care", price: 549, originalPrice: 699, image: HEALTHCARE_SUBCATEGORIES[7].image },
];

const HEALTHCARE_MENU_GROUP_ORDER = [
  "Medicines",
  "Health & Wellness",
  "Medical Devices",
  "Personal Healthcare",
  "Healthcare Essentials",
];

export const HEALTHCARE_MEGA_MENU_SECTIONS = HEALTHCARE_MENU_GROUP_ORDER.map((title) => ({
  title,
  items: HEALTHCARE_SUBCATEGORIES
    .filter((subcategory) => subcategory.menuGroup === title)
    .sort((a, b) => (a.menuOrder || 99) - (b.menuOrder || 99))
    .map((subcategory) => ({ label: subcategory.menuLabel || subcategory.name, subcategory: subcategory.name })),
})).map((section) => section.title !== "Medical Devices" ? section : {
  ...section,
  items: [
    ...HEALTHCARE_DEMO_PRODUCTS
      .filter((product) => product.subcategory === "Medical Devices" && /thermometer/i.test(product.name))
      .map((product) => ({ label: "Thermometers", subcategory: product.subcategory, productType: product.name })),
    ...section.items,
  ],
});

export function getHealthcareProduct(name) {
  return HEALTHCARE_DEMO_PRODUCTS.find((product) => product.name.toLocaleLowerCase() === name?.trim().toLocaleLowerCase()) || null;
}

export function getHealthcareProductImagePath(categoryId, name) {
  if (categoryId !== HEALTHCARE_CATEGORY_ID) return null;
  return getHealthcareProduct(name)?.image || null;
}
