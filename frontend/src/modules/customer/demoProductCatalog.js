import { HEALTHCARE_CATEGORY_NAME, HEALTHCARE_DEMO_PRODUCTS, getHealthcareProduct, getHealthcareProductImagePath } from "./healthcareCatalog.js";
import { createFashionMetadata } from "./fashionCatalogueMetadata.js";
import { formatCurrency } from "../../utils/formatCurrency.js";

export const DEMO_PRODUCT_CATALOG = {
  mobiles: {
    category: "Mobiles",
    products: [
      "Samsung Galaxy Smartphone", "Apple iPhone", "OnePlus Smartphone", "Redmi Smartphone", "Realme Smartphone",
      "Vivo Smartphone", "OPPO Smartphone", "Motorola Smartphone", "Nothing Phone", "POCO Smartphone",
      "Google Pixel Smartphone", "iQOO Smartphone", "Nokia Feature Phone", "Lava Smartphone", "Infinix Smartphone",
      "Tecno Smartphone", "Foldable Smartphone", "Gaming Smartphone", "Budget 5G Smartphone", "Refurbished Smartphone",
      "4G VoLTE Smartphone", "256 GB 5G Smartphone", "Dual-SIM Android Smartphone", "Compact Android Smartphone",
      "Long-Battery Smartphone", "AMOLED Display Smartphone", "5G Smartphone with OIS Camera", "Entry-Level Android Smartphone",
      "Senior-Friendly Feature Phone", "Refurbished Flagship Smartphone",
    ],
  },
  electronics: {
    category: "Electronics",
    products: [
      "Wireless Earbuds", "Bluetooth Speaker", "Smartwatch", "Power Bank", "Wireless Headphones",
      "Gaming Keyboard", "Wireless Mouse", "LED Smart TV", "Laptop", "Tablet",
      "Digital Camera", "Wi-Fi Router", "USB Flash Drive", "External Hard Drive", "Computer Monitor",
      "Portable Projector", "CCTV Camera", "Soundbar", "USB Charging Cable", "Fast Charging Adapter",
      "USB-C Hub", "Laptop Cooling Pad", "HDMI Cable", "Smart Plug", "Surge Protector",
      "Webcam", "USB Microphone", "Gaming Headset", "Portable SSD", "Laptop Stand",
      "Desktop Computer", "Printer", "Refrigerator", "Washing Machine", "Air Conditioner",
      "Protective Phone Case", "Gaming Console", "VR Headset", "Open-Box Electronics Bundle",
    ],
  },
  "fashion-men": {
    category: "Fashion - Men",
    products: [
      "Cotton Casual Shirt", "Formal Shirt", "Polo T-Shirt", "Printed T-Shirt", "Slim Fit Jeans",
      "Regular Fit Jeans", "Cargo Pants", "Formal Trousers", "Cotton Shorts", "Hooded Sweatshirt",
      "Denim Jacket", "Men's Kurta", "Kurta Pajama Set", "Traditional Sherwani", "Men's Blazer",
      "Tracksuit", "Checked Shirt", "Linen Shirt", "Jogger Pants", "Sleeveless Jacket",
      "Cotton Printed Kurta", "Oxford Casual Shirt", "Linen Blend Trousers", "Men's Ethnic Jacket", "Checked Casual Shirt",
      "Graphic T-Shirt", "Winter Sweater", "Sleeveless Nehru Jacket", "Chino Trousers", "Wedding Waistcoat",
      "Men's Innerwear Set",
    ],
  },
  "fashion-women": {
    category: "Fashion - Women",
    products: [
      "Cotton Kurti", "Anarkali Kurti", "Printed Kurti", "Silk Saree", "Cotton Saree",
      "Linen Saree", "Chiffon Saree", "Designer Blouse", "Palazzo Pants", "Leggings",
      "Salwar Suit", "Churidar Set", "Embroidered Dupatta", "Long Gown", "Maxi Dress",
      "Designer Lehenga", "Embroidered Kurti", "Co-ord Set", "Women's Casual Top", "Ethnic Skirt",
      "Cotton Anarkali Suit", "Printed Georgette Saree", "Embroidered Salwar Suit", "Linen Co-ord Set", "Women's Tunic Top",
      "Party Wear Gown", "Cotton Palazzo Set", "Chikankari Kurti", "Festive Blouse", "Printed Maxi Dress",
      "Women's Shirt", "Women's Jeans", "Women's Trousers", "Women's Nightwear Set",
      "Women's Lingerie Set", "Women's Sportswear Set",
    ],
  },
  "kids-baby": {
    category: "Kids & Baby",
    products: [
      "Baby Cotton Romper", "Newborn Clothing Set", "Baby Blanket", "Baby Feeding Bottle", "Baby Bib Set",
      "Baby Stroller", "Baby Carrier", "Baby Diaper Bag", "Baby Bath Tub", "Baby Towel",
      "Kids' T-Shirt", "Kids' Denim Jeans", "Girls' Party Frock", "Boys' Traditional Kurta", "Kids' Nightwear",
      "Baby Socks", "Baby Muslin Swaddle", "Kids' Raincoat", "Baby High Chair", "Baby Cradle",
      "Baby Hooded Towel", "Toddler Cotton Shorts", "Kids' School Backpack", "Baby Teething Toy", "Kids' Sweatshirt",
      "Girls' Cotton Leggings", "Boys' Party Shirt", "Infant Crib Sheet", "Kids' Water Bottle", "Baby Care Gift Set",
      "Girls' Ethnic Dress", "Baby Diapers",
    ],
  },
  "home-furniture": {
    category: "Home & Furniture",
    products: [
      "Wooden Sofa Set", "Coffee Table", "Wooden Dining Table", "Office Chair", "Study Table",
      "Wooden Bookshelf", "Queen Size Bed", "Bedside Table", "Wooden Wardrobe", "Shoe Rack",
      "TV Unit", "Wall Mounted Shelf", "Bean Bag", "Floor Lamp", "Decorative Wall Mirror",
      "Cotton Curtains", "Cushion Cover Set", "Living Room Carpet", "Folding Chair", "Wooden Storage Cabinet",
      "Modular Storage Shelf", "Wooden Dining Bench", "Upholstered Armchair", "Bedside Lamp", "Entryway Console Table",
      "Dining Chair Set", "Decorative Throw Blanket", "Storage Ottoman", "Wooden Sideboard", "Bamboo Laundry Basket",
      "Cotton Bedsheet Set", "Bath Towel Set", "Bathroom Accessories Set",
    ],
  },
  kitchen: {
    category: "Kitchen",
    products: [
      "Pressure Cooker", "Cookware Set", "Mixer Grinder", "Stainless Steel Utensils", "Stainless Steel Dinner Set",
      "Stainless Steel Water Bottle", "Stainless Steel Lunch Box", "Non-Stick Frying Pan", "Stainless Steel Idli Maker", "Stainless Steel Kadai",
      "Tea Saucepan", "Stainless Steel Plates", "Stainless Steel Glasses", "Kitchen Storage Containers", "Stainless Steel Cutlery Set",
      "Stainless Steel Water Jug", "Vegetable Steamer", "Kitchen Strainer", "Stainless Steel Serving Bowls", "Stainless Steel Tiffin Carrier",
      "Cast Iron Tawa", "Ceramic Dinner Plate Set", "Airtight Spice Jar Set", "Stainless Steel Pressure Pan", "Electric Rice Cooker",
      "Glass Mixing Bowl Set", "Kitchen Knife Set", "Chopping Board", "Insulated Casserole", "Stainless Steel Colander",
    ],
  },
  "beauty-personal-care": {
    category: "Beauty & Personal Care",
    products: [
      "Aloe Vera Face Wash", "Herbal Shampoo", "Hair Conditioner", "Coconut Hair Oil", "Vitamin C Face Serum",
      "Moisturizing Face Cream", "Sunscreen Lotion", "Herbal Bath Soap", "Body Lotion",
      "Lip Balm", "Matte Lipstick", "Kajal Pencil", "Compact Powder", "Makeup Brush Set",
      "Rose Water Toner", "Face Scrub", "Hair Comb Set", "Beard Grooming Kit", "Nail Polish Set",
      "Neem Face Cleanser", "Hyaluronic Acid Serum", "Aloe Moisturizer", "Herbal Hair Mask", "Anti-Dandruff Shampoo",
      "Body Wash", "SPF 50 Sunscreen", "Hand Cream", "Sheet Face Mask Pack", "Hair Styling Brush",
      "Liquid Foundation",                   "Perfume", "Deodorant Spray", "Shaving Essentials Kit",
    ],
  },
  "grocery-essentials": {
    category: "Grocery & Essentials",
    products: [
      "Basmati Rice", "Whole Wheat Atta", "Toor Dal", "Moong Dal", "Cold Pressed Groundnut Oil",
      "Pure Cow Ghee", "Organic Jaggery", "Turmeric Powder", "Red Chilli Powder", "Coriander Powder",
      "Natural Honey", "Mixed Dry Fruits",
      "Sona Masoori Rice", "Chana Dal", "Organic Turmeric Powder", "Cold-Pressed Sesame Oil", "Millet Flour",
      "Roasted Peanuts", "Organic Green Tea", "Filter Coffee Powder", "Whole Spices Combo", "Ragi Papad",
      "Local Bakery Selection", "Chocolate Assortment", "Fresh Produce Basket",
      "Homemade Mango Pickle", "Homemade Lemon Pickle", "Homemade Masala Powder", "Idli Podi",
    ],
  },
  footwear: {
    category: "Footwear",
    products: [
      "Men's Casual Sneakers", "Women's Casual Sneakers", "Running Shoes", "Men's Formal Shoes", "Women's Sandals",
      "Men's Sandals", "Kolhapuri Chappals", "Traditional Juttis", "Flip-Flops", "Women's Flats",
      "Block Heels", "Wedge Sandals", "Ballet Flats", "Men's Loafers", "Slip-On Shoes",
      "Sports Shoes", "House Slippers", "Kids' Sandals", "Kids' Sneakers", "Ethnic Mojaris",
      "Canvas Walking Shoes", "Leather Derby Shoes", "Women's Ballet Flats", "Cushioned Running Shoes", "Kids' School Shoes",
      "Traditional Kolhapuri Sandals", "Waterproof Rain Boots", "Men's Driving Loafers", "Slip-Resistant Work Shoes", "Women's Ethnic Flats",
    ],
  },
  "sports-fitness": {
    category: "Sports & Fitness",
    products: [
      "Cricket Bat", "Cricket Tennis Ball", "Cricket Kit Bag", "Football", "Basketball",
      "Volleyball", "Badminton Racket", "Badminton Shuttlecock Set", "Tennis Racket", "Yoga Mat",
      "Adjustable Dumbbell Set", "Resistance Bands", "Skipping Rope", "Exercise Cycle", "Kettlebell",
      "Push-Up Board", "Gym Gloves", "Foam Roller", "Sports Water Bottle", "Fitness Gym Bag",
      "Football Training Cones", "Cricket Batting Gloves", "Adjustable Kettlebell", "Yoga Block Pair", "Resistance Tube Set",
      "Table Tennis Paddle", "Badminton Net Set", "Cycling Helmet", "Fitness Tracker", "Gym Training Bench",
      "Men's Backpack", "Travel Bag",
    ],
  },
  "books-stationery": {
    category: "Books & Stationery",
    products: [
      "English Grammar Book", "General Knowledge Book", "Mathematics Practice Book", "Children's Storybook", "Telugu Storybook",
      "Hindi Learning Book", "Personal Development Book", "Competitive Exam Preparation Book", "Spiral Notebook", "Hardcover Diary",
      "Drawing Book", "Ballpoint Pen Set", "Gel Pen Set", "Pencil Box", "Geometry Box",
      "Watercolor Paint Set", "Colored Pencil Set", "Highlighter Set", "Desk Organizer", "A4 Printing Paper",
      "Telugu Grammar Workbook", "Children's Drawing Pad", "Exam Revision Guide", "Ruled A5 Notebook", "Fountain Pen",
      "Origami Paper Set", "Science Activity Book", "Premium Sketchbook", "Sticky Note Set", "School Art Supply Kit",
    ],
  },
  "toys-games": {
    category: "Toys & Games",
    products: [
      "Remote Control Car", "Teddy Bear", "Building Blocks Set", "Wooden Puzzle", "Chess Board",
      "Carrom Board", "Ludo Board Game", "Rubik's Cube", "Toy Train Set", "Toy Kitchen Set",
      "Doll House", "Action Figure", "Educational Flash Cards", "Magnetic Drawing Board", "Kids' Doctor Play Set",
      "Dinosaur Toy Set", "Musical Keyboard Toy", "Toy Construction Truck", "Wooden Stacking Rings", "Jigsaw Puzzle",
      "Wooden Train Track Set", "Plush Animal Toy", "STEM Building Kit", "Family Card Game", "Toy Kitchen Accessories Set",
      "Remote Control Helicopter", "Shape Sorting Cube", "Outdoor Bubble Machine", "Children's Art Easel", "Pretend Grocery Store Set",
    ],
  },
  automotive: {
    category: "Automotive",
    products: [
      "Car Mobile Holder", "Car USB Charger", "Car Seat Cover", "Car Floor Mat Set", "Car Steering Wheel Cover",
      "Car Dashboard Organizer", "Car Cleaning Kit", "Microfiber Cleaning Cloth", "Car Air Freshener", "Portable Tyre Inflator",
      "Digital Tyre Pressure Gauge", "Motorcycle Helmet", "Riding Gloves", "Motorcycle Seat Cover", "Motorcycle Body Cover",
      "Car Body Cover", "Windshield Wiper Blades", "Car Vacuum Cleaner", "Motorcycle Tank Bag", "Car Sunshade",
      "Motorcycle Phone Mount", "Car Emergency Toolkit", "Rechargeable Jump Starter", "Dashboard Phone Holder", "Motorcycle Chain Lubricant",
      "Car Seat Organizer", "Portable Car Vacuum", "Rainproof Bike Cover", "Car Trunk Organizer", "LED Headlight Bulb Set",
    ],
  },
  "jewellery-accessories": {
    category: "Jewellery & Accessories",
    products: [
      "Gold-Plated Necklace", "Pearl Necklace", "Oxidised Necklace", "Jhumka Earrings", "Stud Earrings",
      "Hoop Earrings", "Chandbali Earrings", "Traditional Bangles", "Silver-Plated Bracelet", "Beaded Bracelet",
      "Adjustable Ring", "Silver Anklets", "Maang Tikka", "Traditional Nose Pin", "Decorative Hair Clips",
      "Pendant Necklace", "Temple Jewellery Set", "Kundan Jewellery Set", "Beaded Necklace",
      "Kundan Pendant Set", "Pearl Stud Earrings", "Oxidised Silver Ring", "Gold-Plated Bangle Set", "Beaded Anklet",
      "Temple Pendant Necklace", "Hair Accessory Set", "Minimalist Bracelet", "Bridal Earring Set", "Handmade Bead Earrings",
      "Analog Watch", "Women's Sling Bag", "Women's Sunglasses",
    ],
  },
  "local-handmade-products": {
    category: "Local & Handmade Products",
    products: [
      "Homemade Scented Candles", "Handmade Herbal Soap", "Wooden Photo Frame", "Macrame Wall Hanging", "Handmade Greeting Cards",
      "Hand-Painted Decorative Vase", "Resin Keychain", "Handmade Gift Box", "Crochet Handbag", "Handmade Jute Basket",
      "Terracotta Pot", "Hand-Painted Diyas", "Handmade Dream Catcher", "Handmade Wall Clock", "Embroidered Cushion Cover",
      "Wooden Coaster Set", "Handmade Notebook", "Resin Art Tray", "Handmade Decorative Lantern", "Handmade Flower Bouquet",
      "Handwoven Cotton Table Runner", "Handcrafted Wooden Bowl", "Terracotta Planter Set", "Hand-Block-Printed Tote Bag", "Crochet Table Mat Set",
      "Hand-Painted Ceramic Mug", "Natural Soy Candle Set", "Handwoven Jute Doormat", "Brass Decorative Diya", "Handcrafted Paper Journal",
      "Pet Care Kit",
    ],
  },
  "health-wellness": {
    category: HEALTHCARE_CATEGORY_NAME,
    products: HEALTHCARE_DEMO_PRODUCTS.map(({ name }) => name),
  },
};

