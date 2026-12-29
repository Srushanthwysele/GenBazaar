import {
  buildCategoryBrowseUrl,
  buildCategorySubcategoryRouteKey,
  getCategoryGroupForCanonicalCategory,
} from "./categoryNavigation.js";
import { MEN_FASHION_LANDING } from "./menFashionLanding.js";

export const HANDMADE_SUBCATEGORY_ROUTE = "/handmade-products/:subcategory";

export function buildHandmadeSubcategoryUrl(subcategoryId) {
  return `/handmade-products/${encodeURIComponent(subcategoryId)}`;
}

export function buildCategorySubcategoryUrl(route, item) {
  const routeKey = item.routeKey || item.subcategoryId || item.name;
  return `${route}/${encodeURIComponent(routeKey)}`;
}

const imagePath = (folder, filename) => `/images/categories/${folder}/${filename}.webp`;

function card(folder, name, filename, source, groupId, subcategoryId, filter, alt = `${name} collection`) {
  return {
    name,
    image: imagePath(folder, filename),
    sourceImage: `/images/products/${source}`,
    alt,
    groupId,
    subcategoryId,
    routeKey: buildCategorySubcategoryRouteKey(subcategoryId, name),
    ...(filter ? { filter } : {}),
  };
}

const DEMO_CATEGORY_IMAGES = {
  "womens-fashion": "/images/categories/women/hero-banner.webp",
  "kids-baby-toys": "/images/categories/kids/hero-banner.webp",
  "home-kitchen-furniture": "/images/categories/home/hero-banner.webp",
  "beauty-personal-care": "/images/categories/beauty/hero-banner.webp",
  "grocery-food-nutrition": "/images/categories/grocery/hero-banner.webp",
  electronics: "/images/categories/electronics/hero-banner.webp",
  "tv-home-appliances": "/images/categories/electronics/home-appliances.webp",
  "gaming-virtual-reality": "/images/categories/electronics/gaming-accessories.webp",
};

const CATEGORY_CARD_IMAGE_OVERRIDES = {
  Shirts: "/images/products/fashion-women/womens-casual-top.webp",
  Jeans: "/images/products/fashion-women/co-ord-set.webp",
  Trousers: "/images/products/fashion-women/palazzo-pants.webp",
  Nightwear: "/images/categories/women/hero-2.webp",
  Lingerie: "/images/categories/women/hero-3.webp",
  Sportswear: "/images/categories/women/hero-banner.webp",
  Handbags: "/images/categories/women/handbags.webp",
  "Sling Bags": "/images/products/jewellery-accessories/sling-bag.webp",
  Sunglasses: "/images/products/jewellery-accessories/sunglasses.webp",
  "Girls Ethnic Wear": "/images/products/kids-baby/girls-party-frock.webp",
  Diapers: "/images/products/kids-baby/baby-diaper-bag.webp",
  Bedsheets: "/images/categories/home/beds.webp",
  "Bath Towels": "/images/categories/home/hero-2.webp",
  "Bathroom Accessories": "/images/categories/home/hero-3.webp",
  Foundation: "/images/products/beauty-personal-care/compact-powder.webp",
  Perfumes: "/images/categories/beauty/natural-cosmetics.webp",
  Deodorants: "/images/categories/beauty/bath-body.webp",
  "Shaving Essentials": "/images/categories/beauty/hero-2.webp",
  "Bakery Products": "/images/categories/grocery/homemade-sweets.webp",
  Chocolates: "/images/categories/grocery/traditional-snacks.webp",
  "Fresh Food": "/images/categories/grocery/hero-2.webp",
  "Desktop Computers": "/images/categories/electronics/monitors.webp",
  Printers: "/images/categories/electronics/hero-banner.webp",
  Refrigerators: "/images/categories/electronics/kitchen-appliances.webp",
  "Washing Machines": "/images/categories/electronics/home-appliances.webp",
  "Air Conditioners": "/images/categories/electronics/hero-2.webp",
  "Mobile Cases": "/images/categories/electronics/usb-cables.webp",
  "Gaming Consoles": "/images/categories/electronics/hero-banner.webp",
  "VR Devices": "/images/categories/electronics/hero-3.webp",
  "Open-Box Electronics": "/images/categories/electronics/feature-phones.webp",
};

function categoryCard(name, groupId, subcategoryId) {
  const image = CATEGORY_CARD_IMAGE_OVERRIDES[name] || DEMO_CATEGORY_IMAGES[groupId];
  if (!image) throw new Error(`Missing demo category image for group: ${groupId}`);
  return {
    name,
    groupId,
    subcategoryId,
    routeKey: buildCategorySubcategoryRouteKey(subcategoryId, name),
    image,
    alt: `${name} collection`,
    filter: name,
  };
}

