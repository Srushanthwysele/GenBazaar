import { ANNAPURNA_STEEL_HOUSE_PRICES, createDemoProductDetails, DEMO_PRODUCT_CATALOG, getDemoProductImagePath, getKitchenProductImagePath, getMobileProductImagePath, getElectronicsProductImagePath, getFashionMenProductImagePath, getFashionWomenProductImagePath, getKidsBabyProductImagePath, getHomeFurnitureProductImagePath, getBeautyPersonalCareProductImagePath, getFootwearProductImagePath, getSportsFitnessProductImagePath, getBooksStationeryProductImagePath, getToysGamesProductImagePath, getAutomotiveProductImagePath, getJewelleryAccessoriesProductImagePath, getLocalHandmadeProductImagePath } from "./demoProductCatalog.js";
import { HEALTHCARE_DEMO_PRODUCTS, HEALTHCARE_SUBCATEGORIES, getHealthcareProductImagePath } from "./healthcareCatalog.js";

const definitions = [
  ["mobiles", "Mobiles & Accessories", "Sri Sai Mobiles", ["Smart Mobile Hub", "Balaji Mobile World"], "mobiles", "Mobile phones, accessories and everyday connectivity essentials."],
  ["electronics", "Electronics & Appliances", "Krishna Electronics", ["Digital World"], "electronics", "Useful electronics and home appliances selected for everyday life."],
  ["fashion-men", "Men's Fashion", "Raghava Menswear", ["Royal Mens Collection"], "fashion-men", "Locally curated menswear for work, celebrations and everyday comfort."],
  ["fashion-women", "Women's Fashion", "Bhanu Fashion Stores", ["Anjali Fashion Studio"], "fashion-women", "Sarees, ethnic wear and contemporary styles from local makers."],
  ["kids-baby", "Kids & Baby", "Chinni Kids Corner", ["Little Stars Kids Store"], "kids-baby", "Thoughtful clothing, toys and everyday essentials for little ones."],
  ["home-furniture", "Home & Furniture", "Anu Home Furnishings", ["Miyapur Home Gallery"], "home-furniture", "Furniture, decor and home accents chosen for warm, practical spaces."],
  ["kitchen", "Kitchen & Dining", "Annapurna Kitchenware", ["Sri Krishna Kitchen Mart"], "kitchen", "Cookware, tableware and kitchen essentials for Indian homes."],
  ["beauty-personal-care", "Beauty & Personal Care", "Siri Beauty Store", ["Glow and Grace Beauty"], "beauty-personal-care", "Personal care, beauty and wellness picks from a neighbourhood store."],
  ["grocery-essentials", "Grocery & Essentials", "Lakshmi Enterprises", ["Sri Venkateswara Kirana"], "grocery-essentials", "Pantry staples and daily essentials for the neighbourhood."],
  ["footwear", "Footwear", "Padmavathi Footwear", ["Coastal Walk Footwear"], "footwear", "Traditional styles and reliable everyday footwear for the whole family."],
  ["sports-fitness", "Sports & Fitness", "Arjun Sports House", ["Champion Sports and Fitness"], "sports-fitness", "Sports equipment and fitness essentials for active routines."],
  ["books-stationery", "Books & Stationery", "Vani Books and Stationery", ["Vidya Books and Stationery"], "books-stationery", "Books, notebooks and school supplies from local booksellers."],
  ["toys-games", "Toys & Games", "Bala Toys Corner", ["Happy Kids Toy Store"], "toys-games", "Playful toys, games and creative activities for curious minds."],
  ["automotive", "Automotive", "Surya Auto Accessories", ["DriveWell Auto Accessories"], "automotive", "Vehicle accessories and useful motoring essentials."],
  ["jewellery-accessories", "Jewellery & Accessories", "Kanaka Durga Jewellers", ["Kanaka Jewellery Studio"], "jewellery-accessories", "Traditional jewellery and accessories inspired by local craftsmanship."],
  ["local-handmade-products", "Local & Handmade", "Sri Venkateswara Handicrafts", ["Coastal Handloom and Crafts"], "local-handmade-products", "Handmade crafts, pottery and home accents from independent makers."],
  ["medicines-healthcare", "Medicines & Healthcare", "Demo Local Pharmacy", ["Demo Wellness Supply Store"], "medicines-healthcare", "Fictional demo storefront for sample healthcare accessories and wellness products."],
];

export const HYDERABAD_LOCALITIES = [
  ["Kukatpally", "500072"], ["KPHB", "500085"], ["Madhapur", "500081"], ["Gachibowli", "500032"],
  ["Kondapur", "500084"], ["Jubilee Hills", "500033"], ["Banjara Hills", "500034"], ["Ameerpet", "500016"],
  ["SR Nagar", "500038"], ["Begumpet", "500016"], ["Secunderabad", "500003"], ["Dilsukhnagar", "500060"],
  ["LB Nagar", "500074"], ["Uppal", "500039"], ["Miyapur", "500049"], ["Chandanagar", "500050"],
  ["Abids", "500001"], ["Koti", "500095"], ["Charminar", "500002"], ["Nampally", "500001"],
  ["Mehdipatnam", "500028"], ["Tolichowki", "500008"], ["Manikonda", "500089"], ["Nizampet", "500090"],
  ["Kompally", "500014"], ["Malkajgiri", "500047"], ["ECIL", "500062"], ["Somajiguda", "500082"],
  ["Begum Bazaar", "500012"], ["General Bazaar", "500003"], ["Ranigunj", "500003"], ["Laad Bazaar", "500002"],
  ["Shilparamam", "500081"],
];

