export const HEALTHCARE_CATEGORY_ID = "health-wellness";
export const HEALTHCARE_CATEGORY_NAME = "Health & Wellness";

const image = (photoId) => `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=720&q=85`;

export const HEALTHCARE_SUBCATEGORIES = [
  { name: "Health Monitoring Devices", menuGroup: "Shop by Need", image: image("photo-1576091160399-112ba8d25d1d") },
  { name: "First Aid Essentials", menuGroup: "Shop by Need", image: image("photo-1603398938378-e54eab446dde") },
  { name: "Personal Hygiene", menuGroup: "Shop by Need", image: image("photo-1556228720-195a672e8a03") },
  { name: "Fitness & Wellness", menuGroup: "Shop by Need", image: image("photo-1517836357463-d25dfeac3438") },
  { name: "Orthopaedic Support", menuGroup: "Shop by Need", image: image("photo-1584515933487-779824d29309") },
  { name: "Elderly Care", menuGroup: "Shop by Need", image: image("photo-1576765608535-5f04d1e3f289") },
  { name: "Oral Care", menuGroup: "Shop by Need", image: image("photo-1609840114035-3c981b782dfe") },
  { name: "Baby Care", menuGroup: "Shop by Need", image: image("photo-1516627145497-ae6968895b74") },
  { name: "Daily Wellness", menuGroup: "Shop by Need", image: image("photo-1506126613408-eca07ce68773") },
];

export const HEALTHCARE_DEMO_PRODUCTS = [
  { name: "Digital Blood Pressure Monitor", subcategory: "Health Monitoring Devices", price: 1299, originalPrice: 1599, image: HEALTHCARE_SUBCATEGORIES[0].image, stock: 8, description: "An easy-to-read digital monitor for routine home blood-pressure checks." },
  { name: "Contactless Infrared Thermometer", subcategory: "Health Monitoring Devices", price: 899, originalPrice: 1099, image: HEALTHCARE_SUBCATEGORIES[0].image, stock: 12, description: "A quick-contactless thermometer for everyday temperature monitoring." },
  { name: "Premium First Aid Kit", subcategory: "First Aid Essentials", price: 649, originalPrice: 799, image: HEALTHCARE_SUBCATEGORIES[1].image, stock: 10, description: "A compact household first-aid kit with everyday wound-care essentials." },
  { name: "Travel First Aid Pouch", subcategory: "First Aid Essentials", price: 349, originalPrice: 449, image: HEALTHCARE_SUBCATEGORIES[1].image, stock: 16, description: "A portable pouch for basic first-aid supplies at home or on the go." },
  { name: "Personal Hygiene Care Set", subcategory: "Personal Hygiene", price: 499, originalPrice: 649, image: HEALTHCARE_SUBCATEGORIES[2].image, stock: 14, description: "A practical daily hygiene set for regular personal-care routines." },
  { name: "Antibacterial Handwash Refill", subcategory: "Personal Hygiene", price: 229, originalPrice: 299, image: HEALTHCARE_SUBCATEGORIES[2].image, stock: 20, description: "A gentle handwash refill for frequent hand-cleaning at home." },
  { name: "Yoga & Stretching Mat", subcategory: "Fitness & Wellness", price: 799, originalPrice: 999, image: HEALTHCARE_SUBCATEGORIES[3].image, stock: 11, description: "A comfortable non-slip mat for yoga, mobility and everyday exercise." },
  { name: "Resistance Band Set", subcategory: "Fitness & Wellness", price: 599, originalPrice: 749, image: HEALTHCARE_SUBCATEGORIES[3].image, stock: 18, description: "A versatile resistance-band set for strength and mobility routines." },
  { name: "Adjustable Knee Support", subcategory: "Orthopaedic Support", price: 549, originalPrice: 699, image: HEALTHCARE_SUBCATEGORIES[4].image, stock: 9, description: "A breathable adjustable support for daily movement and activity." },
  { name: "Ergonomic Wrist Support", subcategory: "Orthopaedic Support", price: 399, originalPrice: 499, image: HEALTHCARE_SUBCATEGORIES[4].image, stock: 15, description: "A lightweight wrist support for work, typing and routine activities." },
  { name: "Elderly Daily Living Aid Kit", subcategory: "Elderly Care", price: 899, originalPrice: 1099, image: HEALTHCARE_SUBCATEGORIES[5].image, stock: 7, description: "Useful everyday assistance tools designed for comfortable independent living." },
  { name: "Non-Slip Shower Seat", subcategory: "Elderly Care", price: 1299, originalPrice: 1599, image: HEALTHCARE_SUBCATEGORIES[5].image, stock: 5, description: "A stable shower seat with non-slip feet for safer daily bathing." },
  { name: "Electric Toothbrush", subcategory: "Oral Care", price: 899, originalPrice: 1199, image: HEALTHCARE_SUBCATEGORIES[6].image, stock: 13, description: "A rechargeable toothbrush with gentle daily-cleaning modes." },
  { name: "Oral Care Travel Kit", subcategory: "Oral Care", price: 299, originalPrice: 399, image: HEALTHCARE_SUBCATEGORIES[6].image, stock: 22, description: "A compact toothbrush and oral-care kit for travel and everyday use." },
  { name: "Baby Grooming & Care Set", subcategory: "Baby Care", price: 699, originalPrice: 899, image: HEALTHCARE_SUBCATEGORIES[7].image, stock: 12, description: "A gentle grooming set for everyday baby-care routines." },
  { name: "Baby Nail Care Kit", subcategory: "Baby Care", price: 349, originalPrice: 449, image: HEALTHCARE_SUBCATEGORIES[7].image, stock: 19, description: "A small, easy-to-use nail-care kit for baby grooming." },
  { name: "Daily Wellness Planner", subcategory: "Daily Wellness", price: 249, originalPrice: 329, image: HEALTHCARE_SUBCATEGORIES[8].image, stock: 25, description: "A simple guided planner for routines, hydration and wellness habits." },
  { name: "Wellness Self-Care Gift Box", subcategory: "Daily Wellness", price: 799, originalPrice: 999, image: HEALTHCARE_SUBCATEGORIES[8].image, stock: 9, description: "A thoughtfully packed self-care set for calm daily routines." },
  { name: "Compact Pulse Oximeter", subcategory: "Health Monitoring Devices", price: 999, originalPrice: 1299, image: HEALTHCARE_SUBCATEGORIES[0].image, stock: 10, description: "A portable pulse oximeter for routine personal wellness monitoring." },
  { name: "Lumbar Support Cushion", subcategory: "Orthopaedic Support", price: 649, originalPrice: 799, image: HEALTHCARE_SUBCATEGORIES[4].image, stock: 14, description: "A supportive cushion for comfortable seated posture and everyday use." },
];

export const HEALTHCARE_MEGA_MENU_SECTIONS = [{
  title: "Shop by Need",
  items: HEALTHCARE_SUBCATEGORIES.map((subcategory) => ({
    label: subcategory.name,
    subcategory: subcategory.name,
  })),
}];

export function getHealthcareProduct(name) {
  return HEALTHCARE_DEMO_PRODUCTS.find((product) => product.name.toLocaleLowerCase() === name?.trim().toLocaleLowerCase()) || null;
}

export function getHealthcareProductImagePath(categoryId, name) {
  if (categoryId !== HEALTHCARE_CATEGORY_ID) return null;
  return getHealthcareProduct(name)?.image || null;
}
