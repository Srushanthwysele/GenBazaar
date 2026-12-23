export function fashionGarmentType(categoryId, name) {
  const text = `${name || ""}`.toLowerCase();
  if (/saree|sari/.test(text)) return "saree";
  if (/jean|denim/.test(text) && /jean/.test(text)) return "jeans";
  if (/trouser|chino|palazzo|pants/.test(text)) return "trousers";
  if (/kurti|kurta|sherwani|ethnic|anarkali|salwar|churidar/.test(text)) return "ethnic";
  if (/dress|gown|frock/.test(text)) return "dress";
  if (/sweatshirt/.test(text)) return "outerwear";
  if (/\bshirt/.test(text) && !/t-shirt/.test(text)) return "shirt";
  if (/t-shirt|tee|polo|top|tunic|blouse|shrug/.test(text)) return "tops";
  if (/lehenga/.test(text)) return "lehenga";
  if (/jacket|blazer|hoodie|sweatshirt|sweater|coat|waistcoat/.test(text)) return "outerwear";
  if (/short|legging|skirt|tracksuit|jogger|sleep|nightwear/.test(text)) return "bottomwear";
  if (categoryId === "kids-baby") return "kids";
  return "apparel";
}

const COLOUR_NAMES = ["Charcoal", "Navy", "Olive", "Rust", "Ivory", "Wine", "Teal", "Black", "White", "Blue"];

function alphaChart(gender = "Men") {
  if (gender === "Women") {
    return {
      headers: ["Size", "Bust (in)", "Waist (in)", "Hip (in)", "Shoulder (in)", "Length (in)"],
      rows: [["XS", "32", "26", "35", "14", "38"], ["S", "34", "28", "37", "14.5", "39"], ["M", "36", "30", "39", "15", "40"], ["L", "38", "32", "41", "15.5", "41"], ["XL", "40", "34", "43", "16", "42"]],
    };
  }
  return {
    headers: ["Size", "Chest (in)", "Waist (in)", "Hip (in)", "Shoulder (in)", "Sleeve (in)"],
    rows: [["S", "38", "32", "39", "17", "24"], ["M", "40", "34", "41", "18", "24.5"], ["L", "42", "36", "43", "19", "25"], ["XL", "44", "38", "45", "20", "25.5"], ["XXL", "46", "40", "47", "21", "26"]],
  };
}