// Approximate area centers for local, offline nearest-locality suggestions.
const HYDERABAD_LOCALITY_COORDINATES = {
  Kukatpally: [17.493, 78.399],
  KPHB: [17.485, 78.392],
  Madhapur: [17.448, 78.392],
  Gachibowli: [17.440, 78.349],
  Kondapur: [17.461, 78.356],
  "Jubilee Hills": [17.433, 78.407],
  "Banjara Hills": [17.413, 78.448],
  Ameerpet: [17.438, 78.448],
  "SR Nagar": [17.444, 78.448],
  Begumpet: [17.443, 78.468],
  Secunderabad: [17.440, 78.498],
  Dilsukhnagar: [17.369, 78.525],
  "LB Nagar": [17.346, 78.552],
  Uppal: [17.401, 78.559],
  Miyapur: [17.497, 78.364],
  Chandanagar: [17.494, 78.316],
  Abids: [17.385, 78.475],
  Koti: [17.385, 78.487],
  Charminar: [17.362, 78.475],
  Nampally: [17.391, 78.467],
  Mehdipatnam: [17.394, 78.443],
  Tolichowki: [17.401, 78.416],
  Manikonda: [17.406, 78.373],
  Nizampet: [17.519, 78.385],
  Kompally: [17.540, 78.487],
  Malkajgiri: [17.450, 78.536],
  ECIL: [17.477, 78.555],
  Somajiguda: [17.424, 78.458],
  "Begum Bazaar": [17.384, 78.474],
  "General Bazaar": [17.442, 78.497],
  Ranigunj: [17.438, 78.498],
  "Laad Bazaar": [17.362, 78.475],
  Shilparamam: [17.453, 78.381],
};

const MAX_LOCALITY_MATCH_DISTANCE_KM = 15;

function getDistanceInKm(latitude, longitude, targetLatitude, targetLongitude) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const latitudeDelta = radians(targetLatitude - latitude);
  const longitudeDelta = radians(targetLongitude - longitude);
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(latitude))
    * Math.cos(radians(targetLatitude))
    * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function getNearestHyderabadLocality(latitude, longitude) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  let nearest = null;
  for (const [city, pinCode] of HYDERABAD_LOCALITIES) {
    const coordinates = HYDERABAD_LOCALITY_COORDINATES[city];
    if (!coordinates) continue;

    const distanceKm = getDistanceInKm(latitude, longitude, coordinates[0], coordinates[1]);
    if (!nearest || distanceKm < nearest.distanceKm) {
      nearest = { city, pinCode, distanceKm };
    }
  }

  if (!nearest || nearest.distanceKm > MAX_LOCALITY_MATCH_DISTANCE_KM) return null;
  return { ...nearest, distanceKm: Math.round(nearest.distanceKm * 10) / 10 };
}

const categoryLocalities = {
  mobiles: ["Ameerpet", "Kukatpally", "KPHB", "Secunderabad", "Abids", "Madhapur", "Koti", "Dilsukhnagar", "Begumpet", "LB Nagar", "Mehdipatnam"],
  electronics: ["Ameerpet", "Kukatpally", "Madhapur", "Dilsukhnagar", "Secunderabad", "Begumpet", "Uppal", "LB Nagar", "Abids", "KPHB"],
  "fashion-men": ["Abids", "Koti", "Ameerpet", "Kukatpally", "Secunderabad", "Dilsukhnagar", "Madhapur", "Nampally", "Begumpet", "Banjara Hills"],
  "fashion-women": ["Koti", "Charminar", "Jubilee Hills", "Dilsukhnagar", "Laad Bazaar", "Abids", "Banjara Hills", "Somajiguda", "Ameerpet", "Mehdipatnam"],
  "kids-baby": ["Miyapur", "Kondapur", "Kukatpally", "Gachibowli", "KPHB", "Chandanagar", "Manikonda", "Nizampet", "Uppal", "LB Nagar"],
  "home-furniture": ["Nampally", "Kompally", "Miyapur", "Kukatpally", "Kondapur", "Manikonda", "Chandanagar", "Secunderabad", "LB Nagar", "Uppal"],
  kitchen: ["Begum Bazaar", "General Bazaar", "Koti", "Secunderabad", "Abids", "Malkajgiri", "Uppal", "Kukatpally", "Nampally", "Ameerpet"],
  "beauty-personal-care": ["Banjara Hills", "Jubilee Hills", "Madhapur", "Kondapur", "Somajiguda", "Gachibowli", "Ameerpet", "Manikonda", "Koti", "Begumpet"],
  "grocery-essentials": ["Manikonda", "Nizampet", "Gachibowli", "Chandanagar", "Miyapur", "Kondapur", "Uppal", "Malkajgiri", "LB Nagar", "Kukatpally"],
  footwear: ["Dilsukhnagar", "Koti", "Abids", "Ameerpet", "Charminar", "Secunderabad", "Kukatpally", "Madhapur", "Nampally", "Begumpet"],
  "sports-fitness": ["Gachibowli", "LB Nagar", "Madhapur", "Secunderabad", "Kondapur", "Uppal", "Kukatpally", "Manikonda", "Miyapur", "Somajiguda"],
  "books-stationery": ["Koti", "Abids", "Ameerpet", "Dilsukhnagar", "Nampally", "Secunderabad", "Madhapur", "Kukatpally", "Charminar", "LB Nagar"],
  "toys-games": ["Kondapur", "Kukatpally", "Begum Bazaar", "Secunderabad", "Miyapur", "Dilsukhnagar", "Abids", "Gachibowli", "LB Nagar", "Uppal"],
  automotive: ["Ranigunj", "Uppal", "LB Nagar", "Kukatpally", "Malkajgiri", "Kompally", "ECIL", "Miyapur", "Secunderabad", "Manikonda"],
  "jewellery-accessories": ["Charminar", "Laad Bazaar", "Somajiguda", "General Bazaar", "Koti", "Jubilee Hills", "Banjara Hills", "Abids", "Secunderabad", "Ameerpet"],
  "local-handmade-products": ["Madhapur", "Shilparamam", "Charminar", "Jubilee Hills", "Laad Bazaar", "Banjara Hills", "Somajiguda", "Koti", "Abids", "Mehdipatnam"],
  "medicines-healthcare": ["Ameerpet", "Kukatpally", "Madhapur"],
};

