export const SELLER_AGREEMENT_VERSION = "demo-v1";
export const FSSAI_DOCUMENT_ID = "fssai";
export const GST_CONDITION_IDS = ["gst_registered", "gst_enrolment"];

const fssaiDocument = {
  id: FSSAI_DOCUMENT_ID,
  label: "FSSAI registration/licence",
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
      {
        id: "manufacturing_licence",
        when: "A manufacturing or premises licence applies to my activity",
        docs: [{ id: "manufacturing_licence", label: "Manufacturing licence or relevant premises licence", multiple: true }],
      },
      {
        id: "import_export",
        when: "I import or export products and documentation applies",
        docs: [{ id: "import_export", label: "Applicable import/export documentation (including IEC where required)", multiple: true }],
      },
      {
        id: "manufacturer_brand_authorisation",
        when: "I manufacture or wholesale products using a brand I do not own",
        docs: [{ id: "brand_authorisation", label: "Brand authorisation or purchase invoices (where applicable)", multiple: true }],
      },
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
    docs: [],
    conditional: [
      {
        id: "electronics_bis",
        when: "My selected electronics require mandatory BIS certification",
        docs: [{ id: "bis_certification", label: "BIS certification / conformity documentation", multiple: true }],
      },
      {
        id: "electronics_brand_authorisation",
        when: "Brand authorisation or purchase invoices apply to my electronics",
        docs: [{ id: "brand_authorisation", label: "Brand authorisation or purchase invoices", multiple: true }],
      },
    ],
  },
  beauty: {
    label: "Beauty, cosmetics & personal care",
    docs: [],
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
};

const LEGACY_SELLER_TYPE_ALIASES = {
  shopOwner: "shop_owner",
  manufacturerWholesaler: "manufacturer_wholesaler",
};

export function normalizeSellerType(sellerType) {
  return LEGACY_SELLER_TYPE_ALIASES[sellerType] || sellerType;
}

export function requiredDocs(sellerType, tickedConditionalIds = [], selectedProductTypes = []) {
  return sellerDocumentRequirements(sellerType, tickedConditionalIds, selectedProductTypes)
    .filter((document) => document.required);
}

export function sellerDocumentRequirements(sellerType, tickedConditionalIds = [], selectedProductTypes = []) {
  const profile = SELLER_TYPES[normalizeSellerType(sellerType)];
  if (!profile) return [];

  const selectedConditions = new Set(tickedConditionalIds);
  const selectedProducts = new Set(selectedProductTypes);
  const documents = new Map();
  const addDocuments = (items) => {
    items.forEach((document) => {
      if (!documents.has(document.id)) documents.set(document.id, { ...document, required: true });
    });
  };

  addDocuments(profile.required);
  profile.conditional
    .filter((condition) => selectedConditions.has(condition.id))
    .forEach((condition) => addDocuments(condition.docs));
  Object.entries(PRODUCT_TYPES)
    .filter(([id]) => selectedProducts.has(id))
    .forEach(([id, productType]) => {
      addDocuments(productType.docs);
      (productType.conditional || [])
        .filter((condition) => selectedConditions.has(condition.id))
        .forEach((condition) => addDocuments(condition.docs));
    });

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
