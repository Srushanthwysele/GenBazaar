import { buildCategoryBrowseUrl, buildCategorySubcategoryRouteKey } from "./categoryNavigation.js";

const menFashionConfig = {
  groupId: "mens-fashion",
  title: "Men's Fashion",
  hero: {
    eyebrow: "Everyday essentials. Local discoveries.",
    title: "Discover Your Style",
    subtitle: "The Men's Collection",
    description: "Find easygoing layers, sharp shirts and traditional styles from local sellers.",
    actionLabel: "Explore Collection",
    actionHref: "/shop?browseGroup=mens-fashion",
    images: [
      { src: "/images/products/fashion-men/printed-t-shirt.webp", alt: "Model wearing a printed men's T-shirt", className: "is-primary" },
      { src: "/images/products/fashion-men/cotton-casual-shirt.webp", alt: "Model wearing a casual men's shirt", className: "is-secondary" },
      { src: "/images/products/fashion-men/mens-kurta.webp", alt: "Model wearing a traditional men's kurta", className: "is-tertiary" },
      { src: "/images/products/fashion-men/slim-fit-jeans.webp", alt: "Model wearing men's slim fit jeans", className: "is-quaternary" },
    ],
  },
  sections: [
    {
      id: "mens-clothing",
      eyebrow: "Find your fit",
      title: "Shop by Category",
      items: [
        { name: "T-Shirts", image: "/images/products/fashion-men/polo-t-shirt.webp", alt: "Model wearing a men's polo T-shirt", filter: "Men's T-shirt" },
        { name: "Shirts", image: "/images/products/fashion-men/cotton-casual-shirt.webp", alt: "Model wearing a men's cotton shirt", filter: "Men's cotton shirt" },
        { name: "Jeans", image: "/images/products/fashion-men/regular-fit-jeans.webp", alt: "Model wearing men's jeans", filter: "Men's jeans" },
        { name: "Kurtas & Sets", image: "/images/products/fashion-men/kurta-pajama-set.webp", alt: "Model wearing a traditional men's kurta set", filter: "Men's kurta" },
        { name: "Printed T-Shirts", image: "/images/products/fashion-men/printed-t-shirt.webp", alt: "Model wearing a printed T-shirt", filter: "Printed T-Shirt" },
        { name: "Slim Fit Jeans", image: "/images/products/fashion-men/slim-fit-jeans.webp", alt: "Model wearing slim fit jeans", filter: "Slim Fit Jeans" },
        { name: "Trousers", image: "/images/products/fashion-men/formal-trousers.webp", alt: "Model wearing men's trousers", filter: ["Formal Trousers", "Linen Blend Trousers", "Chino Trousers"] },
        { name: "Track Pants", image: "/images/products/fashion-men/jogger-pants.webp", alt: "Model wearing men's jogger pants", filter: ["Tracksuit", "Jogger Pants"] },
        { name: "Jackets", image: "/images/products/fashion-men/denim-jacket.webp", alt: "Model wearing a men's denim jacket", filter: ["Denim Jacket", "Sleeveless Jacket", "Men's Ethnic Jacket"] },
        { name: "Shorts", image: "/images/products/fashion-men/cotton-shorts.webp", alt: "Model wearing men's cotton shorts", filter: "Cotton Shorts" },
        { name: "Loungewear", image: "/images/products/fashion-men/hooded-sweatshirt.webp", alt: "Model wearing casual men's loungewear", filter: ["Hooded Sweatshirt", "Tracksuit", "Jogger Pants", "Cotton Shorts"] },
        { name: "Innerwear", image: "/images/products/fashion-men/cotton-shorts.webp", alt: "Men's everyday clothing from the local fashion collection", filter: ["Men's Innerwear Set", "Innerwear"] },
      ],
    },
    {
      id: "mens-footwear",
      eyebrow: "Step out in comfort",
      title: "Footwear Collection",
      items: [
        { name: "Sports Shoes", image: "/images/products/footwear/mens-sports-shoes.webp", alt: "Men's sports shoes", subcategoryId: "mens-footwear", filter: "Sports Shoes" },
        { name: "Casual Shoes", image: "/images/products/footwear/mens-casual-sneakers.webp", alt: "Men's casual sneakers", subcategoryId: "mens-footwear", filter: "Casual Shoes" },
        { name: "Formal Shoes", image: "/images/products/footwear/mens-formal-shoes.webp", alt: "Men's formal shoes", subcategoryId: "mens-footwear", filter: "Men's Formal Shoes" },
        { name: "Men's Sandals", image: "/images/products/footwear/mens-slippers.webp", alt: "Men's sandals and everyday footwear", subcategoryId: "mens-footwear", filter: "Men's Sandals" },
        { name: "Casual Slippers", image: "/images/products/footwear/mens-slippers.webp", alt: "Men's casual slippers", subcategoryId: "mens-footwear", filter: "Casual Slippers" },
        { name: "Sneakers", image: "/images/products/footwear/mens-casual-sneakers.webp", alt: "Men's casual sneakers", subcategoryId: "mens-footwear", filter: "Sneakers" },
      ],
    },
    {
      id: "mens-watches",
      eyebrow: "Details that make it yours",
      title: "Watches & Accessories",
      items: [
        { name: "Smartwatches", image: "/images/products/electronics/smartwatch.webp", alt: "Smartwatch", subcategoryId: "mens-watches", filter: "Smartwatch" },
        { name: "Analog Watches", image: "/images/products/jewellery-accessories/mens-watch.webp", alt: "Men's analog watch", subcategoryId: "mens-watches", filter: "Analog Watch" },
        { name: "Belts & Wallets", image: "/images/products/jewellery-accessories/belt.webp", alt: "Men's belt and wallet accessories", subcategoryId: "mens-accessories" },
        { name: "Sunglasses & Frames", image: "/images/products/jewellery-accessories/sunglasses.webp", alt: "Sunglasses and frames", subcategoryId: "mens-accessories" },
        { name: "Fashion Bracelets", image: "/images/products/jewellery-accessories/mens-accessories.webp", alt: "Men's fashion accessories", subcategoryId: "mens-accessories" },
        { name: "Caps", image: "/images/products/jewellery-accessories/cap.webp", alt: "Men's cap", subcategoryId: "mens-accessories" },
      ],
    },
    {
      id: "mens-bags",
      eyebrow: "Carry what you need",
      title: "Bags Collection",
      items: [
        { name: "Men's Backpacks", image: "/images/products/jewellery-accessories/backpack.webp", alt: "Men's backpack", subcategoryId: "mens-bags", filter: ["Men's Backpack", "Backpack"] },
        { name: "Fitness Gym Bags", image: "/images/products/sports-fitness/gym-bag.webp", alt: "Fitness gym bag", subcategoryId: "mens-bags", filter: "Fitness Gym Bag" },
        { name: "Travel Bags", image: "/images/products/local-handmade-products/jute-bags.webp", alt: "Locally made travel and carry bags", subcategoryId: "mens-bags", filter: "Travel Bag" },
      ],
    },
    {
      id: "mens-grooming",
      eyebrow: "Everyday care",
      title: "Men's Grooming Essentials",
      items: [
        { name: "Beard Grooming Kits", image: "/images/products/beauty-personal-care/beard-grooming-kit.webp", alt: "Beard grooming kit", subcategoryId: "mens-grooming", filter: "Beard Grooming Kit" },
        { name: "Face Wash", image: "/images/products/beauty-personal-care/aloe-vera-face-wash.webp", alt: "Aloe vera face wash", groupId: "beauty-personal-care", subcategoryId: "skin-care", filter: ["Gentle Face Wash", "Aloe Vera Face Wash"] },
        { name: "Hair Care", image: "/images/products/beauty-personal-care/herbal-shampoo.webp", alt: "Herbal shampoo and hair care", groupId: "beauty-personal-care", subcategoryId: "hair-care", filter: ["Herbal Shampoo", "Anti-Dandruff Shampoo"] },
        { name: "Bath & Body", image: "/images/products/beauty-personal-care/herbal-bath-soap.webp", alt: "Herbal bath soap and handmade natural soap", groupId: "beauty-personal-care", subcategoryId: "bath-body", filter: ["Herbal Bath Soap", "Handmade Natural Soap"] },
      ],
    },
  ],
};

function categoryAssetPath(sourcePath) {
  return sourcePath.replace(/^\/images\/products\/[^/]+\//, "/images/categories/men/");
}

export const MEN_FASHION_LANDING = {
  ...menFashionConfig,
  route: "/men",
  subcategoryRoute: "/men/:subcategory",
  navLabel: "MEN",
  categoryId: "fashion-men",
  browseGroupIds: ["mens-fashion"],
  productGroupIds: ["mens-fashion"],
  viewAllHref: buildCategoryBrowseUrl(["mens-fashion"]),
  viewAllLabel: "View All Men's Products",
  kind: "subcategory",
  collectionHeading: "Popular Men's Products",
  hero: {
    ...menFashionConfig.hero,
    images: menFashionConfig.hero.images.map((image, index) => ({
      ...image,
      sourceImage: image.src,
      src: index === 0 ? "/images/categories/men/hero-banner.webp" : categoryAssetPath(image.src),
    })),
  },
  sections: menFashionConfig.sections.map((section) => ({
    ...section,
    items: section.items.map((item) => ({
      ...item,
      routeKey: buildCategorySubcategoryRouteKey(item.subcategoryId || section.id, item.name),
      sourceImage: item.image,
      image: categoryAssetPath(item.image),
    })),
  })),
};
