export const SELLER_AGREEMENT_VERSION = "demo-v1";
export const FSSAI_DOCUMENT_ID = "fssai";
export const GST_CONDITION_IDS = ["gst_registered", "gst_enrolment"];

const fssaiDocument = {
  id: FSSAI_DOCUMENT_ID,
  label: "FSSAI registration/licence",
  multiple: false,
};

const commonConditional = [
  {
    id: "gst_registered",
    group: "gst",
    when: "I am GST-registered or voluntarily registered",
    docs: [{ id: "gst_registration", label: "GST registration certificate/GSTIN proof" }],
  },
  {
    id: "gst_enrolment",
    group: "gst",
    when: "I am an eligible unregistered goods seller using the conditional intra-State route",
    hint: "Eligibility must be verified before sales are enabled; this route does not permit inter-State supplies.",
    docs: [{ id: "gst_enrolment", label: "GST portal enrolment proof" }],
  },
  {
    id: "food_seller",
    when: "I sell food or food products",
    docs: [fssaiDocument],
  },
  {
    id: "manufacturing_licence",
    when: "A manufacturing or premises licence applies to my activity",
    docs: [{ id: "manufacturing_licence", label: "Manufacturing or premises licence", multiple: true }],
  },
  {
    id: "import_export",
    when: "I import or export products",
    docs: [
      { id: "importer_exporter_code", label: "Importer Exporter Code (IEC)" },
      { id: "import_compliance", label: "Import compliance documents", multiple: true },
    ],
  },
  {
    id: "manufacturer_brand_authorisation",
    when: "I manufacture or wholesale using a brand I do not own",
    docs: [{ id: "brand_authorisation", label: "Brand authorisation or reseller appointment letter", multiple: true }],
  },
];

