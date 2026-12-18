export const SELLER_AGREEMENT_VERSION = "demo-v1";
export const FSSAI_DOCUMENT_ID = "fssai";
export const GST_CONDITION_IDS = ["gst_registered", "gst_enrolment"];

const fssaiDocument = { id: FSSAI_DOCUMENT_ID, label: "Applicable FSSAI registration or licence" };
const gstDocuments = {
  gst_registered: { id: "gst_registration", label: "GST registration certificate", hint: "GSTIN is entered in Seller & Business Details." },
  gst_enrolment: { id: "gst_enrolment", label: "GST portal enrolment proof", hint: "Eligibility must be reviewed before sales are enabled." },
};
const medicalDocuments = [
  { id: "retail_drug_licence", label: "Applicable Retail Drug Licence (Form 20/21, as applicable)" },
  { id: "registered_pharmacist_certificate", label: "Registered Pharmacist Certificate" },
];

export const SELLER_TYPES = {
  individual: {
    label: "Individual seller",
    required: [
      { id: "pan", label: "Owner/proprietor PAN card" },
      { id: "photo_id", label: "Valid owner identity proof", hint: "Aadhaar only where legally necessary; do not upload a full Aadhaar copy by default." },
      { id: "address_proof", label: "Residential or business address proof" },
      { id: "bank_proof", label: "Bank proof showing account holder name, account number and IFSC" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [],
  },
  shop_owner: {
    label: "Shop owner",
    required: [
      { id: "pan", label: "Owner/business PAN card" },
      { id: "photo_id", label: "Valid owner identity proof", hint: "Aadhaar only where legally necessary; do not upload a full Aadhaar copy by default." },
      { id: "address_proof", label: "Business or shop address proof" },
      { id: "bank_proof", label: "Bank proof showing account holder name, account number and IFSC" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      { id: "shop_permission", when: "A Shop & Establishment or local trade permission applies to my business", docs: [{ id: "shop_permission", label: "Shop & Establishment / local trade permission" }] },
      { id: "registrant_authorisation", when: "I am registering on behalf of the business owner or entity", docs: [{ id: "letter_of_authority", label: "Owner or entity authorisation letter" }] },
    ],
  },
  manufacturer_wholesaler: {
    label: "Manufacturer / wholesaler",
    required: [
      { id: "pan", label: "Business/entity PAN card" },
      { id: "photo_id", label: "Valid identity proof for the authorised owner or representative", hint: "Aadhaar only where legally necessary; do not upload a full Aadhaar copy by default." },
      { id: "address_proof", label: "Business or registered address proof" },
      { id: "bank_proof", label: "Bank proof showing account holder name, account number and IFSC" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      { id: "manufacturing_licence", when: "My business activity requires a manufacturing or premises licence", docs: [{ id: "manufacturing_licence", label: "Applicable manufacturing or premises licence" }] },
      { id: "import_export", when: "I import or export the products I sell", docs: [{ id: "importer_exporter_code", label: "Importer Exporter Code (IEC)" }, { id: "import_compliance", label: "Applicable import compliance documents", multiple: true }] },
      { id: "registrant_authorisation", when: "I am registering on behalf of the business owner or entity", docs: [{ id: "letter_of_authority", label: "Owner or entity authorisation letter" }] },
    ],
  },
};

export const PRODUCT_TYPES = {
  food: { label: "Food, snacks & grocery", icon: "basket", docs: [fssaiDocument] },
  electronics: {
    label: "Electronics & appliances", icon: "monitor",
    docs: [],
    conditional: [
      { id: "electronics_bis", when: "My selected products require BIS certification", docs: [{ id: "bis_certificate", label: "Applicable BIS certificate or evidence", multiple: true }] },
      { id: "electronics_brand_authorisation", when: "I resell products under a brand I do not own", docs: [{ id: "brand_authorisation", label: "Brand authorisation or supplier evidence", multiple: true }] },
    ],
  },
  beauty: {
    label: "Beauty, cosmetics & personal care", icon: "sparkles", docs: [],
    conditional: [
      { id: "beauty_manufacturing", when: "I manufacture cosmetics", docs: [{ id: "cosmetics_manufacturing_licence", label: "Applicable cosmetics manufacturing licence", multiple: true }] },
      { id: "beauty_import", when: "I import cosmetics", docs: [{ id: "cosmetics_import_registration", label: "Applicable cosmetics import registration", multiple: true }] },
    ],
  },
  general: { label: "Clothing, handmade, home, stationery, gifts & other", icon: "layers", docs: [] },
  healthcare: { label: "Health & Wellness", icon: "heart", docs: [] },
};

export const HEALTH_TYPES = {
  monitoring: { label: "Health Monitoring Devices", docs: [], conditional: [] },
  first_aid: { label: "First Aid Essentials", docs: [], conditional: [] },
  hygiene: { label: "Personal Hygiene", docs: [], conditional: [] },
  fitness: { label: "Fitness & Wellness", docs: [], conditional: [] },
  orthopaedic: { label: "Orthopaedic Support", docs: [], conditional: [] },
  elderly: { label: "Elderly Care", docs: [], conditional: [] },
  oral: { label: "Oral Care", docs: [], conditional: [] },
  baby: { label: "Baby Care", docs: [], conditional: [] },
  daily: { label: "Daily Wellness", docs: [], conditional: [] },
};

const withMultipleFlag = (documents = []) => documents.map((document) => ({ ...document, multiple: Boolean(document.multiple) }));
Object.values(SELLER_TYPES).forEach((profile) => {
  profile.required = withMultipleFlag(profile.required);
  profile.optional = withMultipleFlag(profile.optional);
  profile.conditional = profile.conditional.map((condition) => ({ ...condition, docs: withMultipleFlag(condition.docs) }));
});
Object.values(PRODUCT_TYPES).forEach((productType) => {
  productType.docs = withMultipleFlag(productType.docs);
  productType.conditional = (productType.conditional || []).map((condition) => ({ ...condition, docs: withMultipleFlag(condition.docs) }));
});
Object.values(HEALTH_TYPES).forEach((healthType) => {
  healthType.docs = withMultipleFlag(healthType.docs);
  healthType.conditional = (healthType.conditional || []).map((condition) => ({ ...condition, docs: withMultipleFlag(condition.docs) }));
});

const LEGACY_SELLER_TYPE_ALIASES = {
  shopOwner: "shop_owner",
  manufacturerWholesaler: "manufacturer_wholesaler",
};

export function normalizeSellerType(sellerType) {
  return LEGACY_SELLER_TYPE_ALIASES[sellerType] || sellerType;
}

export function isFutureLicenceDate(dateValue, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateValue || ""))) return false;
  const [year, month, day] = dateValue.split("-").map(Number);
  const selectedDate = new Date(year, month - 1, day);
  if (selectedDate.getFullYear() !== year || selectedDate.getMonth() !== month - 1 || selectedDate.getDate() !== day) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return selectedDate > today;
}

export function getLicenceExpiryStatus(dateValue, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateValue || ""))) return "none";
  const [year, month, day] = dateValue.split("-").map(Number);
  const expiry = new Date(year, month - 1, day);
  if (!isFutureLicenceDate(dateValue, now)) return "expired";
  const daysRemaining = Math.ceil((expiry - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  return daysRemaining <= 30 ? "expiring_soon" : "valid";
}

export function requiredDocs(sellerType, tickedConditionalIds = [], selectedProductTypes = [], selectedHealthTypes = [], options = {}) {
  const profile = SELLER_TYPES[normalizeSellerType(sellerType)];
  const selectedConditions = new Set(tickedConditionalIds);
  const selectedProducts = new Set(selectedProductTypes);
  const selectedHealth = new Set(selectedHealthTypes);
  const documents = new Map();
  const addDocuments = (items = []) => items.forEach((document) => {
    if (!documents.has(document.id)) documents.set(document.id, { ...document });
  });

  addDocuments(profile?.required);
  if (GST_CONDITION_IDS.includes(options.gstStatus)) addDocuments([gstDocuments[options.gstStatus]]);
  if (selectedProducts.has("healthcare") && options.healthBusinessType === "medical_shop") addDocuments(medicalDocuments);
  (profile?.conditional || [])
    .filter((condition) => selectedConditions.has(condition.id))
    .forEach((condition) => addDocuments(condition.docs));
  Object.entries(PRODUCT_TYPES)
    .filter(([id]) => selectedProducts.has(id))
    .forEach(([, productType]) => {
      addDocuments(productType.docs);
      (productType.conditional || [])
        .filter((condition) => selectedConditions.has(condition.id))
        .forEach((condition) => addDocuments(condition.docs));
    });
  return [...documents.values()];
}

export function sellerDocumentRequirements(sellerType, tickedConditionalIds = [], selectedProductTypes = [], selectedHealthTypes = [], options = {}) {
  const profile = SELLER_TYPES[normalizeSellerType(sellerType)];
  if (!profile) return [];

  const documents = new Map(requiredDocs(sellerType, tickedConditionalIds, selectedProductTypes, selectedHealthTypes, options).map((document) => [document.id, { ...document, required: true }]));

  profile.optional.forEach((document) => {
    if (!documents.has(document.id)) documents.set(document.id, { ...document, required: false });
  });
  return [...documents.values()];
}

export const VERIFICATION_STATUSES = {
  not_submitted: "Not Submitted",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  changes_requested: "Changes Requested",
};