export function createFashionMetadata(categoryId, name, productIndex = 0, sellerIndex = 0) {
  const type = fashionGarmentType(categoryId, name);
  const text = name.toLowerCase();
  const colour = /silk saree/.test(text) ? "Wine" : /men.s cotton shirt/.test(text) ? "Olive"
    : COLOUR_NAMES[productIndex % COLOUR_NAMES.length];
  const isWomen = categoryId === "fashion-women";
  const isKids = categoryId === "kids-baby";
  let fabric = "Cotton blend";
  let description;
  let specifications = {};
  let options;
  let sizeChart;
  let washCare = "Machine wash cold with similar colours; dry in shade.";
  let packageContents = "1 garment";

  if (type === "saree") {
    fabric = /silk/.test(text) ? "Silk blend" : /chiffon/.test(text) ? "Chiffon" : /linen/.test(text) ? "Linen blend" : /cotton/.test(text) ? "Cotton" : "Woven fabric";
    description = `${name} in ${colour.toLowerCase()} with a coordinated drape, woven or printed detailing and a matching blouse piece where shown. This fictional demo listing is presented as a saree suited to festive, traditional and occasion wear.`;
    specifications = { Fabric: fabric, "Saree length": "5.5 metres", "Saree width": "1.1 metres", "Blouse-piece length": "0.8 metres", "Saree type": /printed georgette/.test(text) ? "Printed georgette" : "Traditional saree", "Weaving technique": /silk/.test(text) ? "Textured woven" : "Woven or printed", Pattern: /printed/.test(text) ? "Printed" : "Solid or traditional motif", Border: "Contrasting woven border", Pallu: "Coordinated pallu", Occasion: "Festive and traditional occasions", "Wash care": washCare };
    options = null;
    sizeChart = { type: "saree", headers: ["Saree", "Length", "Width", "Blouse piece"], rows: [["Standard", "5.5 m", "1.1 m", "0.8 m"]], note: "Body measurements are not applicable for a standard unstitched saree." };
  } else if (type === "jeans") {
    fabric = "Cotton-rich denim";
    description = `${name} in ${colour.toLowerCase()} denim, styled with a ${/slim/.test(text) ? "slim" : /regular/.test(text) ? "regular" : "classic"} fit and everyday five-pocket construction. This is fictional demo metadata.`;
    specifications = { "Denim composition": "98% cotton, 2% elastane", "Waist rise": "Mid rise", Fit: /slim/.test(text) ? "Slim" : "Regular", "Denim wash": "Medium or dark wash", Stretchability: "Low stretch", Closure: "Zip fly and button", Pockets: "Five-pocket styling", "Inseam": "32 inches", "Leg opening": "Slim or regular", Occasion: "Casual" };
    options = { label: "Waist size", values: ["28", "30", "32", "34", "36", "38"], defaultValue: "32" };
    sizeChart = { type: "numeric", headers: ["Waist size", "Waist (in)", "Hip (in)", "Inseam (in)"], rows: [["28", "28", "38", "32"], ["30", "30", "40", "32"], ["32", "32", "42", "32"], ["34", "34", "44", "32"], ["36", "36", "46", "32"], ["38", "38", "48", "32"]] };
  } else if (type === "trousers") {
    fabric = /linen/.test(text) ? "Linen blend" : "Cotton blend";
    description = `${name} in ${colour.toLowerCase()}, tailored with a clean waist and ${/formal/.test(text) ? "formal" : "everyday"} silhouette. This is fictional demo metadata.`;
    specifications = { Fabric: fabric, Fit: /jogger/.test(text) ? "Relaxed" : "Regular", "Waist rise": "Mid rise", Closure: "Zip fly and hook", Pockets: "Side pockets", "Inseam": "32 inches", Occasion: /formal/.test(text) ? "Formal" : "Casual" };
    options = { label: "Size", values: ["28", "30", "32", "34", "36"], defaultValue: "32" };
    sizeChart = { type: "numeric", headers: ["Size", "Waist (in)", "Hip (in)", "Inseam (in)"], rows: [["28", "28", "38", "32"], ["30", "30", "40", "32"], ["32", "32", "42", "32"], ["34", "34", "44", "32"], ["36", "36", "46", "32"]] };
  } else if (type === "shirt") {
    fabric = /linen/.test(text) ? "Linen blend" : "Cotton blend";
    description = `${name} in ${colour.toLowerCase()} with ${/printed|checked/.test(text) ? "a printed or checked front" : "a clean solid front"}, ${/formal/.test(text) ? "formal collar" : "casual collar"} styling and a ${/formal/.test(text) ? "tailored" : "regular"} fit. This is fictional demo metadata.`;
    specifications = { Fabric: fabric, "Fabric composition": "60% cotton, 40% polyester", Collar: /formal/.test(text) ? "Point collar" : "Casual collar", Sleeves: /short/.test(text) ? "Short sleeves" : "Long sleeves", Fit: /slim/.test(text) ? "Slim" : "Regular", Pattern: /printed/.test(text) ? "Printed" : /checked/.test(text) ? "Checked" : "Solid", Closure: "Button closure", Cuff: "Buttoned cuff", Occasion: /formal/.test(text) ? "Formal" : "Casual" };
    options = { label: "Size", values: ["S", "M", "L", "XL"], defaultValue: "M" };
    sizeChart = alphaChart("Men");
  } else if (type === "tops") {
    fabric = /polo/.test(text) ? "Cotton piqué" : "Cotton blend";
    description = `${name} in ${colour.toLowerCase()} with ${/polo/.test(text) ? "a polo collar" : "a comfortable neckline"}, easy ${/polo/.test(text) ? "casual" : "everyday"} styling and a ${/slim/.test(text) ? "slim" : "regular"} fit. This is fictional demo metadata.`;
    specifications = { "Fabric composition": /polo/.test(text) ? "100% cotton piqué" : "95% cotton, 5% elastane", "Neck type": /polo/.test(text) ? "Polo collar" : /v-neck/.test(text) ? "V-neck" : "Round neck", Sleeves: "Short sleeves", Fit: "Regular", Pattern: /printed|graphic/.test(text) ? "Printed" : "Solid", Stretchability: "Low stretch", Occasion: "Casual" };
    options = { label: "Size", values: ["S", "M", "L", "XL"], defaultValue: "M" };
    sizeChart = alphaChart(isWomen ? "Women" : "Men");
  } else if (type === "ethnic") {
    fabric = /sherwani|kurta/.test(text) ? "Silk blend" : "Cotton blend";
    description = `${name} in ${colour.toLowerCase()} with traditional detailing, a coordinated silhouette and occasion-ready styling. This is fictional demo metadata.`;
    specifications = { Fabric: fabric, "Fabric composition": /sherwani/.test(text) ? "Silk blend" : "Cotton blend", Neckline: "Mandarin or round neckline", Sleeves: "Full sleeves", Fit: "Regular", Pattern: /embroidered/.test(text) ? "Embroidered" : "Solid or traditional motif", Closure: "Placket or concealed closure", Occasion: "Festive or traditional", "Garment length": "Knee length or coordinated length" };
    options = { label: "Size", values: ["S", "M", "L", "XL"], defaultValue: "M" };
    sizeChart = alphaChart(isWomen ? "Women" : "Men");
  } else if (type === "dress") {
    fabric = "Woven fabric";
    description = `${name} in ${colour.toLowerCase()} with a ${/long|maxi/.test(text) ? "long" : "knee-length"} silhouette, ${/party/.test(text) ? "occasion-ready" : "everyday"} styling and coordinated pattern or detailing. This is fictional demo metadata.`;
    specifications = { Fabric: fabric, Neckline: "Round or V-neck", "Sleeve type": "Sleeveless or short sleeves", "Dress length": /long|maxi/.test(text) ? "Long" : "Knee length", Silhouette: "Straight or A-line", Fit: "Regular", Pattern: /printed/.test(text) ? "Printed" : "Solid", Lining: "Not specified", Occasion: /party/.test(text) ? "Party" : "Casual" };
    options = { label: "Size", values: ["XS", "S", "M", "L", "XL"], defaultValue: "M" };
    sizeChart = alphaChart("Women");
  } else if (type === "lehenga") {
    fabric = "Silk blend";
    description = `${name} in ${colour.toLowerCase()} with coordinated ethnic separates and occasion-ready detailing. This is fictional demo metadata.`;
    specifications = { "Lehenga fabric": fabric, "Blouse/choli fabric": "Silk blend", "Dupatta fabric": "Chiffon or net", Embroidery: "Decorative motif", "Skirt length": "Floor length", Occasion: "Wedding or festive", Stitching: "Stitched or custom as shown" };
    options = { label: "Size", values: ["S", "M", "L", "XL"], defaultValue: "M" };
    sizeChart = alphaChart("Women");
  } else if (type === "outerwear") {
    fabric = /jacket/.test(text) ? "Woven outer shell" : "Cotton-blend knit";
    description = `${name} in ${colour.toLowerCase()} with a ${/jacket/.test(text) ? "layered outerwear" : "warm knit"} silhouette and practical closures. This is fictional demo metadata.`;
    specifications = { "Outer material": fabric, Fit: "Regular", Closure: "Zip or button closure", Sleeves: "Long sleeves", Pockets: "Functional pockets", Season: "Cool weather" };
    options = { label: "Size", values: ["S", "M", "L", "XL"], defaultValue: "M" };
    sizeChart = alphaChart(isWomen ? "Women" : "Men");
  } else if (isKids) {
    fabric = "Soft cotton blend";
    description = `${name} in a child-friendly ${colour.toLowerCase()} design. This is fictional demo metadata intended for a kids' clothing catalogue; final size and care labels should be confirmed by the seller.`;
    specifications = { "Age group": "2-8 years (demo range)", Fabric: fabric, Fit: "Comfort regular", Pattern: "Coordinated kids' print or solid", "Wash care": "Gentle machine wash cold" };
  } else {
    fabric = "Woven cotton blend";
    description = `${name} in ${colour.toLowerCase()} with a coordinated silhouette and everyday styling. This is fictional demo metadata.`;
    specifications = { Fabric: fabric, Fit: "Regular", Occasion: "Casual", Pattern: "Solid or coordinated print" };
    options = { label: "Size", values: ["S", "M", "L", "XL"], defaultValue: "M" };
    sizeChart = alphaChart(isWomen ? "Women" : "Men");
  }

  specifications.Colour = colour;
  specifications["Country of origin"] = "India";
  if (type === "shirt") {
    if (/formal/.test(text) && sellerIndex % 3) specifications.Fit = "Slim";
    specifications["Shirt style"] = /formal/.test(text) ? "Dress shirt" : /oxford/.test(text) ? "Oxford shirt"
      : /party/.test(text) ? "Party shirt" : "Casual shirt";
    specifications["Pocket type"] = ["Chest pocket", "No pocket", "Flap pocket"][productIndex % 3];
    specifications["Special features"] = /linen/.test(text) ? ["Lightweight", "Breathable"]
      : productIndex % 2 ? ["Easy iron"] : ["Breathable", "Soft touch"];
  }
  if (/georgette/.test(text)) specifications.Fabric = "Georgette";
  if (type === "ethnic" && /kurti/.test(text)) {
    specifications.Design = /anarkali/.test(text) ? "Anarkali" : /chikankari/.test(text) ? "Chikankari" : "Straight";
    if (/printed/.test(text)) specifications.Pattern = "Printed";
  }
  if (type === "dress" && /maxi/.test(text)) specifications["Dress length"] = "Maxi";
  if (type === "jeans") specifications.Material = fabric;
  if (type === "lehenga") specifications.Stitching = productIndex % 2 ? "Stitched" : "Semi-stitched";
  if (/t-shirt/.test(text)) {
    specifications.Neckline = /polo/.test(text) ? "Polo" : "Crew neck";
    specifications.Print = /graphic/.test(text) ? "Graphic" : /printed/.test(text) ? "Printed" : "Solid";
  }
  if (isKids) {
    // Use the kids' catalogue chart even when a garment matches an adult style.
    specifications["Age group"] = "2\u20138 years";
    options = { label: "Size", values: ["2-3Y", "4-5Y", "6-7Y", "8Y"], defaultValue: "4-5Y" };
    sizeChart = { headers: ["Age", "Chest (in)", "Height (in)"], rows: [["2-3Y", "20", "38"], ["4-5Y", "22", "44"], ["6-7Y", "24", "50"], ["8Y", "26", "54"]] };
    if (/towel|swaddle/.test(text)) {
      options = null;
      sizeChart = null;
    }
  }
  specifications["Demo metadata"] = "Fictional catalogue information; verify with seller";
  return {
    description,
    specifications,
    options,
    sizeChart,
    packageContents,
    washCare,
  };
}