export const FEATURED_SELLER_DETAILS = [
  { categoryId: "mobiles", name: "Balaji Mobiles", ownerName: "Suresh Kumar", image: "/images/featured-sellers/mobiles.jpg" },
  { categoryId: "electronics", name: "Krishna Electronics", ownerName: "Krishna Rao", image: "/images/featured-sellers/electronics.jpg" },
  { categoryId: "fashion-men", name: "Ravi Menswear", ownerName: "Ravi Kumar", image: "/images/featured-sellers/fashion-men.jpg" },
  { categoryId: "fashion-women", name: "Padma Sarees", ownerName: "Padmavathi", image: "/images/featured-sellers/fashion-women.jpg" },
  { categoryId: "kids-baby", name: "Chinnari Kids Wear", ownerName: "Swathi", image: "/images/featured-sellers/kids-baby.jpg" },
  { categoryId: "home-furniture", name: "Srinivasa Furniture", ownerName: "Srinivas", image: "/images/featured-sellers/home-furniture.jpg" },
  { categoryId: "kitchen", name: "Annapurna Steel House", ownerName: "Raghavendra", image: "/images/featured-sellers/kitchen.jpg" },
  { categoryId: "beauty-personal-care", name: "Priya Cosmetics", ownerName: "Priya", image: "/images/featured-sellers/beauty-personal-care.jpg" },
  { categoryId: "grocery-essentials", name: "Ramu Kirana", ownerName: "Ramesh", image: "/images/featured-sellers/grocery-essentials.jpg" },
  { categoryId: "footwear", name: "Ganesh Footwear", ownerName: "Ganesh", image: "/images/featured-sellers/footwear.jpg" },
  { categoryId: "sports-fitness", name: "Victory Sports", ownerName: "Mahesh", image: "/images/featured-sellers/sports-fitness.jpg" },
  { categoryId: "books-stationery", name: "Saraswati Book Stall", ownerName: "Lakshmi", image: "/images/featured-sellers/books-stationery.jpg" },
  { categoryId: "toys-games", name: "Chinnari Toys", ownerName: "Anusha", image: "/images/featured-sellers/toys-games.jpg" },
  { categoryId: "automotive", name: "Raju Auto Spares", ownerName: "Raju", image: "/images/featured-sellers/automotive.jpg" },
  { categoryId: "jewellery-accessories", name: "Lakshmi Jewellers", ownerName: "Venkatesh", image: "/images/featured-sellers/jewellery-accessories.jpg" },
  { categoryId: "local-handmade-products", name: "Telugu Handicrafts", ownerName: "Madhavi", image: "/images/featured-sellers/local-handmade-products.jpg" },
  { categoryId: "medicines-healthcare", name: "Demo Local Pharmacy", ownerName: "Sample storefront", image: HEALTHCARE_SUBCATEGORIES[3].image },
];

