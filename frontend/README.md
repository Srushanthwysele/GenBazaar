# Wyse Bazaar

## Vercel deployment

Use the `frontend` project root for Vite. A root-level Vercel configuration also supports builds from the repository root. Both configurations route direct visits such as `/men` and `/shop` to the React app.

Local development uses `frontend/.env.development` and the NestJS service at `http://localhost:3000/api/v1`. Start the backend with `npm run start:dev` in `backend` and Vite with `npm run dev` in `frontend`.

For production, set `VITE_API_BASE_URL` in Vercel to the deployed HTTPS backend address including `/api/v1`, then rebuild. Leave it blank until the backend is deployed. Set `CORS_ORIGINS=http://localhost:5173,https://dailymrt-e3dy.vercel.app` on the backend. Verify `/products` and `/products/categories` return JSON before testing the deployed storefront.

The customer storefront always uses the bundled local demo catalogue, including during loading or when the database API returns products. Customer demo cart and wishlist entries use local storage. Demo checkout creates only a local simulated confirmation; it does not create database orders, reserve inventory, or collect payment. Database-backed Admin and Seller management and real checkout for database products remain separate. Demo products are never seeded into the database.

From `frontend`, run `node scripts/check-navigation.mjs` to render demo category links and listing routes without a database. `npm test` and `npm run build` validate the frontend. The server-rendered navigation check does not measure CSS layout or simulate browser clicks.

## Demo catalogue photos

Mapped product photos are stored in `public/images/products/<category>/` and reused by matching product name across demo seller profiles. Healthcare listings retain their Unsplash source photos; other demo listings use local product or category-fallback images. `photoPath` retains the intended path for optional future seller-specific images. Handmade landing-page items use the local handmade image set. Demo product cards, cart thumbnails, and detail galleries fall back to a local category image if a source image fails.
