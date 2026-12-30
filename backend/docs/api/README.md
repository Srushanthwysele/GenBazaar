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
- `GET /elite/policy` (`OPEN` by default; set `DAILYMRT_ELITE_ACCESS_MODE=RESTRICTED` to require an active Elite membership for Luxury-tier products)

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
- `GET/PATCH /customers/me/shopping-preferences` (account-persisted shopping mode and Elite membership state)
- `POST /customers/me/elite-membership` (open mode activates immediately; restricted mode creates a pending request)
- `GET/POST/PATCH/DELETE /customers/me/addresses`
- `GET/POST/PATCH/DELETE /cart`
- `POST /checkout`
- `GET /customers/me/orders` (paginated parent-order history with seller-specific groups)
- `GET /customers/me/orders/:orderId` (owner-scoped details and status history)
- `POST /customers/me/orders/:orderId/cancel` (pending unpaid checkouts only; accepts an optional reason)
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
- `POST /media/products` (authenticated multipart upload, field `files`, up to five JPEG/PNG/WEBP images, 5 MB each; MIME type, filename extension, and file signature must match)
- `GET /media/products/:sellerId/:fileName` (public product image stream; use the API base URL including `/api/v1`)
- `GET /verification/me` (authenticated seller status, requirements, documents, and submission history)
- `GET /verification/me/requirements`
- `GET /verification/me/documents`
- `GET /verification/me/history`
- `GET /verification/me/documents/:documentId` (owner-scoped metadata)
- `GET /verification/me/documents/:documentId/content` (owner-scoped private download; `Cache-Control: private, no-store`)
- `POST /sellers/me/documents` (multipart field `file`; PDF/JPG/PNG, up to 5 MB)
- `POST /verification/me/documents/:documentId/replace` (owner-scoped replacement after rejection or requested changes)
- `POST /verification/me/submit` (requires all current required documents)
- `GET /seller/inventory`
- `GET/PATCH /seller/inventory/:productId`
- `GET /seller/orders` (paginated, seller-scoped list; supports status, date, and text filters)
- `GET /seller/orders/:sellerOrderId` (seller-owned group details and status history)
- `POST /seller/orders/:sellerOrderId/reject` (pending unpaid group only; requires a reason and releases only that seller group's reserved stock)
- `GET /subscriptions/me`
- `POST /subscriptions`
- `GET /delivery/options`

Business profile categories must be active. Seller profile photos reuse `POST /media/products`; only URLs belonging to the authenticated seller are accepted. Profile completion is calculated from persisted business details and applicable GST registration status.

Seller fulfillment transitions are not exposed until a trusted payment-verification flow exists. Pending payments must not be treated as paid or as authorization to fulfill.

The seller product editor reports image upload progress. Product image files are stored under `PRODUCT_IMAGE_STORAGE_DIR`; configure durable storage and backups for deployed environments.

## Admin

- `GET /admin/dashboard`
- `GET/PATCH /admin/customers`
- `PATCH /admin/customers/:id/elite-membership` (Super Admin or Operations Admin; set `NOT_ENROLLED`, `ACTIVE`, or `SUSPENDED`; audited)
- `GET/PATCH /admin/sellers`
- `GET /admin/verification` (`super_admin` and `verification_admin`)
- `GET /admin/verification/documents/:documentId` (authorized verification Admin metadata)
- `GET /admin/sellers/:sellerId/documents/:documentId` (authorized verification Admin private download)
- `PATCH /admin/verification/documents/:documentId/review`
- `PATCH /admin/verification/:submissionId/review`
- `GET /admin/products`
- `PATCH /admin/products/:id/status` (`super_admin` and `operations_admin`; approve/reject only `pending` products, rejection requires a reason, and all actions require the product's `expectedUpdatedAt` version)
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

Verification document uploads require authenticated seller ownership. Private downloads and review actions require an active Super Admin or Verification Admin; Operations Admins cannot access the verification queue or document contents. Documents are stored outside the public directory and require a durable private storage volume in deployments that replace containers.