export const ANNAPURNA_STEEL_HOUSE_PRICES = {
  "Pressure Cooker": 1499,
  "Cookware Set": 2499,
  "Mixer Grinder": 3299,
  "Stainless Steel Utensils": 899,
  "Stainless Steel Dinner Set": 1899,
  "Stainless Steel Water Bottle": 499,
  "Stainless Steel Lunch Box": 599,
  "Non-Stick Frying Pan": 799,
  "Stainless Steel Idli Maker": 1199,
  "Stainless Steel Kadai": 949,
  "Tea Saucepan": 399,
  "Stainless Steel Plates": 349,
  "Stainless Steel Glasses": 299,
  "Kitchen Storage Containers": 699,
  "Stainless Steel Cutlery Set": 449,
  "Stainless Steel Water Jug": 599,
  "Vegetable Steamer": 999,
  "Kitchen Strainer": 249,
  "Stainless Steel Serving Bowls": 549,
  "Stainless Steel Tiffin Carrier": 749,
};

const CATEGORY_PRICE_GUIDES = {
  mobiles: [11999, 700],
  electronics: [2499, 500],
  "fashion-men": [899, 100],
  "fashion-women": [1299, 150],
  "kids-baby": [699, 100],
  "home-furniture": [2499, 350],
  kitchen: [699, 100],
  "beauty-personal-care": [299, 50],
  "grocery-essentials": [199, 25],
  footwear: [999, 100],
  "sports-fitness": [999, 200],
  "books-stationery": [199, 30],
  "toys-games": [499, 75],
  automotive: [599, 100],
  "jewellery-accessories": [499, 100],
  "health-wellness": [299, 50],
};