const legacyBusinessRouteNames = {
  mobiles: ["Ameerpet Mobile Gallery", "Abids Phone Point", "KPHB Smart Devices", "Secunderabad Mobile Mart", "Kukatpally Connect", "Madhapur Mobile Studio", "Koti Gadget Corner", "Dilsukhnagar Phone House"],
  electronics: ["Secunderabad Appliance Centre", "Kukatpally Digital Hub", "Madhapur Tech House", "Dilsukhnagar Electronics Point", "Ameerpet Home Tech", "Begumpet Gadget Gallery", "Uppal Appliance World", "LB Nagar Digital Store"],
  "fashion-men": ["Abids Classic Menswear", "Koti Style House", "Ameerpet Urban Wear", "Kukatpally Royal Attire", "Secunderabad Mens Studio", "Dilsukhnagar Trendwear", "Madhapur Gentlemen's Closet", "Nampally Heritage Wear"],
  "fashion-women": ["Charminar Zari Boutique", "Koti Silk House", "Jubilee Style Studio", "Dilsukhnagar Saree Centre", "Laad Bazaar Looms", "Abids Ananya Boutique", "Banjara Ethnic Studio", "Somajiguda Fashion House"],
  "kids-baby": ["Kondapur Little Nest", "Miyapur Tiny Tots", "Kukatpally Kids Corner", "Gachibowli Baby & Co.", "KPHB Little Steps", "Chandanagar Junior Store", "Manikonda Baby Bloom", "Nizampet Kids Avenue"],
  "home-furniture": ["Nampally Home Gallery", "Kompally Comfort Living", "Miyapur Furniture House", "Kukatpally Home Studio", "Kondapur Living Space", "Manikonda Decor House", "Chandanagar Furniture Mart", "Secunderabad Home Essentials"],
  kitchen: ["Begum Bazaar Kitchen Mart", "General Bazaar Cookware House", "Koti Dining Studio", "Secunderabad Kitchen Corner", "Abids Tableware Store", "Malkajgiri Cook & Serve", "Uppal Kitchen Essentials", "Kukatpally Home Chef"],
  "beauty-personal-care": ["Jubilee Glow Boutique", "Banjara Beauty Collective", "Madhapur Skin & Care", "Kondapur Beauty Shelf", "Somajiguda Wellness Store", "Gachibowli Glow House", "Ameerpet Hair & Beauty", "Manikonda Care Studio"],
  "grocery-essentials": ["Manikonda Fresh Basket", "Nizampet Daily Needs", "Gachibowli Pantry House", "Chandanagar Grocer", "Miyapur Market Basket", "Kondapur Essentials", "Uppal Fresh Mart", "Malkajgiri Kirana House"],
  footwear: ["Abids Footwear Gallery", "Koti Shoe Centre", "Dilsukhnagar Step House", "Ameerpet Walk Well", "Charminar Footwear Studio", "Secunderabad Shoe Mart", "Kukatpally Comfort Steps", "Madhapur Sole Story"],
  "sports-fitness": ["Gachibowli Active Sports", "LB Nagar Fitness Mart", "Madhapur Play & Train", "Secunderabad Sports Corner", "Kondapur Athlete's Store", "Uppal Fitness House", "Kukatpally Sports Arena", "Manikonda Active Life"],
  "books-stationery": ["Koti Readers' Corner", "Abids Book House", "Ameerpet Study Point", "Dilsukhnagar Paper & Pen", "Nampally Learning Shelf", "Secunderabad Book Nook", "Madhapur Stationery Studio", "Kukatpally Scholar Store"],
  "toys-games": ["Begum Bazaar Play House", "Kukatpally Toy Planet", "Kondapur Little Games", "Secunderabad Happy Play", "Miyapur Toy Box", "Dilsukhnagar Playtime Store", "Abids Wonder Toys", "Gachibowli Young Minds"],
  automotive: ["Ranigunj Auto House", "Uppal Motor Accessories", "LB Nagar Drive Care", "Kukatpally Auto Style", "Malkajgiri Motor Mart", "Kompally Road Ready", "ECIL Auto Essentials", "Miyapur Car & Bike Care"],
  "jewellery-accessories": ["Charminar Ornament House", "Laad Bazaar Pearl Studio", "Somajiguda Jewel Gallery", "General Bazaar Accessories", "Koti Heritage Jewels", "Jubilee Hills Adorn", "Banjara Trinket House", "Abids Gem & Style"],
  "local-handmade-products": ["Shilparamam Artisan House", "Madhapur Makers Market", "Charminar Craft Collective", "Jubilee Handmade Studio", "Laad Bazaar Craft House", "Banjara Loom & Clay", "Somajiguda Artisan Gallery", "Koti Handmade Finds"],
  "medicines-healthcare": ["Ameerpet Sample Pharmacy"],
};

