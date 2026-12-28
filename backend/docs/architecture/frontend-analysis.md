# Frontend Analysis Report

## Application baseline

- React 19-era application built with Vite and React Router DOM.
- The frontend package has React, React DOM, React Router DOM, and Vite only. It does not currently depend on Axios or another API client.
- Demo state and sample records are browser-local: React state, mock services, and `localStorage`; authenticated API sessions use backend services for supported workflows.
- Existing frontend behavior is intentionally demo-oriented; it must remain unchanged.

## Customer routes

| Route | UI capability |
|---|---|
| `/` | Marketplace home, promotions, categories, and featured sellers |
| `/shop` | Product catalogue with filters and search |
| `/categories` | Category discovery and category landing pages |
| `/businesses` | Business discovery |
| `/business/:slug` | Public storefront and business profile |
| `/product/:id` | Product details, variants, and wishlist/cart actions |
| `/cart` | Cart, saved items, quantity/option edits, coupon entry |
| `/wishlist` | Wishlist |
| `/checkout` | Customer checkout |
| `/order-confirmation/:orderId` | Confirmation |
| `/login/:role`, `/register/:role` | Role login and registration |
| `/forgot-password` | Password reset request |
| `/account` | Customer profile |
| `/addresses` | Saved-address management |
| `/coupons` | Coupon UI |
| `/contact` | Contact/support form |
| `/orders` | Order history |
| `/orders/:orderId` | Seller-grouped order details and pending cancellation |

## Seller routes

- `/seller`
- `/seller/profile`
- `/seller/verification`
- `/seller/products`
- `/seller/inventory`
- `/seller/orders`
- `/seller/subscription`

The seller UI includes business profile editing, image upload UI, product management, stock management, independent order management, verification submission/status, and subscription status. Authenticated API sessions load seller orders from the backend and permit rejection of pending unpaid seller groups with a required reason; fulfillment transitions remain disabled without verified payment. The verification flow uses seller types, FSSAI/GST/registration-related document requirements, email OTP metadata, seller declarations, file metadata, draft storage, and admin review actions.

## Admin routes

- `/admin/login`
- `/admin/invite/:token`
- `/admin`
- `/admin/customers`
- `/admin/sellers`
- `/admin/verification`
- `/admin/products`
- `/admin/categories`
- `/admin/orders`
- `/admin/subscriptions`
- `/admin/complaints`
- `/admin/reviews`
- `/admin/reports`
- `/admin/admins`
- `/admin/audit`
- `/admin/settings`

Admin roles are Super Admin, Verification Admin, and Operations Admin. The UI requires section-level role restrictions, customer/seller status actions, document reviews, category and product moderation, complaint handling, review moderation, reports, invitations, audit logs, and settings.

## State and mock adapters

- `demoAuth.js`: mock users and browser session.
- `authService.js`: mock email OTP and verification state.
- `sellerService.js`: seller drafts and demo verification submissions/documents. Authenticated API sessions use `SellerVerificationPage.jsx` and `verificationApi.js` for persisted status, private document uploads, and Admin review.
- `adminService.js`: mock customers, sellers, products, categories, orders, subscriptions, complaints, reviews, invitations, reports, and audit logs.
- `customerService.js` and hook files: frontend customer/product-state support.
- Demo cart and order tracking remain browser-local in `App.jsx`; authenticated API sessions use backend cart, checkout, customer-order, and seller-order services.

The frontend is hybrid: marketplace/demo flows continue to use browser-local adapters, while authenticated seller business-profile, Phase 2 verification, checkout, customer-order, and seller-order flows use backend APIs. Preserve the existing demo adapters and camelCase-facing UI when extending those integrations.

## Frontend-derived assumptions

- LocalKart is not instant delivery.
- Pickup and seller delivery are first-class fulfillment modes.
- Optional LocalKart delivery is represented as a fulfillment mode, not assumed as the default.
- Verification and subscription state are independent.
- Parent orders and seller-specific orders are both required.
- Seller private data and seller orders require ownership authorization.