const PRICE_OVERRIDES = [
  [/^Apple iPhone/i, 69999], [/^Samsung Galaxy/i, 24999], [/^Google Pixel/i, 39999],
  [/^OnePlus/i, 29999], [/^Nothing Phone/i, 24999], [/^iQOO/i, 24999],
  [/^Redmi/i, 12999], [/^Realme/i, 11999], [/^Vivo/i, 17999], [/^OPPO/i, 18999],
  [/^Motorola/i, 15999], [/^POCO/i, 16999], [/^Lava/i, 9999], [/^Infinix/i, 11999], [/^Tecno/i, 10999],
  [/foldable smartphone/i, 89999], [/gaming smartphone/i, 44999], [/refurbished.*smartphone/i, 9999],
  [/feature phone/i, 1799], [/budget 5g/i, 8999], [/smartphone/i, 14999],
  [/^laptop$/i, 49999], [/smart tv/i, 32999], [/digital camera/i, 34999], [/computer monitor/i, 13999],
  [/portable projector/i, 18999], [/external hard drive|portable ssd/i, 4999], [/tablet/i, 21999],
  [/usb flash drive|charging cable|hdmi cable|fast charging adapter/i, 499],
  [/wooden sofa|queen size bed|wooden wardrobe|wooden dining table/i, 24999],
  [/office chair|study table|wooden bookshelf|wooden storage cabinet/i, 6999],
  [/baby stroller|baby high chair|baby cradle/i, 4999],
  [/pure cow ghee/i, 699], [/basmati rice|mixed dry fruits/i, 899],
  [/exercise cycle|gym training bench/i, 14999], [/tennis racket|cricket kit bag/i, 1999],
  [/motorcycle helmet/i, 2499], [/rechargeable jump starter|portable tyre inflator/i, 3499],
  [/traditional sherwani|designer lehenga/i, 7999],
];