const businessNames = {
  mobiles: ["Sri Sai Mobiles", "Balaji Mobiles", "Ganesh Communications", "Ramesh Mobiles", "Krishna Mobile Shop", "Srinivasa Mobiles", "Suresh Communications", "Venkateswara Mobiles", "Narayana Cell Point", "Lakshmi Mobile Services", "Shankar Communications"],
  electronics: ["Krishna Electronics", "Sri Sai Electronics", "Balaji Electronics", "Raju Electronics", "Lakshmi Home Appliances", "Venkateswara Electronics", "Ganesh Electronics", "Srinivasa Electricals", "Siva Electrical & Electronics", "Rama Electronics"],
  "fashion-men": ["Ravi Menswear", "Brothers Collections", "Sri Ram Garments", "Raju Readymades", "Balaji Menswear", "Krishna Collections", "Sai Garments", "Srinivas Men's Wear", "Venkateswara Menswear", "Lakshmi Readymades"],
  "fashion-women": ["Padma Sarees", "Lakshmi Silks", "Anjali Collections", "Sravani Boutique", "Padmavathi Sarees", "Sri Durga Textiles", "Nandini Fashions", "Vasavi Collections", "Sita Saree House", "Rama Textiles"],
  "kids-baby": ["Chinnari Kids Wear", "Bujji Baby Store", "Little Angels", "Sai Kids Wear", "Happy Baby", "Little Stars", "Ammu Kids Collections", "Chitti Baby Store", "Srinivasa Kids Wear", "Bala Baby Needs"],
  "home-furniture": ["Srinivasa Furniture", "Ramesh Wood Works", "Balaji Furnitures", "Lakshmi Furniture", "Krishna Furniture House", "Ganesh Wood Works", "Sai Home Furnishings", "Venkateswara Furniture", "Annapurna Furnishings", "Raghava Furniture Mart"],
  kitchen: ["Annapurna Steel House", "Lakshmi Steel Palace", "Durga Kitchenware", "Balaji Steel Stores", "Sai Kitchen Stores", "Srinivasa Home Needs", "Ganesh Steel House", "Krishna Kitchenware", "Rama Steel House", "Srinivas Kitchen Needs"],
  "beauty-personal-care": ["Priya Cosmetics", "Sandhya Beauty Store", "Sai Fancy Store", "Lakshmi Cosmetics", "Anjali Beauty Products", "Padma Fancy Stores", "Sravani Cosmetics", "Nandini Beauty Store", "Vasavi Fancy Stores", "Sita Beauty Parlour"],
  "grocery-essentials": ["Ramu Kirana", "Lakshmi General Stores", "Balaji Kirana", "Srinivasa Supermarket", "Ganesh General Stores", "Annapurna Kirana", "Venkateswara Supermarket", "Krishna Provision Store", "Rama General Stores", "Shankar Provision Store"],
  footwear: ["Ganesh Footwear", "Raja Shoe Mart", "Sai Footwear", "Balaji Shoe Store", "Krishna Footwear", "Ravi Shoe Palace", "Srinivasa Footwear", "Lakshmi Footwear", "Venkateswara Footwear", "Srinivas Shoe House"],
  "sports-fitness": ["Victory Sports", "Ravi Sports", "Champion Sports", "Balaji Sports", "Sai Sports Centre", "Krishna Sports Store", "Ganesh Sports", "Ramesh Fitness Store", "Raghava Sports", "Venkateswara Fitness Store"],
  "books-stationery": ["Saraswati Book Stall", "Vidya Book Centre", "Sri Sai Stationery", "Krishna Book Depot", "Lakshmi Book House", "Ganesh Stationery", "Srinivasa Books", "Balaji Book Centre", "Ramu Book Depot", "Saraswati Stationery"],
  "toys-games": ["Chinnari Toys", "Happy Kids", "Balaji Toys", "Ganesh Toys", "Little Stars Toys", "Ammu Toy Store", "Bujji Toys", "Sai Toys and Games", "Raja Toys", "Lakshmi Kids Store"],
  automotive: ["Raju Auto Spares", "Ganesh Motors", "Srinivas Auto Parts", "Balaji Auto Spares", "Krishna Motors", "Sai Bike Accessories", "Ravi Auto Parts", "Venkateswara Auto Stores", "Ramu Auto Spares", "Vasavi Motor Stores"],
  "jewellery-accessories": ["Lakshmi Jewellers", "Padmavathi Jewellers", "Sri Ram Gold", "Balaji Jewellers", "Krishna Jewellers", "Vasavi Jewellery", "Ganesh Jewellers", "Anjali Bangles", "Srinivasa Jewellers", "Ramu Bangles"],
  "local-handmade-products": ["Telugu Handicrafts", "Padma Handlooms", "Sri Kala Crafts", "Lakshmi Handlooms", "Andhra Crafts", "Ammamma Creations", "Sai Handicrafts", "Vasavi Handloom House", "Srinivasa Crafts", "Ravi Handlooms"],
  "medicines-healthcare": ["Demo Local Pharmacy", "Demo Wellness Supply Store", "Demo Care Essentials"],
};

export function getHyderabadLocality(name) {
  return HYDERABAD_LOCALITIES.find(([locality]) => locality.toLocaleLowerCase() === name?.trim().toLocaleLowerCase()) || null;
}

export function getHyderabadLocalityByPin(pinCode) {
  return HYDERABAD_LOCALITIES.find(([, pin]) => pin === pinCode) || null;
}

