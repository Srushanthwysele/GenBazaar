# LocalKart API Map

Base URL: `/api/v1`

## Public

- `GET /health`
- `GET /categories`
- `GET /categories/:slug`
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

- `POST/PATCH /businesses`
- `POST /verification/submissions`
- `PATCH /verification/submissions/:id`
- `GET/POST/PATCH/DELETE /products`
- `GET/PATCH /inventory`
- `POST /media/upload`
- `GET /seller-orders`
- `GET /seller-orders/:id`
- `PATCH /seller-orders/:id/status`
- `GET /subscriptions/me`
- `POST /subscriptions`
- `GET /delivery/options`

## Admin

- `GET /admin/dashboard`
- `GET/PATCH /admin/customers`
- `GET/PATCH /admin/sellers`
- `GET/PATCH /admin/verifications`
- `GET/PATCH /admin/products`
- `GET/POST/PATCH/DELETE /admin/categories`
- `GET /admin/orders`
- `GET/PATCH /admin/subscriptions`
- `GET/PATCH /admin/complaints`
- `GET/PATCH /admin/reviews`
- `GET /admin/reports`
- `POST/GET /admin/admins`
- `GET /admin/audit`