const BRAND_PATTERNS = [
  [/^Samsung|Samsung/i, "Samsung"],
  [/^Apple|iPhone/i, "Apple"],
  [/^OnePlus/i, "OnePlus"],
  [/^Redmi/i, "Redmi"],
  [/^Realme/i, "realme"],
  [/^Vivo/i, "vivo"],
  [/^OPPO/i, "OPPO"],
  [/^Motorola/i, "Motorola"],
  [/^Nothing/i, "Nothing"],
  [/^POCO/i, "POCO"],
  [/^Google Pixel/i, "Google"],
  [/^iQOO/i, "iQOO"],
  [/^Nokia/i, "Nokia"],
  [/^Lava/i, "Lava"],
  [/^Infinix/i, "Infinix"],
  [/^Tecno/i, "TECNO"],
];

const MATERIALS = {
  mobiles: "Glass and aluminium composite",
  electronics: "Electronics-grade components",
  "fashion-men": "Cotton-blend fabric",
  "fashion-women": "Woven textile",
  "kids-baby": "Soft, child-friendly fabric",
  "home-furniture": "Finished wood or durable upholstery",
  kitchen: "Food-safe kitchen-grade material",
  "beauty-personal-care": "Personal care formula",
  "grocery-essentials": "Food-grade sealed packaging",
  footwear: "Durable synthetic or leather upper",
  "sports-fitness": "Sports-grade materials",
  "books-stationery": "Paper and stationery materials",
  "toys-games": "Child-safe play materials",
  automotive: "Automotive-grade materials",
  "jewellery-accessories": "Decorative jewellery materials",
  "health-wellness": "General health and wellness accessories",
};

const COLORS = ["Classic", "Natural", "Olive", "Blue", "Multicolor"];