const subcategories = {
  mobiles: ["Smartphones", "Mobile accessories", "Charging", "Audio"],
  electronics: ["Audio", "Home appliances", "Wearables", "Accessories"],
  "fashion-men": ["Shirts", "Denim", "Everyday wear", "Ethnic wear"],
  "fashion-women": ["Sarees", "Kurtis", "Ethnic wear", "Dresses"],
  "kids-baby": ["Baby clothing", "School essentials", "Baby care", "Kidswear"],
  "home-furniture": ["Furniture", "Lighting", "Home textiles", "Decor"],
  kitchen: ["Cookware", "Kitchen sets", "Appliances", "Tableware"],
  "beauty-personal-care": ["Skincare", "Personal care", "Hair care", "Beauty sets"],
  "grocery-essentials": ["Staples", "Spices", "Pantry", "Dry fruits"],
  footwear: ["Sports shoes", "Sandals", "Slippers", "Casual shoes"],
  "sports-fitness": ["Cricket", "Strength training", "Yoga", "Badminton"],
  "books-stationery": ["Notebooks", "Writing", "Diaries", "Learning"],
  "toys-games": ["Toy vehicles", "Plush toys", "Building toys", "Board games"],
  automotive: ["Riding gear", "Bike accessories", "Car care", "Car accessories"],
  "jewellery-accessories": ["Earrings", "Bangles", "Necklaces", "Bracelets"],
  "local-handmade-products": ["Pottery", "Baskets", "Woodcraft", "Handloom"],
  "medicines-healthcare": HEALTHCARE_SUBCATEGORIES.map(({ name }) => name),
};

const reviewNames = ["Ananya R.", "Kiran M.", "Sowmya P."];
const reviewNotes = [
  "Friendly service and a lovely selection. The demo listing made it easy to browse.",
  "Helpful local store with thoughtful products and a welcoming experience.",
  "Good variety and clear information. Looking forward to visiting again.",
];