export const SELLER_TYPES = {
  individual: {
    label: "Individual seller",
    required: [
      { id: "pan", label: "Owner/proprietor PAN" },
      {
        id: "photo_id",
        label: "One valid photo identity document",
        hint: "Aadhaar only where legally necessary; do not upload a full Aadhaar copy by default.",
      },
      { id: "address_proof", label: "Residential address proof" },
      { id: "bank_proof", label: "Bank proof showing account holder name, account number and IFSC" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      ...commonConditional,
    ],
  },
  shop_owner: {
    label: "Shop owner",
    required: [
      { id: "pan", label: "PAN card (proprietor/authorised signatory)" },
      {
        id: "photo_id",
        label: "One valid photo identity document (proprietor/authorised signatory)",
        hint: "Aadhaar only where legally necessary; do not upload a full Aadhaar copy by default.",
      },
      { id: "address_proof", label: "Business address proof" },
      { id: "bank_proof", label: "Bank proof showing account holder name, account number and IFSC" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      ...commonConditional,
      {
        id: "shop_permission",
        when: "Shop & Establishment or trade/local permission applies to my shop/activity",
        docs: [{ id: "shop_permission", label: "Shop and Establishment / Trade Licence" }],
      },
      {
        id: "registrant_authorisation",
        when: "I am registering on behalf of the proprietor/entity",
        docs: [{ id: "letter_of_authority", label: "Authorisation letter (where registering on behalf of another person or business)" }],
      },
    ],
  },
  manufacturer_wholesaler: {
    label: "Manufacturer / wholesaler",
    required: [
      { id: "pan", label: "Business/entity PAN (or PAN of proprietor/partners/directors, as applicable)" },
      {
        id: "photo_id",
        label: "Authorised person's photo identity document",
        hint: "Aadhaar only where legally necessary; do not upload a full Aadhaar copy by default.",
      },
      { id: "address_proof", label: "Registered/principal business address proof" },
      { id: "bank_proof", label: "Bank proof in the legal entity/business name" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      ...commonConditional,
    ],
  },
};

export const PRODUCT_TYPES = {
  food: {
    label: "Food, snacks & grocery",
    docs: [fssaiDocument],
  },
  electronics: {
    label: "Electronics & appliances",
    docs: [
      { id: "bis_certificate", label: "BIS registration/certificate (where required)", multiple: true },
      { id: "brand_authorisation", label: "Brand authorisation or purchase invoices (if reselling)", multiple: true },
    ],
    conditional: [
      {
        id: "electronics_bis",
        when: "My selected electronics require mandatory BIS certification",
        docs: [{ id: "bis_certificate", label: "BIS certificate or test report", multiple: true }],
      },
      {
        id: "electronics_brand_authorisation",
        when: "Brand authorisation or purchase invoices apply to my electronics",
        docs: [{ id: "brand_authorisation", label: "Authorisation letter or purchase invoices", multiple: true }],
      },
    ],
  },
  beauty: {
    label: "Beauty, cosmetics & personal care",
    docs: [{ id: "cosmetics_approval", label: "Applicable cosmetics licence or approval", multiple: true }],
    conditional: [
      {
        id: "beauty_cosmetics_approval",
        when: "A cosmetics licence or approval is required for my selected products",
        docs: [{ id: "cosmetics_approval", label: "Applicable cosmetics licence or approval", multiple: true }],
      },
    ],
  },
  general: {
    label: "Clothing, handmade, home, stationery, gifts & other",
    docs: [],
  },
  healthcare: {
    label: "Healthcare & wellness",
    docs: [],
  },
};

export const HEALTH_TYPES = {
  medicines: {
    label: "Medicines (pharmacy / medical shop)",
    docs: [
      { id: "drug_licence", label: "Drug licence (retail or wholesale)" },
      { id: "pharmacist_certificate", label: "Registered pharmacist's certificate" },
      { id: "pharmacist_registration", label: "Pharmacist's state pharmacy council registration" },
      { id: "pharmacy_premises_proof", label: "Pharmacy premises address proof" },
      { id: "pharmacy_shop_photo", label: "Shop photo showing displayed licence and shop board" },
    ],
    fields: [
      { id: "drugLicenceNumber", label: "Drug licence number", type: "text" },
      { id: "licenceValidityDate", label: "Licence validity date", type: "date" },
      { id: "pharmacistFullName", label: "Pharmacist full name", type: "text" },
      { id: "pharmacistRegistrationNumber", label: "Pharmacist registration number", type: "text" },
      { id: "shopAddress", label: "Shop address exactly as on the licence", type: "textarea" },
    ],
    conditional: [],
  },
  ayurvedic: {
    label: "Ayurvedic / herbal medicines",
    docs: [{ id: "ayush_licence", label: "State AYUSH licence" }],
    conditional: [{
      id: "ayurvedic_food_supplement",
      when: "I also sell food-type supplements",
      docs: [fssaiDocument],
    }],
  },
  supplements: {
    label: "Supplements & nutrition",
    docs: [fssaiDocument],
    conditional: [],
  },
  devices: {
    label: "Medical devices",
    docs: [{ id: "medical_device_licence", label: "Medical device licence/registration (where required)" }],
    conditional: [{
      id: "device_resell",
      when: "I resell medical devices",
      docs: [{ id: "device_supplier_invoices", label: "Purchase invoices from licensed supplier", multiple: true }],
    }],
  },
  other: {
    label: "Other health items (masks, support belts, hot-water bags)",
    docs: [],
    conditional: [],
  },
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

export const PHARMACY_DOCUMENT_IDS = [
  "drug_licence",
  "pharmacist_certificate",
  "pharmacist_registration",
  "pharmacy_premises_proof",
  "pharmacy_shop_photo",
];

export function validatePharmacyDetails(fields = {}, uploadedFiles = {}, now = new Date()) {
  const fieldErrors = {};
  HEALTH_TYPES.medicines.fields.forEach((field) => {
    const value = String(fields[field.id] || "").trim();
    if (!value) fieldErrors[field.id] = "This field is required.";
    else if (field.id === "drugLicenceNumber" && value.length < 5) fieldErrors[field.id] = "Enter at least 5 characters.";
    else if (field.id === "licenceValidityDate" && !isFutureLicenceDate(value, now)) fieldErrors[field.id] = "Enter a future date";
  });
  const uploadErrors = Object.fromEntries(PHARMACY_DOCUMENT_IDS
    .filter((id) => !((uploadedFiles[id] || []).length))
    .map((id) => [id, "Upload this required document."]));
  return { fieldErrors, uploadErrors, firstInvalidField: HEALTH_TYPES.medicines.fields.find((field) => fieldErrors[field.id])?.id || "" };
}

export function requiredDocs(sellerType, tickedConditionalIds = [], selectedProductTypes = [], selectedHealthTypes = []) {
  const profile = SELLER_TYPES[normalizeSellerType(sellerType)];
  const selectedConditions = new Set(tickedConditionalIds);
  const selectedProducts = new Set(selectedProductTypes);
  const selectedHealth = new Set(selectedHealthTypes);
  const documents = new Map();
  const addDocuments = (items = []) => items.forEach((document) => {
    if (!documents.has(document.id)) documents.set(document.id, { ...document });
  });

  addDocuments(profile?.required);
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
  if (selectedProducts.has("healthcare")) {
    Object.entries(HEALTH_TYPES)
      .filter(([id]) => selectedHealth.has(id))
      .forEach(([, healthType]) => {
        addDocuments(healthType.docs);
        (healthType.conditional || [])
          .filter((condition) => selectedConditions.has(condition.id))
          .forEach((condition) => addDocuments(condition.docs));
      });
  }
  return [...documents.values()];
}

export function sellerDocumentRequirements(sellerType, tickedConditionalIds = [], selectedProductTypes = [], selectedHealthTypes = []) {
  const profile = SELLER_TYPES[normalizeSellerType(sellerType)];
  if (!profile) return [];

  const documents = new Map(requiredDocs(sellerType, tickedConditionalIds, selectedProductTypes, selectedHealthTypes).map((document) => [document.id, { ...document, required: true }]));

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