const KITCHEN_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG.kitchen.products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const MOBILE_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG.mobiles.products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const ELECTRONICS_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG.electronics.products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const FASHION_MEN_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG["fashion-men"].products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const FASHION_WOMEN_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG["fashion-women"].products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const KIDS_BABY_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG["kids-baby"].products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const HOME_FURNITURE_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG["home-furniture"].products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const BEAUTY_PERSONAL_CARE_PHOTO_PRODUCTS = new Set(
  DEMO_PRODUCT_CATALOG["beauty-personal-care"].products
    .slice(0, 20)
    .map((name) => name.trim().toLocaleLowerCase())
);
const BEAUTY_PERSONAL_CARE_PHOTO_SLUGS = new Map([
  ["neem face cleanser", "handmade-natural-soap"],
]);
const FEATURED_MOBILE_PHOTOS = new Map([
  ["smartphone", "/images/products/smartphone.jpg"],
  ["mobile power bank", "/images/products/mobile-power-bank.jpg"],
  ["mobile charger", "/images/products/mobile-charger.jpg"],
  ["phone case", "/images/products/phone-case.jpg"],
]);
const FEATURED_FASHION_MEN_PHOTOS = new Map([
  ["men's cotton shirt", "/images/products/mens-cotton-shirt.jpg"],
  ["men's jeans", "/images/products/mens-jeans.jpg"],
  ["men's t-shirt", "/images/products/mens-t-shirt.jpg"],
  ["men's kurta", "/images/products/mens-kurta.jpg"],
]);
const FEATURED_FASHION_WOMEN_PHOTOS = new Map([
  ["women's kurti", "/images/products/womens-kurti.jpg"],
  ["women's salwar suit", "/images/products/womens-salwar-suit.jpg"],
  ["women's dress", "/images/products/womens-dress.jpg"],
]);
const FEATURED_KIDS_BABY_PHOTOS = new Map([
  ["baby clothing set", "/images/products/baby-clothing-set.jpg"],
  ["kids school bag", "/images/products/kids-school-bag.jpg"],
  ["baby care kit", "/images/products/baby-care-kit.jpg"],
  ["kidswear set", "/images/products/kidswear-set.jpg"],
]);
const FEATURED_HOME_FURNITURE_PHOTOS = new Map([
  ["wooden chair", "/images/products/wooden-chair.jpg"],
  ["table lamp", "/images/products/table-lamp.jpg"],
  ["cushion set", "/images/products/cushion-set.jpg"],
  ["wall clock", "/images/products/wall-clock.jpg"],
]);
const FEATURED_BEAUTY_PERSONAL_CARE_PHOTOS = new Map([
  ["gentle face wash", "/images/products/gentle-face-wash.jpg"],
  ["skincare kit", "/images/products/skincare-kit.jpg"],
  ["makeup kit", "/images/products/makeup-kit.jpg"],
]);
const FOOTWEAR_PRODUCT_PHOTOS = new Map([
  ["men's casual sneakers", "mens-casual-sneakers"],
  ["women's casual sneakers", "womens-running-shoes"],
  ["running shoes", "mens-running-shoes"],
  ["men's formal shoes", "mens-formal-shoes"],
  ["women's sandals", "womens-heel-sandals"],
  ["men's sandals", "mens-slippers"],
  ["kolhapuri chappals", "mens-slippers"],
  ["traditional juttis", "womens-juttis"],
  ["flip-flops", "womens-casual-clogs"],
  ["women's flats", "womens-flats"],
  ["block heels", "womens-heel-sandals"],
  ["wedge sandals", "womens-wedges"],
  ["ballet flats", "womens-flats"],
  ["men's loafers", "walking-shoes"],
  ["slip-on shoes", "walking-shoes"],
  ["sports shoes", "mens-sports-shoes"],
  ["house slippers", "mens-slippers"],
  ["kids' sandals", "girls-sandals"],
  ["kids' sneakers", "kids-shoes"],
  ["ethnic mojaris", "womens-juttis"],
  ["canvas walking shoes", "walking-shoes"],
  ["leather derby shoes", "mens-formal-shoes"],
  ["women's ballet flats", "womens-flats"],
  ["cushioned running shoes", "mens-running-shoes"],
  ["kids' school shoes", "kids-shoes"],
  ["traditional kolhapuri sandals", "mens-slippers"],
  ["waterproof rain boots", "mens-trekking-shoes"],
  ["men's driving loafers", "walking-shoes"],
  ["slip-resistant work shoes", "mens-trekking-shoes"],
  ["women's ethnic flats", "womens-juttis"],
  ["sandals", "womens-heel-sandals"],
  ["slippers", "mens-slippers"],
  ["casual slippers", "mens-slippers"],
  ["casual shoes", "mens-casual-sneakers"],
]);
const SPORTS_FITNESS_PRODUCT_PHOTOS = new Map([
  ["cricket bat", "cricket-kit"],
  ["cricket tennis ball", "cricket-kit"],
  ["cricket kit bag", "gym-bag"],
  ["football", "football"],
  ["basketball", "basketball"],
  ["volleyball", "basketball"],
  ["badminton racket", "badminton-set"],
  ["badminton shuttlecock set", "badminton-set"],
  ["tennis racket", "badminton-set"],
  ["yoga mat", "yoga-mat"],
  ["adjustable dumbbell set", "dumbbell-set"],
  ["resistance bands", "resistance-bands"],
  ["skipping rope", "skipping-rope"],
  ["exercise cycle", "exercise-ball"],
  ["kettlebell", "kettlebell"],
  ["push-up board", "push-up-bars"],
  ["gym gloves", "gym-gloves"],
  ["foam roller", "ab-roller-wheel"],
  ["sports water bottle", "sports-water-bottle"],
  ["fitness gym bag", "gym-bag"],
  ["football training cones", "football"],
  ["cricket batting gloves", "cricket-kit"],
  ["adjustable kettlebell", "kettlebell"],
  ["yoga block pair", "yoga-mat"],
  ["resistance tube set", "resistance-bands"],
  ["table tennis paddle", "table-tennis-set"],
  ["badminton net set", "badminton-set"],
  ["cycling helmet", "cricket-kit"],
  ["fitness tracker", "fitness-tracker"],
  ["gym training bench", "dumbbell-set"],
  ["men's backpack", "gym-bag"],
  ["travel bag", "gym-bag"],
]);
const BOOKS_STATIONERY_PRODUCT_PHOTOS = new Map([
  ["english grammar book", "academic-books"],
  ["general knowledge book", "academic-books"],
  ["mathematics practice book", "academic-books"],
  ["children's storybook", "childrens-story-books"],
  ["telugu storybook", "childrens-story-books"],
  ["hindi learning book", "academic-books"],
  ["personal development book", "self-help-books"],
  ["competitive exam preparation book", "exam-preparation-books"],
  ["spiral notebook", "notebooks"],
  ["hardcover diary", "diary-planner"],
  ["drawing book", "drawing-art-supplies"],
  ["ballpoint pen set", "ball-pens"],
  ["gel pen set", "gel-pens"],
  ["pencil box", "pencils-erasers"],
  ["geometry box", "geometry-box"],
  ["watercolor paint set", "drawing-art-supplies"],
  ["colored pencil set", "colour-pencils"],
  ["highlighter set", "highlighters"],
  ["desk organizer", "desk-organizer"],
  ["a4 printing paper", "notebooks"],
  ["telugu grammar workbook", "academic-books"],
  ["children's drawing pad", "drawing-art-supplies"],
  ["exam revision guide", "exam-preparation-books"],
  ["ruled a5 notebook", "notebooks"],
  ["fountain pen", "ball-pens"],
  ["origami paper set", "drawing-art-supplies"],
  ["science activity book", "academic-books"],
  ["premium sketchbook", "drawing-art-supplies"],
  ["sticky note set", "sticky-notes"],
  ["school art supply kit", "drawing-art-supplies"],
]);
const TOYS_GAMES_PRODUCT_PHOTOS = new Map([
  ["remote control car", "remote-control-car"],
  ["teddy bear", "soft-toys"],
  ["building blocks set", "building-blocks"],
  ["wooden puzzle", "jigsaw-puzzle"],
  ["chess board", "chess"],
  ["carrom board", "carrom-board"],
  ["ludo board game", "ludo"],
  ["rubik's cube", "rubiks-cube"],
  ["toy train set", "building-blocks"],
  ["toy kitchen set", "educational-toys"],
  ["doll house", "dolls"],
  ["action figure", "action-figures"],
  ["educational flash cards", "educational-toys"],
  ["magnetic drawing board", "art-craft-kit"],
  ["kids' doctor play set", "science-kit"],
  ["dinosaur toy set", "educational-toys"],
  ["musical keyboard toy", "art-craft-kit"],
  ["toy construction truck", "remote-control-car"],
  ["wooden stacking rings", "educational-toys"],
  ["jigsaw puzzle", "jigsaw-puzzle"],
  ["wooden train track set", "building-blocks"],
  ["plush animal toy", "soft-toys"],
  ["stem building kit", "science-kit"],
  ["family card game", "uno-card-game"],
  ["toy kitchen accessories set", "educational-toys"],
  ["remote control helicopter", "remote-control-car"],
  ["shape sorting cube", "educational-toys"],
  ["outdoor bubble machine", "educational-toys"],
  ["children's art easel", "art-craft-kit"],
  ["pretend grocery store set", "educational-toys"],
]);
const AUTOMOTIVE_PRODUCT_PHOTOS = new Map([
  ["car mobile holder", "car-phone-holder"],
  ["car usb charger", "car-charger"],
  ["car seat cover", "car-seat-covers"],
  ["car floor mat set", "car-floor-mats"],
  ["car steering wheel cover", "steering-wheel-cover"],
  ["car dashboard organizer", "car-dash-camera"],
  ["car cleaning kit", "car-cleaning-kit"],
  ["microfiber cleaning cloth", "car-cleaning-kit"],
  ["car air freshener", "car-air-freshener"],
  ["portable tyre inflator", "tyre-inflator"],
  ["digital tyre pressure gauge", "tyre-inflator"],
  ["motorcycle helmet", "bike-helmet"],
  ["riding gloves", "riding-gloves"],
  ["motorcycle seat cover", "car-seat-covers"],
  ["motorcycle body cover", "bike-cover"],
  ["car body cover", "bike-cover"],
  ["windshield wiper blades", "wiper-blades"],
  ["car vacuum cleaner", "car-cleaning-kit"],
  ["motorcycle tank bag", "vehicle-tool-kit"],
  ["car sunshade", "bike-cover"],
  ["motorcycle phone mount", "car-phone-holder"],
  ["car emergency toolkit", "vehicle-tool-kit"],
  ["rechargeable jump starter", "car-jump-starter"],
  ["dashboard phone holder", "car-phone-holder"],
  ["motorcycle chain lubricant", "engine-oil"],
  ["car seat organizer", "car-seat-covers"],
  ["portable car vacuum", "car-cleaning-kit"],
  ["rainproof bike cover", "bike-cover"],
  ["car trunk organizer", "vehicle-tool-kit"],
  ["led headlight bulb set", "led-headlight-bulb"],
]);
const JEWELLERY_ACCESSORIES_PRODUCT_PHOTOS = new Map([
  ["gold-plated necklace", "necklace-set"],
  ["pearl necklace", "necklace-set"],
  ["oxidised necklace", "mens-accessories"],
  ["jhumka earrings", "jhumka-earrings"],
  ["stud earrings", "jhumka-earrings"],
  ["hoop earrings", "jhumka-earrings"],
  ["chandbali earrings", "jhumka-earrings"],
  ["traditional bangles", "bangles"],
  ["silver-plated bracelet", "mens-accessories"],
  ["beaded bracelet", "mens-accessories"],
  ["adjustable ring", "rings"],
  ["silver anklets", "anklet-payal"],
  ["maang tikka", "necklace-set"],
  ["traditional nose pin", "nose-pin"],
  ["decorative hair clips", "hair-accessories"],
  ["pendant necklace", "mangalsutra"],
  ["temple jewellery set", "necklace-set"],
  ["kundan jewellery set", "necklace-set"],
  ["beaded necklace", "necklace-set"],
  ["kundan pendant set", "necklace-set"],
  ["pearl stud earrings", "jhumka-earrings"],
  ["oxidised silver ring", "rings"],
  ["gold-plated bangle set", "bangles"],
  ["beaded anklet", "anklet-payal"],
  ["temple pendant necklace", "necklace-set"],
  ["hair accessory set", "hair-accessories"],
  ["minimalist bracelet", "mens-accessories"],
  ["bridal earring set", "jhumka-earrings"],
  ["handmade bead earrings", "jhumka-earrings"],
  ["analog watch", "mens-watch"],
  ["women's sling bag", "handbag"],
  ["women's sunglasses", "sunglasses"],
]);
const LOCAL_HANDMADE_PRODUCT_PHOTOS = new Map([
  ["homemade scented candles", "handmade-candles"],
  ["handmade herbal soap", "handmade-soaps"],
  ["wooden photo frame", "wooden-handicraft"],
  ["macrame wall hanging", "kalamkari-fabric"],
  ["handmade greeting cards", "pattachitra-painting"],
  ["hand-painted decorative vase", "terracotta-pottery"],
  ["resin keychain", "tribal-art-folk-crafts"],
  ["handmade gift box", "leather-handicrafts"],
  ["crochet handbag", "jute-bags"],
  ["handmade jute basket", "handwoven-baskets"],
  ["terracotta pot", "terracotta-pottery"],
  ["hand-painted diyas", "brass-handicraft"],
  ["handmade dream catcher", "tribal-art-folk-crafts"],
  ["handmade wall clock", "tribal-art-folk-crafts"],
  ["embroidered cushion cover", "kalamkari-fabric"],
  ["wooden coaster set", "wooden-handicraft"],
  ["handmade notebook", "leather-handicrafts"],
  ["resin art tray", "tribal-art-folk-crafts"],
  ["handmade decorative lantern", "brass-handicraft"],
  ["handmade flower bouquet", "handwoven-baskets"],
  ["handwoven cotton table runner", "handloom-saree"],
  ["handcrafted wooden bowl", "wooden-handicraft"],
  ["terracotta planter set", "terracotta-pottery"],
  ["hand-block-printed tote bag", "jute-bags"],
  ["crochet table mat set", "handwoven-baskets"],
  ["hand-painted ceramic mug", "terracotta-pottery"],
  ["natural soy candle set", "handmade-candles"],
  ["handwoven jute doormat", "handwoven-baskets"],
  ["brass decorative diya", "brass-handicraft"],
  ["handcrafted paper journal", "leather-handicrafts"],
  ["pet care kit", "handwoven-baskets"],
]);