function toSlug(value) {
  return value.toLocaleLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function makeBusiness(category, definition, name, legacyRouteName, categoryIndex, businessIndex, locality) {
  const [categoryId, categoryLabel, , , imageId, description] = definition;
  const [district, pincode] = getHyderabadLocality(locality);
  const state = "Telangana";
  const isDemoSeller = businessIndex > 0;
  const id = `${categoryId}-store-${businessIndex + 1}`;
  const imageExtension = imageId === "grocery-essentials" ? "png" : "jpg";
  const image = categoryId === "medicines-healthcare" ? "/images/business-categories/market-fallback.jpg" : `/images/business-categories/${imageId}.${imageExtension}`;
  const slug = toSlug(name);
  const legacySlug = toSlug(legacyRouteName);
  const emailSlug = slug.replace(/-/g, "");
  const featuredSeller = FEATURED_SELLER_DETAILS.find((seller) => seller.categoryId === categoryId && seller.name === name);
  const ownerName = featuredSeller?.ownerName || (businessIndex === 0
    ? ["Sai Kumar", "Krishna Rao", "Raghava Reddy", "Bhanu Priya", "Chinni Devi", "Anu Lakshmi", "Annapurna Rao", "Siri Kumari", "Lakshmi Devi", "Padmavathi", "Arjun Kumar", "Vani Kumari", "Bala Krishna", "Surya Prakash", "Kanaka Durga", "Srinivas Rao"][categoryIndex]
    : ["Ravi Teja", "Madhavi Rao", "Srinivas Naidu"][categoryIndex % 3]);
  const isVerified = categoryId !== "medicines-healthcare" && isDemoSeller && categoryIndex % 4 === 0;

  return {
    id,
    slug,
    legacySlug,
    name,
    categoryId,
    category: category.name,
    categoryLabel,
    description: businessIndex === 0 ? description : `${description} This sample storefront represents ${name}, a fictional local business.`,
    coverImage: image,
    image,
    logo: name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
    ownerName,
    seller: ownerName,
    city: "Hyderabad",
    phone: `+91 XXXXX ${String(categoryIndex * 100 + businessIndex + 1).padStart(5, "0")}`,
    email: `${emailSlug}@example.com`,
    address: `Demo Shop ${categoryIndex + businessIndex + 1}, Market Road, ${district}, Hyderabad, Telangana ${pincode}`,
    district,
    state,
    pincode,
    rating: Number((4.1 + ((categoryIndex * 3 + businessIndex) % 9) * 0.1).toFixed(1)),
    reviewCount: 18 + categoryIndex * 7 + businessIndex * 11,
    isVerified,
    verified: isVerified,
    establishedYear: 2004 + ((categoryIndex + businessIndex * 3) % 18),
    openingHours: {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: businessIndex === 0 ? "09:30" : "10:00",
      closes: businessIndex === 0 ? "20:30" : "21:00",
    },
    deliveryOptions: { localDelivery: true, shipping: true, pickup: true },
    gallery: [image],
    isDemo: true,
    isDemoSeller,
    history: `${name} is a fictional GenBazaar demo storefront created to show how neighbourhood businesses can present their products online.`,
    specializations: subcategories[categoryId],
    services: ["Local delivery", "Store pickup", "Product assistance"],
    policies: ["Demo listing only; availability and policies are sample information.", "Returns and exchanges should be confirmed with the seller."],
    reviews: reviewNames.map((customer, reviewIndex) => ({
      customer,
      rating: Math.max(3, Math.min(5, Math.round(Number((4.2 + ((categoryIndex + reviewIndex) % 8) * 0.1).toFixed(1))))),
      date: ["2026-10-12", "2026-09-24", "2026-08-06"][reviewIndex],
      description: reviewNotes[(categoryIndex + reviewIndex) % reviewNotes.length],
    })),
  };
}

export function createMarketplaceBusinesses(categories) {
  const createdBusinesses = definitions.flatMap((definition, categoryIndex) => {
    const categoryId = definition[0];
    const category = categories.find((item) => item.id === categoryId);
    if (!category) throw new Error(`Missing marketplace category: ${categoryId}`);
    const names = businessNames[categoryId];
    const legacyNames = [definition[2], ...definition[3], ...legacyBusinessRouteNames[categoryId]];
    const localities = categoryLocalities[categoryId];
    if (
      names.length !== legacyNames.length
      || names.length !== localities.length
      || new Set(localities).size !== localities.length
      || localities.some((locality) => !getHyderabadLocality(locality))
    ) {
      throw new Error(`Business names, legacy routes and localities must align for category: ${categoryId}`);
    }
    return names.map((name, businessIndex) =>
      makeBusiness(category, definition, name, legacyNames[businessIndex], categoryIndex, businessIndex, localities[businessIndex])
    );
  });
  const ids = new Set(createdBusinesses.map((business) => business.id));
  const slugs = new Set(createdBusinesses.map((business) => business.slug));
  const legacySlugs = new Set(createdBusinesses.map((business) => business.legacySlug));
  const names = new Set(createdBusinesses.map((business) => business.name.toLocaleLowerCase()));
  if ([ids, slugs, legacySlugs, names].some((values) => values.size !== createdBusinesses.length)) {
    throw new Error("Marketplace business IDs, names and slugs must be unique.");
  }
  return createdBusinesses;
}

export function createBusinessCatalog(businesses, existingProducts, demoProducts) {
  return businesses.flatMap((business, businessIndex) => {
    const seenNames = new Set();
    const isAnnapurnaKitchen = business.name === "Annapurna Steel House" && business.categoryId === "kitchen";
    const seenName = (name) => name.trim().toLocaleLowerCase();
    const addKnownName = (name) => seenNames.add(seenName(name));
    const kitchenPrice = (product) => {
      if (!isAnnapurnaKitchen) return product.price;
      const exactName = Object.keys(ANNAPURNA_STEEL_HOUSE_PRICES)
        .find((name) => seenName(name) === seenName(product.name));
      return exactName ? ANNAPURNA_STEEL_HOUSE_PRICES[exactName] : product.price;
    };
    const enrichExisting = (product, index, imagePending = false) => {
      const healthcareProduct = business.categoryId === "medicines-healthcare"
        ? HEALTHCARE_DEMO_PRODUCTS.find((item) => item.name === product.name)
        : null;
      const stock = Number.isFinite(product.stock) ? product.stock : healthcareProduct?.prescriptionRequired ? healthcareProduct.stock : index === 2 ? 0 : 6 + index * 3;
      const defaults = createDemoProductDetails(business.categoryId, product.name, index, businessIndex, business);
      const isKidsClothing = business.categoryId === "kids-baby" && /romper|clothing set|jeans|frock|kurta|nightwear|raincoat|shorts|sweatshirt|leggings|party shirt|kids'.*t-shirt|t-shirt|socks|swaddle/i.test(product.name);
      const isFashionCategory = ["fashion-men", "fashion-women"].includes(business.categoryId) || isKidsClothing;
      const catalogImage = getKitchenProductImagePath(business.categoryId, product.name)
        || getMobileProductImagePath(business.categoryId, product.name)
        || getElectronicsProductImagePath(business.categoryId, product.name)
        || getFashionMenProductImagePath(business.categoryId, product.name)
        || getFashionWomenProductImagePath(business.categoryId, product.name)
        || getKidsBabyProductImagePath(business.categoryId, product.name)
        || getHomeFurnitureProductImagePath(business.categoryId, product.name)
        || getBeautyPersonalCareProductImagePath(business.categoryId, product.name)
        || getFootwearProductImagePath(business.categoryId, product.name)
        || getSportsFitnessProductImagePath(business.categoryId, product.name)
        || getBooksStationeryProductImagePath(business.categoryId, product.name)
        || getToysGamesProductImagePath(business.categoryId, product.name)
        || getAutomotiveProductImagePath(business.categoryId, product.name)
        || getJewelleryAccessoriesProductImagePath(business.categoryId, product.name)
        || getLocalHandmadeProductImagePath(business.categoryId, product.name)
        || getHealthcareProductImagePath(business.categoryId, product.name);
      addKnownName(product.name);
      return {
        ...product,
        price: healthcareProduct?.price ?? kitchenPrice(product),
        originalPrice: healthcareProduct?.originalPrice || product.originalPrice || Math.ceil(product.price * 1.2),
        seller: business.name,
        sellerId: business.id,
        businessId: business.id,
        sellerSlug: business.slug,
        category: business.category,
        categoryId: business.categoryId,
        image: catalogImage || (imagePending ? null : product.image || business.image),
        photoPath: imagePending
          ? getDemoProductImagePath(business.categoryId, business.id, product.name)
          : product.photoPath || null,
        description: isFashionCategory ? defaults.description : (product.description || `${product.name}, selected by ${business.name}. This is a fictional demo listing.`),
        subcategory: healthcareProduct?.subcategory || product.subcategory || business.specializations[index % business.specializations.length],
        stock,
        inStock: product.inStock ?? stock > 0,
        availability: stock > 0 ? "in_stock" : "out_of_stock",
        brand: product.brand || defaults.brand,
        additionalImages: product.additionalImages || [],
        specifications: isFashionCategory ? defaults.specifications : (product.specifications && Object.keys(product.specifications).length ? product.specifications : defaults.specifications),
        variants: isFashionCategory ? defaults.variants : (product.variants?.length ? product.variants : defaults.variants),
        options: isFashionCategory ? defaults.options : (product.options || defaults.options),
        ...(isFashionCategory ? {
          fashionSizeChart: defaults.fashionSizeChart,
          packageContents: defaults.packageContents,
          washCare: defaults.washCare,
          isDemoCatalogueMetadata: true,
        } : {}),
        rating: product.rating || business.rating,
        ratingCount: product.ratingCount || business.reviewCount,
        city: business.city,
        district: business.district,
        state: business.state,
        pinCode: business.pincode,
        productUrl: `/product/${product.id}`,
        imagePending: imagePending && !catalogImage,
        isDemoListing: true,
        ...(business.categoryId === "medicines-healthcare" ? {
          isHealthcareDemo: true,
          isMedicine: healthcareProduct?.subcategory === "Non-Prescription Medicines" || healthcareProduct?.prescriptionRequired === true,
          prescriptionRequired: healthcareProduct?.prescriptionRequired === true,
          classificationSource: healthcareProduct?.classificationSource || "Non-medicine demo accessory classification",
          manufacturer: healthcareProduct?.manufacturer || "Fictional demo maker",
          saleRestrictions: healthcareProduct?.saleRestrictions || ["Demo sample only", "Pharmacy unverified"],
          sellerVerificationStatus: "unverified_demo",
          demoOnly: true,
        } : {}),
      };
    };

    const isDemoRxProduct = (product) => business.categoryId === "medicines-healthcare" && product.name === "Demo-Rx Medicine";
    const existing = existingProducts
      .filter((product) => product.seller === business.name && (!isDemoRxProduct(product) || business.name === "Demo Local Pharmacy"))
      .map((product, index) => enrichExisting(product, index, true));
    const featured = demoProducts
      .filter((product) => product.seller === business.name && (!isDemoRxProduct(product) || business.name === "Demo Local Pharmacy"))
      .map((product, index) => enrichExisting(product, index));
    const establishedProducts = [...existing, ...featured];
    const legacyTemplates = demoProducts
      .filter((product) => product.category === business.category)
      .filter((product) => !isDemoRxProduct(product) || business.name === "Demo Local Pharmacy")
      .slice(0, Math.max(0, 4 - establishedProducts.length));
    const legacyGenerated = legacyTemplates.map((template, index) => {
      const product = {
        ...template,
        id: 1001 + businessIndex * 4 + index,
      };
      return enrichExisting(product, establishedProducts.length + index, true);
    });

    const catalog = DEMO_PRODUCT_CATALOG[business.categoryId];
    if (!catalog) throw new Error(`Missing product catalogue for category: ${business.categoryId}`);
    const referenceProducts = isAnnapurnaKitchen ? catalog.products.slice(0, 20) : catalog.products;
    const startIndex = isAnnapurnaKitchen ? 0 : (businessIndex * 3) % referenceProducts.length;
    const rotatedProducts = referenceProducts.map((_, index) =>
      referenceProducts[(startIndex + index) % referenceProducts.length]
    );
    const generated = [];
    const currentCount = establishedProducts.length + legacyGenerated.length;

    for (let catalogIndex = 0; catalogIndex < rotatedProducts.length && currentCount + generated.length < 20; catalogIndex += 1) {
      const name = rotatedProducts[catalogIndex];
      if (seenNames.has(seenName(name))) continue;
      if (business.categoryId === "medicines-healthcare" && name === "Demo-Rx Medicine" && business.name !== "Demo Local Pharmacy") continue;

      const product = createDemoProductDetails(
        business.categoryId,
        name,
        catalogIndex,
        businessIndex,
        business
      );
      if (isAnnapurnaKitchen) {
        const exactPrice = ANNAPURNA_STEEL_HOUSE_PRICES[name];
        if (exactPrice) {
          product.price = exactPrice;
          product.originalPrice = Math.ceil(exactPrice * 1.2);
          product.formattedPrice = `₹${exactPrice.toLocaleString("en-IN")}`;
        }
      }

      const id = 100000 + businessIndex * 100 + catalogIndex;
      product.id = id;
      product.productUrl = `/product/${id}`;
      product.city = business.city;
      product.district = business.district;
      product.state = business.state;
      product.pinCode = business.pincode;
      generated.push(product);
      addKnownName(name);
    }

    const products = [...establishedProducts, ...legacyGenerated, ...generated];
    if (products.length < 20) {
      throw new Error(`Expected at least 20 unique products for demo seller "${business.name}".`);
    }
    return products;
  });
}
