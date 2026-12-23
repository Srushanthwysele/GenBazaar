# Wyse Bazaar

## Vercel deployment

Set the Vercel project root directory to `frontend`, where the Vite package and `vercel.json` are located. The SPA fallback serves the app for frontend routes while leaving `/api` requests and existing static files to their normal handlers.

## Demo catalogue photos

The supplied kitchen, mobile, electronics, fashion, Kids & Baby, Home & Furniture, Beauty & Personal Care, footwear, Sports & Fitness, Books & Stationery, Toys & Games, Automotive, Jewellery & Accessories, and Local & Handmade product photos are stored in `public/images/products/<category>/` and reused by matching product name across seller profiles. Other expanded demo listings keep a unique photo target in `photoPath`, under `public/images/products/catalog/<category-id>/<seller-id>/<product-slug>.webp`; set each listing's `image` to its `photoPath` when those square WebP files are supplied. Products without an available image display “Demo photo pending” without requesting missing files. Product cards and thumbnails load available images lazily and fall back safely if a file is missing.