function handmadeProduct(name, image, price, subcategoryId) {
  const id = `handmade-${subcategoryId}-${name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  return {
    id,
    name,
    image,
    price,
    originalPrice: Math.ceil(price * 1.2 / 50) * 50,
    category: "Handmade Products",
    categoryId: "handmade-products",
    subcategory: subcategoryId,
    productType: name,
    seller: "DailyMrt Demo Handmade Collection",
    sellerSlug: "dailymrt-demo-handmade-collection",
    description: `${name} is a fictional frontend demo listing. Price, availability and seller details are illustrative.`,
    stock: 10,
    inStock: true,
    isDemoListing: true,
    productUrl: `/product/${id}`,
  };
}

function handmadeCard(name, filename, subcategoryId, products) {
  return {
    name,
    image: `/images/products/local-handmade-products/${filename}`,
    alt: `${name} collection`,
    subcategoryId,
    static: true,
    products,
  };
}

function section(id, title, eyebrow, groupId, subcategoryId, items, description = "") {
  return { id, title, eyebrow, groupId, subcategoryId, items, description };
}

function hero(folder, { eyebrow, title, subtitle, description }, sources, actionHref, heroPaths) {
  const classes = ["is-primary", "is-secondary", "is-tertiary"];
  return {
    eyebrow,
    title,
    subtitle,
    description,
    actionLabel: "Explore Collection",
    actionHref,
    images: sources.map((source, index) => ({
      src: heroPaths?.[index] || `/images/categories/${folder}/${index === 0 ? "hero-banner" : `hero-${index + 1}`}.webp`,
      sourceImage: `/images/products/${source.path}`,
      alt: source.alt,
      className: classes[index],
    })),
  };
}

function landingPage({
  categoryId,
  folder,
  route,
  navLabel,
  title,
  groupId,
  browseGroupIds = [groupId],
  productGroupIds = browseGroupIds,
  hero: heroContent,
  heroSources,
  sections,
  collectionHeading = "Popular Products",
  viewAllLabel,
  heroPaths,
  kind,
}) {
  const viewAllHref = buildCategoryBrowseUrl(browseGroupIds);
  return {
    categoryId,
    folder,
    route,
    subcategoryRoute: kind === "handmade" ? undefined : `${route}/:subcategory`,
    navLabel,
    title,
    groupId,
    browseGroupIds,
    productGroupIds,
    hero: hero(folder, heroContent, heroSources, viewAllHref, heroPaths),
    sections,
    collectionHeading,
    viewAllHref,
    viewAllLabel,
    kind: kind || "subcategory",
  };
}

const womenCards = {
  sarees: card("women", "Sarees", "sarees", "fashion-women/silk-saree.webp", "womens-fashion", "ethnic-wear",
    ["Silk Saree", "Cotton Saree", "Linen Saree", "Chiffon Saree", "Printed Georgette Saree"], "Model wearing a silk saree"),
  kurtis: card("women", "Kurtis & Sets", "kurtis", "fashion-women/cotton-kurti.webp", "womens-fashion", "ethnic-wear",
    ["Cotton Kurti", "Anarkali Kurti", "Printed Kurti", "Embroidered Kurti", "Chikankari Kurti"], "Model wearing a women's kurti"),
  salwar: card("women", "Salwar Suits", "salwar-suits", "fashion-women/salwar-suit.webp", "womens-fashion", "ethnic-wear",
    ["Salwar Suit", "Churidar Set", "Embroidered Salwar Suit", "Cotton Anarkali Suit"], "Women's salwar suit"),
  lehengas: card("women", "Lehengas", "lehengas", "fashion-women/designer-lehenga.webp", "womens-fashion", "ethnic-wear",
    ["Designer Lehenga"], "Model wearing a designer lehenga"),
  dupattas: card("women", "Dupattas", "dupattas", "fashion-women/embroidered-dupatta.webp", "womens-fashion", "ethnic-wear",
    ["Embroidered Dupatta"], "Embroidered women's dupatta"),
  jewellery: card("women", "Jewellery", "jewellery", "jewellery-accessories/necklace-set.webp", "womens-fashion", "womens-jewellery", undefined,
    "Traditional women's jewellery"),
  earrings: card("women", "Earrings", "earrings", "jewellery-accessories/jhumka-earrings.webp", "womens-fashion", "womens-jewellery",
    ["Jhumka Earrings", "Stud Earrings", "Hoop Earrings", "Chandbali Earrings", "Pearl Stud Earrings"], "Traditional jhumka earrings"),
  bangles: card("women", "Bangles", "bangles", "jewellery-accessories/bangles.webp", "womens-fashion", "womens-jewellery",
    ["Traditional Bangles", "Gold-Plated Bangle Set"], "Women's traditional bangles"),
  dresses: card("women", "Dresses", "dresses", "fashion-women/long-gown.webp", "womens-fashion", "western-wear",
    ["Long Gown", "Maxi Dress", "Party Wear Gown", "Printed Maxi Dress"], "Model wearing a women's dress"),
  tops: card("women", "Tops & T-Shirts", "tops-t-shirts", "fashion-women/womens-casual-top.webp", "womens-fashion", "western-wear",
    ["Women's Casual Top", "Women's Tunic Top", "Co-ord Set", "Linen Co-ord Set"], "Model wearing a women's casual top"),
  leggings: card("women", "Leggings", "leggings", "fashion-women/leggings.webp", "womens-fashion", "western-wear",
    ["Leggings"], "Women's leggings"),
  palazzos: card("women", "Palazzos", "palazzos", "fashion-women/palazzo-pants.webp", "womens-fashion", "western-wear",
    ["Palazzo Pants", "Cotton Palazzo Set"], "Model wearing palazzo pants"),
  skirts: card("women", "Skirts", "skirts", "fashion-women/ethnic-skirt.webp", "womens-fashion", "western-wear",
    ["Ethnic Skirt"], "Women's ethnic skirt"),
  heels: card("women", "Heels", "heels", "footwear/womens-heel-sandals.webp", "womens-fashion", "womens-footwear",
    ["Block Heels", "Wedge Sandals"], "Women's heeled sandals"),
  flats: card("women", "Flats", "flats", "footwear/womens-flats.webp", "womens-fashion", "womens-footwear",
    ["Women's Flats", "Ballet Flats", "Women's Ballet Flats", "Women's Ethnic Flats"], "Women's flats"),
  sandals: card("women", "Sandals", "sandals", "footwear/womens-heel-sandals.webp", "womens-fashion", "womens-footwear",
    ["Women's Sandals", "Wedge Sandals"], "Women's sandals"),
  sneakers: card("women", "Sneakers", "sneakers", "footwear/womens-running-shoes.webp", "womens-fashion", "womens-footwear",
    ["Women's Casual Sneakers", "Women's Running Shoes"], "Women's sneakers"),
  watches: card("women", "Watches", "watches", "jewellery-accessories/womens-watch.webp", "womens-fashion", "womens-accessories",
    ["Smartwatch"], "Women's smartwatch"),
  hairAccessories: card("women", "Hair Accessories", "hair-accessories", "jewellery-accessories/hair-accessories.webp", "womens-fashion", "womens-accessories",
    ["Decorative Hair Clips", "Hair Accessory Set"], "Women's hair accessories"),
};

const womenSections = [
  section("women-ethnic", "Indian Ethnic Wear", "Tradition, colour and craft", "womens-fashion", "ethnic-wear", [
    womenCards.sarees, womenCards.kurtis, womenCards.salwar, womenCards.lehengas, womenCards.dupattas,
  ]),
  section("women-western", "Western & Everyday Wear", "Styles for every day", "womens-fashion", "western-wear", [
    womenCards.dresses,
    womenCards.tops,
    categoryCard("Shirts", "womens-fashion", "western-wear"),
    categoryCard("Jeans", "womens-fashion", "western-wear"),
    categoryCard("Trousers", "womens-fashion", "western-wear"),
    womenCards.leggings,
    womenCards.palazzos,
    womenCards.skirts,
    categoryCard("Nightwear", "womens-fashion", "lingerie"),
    categoryCard("Lingerie", "womens-fashion", "lingerie"),
    categoryCard("Sportswear", "womens-fashion", "western-wear"),
  ]),
  section("women-footwear", "Footwear Collection", "Find your next favourite pair", "womens-fashion", "womens-footwear", [
    womenCards.heels, womenCards.flats, womenCards.sandals, womenCards.sneakers,
  ]),
  section("women-accessories", "Jewellery & Accessories", "Thoughtful finishing touches", "womens-fashion", "womens-accessories", [
    categoryCard("Handbags", "womens-fashion", "womens-accessories"),
    categoryCard("Sling Bags", "womens-fashion", "womens-accessories"),
    womenCards.jewellery,
    womenCards.earrings,
    womenCards.bangles,
    womenCards.watches,
    categoryCard("Sunglasses", "womens-fashion", "womens-accessories"),
    womenCards.hairAccessories,
  ]),
];

const kidsSections = [
  section("kids-clothing", "Kids' Clothing", "Comfort for little everyday adventures", "kids-baby-toys", "kids-clothing", [
    card("kids", "Boys Clothing", "boys-clothing", "kids-baby/kids-t-shirt.webp", "kids-baby-toys", "kids-clothing",
      ["Kids' T-Shirt", "Kids' Denim Jeans", "Boys' Traditional Kurta", "Boys' Party Shirt", "Kids' Sweatshirt"], "Boys' kidswear"),
    card("kids", "Girls Clothing", "girls-clothing", "kids-baby/girls-party-frock.webp", "kids-baby-toys", "kids-clothing",
      ["Girls' Party Frock", "Girls' Cotton Leggings"], "Girls' party dress"),
    card("kids", "Baby Clothing", "baby-clothing", "kids-baby/baby-cotton-romper.webp", "kids-baby-toys", "kids-clothing",
      ["Baby Cotton Romper", "Newborn Clothing Set", "Baby Socks", "Baby Muslin Swaddle", "Infant Crib Sheet"], "Baby clothing"),
    card("kids", "Boys Ethnic Wear", "boys-ethnic-wear", "kids-baby/boys-traditional-kurta.webp", "kids-baby-toys", "kids-clothing",
      ["Boys' Traditional Kurta"], "Boy wearing a traditional kurta"),
    categoryCard("Girls Ethnic Wear", "kids-baby-toys", "kids-clothing"),
    card("kids", "Kids T-Shirts", "kids-t-shirts", "kids-baby/kids-t-shirt.webp", "kids-baby-toys", "kids-clothing",
      ["Kids' T-Shirt"], "Kids' T-shirt"),
    card("kids", "Kids Dresses", "kids-dresses", "kids-baby/girls-party-frock.webp", "kids-baby-toys", "kids-clothing",
      ["Girls' Party Frock"], "Girls' party dress"),
    card("kids", "Kids Jeans", "kids-jeans", "kids-baby/kids-denim-jeans.webp", "kids-baby-toys", "kids-clothing",
      ["Kids' Denim Jeans"], "Kids' denim jeans"),
  ]),
  section("kids-footwear", "Kids' Footwear", "Ready for play and school", "kids-baby-toys", "kids-footwear", [
    card("kids", "Kids Footwear", "kids-footwear", "footwear/kids-shoes.webp", "kids-baby-toys", "kids-footwear",
      ["Kids' Sandals", "Kids' Sneakers"], "Kids' footwear"),
    card("kids", "School Shoes", "school-shoes", "footwear/kids-shoes.webp", "kids-baby-toys", "kids-footwear",
      ["Kids' School Shoes"], "Children's school shoes"),
  ]),
  section("kids-baby", "Baby Care & Gear", "Everyday essentials for little ones", "kids-baby-toys", "baby-care", [
    card("kids", "Baby Care", "baby-care", "kids-baby/baby-bath-tub.webp", "kids-baby-toys", "baby-care",
      ["Baby Bath Tub", "Baby Towel", "Baby Bib Set", "Baby Care Gift Set", "Baby Teething Toy"], "Baby bath and care products"),
    card("kids", "Feeding Bottles", "feeding-bottles", "kids-baby/baby-feeding-bottle.webp", "kids-baby-toys", "baby-care",
      ["Baby Feeding Bottle"], "Baby feeding bottle"),
    card("kids", "Baby Blankets", "baby-blankets", "kids-baby/baby-blanket.webp", "kids-baby-toys", "baby-care",
      ["Baby Blanket"], "Baby blanket"),
    categoryCard("Diapers", "kids-baby-toys", "baby-care"),
    card("kids", "Baby Gear", "baby-gear", "kids-baby/baby-carrier.webp", "kids-baby-toys", "baby-gear",
      ["Baby Carrier", "Baby Cradle", "Baby High Chair", "Baby Diaper Bag"], "Baby carrier and gear"),
    card("kids", "Strollers", "strollers", "kids-baby/baby-stroller.webp", "kids-baby-toys", "baby-gear",
      ["Baby Stroller"], "Baby stroller"),
  ]),
  section("kids-school", "School & Learning", "Helpful finds for school days", "kids-baby-toys", "school-supplies", [
    card("kids", "School Bags", "school-bags", "kids-baby/baby-diaper-bag.webp", "kids-baby-toys", "school-supplies",
      ["Kids' School Backpack"], "Kids' school backpack"),
    card("kids", "Lunch Boxes", "lunch-boxes", "kitchen/stainless-steel-lunch-box.webp", "home-kitchen-furniture", "kitchenware",
      ["Stainless Steel Lunch Box"], "Stainless steel lunch box"),
    card("kids", "School Supplies", "school-supplies", "books-stationery/geometry-box.webp", "kids-baby-toys", "school-supplies",
      ["Spiral Notebook", "Pencil Box", "Geometry Box", "Ballpoint Pen Set", "Drawing Book"], "School books and stationery"),
  ]),
  section("kids-toys", "Toys & Games", "Play, learn and imagine", "kids-baby-toys", "kids-toys", [
    card("kids", "Soft Toys", "soft-toys", "toys-games/soft-toys.webp", "kids-baby-toys", "kids-toys",
      ["Teddy Bear", "Plush Animal Toy"], "Soft toys"),
    card("kids", "Building Blocks", "building-blocks", "toys-games/building-blocks.webp", "kids-baby-toys", "kids-toys",
      ["Building Blocks Set", "STEM Building Kit", "Wooden Stacking Rings"], "Building blocks and construction toys"),
    card("kids", "Educational Toys", "educational-toys", "toys-games/educational-toys.webp", "kids-baby-toys", "kids-toys",
      ["Educational Flash Cards", "Science Activity Book", "STEM Building Kit"], "Educational toys and activities"),
    card("kids", "Puzzles", "puzzles", "toys-games/jigsaw-puzzle.webp", "kids-baby-toys", "kids-toys",
      ["Wooden Puzzle", "Jigsaw Puzzle", "Rubik's Cube"], "Jigsaw puzzle"),
    card("kids", "Board Games", "board-games", "toys-games/chess.webp", "kids-baby-toys", "kids-toys",
      ["Chess Board", "Carrom Board", "Ludo Board Game", "Family Card Game"], "Board games"),
    card("kids", "Outdoor Toys", "outdoor-toys", "toys-games/remote-control-car.webp", "kids-baby-toys", "kids-toys",
      ["Remote Control Car", "Remote Control Helicopter", "Outdoor Bubble Machine"], "Outdoor play toys"),
  ]),
];

const homeSections = [
  section("home-furniture", "Furniture", "Make room for everyday living", "home-kitchen-furniture", "furniture", [
    card("home", "Sofas", "sofas", "home-furniture/wooden-sofa-set.webp", "home-kitchen-furniture", "furniture", ["Wooden Sofa Set"], "Living room sofa"),
    card("home", "Beds", "beds", "home-furniture/queen-size-bed.webp", "home-kitchen-furniture", "furniture", ["Queen Size Bed"], "Queen size bed"),
    card("home", "Dining Tables", "dining-tables", "home-furniture/wooden-dining-table.webp", "home-kitchen-furniture", "furniture", ["Wooden Dining Table"], "Wooden dining table"),
    card("home", "Office Chairs", "office-chairs", "home-furniture/office-chair.webp", "home-kitchen-furniture", "furniture", ["Office Chair"], "Office chair"),
    card("home", "Storage Cabinets", "storage-cabinets", "home-furniture/wooden-storage-cabinet.webp", "home-kitchen-furniture", "furniture", ["Wooden Storage Cabinet", "Modular Storage Shelf"], "Wooden storage cabinet"),
    card("home", "Bookshelves", "bookshelves", "home-furniture/wooden-bookshelf.webp", "home-kitchen-furniture", "furniture", ["Wooden Bookshelf"], "Wooden bookshelf"),
  ]),
  section("home-furnishings", "Furnishings", "Comfort for every room", "home-kitchen-furniture", "furnishings", [
    categoryCard("Bedsheets", "home-kitchen-furniture", "furnishings"),
    card("home", "Blankets & Quilts", "blankets-quilts", "home-furniture/cushion-cover-set.webp", "home-kitchen-furniture", "furnishings", ["Decorative Throw Blanket"], "Soft home furnishings"),
    card("home", "Pillows & Cushions", "pillows-cushions", "home-furniture/cushion-cover-set.webp", "home-kitchen-furniture", "furnishings", ["Cushion Cover Set"], "Cushion covers"),
    card("home", "Curtains", "curtains", "home-furniture/cotton-curtains.webp", "home-kitchen-furniture", "furnishings", ["Cotton Curtains"], "Cotton curtains"),
    card("home", "Carpets & Rugs", "carpets-rugs", "home-furniture/living-room-carpet.webp", "home-kitchen-furniture", "furnishings", ["Living Room Carpet"], "Living room carpet"),
    categoryCard("Bath Towels", "home-kitchen-furniture", "furnishings"),
    categoryCard("Bathroom Accessories", "home-kitchen-furniture", "furnishings"),
  ]),
  section("home-kitchen", "Kitchen & Dining", "Useful essentials for home cooking", "home-kitchen-furniture", "kitchenware", [
    card("home", "Pressure Cookers", "pressure-cookers", "kitchen/pressure-cooker.webp", "home-kitchen-furniture", "kitchenware", ["Pressure Cooker"], "Pressure cooker"),
    card("home", "Cookware", "cookware", "kitchen/cookware-set.webp", "home-kitchen-furniture", "kitchenware", ["Cookware Set", "Non-Stick Frying Pan", "Stainless Steel Kadai"], "Cookware set"),
    card("home", "Dinner Sets", "dinner-sets", "kitchen/stainless-steel-dinner-set.webp", "home-kitchen-furniture", "kitchenware", ["Stainless Steel Dinner Set", "Ceramic Dinner Plate Set"], "Dinner set"),
    card("home", "Stainless Steel Utensils", "stainless-steel-utensils", "kitchen/stainless-steel-utensils.webp", "home-kitchen-furniture", "kitchenware", ["Stainless Steel Utensils", "Stainless Steel Plates", "Stainless Steel Serving Bowls"], "Stainless steel utensils"),
    card("home", "Kitchen Storage", "kitchen-storage", "kitchen/kitchen-storage-containers.webp", "home-kitchen-furniture", "kitchenware", ["Kitchen Storage Containers", "Airtight Spice Jar Set"], "Kitchen storage containers"),
    card("home", "Cups & Mugs", "cups-mugs", "kitchen/stainless-steel-glasses.webp", "home-kitchen-furniture", "kitchenware", ["Stainless Steel Glasses"], "Cups and mugs"),
    card("home", "Kitchen Tools", "kitchen-tools", "kitchen/kitchen-strainer.webp", "home-kitchen-furniture", "kitchenware", ["Kitchen Knife Set", "Chopping Board", "Kitchen Strainer"], "Kitchen tools"),
    card("home", "Kitchen Appliances", "kitchen-appliances", "kitchen/mixer-grinder.webp", "home-kitchen-furniture", "kitchenware", ["Mixer Grinder", "Electric Rice Cooker"], "Mixer grinder and rice cooker"),
  ]),
  section("home-decor", "Decor & Lighting", "Small details, personal spaces", "home-kitchen-furniture", "decor", [
    card("home", "Home Decor", "home-decor", "home-furniture/decorative-wall-mirror.webp", "home-kitchen-furniture", "decor", ["Decorative Wall Mirror"], "Decorative home accents"),
    card("home", "Mirrors", "mirrors", "home-furniture/decorative-wall-mirror.webp", "home-kitchen-furniture", "decor", ["Decorative Wall Mirror"], "Decorative wall mirror"),
    card("home", "Lamps & Lighting", "lamps-lighting", "home-furniture/floor-lamp.webp", "home-kitchen-furniture", "lighting", ["Floor Lamp", "Bedside Lamp"], "Floor lamp"),
  ]),
];

const beautySections = [
  section("beauty-makeup", "Makeup", "Colour and essentials", "beauty-personal-care", "makeup", [
    card("beauty", "Makeup", "makeup", "beauty-personal-care/makeup-brush-set.webp", "beauty-personal-care", "makeup",
      ["Matte Lipstick", "Kajal Pencil", "Compact Powder", "Makeup Brush Set", "Nail Polish Set"], "Makeup essentials"),
    card("beauty", "Lipsticks", "lipsticks", "beauty-personal-care/matte-lipstick.webp", "beauty-personal-care", "makeup", ["Matte Lipstick"], "Matte lipstick"),
    card("beauty", "Kajal", "kajal", "beauty-personal-care/kajal-pencil.webp", "beauty-personal-care", "makeup", ["Kajal Pencil"], "Kajal pencil"),
    categoryCard("Foundation", "beauty-personal-care", "makeup"),
    card("beauty", "Beauty Accessories", "beauty-accessories", "beauty-personal-care/makeup-brush-set.webp", "beauty-personal-care", "makeup", ["Makeup Brush Set", "Hair Comb Set"], "Makeup brushes and beauty accessories"),
  ]),
  section("beauty-skincare", "Skincare", "Simple care for everyday routines", "beauty-personal-care", "skin-care", [
    card("beauty", "Face Wash", "face-wash", "beauty-personal-care/aloe-vera-face-wash.webp", "beauty-personal-care", "skin-care", ["Aloe Vera Face Wash", "Neem Face Cleanser"], "Aloe vera face wash"),
    card("beauty", "Face Serums", "face-serums", "beauty-personal-care/vitamin-c-face-serum.webp", "beauty-personal-care", "skin-care", ["Vitamin C Face Serum", "Hyaluronic Acid Serum"], "Face serum"),
    card("beauty", "Moisturizers", "moisturizers", "beauty-personal-care/moisturizing-face-cream.webp", "beauty-personal-care", "skin-care", ["Moisturizing Face Cream", "Aloe Moisturizer"], "Moisturizing face cream"),
    card("beauty", "Sunscreen", "sunscreen", "beauty-personal-care/sunscreen-lotion.webp", "beauty-personal-care", "skin-care", ["Sunscreen Lotion", "SPF 50 Sunscreen"], "Sunscreen lotion"),
    categoryCard("Perfumes", "beauty-personal-care", "grooming"),
    categoryCard("Deodorants", "beauty-personal-care", "grooming"),
  ]),
  section("beauty-hair", "Hair Care", "Care for your hair", "beauty-personal-care", "hair-care", [
    card("beauty", "Shampoo", "shampoo", "beauty-personal-care/herbal-shampoo.webp", "beauty-personal-care", "hair-care", ["Herbal Shampoo", "Anti-Dandruff Shampoo"], "Herbal shampoo"),
    card("beauty", "Conditioner", "conditioner", "beauty-personal-care/hair-conditioner.webp", "beauty-personal-care", "hair-care", ["Hair Conditioner"], "Hair conditioner"),
    card("beauty", "Hair Oils", "hair-oils", "beauty-personal-care/coconut-hair-oil.webp", "beauty-personal-care", "hair-care", ["Coconut Hair Oil"], "Coconut hair oil"),
    card("beauty", "Hair Care", "hair-care", "beauty-personal-care/hair-comb-set.webp", "beauty-personal-care", "hair-care",
      ["Hair Conditioner", "Coconut Hair Oil", "Herbal Hair Mask", "Hair Comb Set", "Hair Styling Brush"], "Hair care products"),
  ]),
  section("beauty-bath", "Bath & Body", "Everyday personal care", "beauty-personal-care", "bath-body", [
    card("beauty", "Bath & Body", "bath-body", "beauty-personal-care/body-lotion.webp", "beauty-personal-care", "bath-body",
      ["Body Lotion", "Body Wash", "Hand Cream"], "Bath and body care"),
    card("beauty", "Body Lotion", "body-lotion", "beauty-personal-care/body-lotion.webp", "beauty-personal-care", "bath-body", ["Body Lotion"], "Body lotion"),
    card("beauty", "Herbal Products", "herbal-products", "beauty-personal-care/herbal-bath-soap.webp", "beauty-personal-care", "bath-body",
      ["Herbal Bath Soap", "Herbal Shampoo", "Coconut Hair Oil"], "Herbal bath and care products"),
    card("beauty", "Natural Cosmetics", "natural-cosmetics", "beauty-personal-care/rose-water-toner.webp", "beauty-personal-care", "skin-care",
      ["Rose Water Toner", "Aloe Vera Face Wash", "Aloe Moisturizer"], "Natural personal care products"),
    card("beauty", "Men's Grooming", "mens-grooming", "beauty-personal-care/beard-grooming-kit.webp", "beauty-personal-care", "grooming",
      ["Beard Grooming Kit"], "Men's grooming products"),
    card("beauty", "Beard Grooming Kits", "beard-grooming", "beauty-personal-care/beard-grooming-kit.webp", "beauty-personal-care", "grooming", ["Beard Grooming Kit"], "Beard grooming kit"),
    categoryCard("Shaving Essentials", "beauty-personal-care", "grooming"),
  ]),
];

const grocerySections = [
  section("grocery-staples", "Everyday Pantry Staples", "Good things for the pantry", "grocery-food-nutrition", "staples", [
    card("grocery", "Rice & Grains", "rice-grains", "organic-rice.jpg", "grocery-food-nutrition", "staples",
      ["Basmati Rice", "Sona Masoori Rice"], "Rice and grains"),
    card("grocery", "Atta & Flour", "atta-flour", "organic-rice.jpg", "grocery-food-nutrition", "staples",
      ["Whole Wheat Atta", "Millet Flour"], "Flour and millet products"),
    card("grocery", "Pulses & Dal", "pulses-dal", "indian-spice-selection.jpg", "grocery-food-nutrition", "staples",
      ["Toor Dal", "Moong Dal", "Chana Dal"], "Pulses and dal"),
    card("grocery", "Millet Products", "millet-products", "organic-rice.jpg", "grocery-food-nutrition", "nutrition",
      ["Millet Flour"], "Millet products"),
    card("grocery", "Spices & Masalas", "spices-masalas", "indian-spice-selection.jpg", "grocery-food-nutrition", "packaged-food",
      ["Turmeric Powder", "Red Chilli Powder", "Coriander Powder", "Whole Spices Combo"], "Spices and masalas"),
    card("grocery", "Dry Fruits & Nuts", "dry-fruits-nuts", "assorted-dry-fruits.jpg", "grocery-food-nutrition", "nutrition",
      ["Mixed Dry Fruits", "Roasted Peanuts"], "Dry fruits and nuts"),
    card("grocery", "Ghee", "ghee", "organic-honey.jpg", "grocery-food-nutrition", "staples", ["Pure Cow Ghee"], "Pure cow ghee"),
    card("grocery", "Cooking Oils", "cooking-oils", "organic-honey.jpg", "grocery-food-nutrition", "staples",
      ["Cold Pressed Groundnut Oil", "Cold-Pressed Sesame Oil"], "Cold-pressed cooking oils"),
    card("grocery", "Cold-Pressed Oils", "cold-pressed-oils", "organic-honey.jpg", "grocery-food-nutrition", "staples",
      ["Cold Pressed Groundnut Oil", "Cold-Pressed Sesame Oil"], "Cold-pressed oils"),
    card("grocery", "Honey", "honey", "organic-honey.jpg", "grocery-food-nutrition", "nutrition", ["Natural Honey"], "Natural honey"),
    card("grocery", "Jaggery", "jaggery", "indian-spice-selection.jpg", "grocery-food-nutrition", "staples", ["Organic Jaggery"], "Organic jaggery"),
  ]),
  section("grocery-more", "More from Local Kitchens", "Homemade flavours. Everyday goodness.", "grocery-food-nutrition", "packaged-food", [
    categoryCard("Bakery Products", "grocery-food-nutrition", "packaged-food"),
    categoryCard("Chocolates", "grocery-food-nutrition", "packaged-food"),
    card("grocery", "Packaged Food", "packaged-food", "local-handmade-products/homemade-pickles.webp", "grocery-food-nutrition", "packaged-food",
      ["Homemade Mango Pickle", "Homemade Lemon Pickle", "Homemade Masala Powder", "Idli Podi"], "Packaged homemade foods"),
    categoryCard("Fresh Food", "grocery-food-nutrition", "fresh-food"),
    card("grocery", "Beverages", "beverages", "local-handmade-products/organic-honey.webp", "grocery-food-nutrition", "beverages",
      ["Organic Green Tea", "Filter Coffee Powder"], "Tea and coffee"),
    card("grocery", "Nutrition Products", "nutrition-products", "assorted-dry-fruits.jpg", "grocery-food-nutrition", "nutrition",
      ["Mixed Dry Fruits", "Natural Honey", "Millet Flour"], "Nutrition products"),
  ]),
];

const electronicsSections = [
  section("electronics-mobiles", "Mobiles", "Stay connected", "electronics", "mobiles", [
    card("electronics", "Smartphones", "smartphones", "mobiles/samsung-galaxy-smartphone.webp", "electronics", "mobiles",
      ["Samsung Galaxy Smartphone", "Apple iPhone", "OnePlus Smartphone", "Redmi Smartphone", "Realme Smartphone", "Vivo Smartphone", "OPPO Smartphone", "Motorola Smartphone", "Google Pixel Smartphone"], "Smartphones"),
    card("electronics", "Feature Phones", "feature-phones", "mobiles/nokia-feature-phone.webp", "electronics", "mobiles",
      ["Nokia Feature Phone", "Senior-Friendly Feature Phone"], "Feature phones"),
    card("electronics", "Refurbished Mobiles", "refurbished-mobiles", "mobiles/refurbished-smartphone.webp", "electronics", "mobiles",
      ["Refurbished Smartphone", "Refurbished Flagship Smartphone"], "Refurbished smartphones"),
  ]),
  section("electronics-computers", "Computers & Tablets", "Tools for work, study and play", "electronics", "computers", [
    card("electronics", "Laptops", "laptops", "electronics/laptop.webp", "electronics", "computers", ["Laptop"], "Laptop computer"),
    categoryCard("Desktop Computers", "electronics", "computers"),
    card("electronics", "Tablets", "tablets", "electronics/tablet.webp", "electronics", "tablets", ["Tablet"], "Tablet"),
    card("electronics", "Monitors", "monitors", "electronics/computer-monitor.webp", "electronics", "computers", ["Computer Monitor"], "Computer monitor"),
    card("electronics", "Keyboards & Mouse", "keyboards-mouse", "electronics/gaming-keyboard.webp", "electronics", "computers",
      ["Gaming Keyboard", "Wireless Mouse"], "Keyboard and mouse"),
    categoryCard("Printers", "electronics", "computers"),
  ]),
  section("electronics-audio", "Audio & Wearables", "Sound and smart essentials", "electronics", "audio", [
    card("electronics", "Headphones", "headphones", "electronics/wireless-headphones.webp", "electronics", "audio", ["Wireless Headphones", "Gaming Headset"], "Wireless headphones"),
    card("electronics", "Wireless Earbuds", "wireless-earbuds", "electronics/wireless-earbuds.webp", "electronics", "audio", ["Wireless Earbuds"], "Wireless earbuds"),
    card("electronics", "Speakers", "speakers", "electronics/bluetooth-speaker.webp", "electronics", "audio", ["Bluetooth Speaker", "Soundbar"], "Bluetooth speaker"),
    card("electronics", "Smartwatches", "smartwatches", "electronics/smartwatch.webp", "electronics", "accessories", ["Smartwatch"], "Smartwatch"),
    card("electronics", "Cameras", "cameras", "electronics/digital-camera.webp", "electronics", "cameras", ["Digital Camera", "CCTV Camera"], "Digital camera"),
  ]),
  section("electronics-home", "TVs & Home Appliances", "Useful technology for your home", "tv-home-appliances", "televisions", [
    card("electronics", "Televisions", "televisions", "electronics/led-smart-tv.webp", "tv-home-appliances", "televisions", ["LED Smart TV"], "LED smart television"),
    categoryCard("Refrigerators", "tv-home-appliances", "refrigerators"),
    categoryCard("Washing Machines", "tv-home-appliances", "washing-machines"),
    categoryCard("Air Conditioners", "tv-home-appliances", "air-conditioners"),
    card("electronics", "Mixer Grinders", "mixer-grinders", "kitchen/mixer-grinder.webp", "tv-home-appliances", "kitchen-appliances", ["Mixer Grinder"], "Mixer grinder"),
    card("electronics", "Kitchen Appliances", "kitchen-appliances", "kitchen/pressure-cooker.webp", "tv-home-appliances", "kitchen-appliances",
      ["Pressure Cooker", "Electric Rice Cooker", "Mixer Grinder"], "Kitchen appliances"),
    card("electronics", "Home Appliances", "home-appliances", "home-furniture/floor-lamp.webp", "tv-home-appliances", "home-appliances", ["Floor Lamp", "Bedside Lamp"], "Floor lamp and home lighting"),
  ]),
  section("electronics-accessories", "Mobile & Computer Accessories", "Everyday digital essentials", "electronics", "accessories", [
    card("electronics", "Mobile Chargers", "mobile-chargers", "electronics/fast-charging-adapter.webp", "electronics", "accessories",
      ["Fast Charging Adapter", "USB Charging Cable"], "Mobile charger and cable"),
    card("electronics", "Power Banks", "power-banks", "electronics/power-bank.webp", "electronics", "accessories", ["Power Bank"], "Power bank"),
    categoryCard("Mobile Cases", "electronics", "accessories"),
    card("electronics", "USB Cables", "usb-cables", "electronics/usb-charging-cable.webp", "electronics", "accessories",
      ["USB Charging Cable", "HDMI Cable", "USB-C Hub"], "USB cables and hubs"),
    card("electronics", "Networking Devices", "networking-devices", "electronics/wi-fi-router.webp", "electronics", "networking", ["Wi-Fi Router"], "Wi-Fi router"),
  ]),
  section("electronics-gaming", "Gaming", "Play your way", "gaming-virtual-reality", "consoles", [
    categoryCard("Gaming Consoles", "gaming-virtual-reality", "consoles"),
    card("electronics", "Gaming Accessories", "gaming-accessories", "electronics/gaming-keyboard.webp", "gaming-virtual-reality", "gaming-accessories",
      ["Gaming Keyboard", "Gaming Headset"], "Gaming keyboard and headset"),
    categoryCard("VR Devices", "gaming-virtual-reality", "vr-devices"),
    categoryCard("Open-Box Electronics", "electronics", "accessories"),
  ]),
];

const handmadeSections = [
  section("handmade-products", "Handmade Products", "Crafted with care", "handmade-products", "handmade-paintings-artwork", [
    handmadeCard("Handmade Paintings & Artwork", "pattachitra-painting.webp", "handmade-paintings-artwork", [
      handmadeProduct("Madhubani Paintings", "/images/products/local-handmade-products/pattachitra-painting.webp", 1299, "handmade-paintings-artwork"),
      handmadeProduct("Warli Paintings", "/images/products/local-handmade-products/tribal-art-folk-crafts.webp", 999, "handmade-paintings-artwork"),
      handmadeProduct("Gond Paintings", "/images/products/local-handmade-products/kalamkari-fabric.webp", 1499, "handmade-paintings-artwork"),
      handmadeProduct("Canvas Paintings", "/images/products/books-stationery/drawing-art-supplies.webp", 1799, "handmade-paintings-artwork"),
      handmadeProduct("Mandala Art", "/images/products/books-stationery/colour-pencils.webp", 799, "handmade-paintings-artwork"),
      handmadeProduct("Hand-Painted Artwork", "/images/products/local-handmade-products/ikat-fabric.webp", 1199, "handmade-paintings-artwork"),
    ]),
    handmadeCard("Handmade Pottery & Vases", "terracotta-pottery.webp", "handmade-pottery-vases", [
      handmadeProduct("Terracotta Vases", "/images/products/local-handmade-products/terracotta-pottery.webp", 899, "handmade-pottery-vases"),
      handmadeProduct("Ceramic Vases", "/images/products/kitchen/tea-saucepan.webp", 1099, "handmade-pottery-vases"),
      handmadeProduct("Clay Pots", "/images/products/handmade-clay-pot.jpg", 649, "handmade-pottery-vases"),
      handmadeProduct("Decorative Flower Pots", "/images/products/home-furniture/floor-lamp.webp", 749, "handmade-pottery-vases"),
      handmadeProduct("Handmade Clay Bowls", "/images/products/kitchen/stainless-steel-serving-bowls.webp", 599, "handmade-pottery-vases"),
      handmadeProduct("Hand-Painted Decorative Vases", "/images/products/local-handmade-products/terracotta-pottery.webp", 1299, "handmade-pottery-vases"),
    ]),
    handmadeCard("Wooden Handicrafts", "wooden-handicraft.webp", "wooden-handicrafts", [
      handmadeProduct("Wooden Photo Frames", "/images/products/local-handmade-products/wooden-handicraft.webp", 699, "wooden-handicrafts"),
      handmadeProduct("Wooden Jewellery Boxes", "/images/products/wooden-crafts.jpg", 1199, "wooden-handicrafts"),
      handmadeProduct("Wooden Wall Art", "/images/products/home-furniture/wall-mounted-shelf.webp", 1499, "wooden-handicrafts"),
      handmadeProduct("Wooden Nameplates", "/images/products/wooden-chair.jpg", 799, "wooden-handicrafts"),
      handmadeProduct("Wooden Trays", "/images/products/home-furniture/wooden-storage-cabinet.webp", 999, "wooden-handicrafts"),
      handmadeProduct("Wooden Showpieces", "/images/products/home-furniture/wooden-bookshelf.webp", 1299, "wooden-handicrafts"),
    ]),
    handmadeCard("Handmade Bags & Accessories", "jute-bags.webp", "handmade-bags-accessories", [
      handmadeProduct("Jute Handbags", "/images/products/local-handmade-products/jute-bags.webp", 799, "handmade-bags-accessories"),
      handmadeProduct("Crochet Bags", "/images/products/local-handmade-products/handwoven-baskets.webp", 699, "handmade-bags-accessories"),
      handmadeProduct("Macrame Bags", "/images/products/jewellery-accessories/sling-bag.webp", 899, "handmade-bags-accessories"),
      handmadeProduct("Potli Bags", "/images/products/jewellery-accessories/handbag.webp", 749, "handmade-bags-accessories"),
      handmadeProduct("Banjara Embroidery Bags", "/images/products/local-handmade-products/handloom-saree.webp", 1299, "handmade-bags-accessories"),
      handmadeProduct("Fabric Tote Bags", "/images/products/jewellery-accessories/backpack.webp", 599, "handmade-bags-accessories"),
    ]),
    handmadeCard("Handmade Jewellery", "brass-handicraft.webp", "handmade-jewellery", [
      handmadeProduct("Terracotta Jewellery", "/images/products/local-handmade-products/brass-handicraft.webp", 1299, "handmade-jewellery"),
      handmadeProduct("Beaded Necklaces", "/images/products/jewellery-accessories/necklace-set.webp", 1499, "handmade-jewellery"),
      handmadeProduct("Handmade Earrings", "/images/products/jewellery-accessories/jhumka-earrings.webp", 699, "handmade-jewellery"),
      handmadeProduct("Oxidised Jewellery", "/images/products/jewellery-accessories/bangles.webp", 999, "handmade-jewellery"),
      handmadeProduct("Silk Thread Jewellery", "/images/products/jewellery-accessories/mangalsutra.webp", 849, "handmade-jewellery"),
      handmadeProduct("Resin Jewellery", "/images/products/jewellery-accessories/rings.webp", 799, "handmade-jewellery"),
    ]),
    handmadeCard("Handmade Home Decor & Crafts", "handwoven-baskets.webp", "handmade-home-decor-crafts", [
      handmadeProduct("Macrame Wall Hangings", "/images/products/local-handmade-products/handwoven-baskets.webp", 849, "handmade-home-decor-crafts"),
      handmadeProduct("Bamboo & Cane Crafts", "/images/products/local-handmade-products/bamboo-cane-products.webp", 1099, "handmade-home-decor-crafts"),
      handmadeProduct("Handmade Wall Clocks", "/images/products/wall-clock.jpg", 1299, "handmade-home-decor-crafts"),
      handmadeProduct("Decorative Mirrors", "/images/products/home-furniture/decorative-wall-mirror.webp", 1599, "handmade-home-decor-crafts"),
      handmadeProduct("Handmade Wind Chimes", "/images/products/local-handmade-products/incense-sticks.webp", 499, "handmade-home-decor-crafts"),
      handmadeProduct("Handmade Lanterns", "/images/products/home-furniture/floor-lamp.webp", 999, "handmade-home-decor-crafts"),
    ]),
    handmadeCard("Handmade Gifts & Lifestyle Products", "handmade-candles.webp", "handmade-gifts-lifestyle-products", [
      handmadeProduct("Handmade Greeting Cards", "/images/products/books-stationery/sticky-notes.webp", 249, "handmade-gifts-lifestyle-products"),
      handmadeProduct("Handmade Gift Hampers", "/images/products/local-handmade-products/traditional-snacks.webp", 999, "handmade-gifts-lifestyle-products"),
      handmadeProduct("Personalized Photo Frames", "/images/products/wooden-crafts.jpg", 699, "handmade-gifts-lifestyle-products"),
      handmadeProduct("Handmade Candles", "/images/products/local-handmade-products/handmade-candles.webp", 549, "handmade-gifts-lifestyle-products"),
      handmadeProduct("Handmade Soaps", "/images/products/local-handmade-products/handmade-soaps.webp", 399, "handmade-gifts-lifestyle-products"),
      handmadeProduct("Handmade Paper Crafts", "/images/products/books-stationery/drawing-art-supplies.webp", 449, "handmade-gifts-lifestyle-products"),
    ]),
  ]),
];

export const HANDMADE_PRODUCTS = handmadeSections.flatMap((section) =>
  section.items.flatMap((item) => item.products)
);

const DYNAMIC_CATEGORY_DEFINITIONS = [
  { categoryId: "mobiles", title: "Mobiles", navLabel: "MOBILES", folder: "mobiles" },
  { categoryId: "kitchen", title: "Kitchen", navLabel: "KITCHEN", folder: "kitchen" },
  { categoryId: "books-stationery", title: "Books & Stationery", navLabel: "BOOKS", folder: "books" },
  { categoryId: "toys-games", title: "Toys & Games", navLabel: "TOYS", folder: "toys" },
  { categoryId: "automotive", title: "Automotive", navLabel: "AUTOMOTIVE", folder: "automotive" },
  { categoryId: "jewellery-accessories", title: "Jewellery & Accessories", navLabel: "JEWELLERY", folder: "jewellery" },
];

const SUBCATEGORY_IMAGE_OVERRIDES = {
  mobiles: "/images/products/mobiles/samsung-galaxy-smartphone.webp",
  accessories: "/images/products/mobile-power-bank.jpg",
  kitchenware: "/images/products/kitchen/pressure-cooker.webp",
  books: "/images/products/books-stationery/academic-books.webp",
  "exam-preparation": "/images/products/books-stationery/exam-preparation-books.webp",
  stationery: "/images/products/books-stationery/notebooks.webp",
  "e-learning": "/images/products/books-stationery/tech-programming-books.webp",
  "kids-toys": "/images/products/toys-games/educational-toys.webp",
  "vehicle-accessories": "/images/products/automotive/car-phone-holder.webp",
  "riding-gear": "/images/products/automotive/riding-gloves.webp",
  "car-care": "/images/products/automotive/car-cleaning-kit.webp",
  lubricants: "/images/products/automotive/engine-oil.webp",
  jewellery: "/images/products/jewellery-accessories/necklace-set.webp",
  "hair-accessories": "/images/products/jewellery-accessories/hair-accessories.webp",
  "mens-footwear-all": "/images/products/footwear/mens-sports-shoes.webp",
  "womens-footwear-all": "/images/products/footwear/womens-running-shoes.webp",
  "kids-footwear-all": "/images/products/footwear/kids-shoes.webp",
  "sports-equipment": "/images/products/sports-fitness/cricket-kit.webp",
  exercise: "/images/products/sports-fitness/dumbbell-set.webp",
  yoga: "/images/products/sports-fitness/yoga-mat.webp",
  camping: "/images/products/sports-fitness/sports-water-bottle.webp",
  "outdoor-recreation": "/images/products/sports-fitness/football.webp",
};

function createSubcategoryItems(categoryId, groupId, fallbackImage) {
  const group = getCategoryGroupForCanonicalCategory(categoryId);
  if (!group || group.id !== groupId) throw new Error(`Missing category group for ${categoryId}`);
  return group.subcategories
    .filter((item) => item.categoryIds.includes(categoryId))
    .map((item) => {
      const overrideImage = SUBCATEGORY_IMAGE_OVERRIDES[item.id];
      return {
        name: item.name,
        routeKey: item.id,
        subcategoryId: item.id,
        image: overrideImage || fallbackImage,
        fallbackImage,
        preferMatchingImage: !overrideImage,
        allowEmpty: Boolean(overrideImage),
        alt: `${item.name} collection`,
      };
    });
}

function dynamicCategoryLandingPage(definition) {
  const group = getCategoryGroupForCanonicalCategory(definition.categoryId);
  if (!group) throw new Error(`Missing category group for ${definition.categoryId}`);

  const fallbackImage = `/images/business-categories/${definition.categoryId}.jpg`;
  const route = `/category/${definition.categoryId}`;
  const items = createSubcategoryItems(definition.categoryId, group.id, fallbackImage);
  const viewAllHref = `/shop?category=${encodeURIComponent(definition.title)}`;
  const heroImages = [0, 1, 2].map((index) => ({
    src: fallbackImage,
    alt: `${definition.title} collection`,
    className: ["is-primary", "is-secondary", "is-tertiary"][index],
  }));

  return {
    categoryId: definition.categoryId,
    folder: definition.folder,
    route,
    subcategoryRoute: `${route}/:subcategory`,
    navLabel: definition.navLabel,
    title: definition.title,
    groupId: group.id,
    browseGroupIds: [group.id],
    productGroupIds: [group.id],
    hero: {
      eyebrow: "Explore local favourites",
      title: `Discover ${definition.title}`,
      subtitle: "Browse relevant subcategories.",
      description: `Explore ${definition.title.toLocaleLowerCase()} products from local businesses.`,
      actionLabel: "View All Products",
      actionHref: viewAllHref,
      images: heroImages,
    },
    sections: [{
      id: `${definition.categoryId}-subcategories`,
      eyebrow: "Browse by subcategory",
      title: `Shop ${definition.title}`,
      groupId: group.id,
      items,
    }],
    collectionHeading: `Popular ${definition.title}`,
    viewAllHref,
    viewAllLabel: `View All ${definition.title} Products`,
    kind: "subcategory",
  };
}

const DYNAMIC_CATEGORY_LANDING_PAGES = DYNAMIC_CATEGORY_DEFINITIONS.map(dynamicCategoryLandingPage);

export const CATEGORY_LANDING_PAGES = [
  MEN_FASHION_LANDING,
  landingPage({
    categoryId: "handmade-products",
    folder: "handmade",
    route: "/handmade-products",
    navLabel: "HANDMADE",
    title: "Handmade Products",
    groupId: "handmade-products",
    browseGroupIds: ["handmade-products"],
    productGroupIds: [],
    hero: {
      eyebrow: "Made by hand. Made with heart.",
      title: "Discover Handmade Products",
      subtitle: "Traditional craft, local creativity.",
      description: "Explore paintings, pottery, wooden crafts, bags, jewellery, decor and thoughtful gifts from local makers.",
    },
    heroSources: [
      { path: "local-handmade-products/pattachitra-painting.webp", alt: "Handmade painting" },
      { path: "local-handmade-products/terracotta-pottery.webp", alt: "Terracotta pottery" },
      { path: "local-handmade-products/wooden-handicraft.webp", alt: "Wooden handicraft" },
    ],
    sections: handmadeSections,
    heroPaths: [
      "/images/products/local-handmade-products/pattachitra-painting.webp",
      "/images/products/local-handmade-products/terracotta-pottery.webp",
      "/images/products/local-handmade-products/wooden-handicraft.webp",
    ],
    viewAllLabel: "Explore Handmade Products",
    kind: "handmade",
  }),
  landingPage({
    categoryId: "fashion-women",
    folder: "women",
    route: "/women",
    navLabel: "WOMEN",
    title: "Women's Fashion",
    groupId: "womens-fashion",
    productGroupIds: ["womens-fashion"],
    hero: {
      eyebrow: "Discover elegance. Express your style.",
      title: "The Women's Collection",
      subtitle: "Find pieces that feel like you.",
      description: "Explore ethnic wear, contemporary essentials and accessories from local businesses.",
    },
    heroSources: [
      { path: "fashion-women/silk-saree.webp", alt: "Model wearing a silk saree" },
      { path: "fashion-women/cotton-kurti.webp", alt: "Model wearing a printed kurti" },
      { path: "fashion-women/long-gown.webp", alt: "Model wearing a women's gown" },
    ],
    sections: womenSections,
    viewAllLabel: "View All Women's Products",
  }),
  landingPage({
    categoryId: "kids-baby",
    folder: "kids",
    route: "/kids",
    navLabel: "KIDS",
    title: "Kids, Baby & Toys",
    groupId: "kids-baby-toys",
    productGroupIds: ["kids-baby-toys"],
    hero: {
      eyebrow: "Big smiles. Little discoveries.",
      title: "Little Stars Collection",
      subtitle: "Everyday essentials for growing minds.",
      description: "Find kidswear, baby care, school supplies and playful discoveries from local sellers.",
    },
    heroSources: [
      { path: "kids-baby/baby-cotton-romper.webp", alt: "Baby wearing a cotton romper" },
      { path: "kids-baby/girls-party-frock.webp", alt: "Child wearing a party dress" },
      { path: "toys-games/educational-toys.webp", alt: "Colourful educational toys" },
    ],
    sections: kidsSections,
    viewAllLabel: "View All Kids, Baby & Toys",
  }),
  landingPage({
    categoryId: "home-furniture",
    folder: "home",
    route: "/home-living",
    navLabel: "HOME",
    title: "Home, Kitchen & Furniture",
    groupId: "home-kitchen-furniture",
    productGroupIds: ["home-kitchen-furniture"],
    hero: {
      eyebrow: "Beautiful spaces. Everyday essentials.",
      title: "Make Your House a Home",
      subtitle: "Thoughtful finds for every room.",
      description: "Explore furniture and kitchen essentials from neighbourhood businesses.",
    },
    heroSources: [
      { path: "home-furniture/wooden-sofa-set.webp", alt: "Warm living room with a wooden sofa set" },
      { path: "kitchen/pressure-cooker.webp", alt: "Stainless steel pressure cooker" },
      { path: "home-furniture/living-room-carpet.webp", alt: "Living room carpet" },
    ],
    sections: homeSections,
    viewAllLabel: "View All Home Products",
  }),
  landingPage({
    categoryId: "beauty-personal-care",
    folder: "beauty",
    route: "/beauty",
    navLabel: "BEAUTY",
    title: "Beauty & Personal Care",
    groupId: "beauty-personal-care",
    productGroupIds: ["beauty-personal-care"],
    hero: {
      eyebrow: "Care for yourself. Discover local goodness.",
      title: "Beauty in Every Day",
      subtitle: "Everyday care, thoughtfully chosen.",
      description: "Browse skincare, hair care and makeup from local businesses.",
    },
    heroSources: [
      { path: "beauty-personal-care/matte-lipstick.webp", alt: "Matte lipstick" },
      { path: "beauty-personal-care/aloe-vera-face-wash.webp", alt: "Aloe vera face wash" },
      { path: "beauty-personal-care/body-lotion.webp", alt: "Body lotion" },
    ],
    sections: beautySections,
    viewAllLabel: "View All Beauty Products",
  }),
  landingPage({
    categoryId: "grocery-essentials",
    folder: "grocery",
    route: "/grocery",
    navLabel: "GROCERY",
    title: "Grocery, Food & Nutrition",
    groupId: "grocery-food-nutrition",
    productGroupIds: ["grocery-food-nutrition"],
    hero: {
      eyebrow: "Everyday pantry goodness.",
      title: "From Local Kitchens to Your Home",
      subtitle: "Discover traditional local flavours.",
      description: "Shop pantry staples and everyday grocery favourites from local businesses.",
    },
    heroSources: [
      { path: "organic-rice.jpg", alt: "Organic rice" },
      { path: "indian-spice-selection.jpg", alt: "Indian spices" },
      { path: "organic-honey.jpg", alt: "Organic honey" },
    ],
    sections: grocerySections,
    collectionHeading: "Popular Local Picks",
    viewAllLabel: "View All Grocery Products",
  }),
  landingPage({
    categoryId: "electronics",
    folder: "electronics",
    route: "/electronics",
    navLabel: "ELECTRONICS",
    title: "Electronics & Home Appliances",
    groupId: "electronics",
    browseGroupIds: ["electronics", "tv-home-appliances", "gaming-virtual-reality"],
    productGroupIds: ["electronics", "tv-home-appliances", "gaming-virtual-reality"],
    hero: {
      eyebrow: "Smart technology. Local businesses.",
      title: "Upgrade Your Digital Life",
      subtitle: "Useful technology, close to home.",
      description: "Explore smartphones, computers, audio, home appliances and gaming essentials from local sellers.",
    },
    heroSources: [
      { path: "mobiles/samsung-galaxy-smartphone.webp", alt: "Samsung Galaxy smartphone" },
      { path: "electronics/laptop.webp", alt: "Laptop computer" },
      { path: "electronics/led-smart-tv.webp", alt: "LED smart television" },
    ],
    sections: electronicsSections,
    viewAllLabel: "View All Electronics Products",
  }),
  landingPage({
    categoryId: "footwear",
    folder: "men",
    route: "/footwear",
    navLabel: "FOOTWEAR",
    title: "Footwear",
    groupId: "footwear",
    productGroupIds: ["footwear"],
    hero: {
      eyebrow: "Everyday comfort. Local favourites.",
      title: "Find Your Next Pair",
      subtitle: "Footwear for every step.",
      description: "Browse footwear from local sellers, with styles for adults and kids.",
    },
    heroSources: [
      { path: "footwear/boys-sports-shoes.webp", alt: "Sports shoes" },
      { path: "footwear/cricket-shoes.webp", alt: "Cricket shoes" },
      { path: "footwear/football-boots.webp", alt: "Football boots" },
    ],
    heroPaths: [
      "/images/products/footwear/boys-sports-shoes.webp",
      "/images/products/footwear/mens-casual-sneakers.webp",
      "/images/products/footwear/mens-formal-shoes.webp",
    ],
    sections: [{
      id: "footwear-subcategories",
      eyebrow: "Browse by subcategory",
      title: "Shop Footwear",
      groupId: "footwear",
      items: createSubcategoryItems("footwear", "footwear", "/images/business-categories/footwear.jpg"),
    }],
    viewAllLabel: "Explore All Footwear",
  }),
  landingPage({
    categoryId: "sports-fitness",
    folder: "kids",
    route: "/sports",
    navLabel: "SPORTS",
    title: "Sports & Fitness",
    groupId: "sports-fitness-outdoors",
    productGroupIds: ["sports-fitness-outdoors"],
    hero: {
      eyebrow: "Move more. Shop local.",
      title: "Sports & Fitness",
      subtitle: "Gear up for your next activity.",
      description: "Explore sports, exercise, yoga and outdoor essentials from local sellers.",
    },
    heroSources: [
      { path: "sports-fitness/basketball.webp", alt: "Basketball" },
      { path: "sports-fitness/badminton-set.webp", alt: "Badminton set" },
      { path: "sports-fitness/yoga-mat.webp", alt: "Yoga mat" },
    ],
    sections: [{
      id: "sports-subcategories",
      eyebrow: "Browse by subcategory",
      title: "Shop Sports & Fitness",
      groupId: "sports-fitness-outdoors",
      items: createSubcategoryItems("sports-fitness", "sports-fitness-outdoors", "/images/business-categories/sports-fitness.jpg"),
    }],
    viewAllLabel: "Explore All Sports & Fitness Products",
  }),
  ...DYNAMIC_CATEGORY_LANDING_PAGES,
];

export const CATEGORY_LANDING_ROUTE_BY_NAV_LABEL = Object.fromEntries(
  CATEGORY_LANDING_PAGES.map((page) => [page.navLabel, page.route])
);
CATEGORY_LANDING_ROUTE_BY_NAV_LABEL["HEALTH & WELLNESS"] = "/health-wellness";

export function getCategoryLandingRoute(categoryId) {
  if (categoryId === "health-wellness") return "/health-wellness";
  return CATEGORY_LANDING_PAGES.find((page) => page.categoryId === categoryId)?.route || null;
}
