export const SELLER_AGREEMENT_VERSION = "demo-v1";
export const FSSAI_DOCUMENT_ID = "fssai";

const fssaiDocument = {
  id: FSSAI_DOCUMENT_ID,
  label: "FSSAI registration/licence",
};

const commonConditional = [
  {
    id: "gst_registered",
    when: "I am GST-registered or voluntarily registered",
    docs: [{ id: "gst_registration", label: "GST registration certificate/GSTIN proof" }],
  },
  {
    id: "gst_enrolment",
    when: "I am an eligible unregistered goods seller using the conditional intra-State route",
    hint: "Eligibility and GST conditions must be verified before activation; no inter-State supplies.",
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
      { id: "pan", label: "PAN card (seller)" },
      {
        id: "photo_id",
        label: "One valid photo identity document",
        hint: "Aadhaar only where legally necessary; do not upload a full Aadhaar copy by default.",
      },
      { id: "address_proof", label: "Current residential address proof" },
      { id: "bank_proof", label: "Bank proof showing account holder name, account number and IFSC" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      ...commonConditional,
      {
        id: "trade_name",
        when: "I operate under a shop or trade name",
        docs: [{ id: "trade_name_proof", label: "Business/trade name and principal place of business proof" }],
      },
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
      { id: "address_proof", label: "Current business address proof" },
      { id: "bank_proof", label: "Bank proof showing account holder name, account number and IFSC" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      ...commonConditional,
      {
        id: "shop_permission",
        when: "Shop & Establishment or trade/local permission applies to my shop/activity",
        docs: [{ id: "shop_permission", label: "Applicable Shop & Establishment registration or trade/local licence" }],
      },
      {
        id: "registrant_authorisation",
        when: "I am registering on behalf of the proprietor/entity",
        docs: [{ id: "letter_of_authority", label: "Letter of authority, board resolution or partner authorisation" }],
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
      { id: "address_proof", label: "Registered/principal place of business proof" },
      { id: "bank_proof", label: "Bank proof in the legal entity/business name" },
    ],
    optional: [{ id: "udyam", label: "Udyam/MSME certificate (optional)" }],
    conditional: [
      ...commonConditional,
      {
        id: "manufacturing_details",
        when: "I manufacture products",
        docs: [{ id: "manufacturing_details", label: "Product-wise manufacturing details and manufacturing locations", multiple: true }],
      },
      {
        id: "factory_trade_licences",
        when: "Factory, industrial, local trade or premises licences apply to my activity",
        docs: [{ id: "factory_trade_licences", label: "Applicable factory/industrial/trade/premises licences", multiple: true }],
      },
      {
        id: "bis_certification",
        when: "My products require mandatory BIS certification or a conformity certificate",
        docs: [{ id: "bis_certification", label: "Applicable BIS licence/mark or conformity certificate", multiple: true }],
      },
      {
        id: "purchase_invoices",
        when: "I resell products and purchase invoices are needed to establish sourcing",
        docs: [{ id: "purchase_invoices", label: "Supplier/manufacturer purchase invoices", multiple: true }],
      },
      {
        id: "brand_authorisation",
        when: "I distribute branded goods as an authorised reseller",
        docs: [{ id: "brand_authorisation", label: "Brand/distributor authorisation", multiple: true }],
      },
      {
        id: "warehouse_proof",
        when: "I use a warehouse or godown",
        docs: [{ id: "warehouse_proof", label: "Warehouse/godown address proof and applicable storage permissions", multiple: true }],
      },
      {
        id: "importer_code",
        when: "I import products",
        docs: [{ id: "importer_code", label: "Importer Exporter Code (IEC) and import compliance documents", multiple: true }],
      },
      {
        id: "label_declarations",
        when: "My products are pre-packaged or require package-label declarations",
        docs: [{ id: "label_declarations", label: "Product/package images and applicable Legal Metrology declarations", multiple: true }],
      },
      {
        id: "batch_traceability",
        when: "My products require batch, expiry, warranty or traceability records",
        docs: [{ id: "batch_traceability", label: "Batch/lot, expiry, warranty and traceability records", multiple: true }],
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
    docs: [
      { id: "bis_certification", label: "BIS registration/certificate where required", multiple: true },
      { id: "brand_authorisation", label: "Brand authorisation or purchase invoices (if reselling)", multiple: true },
    ],
  },
  beauty: {
    label: "Beauty, cosmetics & personal care",
    docs: [{ id: "cosmetics_approval", label: "Applicable cosmetics licence or approval", multiple: true }],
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
  const profile = SELLER_TYPES[normalizeSellerType(sellerType)];
  if (!profile) return [];

  const selectedConditions = new Set(tickedConditionalIds);
  const selectedProducts = new Set(selectedProductTypes);
  const documents = new Map();
  const addDocuments = (items) => {
    items.forEach((document) => {
      if (!documents.has(document.id)) documents.set(document.id, document);
    });
  };

  addDocuments(profile.required);
  profile.conditional
    .filter((condition) => selectedConditions.has(condition.id))
    .forEach((condition) => addDocuments(condition.docs));
  Object.entries(PRODUCT_TYPES)
    .filter(([id]) => selectedProducts.has(id))
    .forEach(([, productType]) => addDocuments(productType.docs));

  return [...documents.values()];
}

export const VERIFICATION_STATUSES = {
  not_submitted: "Not Submitted",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  changes_requested: "Changes Requested",
};
