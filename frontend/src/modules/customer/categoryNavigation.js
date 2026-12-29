const subcategory = (id, name, categoryIds, productTypePattern = /.*/i, menuItems = [], menuHidden = false) => ({
  id,
  name,
  categoryIds,
  productTypePattern,
  ...(menuItems.length ? { menuItems } : {}),
  ...(menuHidden ? { menuHidden } : {}),
});

const menuItem = (name, productType = name, children = [], subcategoryId = "") => ({
  name,
  productType,
  children,
  subcategoryId,
});

const group = (id, name, subcategories, { listingsEnabled = true, disabledReason = "" } = {}) => ({
  id,
  name,
  subcategories,
  listingsEnabled,
  disabledReason,
  categoryIds: [...new Set(subcategories.flatMap((item) => item.categoryIds))],
});

const productTypeText = (product) => `${product.productType || product.name || ""} ${product.gender || ""} ${product.intendedUser || ""}`.trim();
const excludesNonMen = (value) => /\b(women|woman|girls?|boys?|kids?|children|baby|infant|diaper|school)\b/i.test(value);

function isMensFootwear(product) {
  const type = productTypeText(product);
  if (excludesNonMen(type)) return false;
  if (/\bmen'?s\b/i.test(type) || /\bunisex\b/i.test(type)) return true;
  return /^(running shoes|sports shoes|flip-flops|house slippers|slip-on shoes|canvas walking shoes|cushioned running shoes|waterproof rain boots|slip-resistant work shoes|leather derby shoes)$/i.test(type);
}

function isMensGrooming(product) {
  const type = productTypeText(product);
  return !excludesNonMen(type)
    && (/\bmen'?s\b|\bmale\b|\bfor men\b/i.test(type) || /\bbeard\b/i.test(type));
}

function isWomensBeauty(product) {
  const type = productTypeText(product);
  return /\bwomen'?s\b|\bwoman\b|\bfemale\b|\bfor her\b/i.test(type)
    && !/\b(boys?|kids?|children|baby|infant)\b/i.test(type);
}

function isMensWatch(product) {
  const type = productTypeText(product);
  return !excludesNonMen(type) && /smart\s?watch|\bwatch(?:es)?\b/i.test(type);
}

function isMensBag(product) {
  const type = productTypeText(product);
  return !excludesNonMen(type)
    && /\b(backpack|gym bag|travel bag|duffel|messenger bag)\b/i.test(type)
    && !/\b(cricket|school|diaper)\b/i.test(type);
}

function isMensAccessory(product) {
  const type = productTypeText(product);
  return !excludesNonMen(type)
    && /\b(belt|wallet|sunglasses|cap|bracelet)\b/i.test(type)
    && !/\b(earring|necklace|bangle|anklet|jewellery|jewelry|nose pin|hair)\b/i.test(type);
}

function isWomensFootwear(product) {
  const type = productTypeText(product);
  return !/\b(men|boys?|girls?|kids?|children|baby|infant)\b/i.test(type)
    && /\b(women|woman|sandals?|flats?|heels?|shoes?|sneakers?|boots?|ballerinas?|slippers?|flip-flops?|juttis|mojari|kolhapuri|ballet)\b/i.test(type);
}

function isWomensJewellery(product) {
  const type = productTypeText(product);
  return !/\b(men|man|boys?|girls?|kids?|children|baby|infant)\b/i.test(type)
    && /\b(necklace|earring|bangle|bracelet|ring|anklet|jewellery|jewelry|jhumka|tikka|nose pin|coins?|bars?)\b/i.test(type);
}

function isWomensAccessory(product) {
  const type = productTypeText(product);
  return !/\b(men|man|boys?|girls?|kids?|children|baby|infant)\b/i.test(type)
    && /\b(hair|handbags?|bags?|clips|keychain|accessory|sunglasses|frames?|eyeglasses|luggage|cap|watch(?:es)?|wallets?|belts?)\b|smart\s?watch/i.test(type);
}

function isKidsFootwear(product) {
  const type = productTypeText(product);
  return !/\b(men|women|woman)\b/i.test(type)
    && /\b(kids?|children|boys?|girls?|school shoes)\b/i.test(type);
}

export const REQUESTED_CATEGORY_GROUPS = [
  group("electronics", "Electronics", [
    subcategory("mobiles", "Mobiles", ["mobiles"], /smartphone|feature phone/i),
    subcategory("accessories", "Accessories", ["mobiles", "electronics", "jewellery-accessories"], /accessory|power bank|charging|cable|adapter|phone case|mobile case|hub|smart\s?watch|open.box/i),
    subcategory("computers", "Computers", ["electronics"], /laptop|computer|monitor|hard drive|flash drive|webcam|cooling pad|ssd|keyboard|mouse|printer/i),
    subcategory("tablets", "Tablets", ["electronics"], /tablet/i),
    subcategory("tvs", "TVs", ["electronics"], /smart tv|television|soundbar/i),
    subcategory("audio", "Audio", ["electronics"], /earbud|speaker|headphone|soundbar|microphone/i),
    subcategory("cameras", "Cameras", ["electronics"], /camera|webcam|cctv/i),
    subcategory("networking", "Networking", ["electronics"], /router|wi-fi|network|smart plug/i),
    subcategory("gaming", "Gaming", ["electronics", "toys-games"], /gaming|game|console|virtual reality|vr /i),
  ]),
  group("tv-home-appliances", "TVs & Home Appliances", [
    subcategory("televisions", "Televisions", ["electronics"], /smart tv|television/i),
    subcategory("washing-machines", "Washing Machines", ["home-furniture", "electronics"], /washing machine/i),
    subcategory("air-conditioners", "Air Conditioners", ["home-furniture", "electronics"], /air conditioner|split ac/i),
    subcategory("refrigerators", "Refrigerators", ["home-furniture", "electronics"], /refrigerator|fridge/i),
    subcategory("kitchen-appliances", "Kitchen Appliances", ["kitchen", "electronics"], /pressure cooker|cookware|mixer grinder|rice cooker|steamer|electric/i),
    subcategory("home-appliances", "Home Appliances", ["home-furniture", "kitchen", "electronics"], /lamp|light|appliance|cleaning|storage/i),
  ]),
  group("mens-fashion", "Men's Fashion", [
    subcategory("mens-clothing", "Clothing", ["fashion-men"], /innerwear|underwear|shirt|t-shirt|jeans|trouser|pants|kurta|jacket|sweater|tracksuit|shorts|blazer|sherwani|waistcoat/i),
    subcategory("mens-footwear", "Footwear", ["footwear"], isMensFootwear),
    subcategory("mens-grooming", "Grooming", ["beauty-personal-care"], isMensGrooming),
    subcategory("mens-watches", "Watches", ["electronics", "jewellery-accessories"], isMensWatch),
    subcategory("mens-bags", "Bags", ["sports-fitness", "jewellery-accessories"], isMensBag),
    subcategory("mens-accessories", "Accessories", ["jewellery-accessories"], isMensAccessory),
  ]),
  group("womens-fashion", "Women's Fashion", [
    subcategory("western-wear", "Clothing", ["fashion-women"], /./i, [
      menuItem("Women Western & Maternity Wear", null, [
        menuItem("Topwear"),
        menuItem("Dresses"),
        menuItem("Jeans"),
        menuItem("Shorts"),
        menuItem("Skirts"),
        menuItem("Jeggings & Tights"),
        menuItem("Trousers & Capris"),
        menuItem("Lingerie & Sleepwear", null, [
          menuItem("Bras"),
          menuItem("Panties"),
          menuItem("Lingerie Sets"),
          menuItem("Night Dresses & Nighties"),
          menuItem("Shapewear"),
          menuItem("Camisoles & Slips"),
        ], "lingerie"),
        menuItem("Swim & Beachwear"),
        menuItem("Party Dresses"),
        menuItem("Sports Wear"),
        menuItem("Winter Wear"),
      ]),
    ]),
    subcategory("ethnic-wear", "Ethnic Wear", ["fashion-women"], /saree|kurti|salwar|churidar|dupatta|lehenga|blouse|anarkali|chikankari|palazzo|petticoat/i, [
      menuItem("Sarees"),
      menuItem("Kurtas & Kurtis"),
      menuItem("Dress Material"),
      menuItem("Lehenga Choli"),
      menuItem("Blouse"),
      menuItem("Kurta Sets & Salwar Suits"),
      menuItem("Gowns"),
      menuItem("Dupattas"),
      menuItem("Ethnic Bottoms", "Ethnic Bottoms", [
        menuItem("Leggings & Churidars"),
        menuItem("Palazzos"),
        menuItem("Shararas"),
        menuItem("Salwars & Patiala"),
        menuItem("Dhoti Pants"),
        menuItem("Ethnic Trousers"),
        menuItem("Saree Shapewear & Petticoats"),
      ]),
    ]),
    subcategory("lingerie", "Lingerie & Sleepwear", ["fashion-women"], /lingerie|innerwear|bras?|pant(?:y|ies)|nightwear|shapewear|camisole|sleepwear|swimwear/i, [], true),
    subcategory("womens-footwear", "Footwear", ["footwear"], isWomensFootwear, [
      menuItem("Sandals"),
      menuItem("Flats"),
      menuItem("Heels"),
      menuItem("Wedges"),
      menuItem("Shoes", "Shoes", [
        menuItem("Sports Shoes"),
        menuItem("Casual Shoes"),
        menuItem("Boots"),
        menuItem("Ballerinas"),
        menuItem("Slippers & Flip-Flops"),
      ]),
    ]),
    subcategory("womens-watches", "Watches", ["electronics", "jewellery-accessories"], /smart\s?watch|\bwatch(?:es)?\b/i, [
      menuItem("Smart Watches"),
    ]),
    subcategory("personal-care-appliances", "Personal Care Appliances", ["electronics", "beauty-personal-care"], /hair straightener|hair dryer|epilator/i, [
      menuItem("Hair Straighteners"),
      menuItem("Hair Dryers"),
      menuItem("Epilators"),
    ]),
    subcategory("womens-beauty", "Beauty & Grooming", ["beauty-personal-care"], isWomensBeauty, [
      menuItem("Make Up"),
      menuItem("Skin Care"),
      menuItem("Hair Care"),
      menuItem("Bath & Spa"),
      menuItem("Deodorants & Perfumes"),
    ]),
    subcategory("womens-jewellery", "Jewellery", ["jewellery-accessories"], isWomensJewellery, [
      menuItem("Artificial Jewellery"),
      menuItem("Silver Jewellery"),
      menuItem("Precious Jewellery"),
      menuItem("Coins and Bars"),
    ]),
    subcategory("womens-accessories", "Accessories", ["jewellery-accessories", "electronics"], isWomensAccessory, [
      menuItem("Handbags", "Handbags", [
        menuItem("Shoulder Bags"),
        menuItem("Totes"),
        menuItem("Sling Bags"),
        menuItem("Clutches"),
      ]),
      menuItem("Wallets & Belts"),
      menuItem("Luggage & Travel"),
      menuItem("Sunglasses"),
      menuItem("Frames"),
    ]),
  ]),
  group("kids-baby-toys", "Kids, Baby & Toys", [
    subcategory("kids-clothing", "Kids Clothing", ["kids-baby"], /kids|baby|newborn|toddler|girls|boys|infant/i),
    subcategory("kids-footwear", "Footwear", ["footwear"], isKidsFootwear),
    subcategory("kids-toys", "Toys", ["toys-games", "kids-baby", "books-stationery"], /toy|teddy|blocks|puzzle|doll|figure|game|train|play set|remote control|outdoor bubble|educational flash cards|science activity book/i),
    subcategory("school-supplies", "School Supplies", ["books-stationery", "kids-baby"], /school|book|notebook|pen|pencil|geometry|drawing|paper|backpack/i),
    subcategory("baby-care", "Baby Care", ["kids-baby"], /baby|newborn|infant|diaper|feeding|teething|bath|towel|bib/i),
    subcategory("baby-gear", "Baby Gear", ["kids-baby"], /stroller|carrier|cradle|high chair|crib|diaper bag/i),
  ]),
  group("home-kitchen-furniture", "Home, Kitchen & Furniture", [
    subcategory("kitchenware", "Kitchenware", ["kitchen"], /pressure cooker|cookware|dinner|utensil|kadai|saucepan|plate|bottle|lunch box|spice jar|rice cooker|bowl|knife|chopping|strainer|steamer|tiffin|casserole|colander|mug|cup|glass/i),
    subcategory("furniture", "Furniture", ["home-furniture"], /sofa|table|chair|bed|bookshelf|wardrobe|rack|cabinet|shelf|bean bag|ottoman|sideboard|console/i),
    subcategory("furnishings", "Furnishings", ["home-furniture", "local-handmade-products"], /bedsheets?|bed ?sheets?|bathroom|curtain|cushion|carpet|blanket|runner|doormat|table mat|cover|towel/i),
    subcategory("decor", "Decor", ["home-furniture", "local-handmade-products"], /decor|mirror|wall hanging|vase|frame|diyas|dream catcher|clock|coaster|tray|bouquet/i),
    subcategory("lighting", "Lighting", ["home-furniture", "local-handmade-products"], /lamp|lantern|diya|light/i),
    subcategory("gardening", "Gardening", ["home-furniture", "local-handmade-products"], /garden|planter|terracotta pot|plant/i),
    subcategory("pet-supplies", "Pet Supplies", ["local-handmade-products"], /pet|animal|dog|cat/i),
  ]),
  group("sports-fitness-outdoors", "Sports, Fitness & Outdoors", [
    subcategory("sports-equipment", "Sports Equipment", ["sports-fitness"], /cricket|football|basketball|volleyball|badminton|tennis|table tennis|paddle|racket|shuttlecock|sports water/i),
    subcategory("exercise", "Exercise", ["sports-fitness"], /dumbbell|resistance|skipping|exercise cycle|kettlebell|push-up|gym|foam roller|fitness tracker/i),
    subcategory("yoga", "Yoga", ["sports-fitness"], /yoga|meditation/i),
    subcategory("camping", "Camping", ["sports-fitness"], /camping|tent|sleeping bag|camp stove/i),
    subcategory("outdoor-recreation", "Outdoor Recreation", ["sports-fitness"], /cycling|helmet|outdoor|training cones|net set/i),
  ]),
  group("grocery-food-nutrition", "Grocery, Food & Nutrition", [
    subcategory("staples", "Staples", ["grocery-essentials"], /rice|atta|dal|flour|oil|ghee|jaggery|millet/i),
    subcategory("fresh-food", "Fresh Food", ["grocery-essentials"], /fresh|fruit|vegetable|produce/i),
    subcategory("packaged-food", "Packaged Food", ["grocery-essentials", "local-handmade-products"], /pickle|podi|masala|spice|turmeric|chilli|coriander|papad|pack|chikki|laddu|murukku|bakery|chocolate/i),
    subcategory("beverages", "Beverages", ["grocery-essentials", "local-handmade-products"], /tea|coffee|beverage|drink|honey/i),
    subcategory("snacks", "Snacks", ["grocery-essentials", "local-handmade-products"], /murukku|laddu|chikki|snack|roasted peanuts|papad/i),
    subcategory("nutrition", "Nutrition", ["grocery-essentials", "local-handmade-products"], /dry fruits|nutrition|ragi|millet|honey|green tea/i),
  ]),
  group("books-stationery-learning", "Books, Stationery & Learning", [
    subcategory("books", "Books", ["books-stationery"], /book|storybook|workbook|guide/i),
    subcategory("exam-preparation", "Exam Preparation", ["books-stationery"], /exam|competitive|revision|mathematics practice/i),
    subcategory("stationery", "Stationery", ["books-stationery"], /notebook|diary|pen|pencil|geometry|paper|organizer|paint|sketch|sticky note|art supply/i),
    subcategory("e-learning", "E-learning", ["books-stationery"], /e-learning|online course|digital lesson/i),
  ]),
  group("automotive", "Automotive", [
    subcategory("vehicle-accessories", "Vehicle Accessories", ["automotive"], /holder|charger|seat cover|floor mat|steering|organizer|phone mount|sunshade|wiper|headlight/i),
    subcategory("riding-gear", "Riding Gear", ["automotive", "footwear"], /motorcycle helmet|riding gloves|motorcycle|bike cover|rain boots/i),
    subcategory("car-care", "Car Care", ["automotive"], /cleaning|microfiber|air freshener|vacuum|body cover|car care/i),
    subcategory("lubricants", "Lubricants", ["automotive"], /lubricant|chain lube|oil/i),
  ]),
  group("industrial-scientific-safety", "Industrial, Scientific & Safety", [
    subcategory("industrial-tools", "Industrial Tools", [], /industrial tool/i),
    subcategory("measurement", "Measurement", [], /measurement|measuring/i),
    subcategory("testing", "Testing", [], /testing|test equipment/i),
    subcategory("lab-supplies", "Lab Supplies", [], /lab supplies|laboratory/i),
    subcategory("packaging", "Packaging", [], /packaging/i),
    subcategory("safety-supplies", "Safety Supplies", [], /safety|protective equipment/i),
  ], {
    listingsEnabled: false,
    disabledReason: "Listings are disabled until seller and product compliance verification is available.",
  }),
  group("medical-personal-care-supplies", "Health & Wellness", [
    subcategory("health-monitoring-devices", "Health Monitoring Devices", [], /blood pressure|thermometer|health monitor/i),
    subcategory("first-aid-essentials", "First Aid Essentials", [], /first aid/i),
    subcategory("personal-hygiene", "Personal Hygiene", [], /hygiene|handwash/i),
    subcategory("fitness-wellness", "Fitness & Wellness", [], /yoga|resistance|fitness/i),
    subcategory("orthopaedic-support", "Orthopaedic Support", [], /knee support|wrist support|orthopaedic/i),
    subcategory("elderly-care", "Elderly Care", [], /elderly|shower seat|daily living/i),
    subcategory("oral-care", "Oral Care", [], /toothbrush|oral care/i),
    subcategory("baby-care", "Baby Care", [], /baby grooming|nail care/i),
    subcategory("daily-wellness", "Daily Wellness", [], /wellness planner|self-care/i),
  ], {
    listingsEnabled: false,
    disabledReason: "Listings are disabled until seller and product compliance verification is available.",
  }),
  group("music-movies-entertainment", "Music, Movies & Entertainment", [
    subcategory("musical-instruments", "Musical Instruments", ["electronics", "toys-games"], /musical instrument|keyboard toy|microphone/i),
    subcategory("music", "Music", ["electronics"], /speaker|earbud|headphone|soundbar/i),
    subcategory("movies", "Movies", ["electronics"], /movie|dvd|blu-ray/i),
    subcategory("tv-shows", "TV Shows", ["electronics"], /tv show|television series/i),
  ]),
  group("gaming-virtual-reality", "Gaming & Virtual Reality", [
    subcategory("consoles", "Consoles", ["electronics", "toys-games"], /console|gaming system/i),
    subcategory("games", "Games", ["toys-games"], /game|chess|carrom|puzzle|rubik/i),
    subcategory("gaming-accessories", "Gaming Accessories", ["electronics"], /gaming|game controller/i),
    subcategory("vr-devices", "VR Devices", ["electronics"], /virtual reality|\bvr\b/i),
  ]),
];

const LEGACY_CATEGORY_GROUPS = [
  group("beauty-personal-care", "Beauty & Personal Care", [
    subcategory("skin-care", "Skin Care", ["beauty-personal-care"], /face|skin|serum|cream|sunscreen|toner|scrub|moisturizer|cleanser/i),
    subcategory("hair-care", "Hair Care", ["beauty-personal-care"], /hair|shampoo|conditioner|comb/i),
    subcategory("bath-body", "Bath & Body", ["beauty-personal-care"], /soap|body lotion|body wash|hand cream/i),
    subcategory("makeup", "Makeup", ["beauty-personal-care"], /foundation|lipstick|kajal|powder|makeup|nail polish/i),
    subcategory("grooming", "Grooming", ["beauty-personal-care"], /perfume|deodorant|shaving|beard|grooming|hair styling/i),
  ]),
  group("footwear", "Footwear", [
    subcategory("mens-footwear-all", "Men's Footwear", ["footwear"], isMensFootwear),
    subcategory("womens-footwear-all", "Women's Footwear", ["footwear"], isWomensFootwear),
    subcategory("kids-footwear-all", "Kids' Footwear", ["footwear"], isKidsFootwear),
  ]),
  group("jewellery-accessories", "Jewellery & Accessories", [
    subcategory("jewellery", "Jewellery", ["jewellery-accessories"], /necklace|earring|bangle|bracelet|ring|anklet|jewellery|jhumka|tikka|nose pin/i),
    subcategory("hair-accessories", "Hair Accessories", ["jewellery-accessories"], /hair|clip|comb/i),
  ]),
];

export const CATEGORY_GROUPS = [...REQUESTED_CATEGORY_GROUPS, ...LEGACY_CATEGORY_GROUPS];

export const CATEGORY_NAVIGATION = [
  { label: "MEN", groupIds: ["mens-fashion"] },
  { label: "WOMEN", groupIds: ["womens-fashion"] },
  { label: "KIDS", groupIds: ["kids-baby-toys"] },
  { label: "HOME", groupIds: ["home-kitchen-furniture"] },
  { label: "BEAUTY", groupIds: ["beauty-personal-care"] },
  { label: "GROCERY", groupIds: ["grocery-food-nutrition"] },
  { label: "ELECTRONICS", groupIds: ["electronics", "tv-home-appliances", "gaming-virtual-reality"] },
  { label: "FOOTWEAR", groupIds: ["footwear"] },
  { label: "HEALTH & WELLNESS", groupIds: ["medical-personal-care-supplies"], route: "/health-wellness" },
  { label: "MOBILES", groupIds: ["electronics"], categoryId: "mobiles" },
  { label: "KITCHEN", groupIds: ["home-kitchen-furniture"], categoryId: "kitchen" },
  { label: "SPORTS", groupIds: ["sports-fitness-outdoors"], categoryId: "sports-fitness" },
  { label: "BOOKS", groupIds: ["books-stationery-learning"], categoryId: "books-stationery" },
  { label: "TOYS", groupIds: ["kids-baby-toys"], categoryId: "toys-games" },
  { label: "AUTOMOTIVE", groupIds: ["automotive"], categoryId: "automotive" },
  { label: "JEWELLERY", groupIds: ["jewellery-accessories"], categoryId: "jewellery-accessories" },
  { label: "LOCAL & HANDMADE", groupIds: [], categoryId: "local-handmade-products" },
  { label: "HANDMADE", groupIds: [] },
  {
    label: "MORE",
    groupIds: [
      "books-stationery-learning",
      "kids-baby-toys",
      "automotive",
      "industrial-scientific-safety",
      "music-movies-entertainment",
      "gaming-virtual-reality",
      "sports-fitness-outdoors",
    ],
  },
];

export const DESKTOP_CATEGORY_NAVIGATION = CATEGORY_NAVIGATION.filter(({ label }) => [
  "MEN",
  "WOMEN",
  "KIDS",
  "HOME",
  "BEAUTY",
  "GROCERY",
  "ELECTRONICS",
  "HEALTH & WELLNESS",
  "MORE",
].includes(label));

const CATEGORY_CARD_GROUPS = {
  mobiles: "electronics",
  electronics: "electronics",
  "fashion-men": "mens-fashion",
  "fashion-women": "womens-fashion",
  "kids-baby": "kids-baby-toys",
  "home-furniture": "home-kitchen-furniture",
  kitchen: "home-kitchen-furniture",
  "beauty-personal-care": "beauty-personal-care",
  "grocery-essentials": "grocery-food-nutrition",
  footwear: "footwear",
  "sports-fitness": "sports-fitness-outdoors",
  "books-stationery": "books-stationery-learning",
  "toys-games": "kids-baby-toys",
  automotive: "automotive",
  "jewellery-accessories": "jewellery-accessories",
};

const groupsById = new Map(CATEGORY_GROUPS.map((item) => [item.id, item]));

export function getCategoryGroup(groupId) {
  return groupsById.get(groupId) || null;
}

export function getCategoryGroupsForNavigation(item) {
  return item.groupIds.map(getCategoryGroup).filter(Boolean);
}

export function getCategoryGroupForCanonicalCategory(categoryId) {
  return getCategoryGroup(CATEGORY_CARD_GROUPS[categoryId]) || null;
}

export function getCategorySubcategory(groupId, subcategoryId) {
  return getCategoryGroup(groupId)?.subcategories.find((item) => item.id === subcategoryId) || null;
}

export function getProductTypesForSubcategory(subcategoryItem, products, limit = Infinity) {
  const seen = new Set();
  const productTypes = [];

  for (const product of products) {
    if (!matchesCategorySubcategoryProduct(subcategoryItem, product)) continue;
    const type = (product.productType || product.name || "").trim();
    const normalizedType = type.toLocaleLowerCase();
    if (!type || seen.has(normalizedType)) continue;
    seen.add(normalizedType);
    productTypes.push(type);
    if (productTypes.length >= limit) break;
  }

  return productTypes;
}

// Live listings may have a descriptive title instead of a curated product type.
function words(value) {
  return value.toLowerCase().replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, " ")
    .trim().replace(/ies\b/g, "y").replace(/([^s])s\b/g, "$1");
}

export function matchesProductTypes(product, requested) {
  if (!requested.length) return true;
  const type = product.productType || product.name || "";
  const targets = [...requested, ...expandProductTypeFilters(requested)];
  if (targets.some(value => value.toLowerCase() === type.toLowerCase())) return true;
  if (product.productType && !product.isDatabaseProduct) return false;
  const title = " " + words(type) + " ";
  if (product.categoryId === "fashion-men") {
    const kinds = {
      "men's cotton shirt": /\bshirts?\b/i,
      "men's t-shirt": /\bt[ -]?shirts?\b/i,
      "men's jeans": /\bjeans?\b/i,
      "men's kurta": /\bkurtas?\b/i,
    };
    if (requested.some(value => {
      const key = value.toLowerCase();
      if (key === "men's cotton shirt" && /\bt[ -]?shirts?\b/i.test(type)) return false;
      return kinds[key]?.test(type);
    })) return true;
  }
  return targets.some(value => {
    const term = words(value);
    return term && (title.includes(" " + term + " ") || words(product.subcategory || "") === term);
  });
}

export function matchesCategorySubcategoryProduct(item, product, requested = []) {
  if (!item?.categoryIds.includes(product.categoryId)) return false;
  const pattern = item.productTypePattern;
  const type = (product.productType || product.name || "").trim();
  const matches = typeof pattern === "function" ? pattern(product)
    : pattern.test(type) || Boolean(product.subcategory && (
      words(product.subcategory) === words(item.name) || pattern.test(product.subcategory)
    ));
  return Boolean(type && matches && matchesProductTypes(product, requested));
}

export function matchesCategoryGroupProduct(group, product, requested = []) {
  if (!group?.listingsEnabled) return false;
  // A department's own products also include new listings outside the curated menu.
  if (CATEGORY_CARD_GROUPS[product.categoryId] === group.id && !requested.length) return true;
  return group.subcategories.some(item => matchesCategorySubcategoryProduct(item, product, requested));
}

const PRODUCT_TYPE_FILTER_ALIASES = new Map([
  ["mobile cases", ["Phone case"]],
  ["handbags", ["Women's Shoulder Bag", "Sling Bag"]],
  ["shoulder bags", ["Women's Shoulder Bag"]],
  ["totes", ["Women's Tote Bag"]],
  ["clutches", ["Women's Clutch Bag"]],
  ["wallets & belts", ["Women's Wallet", "Women's Belt"]],
  ["luggage & travel", ["Women's Travel Bag"]],
  ["frames", ["Women's Eyeglass Frames"]],
  ["girls ethnic wear", ["Girls' Ethnic Dress"]],
  ["bakery products", ["Local Bakery Selection"]],
  ["fresh food", ["Fresh Produce Basket"]],
  ["vr devices", ["VR Headset"]],
  ["trousers & capris", ["Women's Trousers"]],
  ["night dresses & nighties", ["Women's Nightwear Set"]],
  ["jeggings & tights", ["Leggings"]],
  ["swim & beachwear", ["Women's Swimwear"]],
  ["sports wear", ["Women's Sportswear Set"]],
  ["winter wear", ["Women's Winter Sweater"]],
  ["dress material", ["Salwar Suit"]],
  ["shararas", ["Salwar Suit"]],
  ["ethnic trousers", ["Women's Trousers"]],
  ["saree shapewear & petticoats", ["Saree Petticoat"]],
  ["topwear", ["Women's Casual Top", "Women's Tunic Top", "Co-ord Set", "Linen Co-ord Set"]],
  ["dresses", ["Long Gown", "Maxi Dress", "Party Wear Gown", "Printed Maxi Dress"]],
  ["party dresses", ["Party Wear Gown", "Printed Maxi Dress"]],
  ["skirts", ["Ethnic Skirt"]],
  ["jeggings & tights", ["Leggings"]],
  ["sarees", ["Silk Saree", "Cotton Saree", "Linen Saree", "Chiffon Saree", "Printed Georgette Saree"]],
  ["kurtas & kurtis", ["Cotton Kurti", "Anarkali Kurti", "Printed Kurti", "Embroidered Kurti", "Chikankari Kurti"]],
  ["lehenga choli", ["Designer Lehenga"]],
  ["blouse", ["Designer Blouse", "Festive Blouse"]],
  ["kurta sets & salwar suits", ["Salwar Suit", "Churidar Set", "Cotton Anarkali Suit", "Embroidered Salwar Suit"]],
  ["gowns", ["Long Gown", "Party Wear Gown"]],
  ["dupattas", ["Embroidered Dupatta"]],
  ["leggings & churidars", ["Leggings", "Churidar Set"]],
  ["palazzos", ["Palazzo Pants", "Cotton Palazzo Set"]],
  ["salwars & patiala", ["Salwar Suit", "Embroidered Salwar Suit"]],
  ["ethnic bottoms", ["Leggings", "Churidar Set", "Palazzo Pants", "Cotton Palazzo Set", "Salwar Suit", "Embroidered Salwar Suit"]],
  ["sandals", ["Women's Sandals", "Wedge Sandals"]],
  ["flats", ["Women's Flats", "Ballet Flats", "Women's Ballet Flats", "Women's Ethnic Flats"]],
  ["heels", ["Block Heels"]],
  ["wedges", ["Wedge Sandals"]],
  ["ballerinas", ["Ballet Flats", "Women's Ballet Flats"]],
  ["slippers & flip-flops", ["Flip-Flops", "House Slippers"]],
  ["shoes", ["Women's Casual Sneakers", "Running Shoes", "Sports Shoes", "Waterproof Rain Boots", "Ballet Flats", "Women's Ballet Flats", "Flip-Flops", "House Slippers"]],
  ["smart watches", ["Smartwatch"]],
  ["make up", ["Women's Makeup Kit", "Matte Lipstick", "Kajal Pencil", "Compact Powder", "Makeup Brush Set", "Nail Polish Set"]],
  ["skin care", ["Women's Skincare Set", "Aloe Vera Face Wash", "Vitamin C Face Serum", "Moisturizing Face Cream", "Sunscreen Lotion", "Rose Water Toner", "Face Scrub", "Neem Face Cleanser", "Hyaluronic Acid Serum", "Aloe Moisturizer", "SPF 50 Sunscreen", "Sheet Face Mask Pack"]],
  ["hair care", ["Women's Hair Care Kit", "Herbal Shampoo", "Hair Conditioner", "Coconut Hair Oil", "Hair Comb Set", "Herbal Hair Mask", "Anti-Dandruff Shampoo", "Hair Styling Brush"]],
  ["bath & spa", ["Women's Bath & Spa Set", "Herbal Bath Soap", "Body Lotion", "Body Wash", "Hand Cream"]],
  ["deodorants & perfumes", ["Women's Deodorant & Perfume Set"]],
  ["coins and bars", ["Gold Coin", "Silver Coin"]],
  ["artificial jewellery", ["Jhumka Earrings", "Stud Earrings", "Hoop Earrings", "Chandbali Earrings", "Traditional Bangles", "Gold-Plated Bangle Set"]],
  ["silver jewellery", ["Silver-Plated Bracelet", "Silver Anklets", "Oxidised Silver Ring"]],
  ["precious jewellery", ["Gold-Plated Necklace", "Temple Jewellery Set", "Kundan Jewellery Set", "Kundan Pendant Set", "Gold-Plated Bangle Set", "Bridal Earring Set"]],
  ["sling bags", ["Sling Bag"]],
  ["boots", ["Waterproof Rain Boots"]],
  ["men's cotton shirt", ["Cotton Casual Shirt", "Formal Shirt", "Checked Shirt", "Linen Shirt", "Oxford Casual Shirt", "Checked Casual Shirt"]],
  ["men's t-shirt", ["Polo T-Shirt", "Printed T-Shirt", "Graphic T-Shirt"]],
  ["men's jeans", ["Slim Fit Jeans", "Regular Fit Jeans"]],
  ["men's kurta", ["Men's Kurta", "Kurta Pajama Set", "Cotton Printed Kurta"]],
  ["men's formal shoes", ["Men's Formal Shoes", "Leather Derby Shoes"]],
  ["sports shoes", ["Running Shoes", "Sports Shoes", "Cushioned Running Shoes"]],
  ["casual shoes", ["Women's Casual Sneakers", "Men's Casual Sneakers", "Men's Loafers", "Slip-On Shoes", "Canvas Walking Shoes", "Men's Driving Loafers"]],
  ["casual slippers", ["Flip-Flops", "House Slippers"]],
  ["sneakers", ["Men's Casual Sneakers", "Slip-On Shoes"]],
  ["gentle face wash", ["Aloe Vera Face Wash", "Neem Face Cleanser"]],
  ["men's analog watch", []],
  ["men's analog watches", []],
  ["men's belts and wallets", []],
  ["sunglasses and frames", []],
  ["fashion bracelets", []],
  ["men's caps", []],
  ["innerwear", []],
  ["analog watches", []],
]);

export function expandProductTypeFilters(productTypes) {
  const expandedTypes = [];
  const seen = new Set();
  for (const value of productTypes) {
    const types = PRODUCT_TYPE_FILTER_ALIASES.get(value.toLocaleLowerCase()) || [value];
    for (const type of types) {
      const normalizedType = type.toLocaleLowerCase();
      if (seen.has(normalizedType)) continue;
      seen.add(normalizedType);
      expandedTypes.push(type);
    }
  }
  return expandedTypes;
}

export function buildCategoryBrowseUrl(groupId, subcategoryId, productType) {
  const params = new URLSearchParams();
  for (const id of Array.isArray(groupId) ? groupId : [groupId]) {
    if (id) params.append("browseGroup", id);
  }
  if (subcategoryId) params.set("browseSubcategory", subcategoryId);
  for (const type of Array.isArray(productType) ? productType : productType ? [productType] : []) {
    params.append("productType", type);
  }
  return `/shop?${params.toString()}`;
}

export function buildCategorySubcategoryRouteKey(subcategoryId, name) {
  const slug = String(name || "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${subcategoryId}-${slug}`;
}

export function getCanonicalCategoryIds() {
  return [...new Set(CATEGORY_GROUPS.flatMap((item) => item.categoryIds))];
}
