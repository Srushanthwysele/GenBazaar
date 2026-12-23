# Wyse Bazaar

## Vercel deployment

Use the `frontend` project root for Vite. A root-level Vercel configuration also supports builds from the repository root. Both configurations route direct visits such as `/men` and `/shop` to the React app.

Local development uses `frontend/.env.development` and the NestJS service at `http://localhost:3000/api/v1`. Start the backend with `npm run start:dev` in `backend` and Vite with `npm run dev` in `frontend`.

For production, set `VITE_API_BASE_URL` in Vercel to the deployed HTTPS backend address including `/api/v1`, then rebuild. Leave it blank until the backend is deployed. Set `CORS_ORIGINS=http://localhost:5173,https://dailymrt-e3dy.vercel.app` on the backend. Verify `/products` and `/products/categories` return JSON before testing the deployed storefront.

Development shows the bundled demo listings when a successful API request returns no products. To enable the same behaviour on a Vercel demo deployment set `VITE_DEMO_CATALOGUE=true`. Nonempty live results take precedence. A failed request displays the labelled demo catalogue and an availability notice. This never writes demo inventory to the database.

From `frontend`, run `node scripts/check-navigation.mjs` to render category links and listing routes. Run `node scripts/check-storefront.mjs` with NestJS running locally to check the original catalogue, recommendations, storefronts, and responsive React rendering. These checks do not measure CSS layout or simulate browser clicks.

## Demo catalogue photos

The supplied kitchen, mobile, electronics, fashion, Kids & Baby, Home & Furniture, Beauty & Personal Care, footwear, Sports & Fitness, Books & Stationery, Toys & Games, Automotive, Jewellery & Accessories, and Local & Handmade product photos are stored in `public/images/products/<category>/` and reused by matching product name across seller profiles. Other expanded demo listings keep a unique photo target in `photoPath`, under `public/images/products/catalog/<category-id>/<seller-id>/<product-slug>.webp`; set each listing's `image` to its `photoPath` when those square WebP files are supplied. Products without an available image display “Demo photo pending” without requesting missing files. Product cards and thumbnails load available images lazily and fall back safely if a file is missing.