function getProductSlug(name) {
  return name.toLocaleLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const DEMO_CATEGORY_FALLBACK_IMAGES = {
  mobiles: "/images/products/mobiles/samsung-galaxy-smartphone.webp",
  electronics: "/images/products/electronics/wireless-headphones.webp",
  "fashion-men": "/images/products/fashion-men/cotton-casual-shirt.webp",
  "fashion-women": "/images/products/fashion-women/silk-saree.webp",
  "kids-baby": "/images/products/kids-baby/baby-cotton-romper.webp",
  "home-furniture": "/images/products/home-furniture/wooden-sofa-set.webp",
  kitchen: "/images/products/kitchen/pressure-cooker.webp",
  "beauty-personal-care": "/images/products/beauty-personal-care/aloe-vera-face-wash.webp",
  "grocery-essentials": "/images/products/organic-rice.jpg",
  footwear: "/images/products/footwear/mens-casual-sneakers.webp",
  "sports-fitness": "/images/products/sports-fitness/cricket-kit.webp",
  "books-stationery": "/images/products/books-stationery/academic-books.webp",
  "toys-games": "/images/products/toys-games/remote-control-car.webp",
  automotive: "/images/products/automotive/bike-helmet.webp",
  "jewellery-accessories": "/images/products/jewellery-accessories/necklace-set.webp",
  "handmade-products": "/images/products/local-handmade-products/terracotta-pottery.webp",
  "local-handmade-products": "/images/products/local-handmade-products/terracotta-pottery.webp",
  "health-wellness": "/images/products/yoga-mat.jpg",
};

export function getDemoProductCategoryFallbackImagePath(categoryId) {
  const image = DEMO_CATEGORY_FALLBACK_IMAGES[categoryId];
  if (!image) throw new Error(`Missing demo image fallback for category: ${categoryId}`);
  return image;
}

export function getKitchenProductImagePath(categoryId, name) {
  if (categoryId !== "kitchen" || !KITCHEN_PHOTO_PRODUCTS.has(name.trim().toLocaleLowerCase())) {
    return null;
  }
  return `/images/products/kitchen/${getProductSlug(name)}.webp`;
}

export function getMobileProductImagePath(categoryId, name) {
  if (categoryId !== "mobiles") return null;
  const productName = name.trim().toLocaleLowerCase();
  if (FEATURED_MOBILE_PHOTOS.has(productName)) return FEATURED_MOBILE_PHOTOS.get(productName);
  return MOBILE_PHOTO_PRODUCTS.has(productName)
    ? `/images/products/mobiles/${getProductSlug(name)}.webp`
    : null;
}

export function getElectronicsProductImagePath(categoryId, name) {
  if (categoryId !== "electronics" || !ELECTRONICS_PHOTO_PRODUCTS.has(name.trim().toLocaleLowerCase())) {
    return null;
  }
  return `/images/products/electronics/${getProductSlug(name)}.webp`;
}

export function getFashionMenProductImagePath(categoryId, name) {
  if (categoryId !== "fashion-men") return null;
  const productName = name.trim().toLocaleLowerCase();
  if (FASHION_MEN_PHOTO_PRODUCTS.has(productName)) return `/images/products/fashion-men/${getProductSlug(name)}.webp`;
  return FEATURED_FASHION_MEN_PHOTOS.get(productName) || null;
}

export function getFashionWomenProductImagePath(categoryId, name) {
  if (categoryId !== "fashion-women") return null;
  const productName = name.trim().toLocaleLowerCase();
  if (FASHION_WOMEN_PHOTO_PRODUCTS.has(productName)) return `/images/products/fashion-women/${getProductSlug(name)}.webp`;
  return FEATURED_FASHION_WOMEN_PHOTOS.get(productName) || null;
}

export function getKidsBabyProductImagePath(categoryId, name) {
  if (categoryId !== "kids-baby") return null;
  const productName = name.trim().toLocaleLowerCase();
  if (KIDS_BABY_PHOTO_PRODUCTS.has(productName)) return `/images/products/kids-baby/${getProductSlug(name)}.webp`;
  return FEATURED_KIDS_BABY_PHOTOS.get(productName) || null;
}

export function getHomeFurnitureProductImagePath(categoryId, name) {
  if (categoryId !== "home-furniture") return null;
  const productName = name.trim().toLocaleLowerCase();
  if (HOME_FURNITURE_PHOTO_PRODUCTS.has(productName)) {
    return `/images/products/home-furniture/${getProductSlug(name)}.webp`;
  }
  return FEATURED_HOME_FURNITURE_PHOTOS.get(productName) || null;
}

export function getBeautyPersonalCareProductImagePath(categoryId, name) {
  if (categoryId !== "beauty-personal-care") return null;
  const productName = name.trim().toLocaleLowerCase();
  if (BEAUTY_PERSONAL_CARE_PHOTO_PRODUCTS.has(productName)) {
    const photoSlug = BEAUTY_PERSONAL_CARE_PHOTO_SLUGS.get(productName) || getProductSlug(name);
    return `/images/products/beauty-personal-care/${photoSlug}.webp`;
  }
  return FEATURED_BEAUTY_PERSONAL_CARE_PHOTOS.get(productName) || null;
}

export function getFootwearProductImagePath(categoryId, name) {
  if (categoryId !== "footwear") return null;
  const productName = name.trim().toLocaleLowerCase();
  const photoSlug = FOOTWEAR_PRODUCT_PHOTOS.get(productName);
  return photoSlug ? `/images/products/footwear/${photoSlug}.webp` : null;
}

export function getSportsFitnessProductImagePath(categoryId, name) {
  if (categoryId !== "sports-fitness") return null;
  const productName = name.trim().toLocaleLowerCase();
  const photoSlug = SPORTS_FITNESS_PRODUCT_PHOTOS.get(productName);
  return photoSlug ? `/images/products/sports-fitness/${photoSlug}.webp` : null;
}

export function getBooksStationeryProductImagePath(categoryId, name) {
  if (categoryId !== "books-stationery") return null;
  const productName = name.trim().toLocaleLowerCase();
  const photoSlug = BOOKS_STATIONERY_PRODUCT_PHOTOS.get(productName);
  return photoSlug ? `/images/products/books-stationery/${photoSlug}.webp` : null;
}

export function getToysGamesProductImagePath(categoryId, name) {
  if (categoryId !== "toys-games") return null;
  const productName = name.trim().toLocaleLowerCase();
  const photoSlug = TOYS_GAMES_PRODUCT_PHOTOS.get(productName);
  return photoSlug ? `/images/products/toys-games/${photoSlug}.webp` : null;
}

export function getAutomotiveProductImagePath(categoryId, name) {
  if (categoryId !== "automotive") return null;
  const productName = name.trim().toLocaleLowerCase();
  const photoSlug = AUTOMOTIVE_PRODUCT_PHOTOS.get(productName);
  return photoSlug ? `/images/products/automotive/${photoSlug}.webp` : null;
}

export function getJewelleryAccessoriesProductImagePath(categoryId, name) {
  if (categoryId !== "jewellery-accessories") return null;
  const productName = name.trim().toLocaleLowerCase();
  const photoSlug = JEWELLERY_ACCESSORIES_PRODUCT_PHOTOS.get(productName);
  return photoSlug ? `/images/products/jewellery-accessories/${photoSlug}.webp` : null;
}

export function getLocalHandmadeProductImagePath(categoryId, name) {
  if (categoryId !== "local-handmade-products") return null;
  const productName = name.trim().toLocaleLowerCase();
  const photoSlug = LOCAL_HANDMADE_PRODUCT_PHOTOS.get(productName);
  return photoSlug ? `/images/products/local-handmade-products/${photoSlug}.webp` : null;
}

export function getDemoProductImagePath(categoryId, sellerId, name) {
  return `/images/products/catalog/${categoryId}/${sellerId}/${getProductSlug(name)}.webp`;
}

function roundedPrice(value) {
  return Math.max(49, Math.round(value / 50) * 50);
}

export function getDemoProductPrice(categoryId, name, productIndex, sellerIndex = 0) {
  const healthcareProduct = categoryId === "health-wellness" ? getHealthcareProduct(name) : null;
  if (healthcareProduct) return healthcareProduct.price + (sellerIndex % 3) * 25;
  const exactKitchenPrice = ANNAPURNA_STEEL_HOUSE_PRICES[name];
  if (categoryId === "kitchen" && exactKitchenPrice) return exactKitchenPrice;

  const override = PRICE_OVERRIDES.find(([pattern]) => pattern.test(name));
  if (override) return roundedPrice(override[1] + (sellerIndex % 3) * 50);

  const [base, step] = CATEGORY_PRICE_GUIDES[categoryId] || [499, 50];
  return roundedPrice(base + (productIndex % 8) * step + (sellerIndex % 3) * 50);
}

export function createDemoProductDetails(categoryId, name, productIndex, sellerIndex, business) {
  const catalog = DEMO_PRODUCT_CATALOG[categoryId];
  if (!catalog) throw new Error(`Missing demo product catalogue for category: ${categoryId}`);

  const healthcareProduct = categoryId === "health-wellness" ? getHealthcareProduct(name) : null;
  const price = getDemoProductPrice(categoryId, name, productIndex, sellerIndex);
  const stock = Math.max(1, healthcareProduct?.stock ?? ((productIndex + sellerIndex) % 13 === 4 ? 0 : 4 + ((productIndex * 3 + sellerIndex) % 22)));
  const brand = BRAND_PATTERNS.find(([pattern]) => pattern.test(name))?.[1];
  const image = getKitchenProductImagePath(categoryId, name)
    || getMobileProductImagePath(categoryId, name)
    || getElectronicsProductImagePath(categoryId, name)
    || getFashionMenProductImagePath(categoryId, name)
    || getFashionWomenProductImagePath(categoryId, name)
    || getKidsBabyProductImagePath(categoryId, name)
    || getHomeFurnitureProductImagePath(categoryId, name)
    || getBeautyPersonalCareProductImagePath(categoryId, name)
    || getFootwearProductImagePath(categoryId, name)
    || getSportsFitnessProductImagePath(categoryId, name)
    || getBooksStationeryProductImagePath(categoryId, name)
    || getToysGamesProductImagePath(categoryId, name)
    || getAutomotiveProductImagePath(categoryId, name)
    || getJewelleryAccessoriesProductImagePath(categoryId, name)
    || getLocalHandmadeProductImagePath(categoryId, name)
    || getHealthcareProductImagePath(categoryId, name)
    || getDemoProductCategoryFallbackImagePath(categoryId);
  const isKidsClothing = categoryId === "kids-baby" && /romper|clothing set|jeans|frock|kurta|nightwear|raincoat|shorts|sweatshirt|leggings|party shirt|kids'.*t-shirt|t-shirt|socks|towel|swaddle|romper/i.test(name);
  const fashionMetadata = ["fashion-men", "fashion-women"].includes(categoryId) || isKidsClothing
    ? createFashionMetadata(categoryId, name, productIndex, sellerIndex)
    : null;
  const options = fashionMetadata ? fashionMetadata.options : (["fashion-men", "fashion-women", "footwear"].includes(categoryId)
    ? {
      label: categoryId === "footwear" ? "Size" : "Size",
      values: categoryId === "footwear" ? ["6", "7", "8", "9", "10"] : ["S", "M", "L", "XL"],
      defaultValue: categoryId === "footwear" ? "8" : "M",
    }
    : null);

  return {
    name,
    price,
    originalPrice: healthcareProduct?.originalPrice || roundedPrice(price * 1.2),
    category: catalog.category,
    categoryId,
    seller: business.name,
    sellerId: business.id,
    sellerSlug: business.slug,
    businessId: business.id,
    deliveryOptions: business.deliveryOptions,
    description: fashionMetadata?.description || (healthcareProduct
      ? healthcareProduct.description
      : `${name}, offered by ${business.name}. This is a fictional DailyMrt demo listing; price, stock and specifications are sample data.`),
    subcategory: healthcareProduct?.subcategory || business.specializations[productIndex % business.specializations.length],
    stock,
    inStock: stock > 0,
    availability: stock > 0 ? "in_stock" : "out_of_stock",
    brand: brand || undefined,
    specifications: fashionMetadata?.specifications || {
      productType: name,
      material: MATERIALS[categoryId],
      color: COLORS[(productIndex + sellerIndex) % COLORS.length],
      ...(categoryId === "footwear" ? {
        color: ["Black", "Navy", "Tan", "Brown", "White"][(productIndex + sellerIndex) % 5],
        material: /leather/i.test(name) ? "Leather" : /canvas/i.test(name) ? "Canvas" : /sports|running|sneakers/i.test(name) ? "Mesh" : "Synthetic",
        closureType: /sandals|heels/i.test(name) ? "Strap" : /slip-on|slippers|loafers|flats|chappals|juttis|mojaris|flip-flops/i.test(name) ? "Slip-on" : "Lace-up",
        heelType: /wedge/i.test(name) ? "Wedge" : /block heels/i.test(name) ? "Block" : "Flat",
        occasion: /sports|running/i.test(name) ? "Sports" : /formal|derby/i.test(name) ? "Formal" : /ethnic|traditional/i.test(name) ? "Festive" : "Everyday",
      } : {}),
      origin: "Demo local marketplace listing",
      ...(brand ? { brand } : {}),
    },
    ...(fashionMetadata ? {
      fashionSizeChart: fashionMetadata.sizeChart,
      packageContents: fashionMetadata.packageContents,
      washCare: fashionMetadata.washCare,
      isDemoCatalogueMetadata: true,
    } : {}),
    variants: options ? options.values.map((value) => ({ name: options.label, value })) : [],
    options: options || undefined,
    additionalImages: [],
    image,
    photoPath: image,
    imagePending: !image,
    isDemoListing: true,
    ...(categoryId === "health-wellness" ? {
      isHealthcareDemo: true,
      isMedicine: false,
      classificationSource: "General health and wellness accessory",
      saleRestrictions: ["No medicines or prescription products"],
      sellerVerificationStatus: "wellness_demo",
      demoOnly: true,
    } : {}),
    rating: 0,
    ratingCount: 0,
    productUrl: "",
    formattedPrice: formatCurrency(price),
  };
}
