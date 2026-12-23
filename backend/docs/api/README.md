# LocalKart API Map

Base URL: `/api/v1`

## Public

- `GET /health`
- `GET /products/categories` (active main categories and subcategories, ordered by display order)
- `GET /businesses`
- `GET /businesses/:slug`
- `GET /products`
- `GET /products/:id`
- `GET /products/:id/recommendations` (up to 12 in-stock, approved products from the same category or a sibling subcategory)

## Authentication

- `POST /auth/email-verifications/request`
- `POST /auth/email-verifications/verify`
- `POST /auth/register` (customer or seller; email verification required)
- `POST /auth/login` (email, password, selected role)
- `POST /auth/refresh` (rotates the refresh token)
- `POST /auth/logout` (revokes the refresh token)
- `GET /auth/me` (Bearer access token)

Login/register/refresh responses include `accessToken`, `refreshToken`, `tokenType`, `expiresIn`, and a sanitized `user` object. Email codes are returned only in development because no email delivery provider is configured.

## Customer

- `GET/PATCH /customers/me`
- `GET/POST/PATCH/DELETE /customers/me/addresses`
- `GET/POST/PATCH/DELETE /cart`
- `POST /checkout`
- `GET /orders`
- `GET /orders/:id`
- `POST /orders/:id/complaints`
- `POST /reviews`
- `GET /notifications`

## Seller

- `GET /businesses/me/profile` (authenticated seller’s primary business profile and server-calculated completion)
- `POST /businesses/me/profile` (creates a profile only when the seller does not already have a business)
- `PATCH /businesses/me/profile` (partial owner-scoped update; does not change business or verification status)
- `GET /seller/products` (products owned by the authenticated seller)
- `POST /seller/products` (creates a draft or submits a product for moderation)
- `PATCH /seller/products/:productId` (updates owned product data and guarded inventory)
- `PATCH /seller/products/:productId/status` (`active` or `inactive`; activation requires a seller-paused, approved product and an approved business)
- `PATCH /seller/products/:productId/archive` (soft archive; preserves order history)
- `POST /media/products` (authenticated multipart upload, field `files`, up to five JPEG/PNG/WEBP images, 5 MB each; MIME type and file signature must match)
- `GET /media/products/:sellerId/:fileName` (public product image stream; use the API base URL including `/api/v1`)
- `POST /verification/submissions`
- `PATCH /verification/submissions/:id`
- `GET /seller/inventory`
- `GET/PATCH /seller/inventory/:productId`
- `GET /seller-orders`
- `GET /seller-orders/:id`
- `PATCH /seller-orders/:id/status`
- `GET /subscriptions/me`
- `POST /subscriptions`
- `GET /delivery/options`

Business profile categories must be active. Seller profile photos reuse `POST /media/products`; only URLs belonging to the authenticated seller are accepted. Profile completion is calculated from persisted business details and applicable GST registration status.

## Admin

- `GET /admin/dashboard`
- `GET/PATCH /admin/customers`
- `GET/PATCH /admin/sellers`
- `GET/PATCH /admin/verifications`
- `GET/PATCH /admin/products`
- `GET/POST/PATCH /admin/categories` (list, create and edit; `super_admin` and `operations_admin`)
- `PATCH /admin/categories/:id/status` (activate or deactivate without deleting records)
- `PATCH /admin/categories/reorder` (reorder all siblings under one parent)
- `GET /admin/orders`
- `GET/PATCH /admin/subscriptions`
- `GET/PATCH /admin/complaints`
- `GET/PATCH /admin/reviews`
- `GET /admin/reports`
- `POST/GET /admin/admins`
- `GET /admin/audit`

New seller product listings are drafts or pending review; customer catalogue endpoints continue to return only approved products from active, approved sellers and active categories. Product changes that affect an approved listing return it to moderation. Category changes use the additive `20261222140000_category_display_order` migration. Apply it only after explicit database-owner approval and before deploying this API. The approved initial categories can be inserted separately with `npx ts-node prisma/seed-initial-categories.ts --confirm-initial-categories`; do not run this command against production without explicit approval.
