# Database Entity and Relationship Plan

## Core entities

- `User`, `Role`, `UserRole`, `AdminProfile`
- `CustomerProfile`, `Address`
- `SellerProfile`, `Business`, `BusinessDocument`
- `Category`, `Product`, `ProductVariant`, `ProductImage`, `Inventory`
- `Cart`, `CartItem`
- `Order`, `SellerOrder`, `OrderItem`
- `Payment`, `Refund`
- `SubscriptionPlan`, `Subscription`
- `Review`, `Complaint`
- `Notification`, `RefreshToken`, `AuditLog`

## Relationship decisions

- Users support multiple roles through `UserRole`.
- A seller owns one or more businesses.
- Verification belongs to the seller/business process independently of subscriptions.
- A cart belongs to a customer and contains product/variant quantities.
- A checkout creates one parent `Order` and one `SellerOrder` per seller.
- `OrderItem` stores product name, variant name, unit price, quantity, and line total as snapshots.
- Reviews are linked to a single completed order item and product.
- Complaints may reference an order and a customer.
- Payments and refunds retain provider and transaction history.
- Refresh-token and audit records support rotation and privileged-action history.

## Database rules

- UUID primary keys.
- Decimal prices and totals.
- PostgreSQL enums for controlled statuses.
- Unique normalized customer email.
- Unique business slug and category slug.
- Indexed foreign keys and common filters.
- Product rows referenced by orders are retained; seller removal uses the product `ARCHIVED` status rather than physical deletion.
- Seller deactivation uses a distinct `PAUSED` product status so only previously approved seller-paused products can be reactivated.
- Seller business contact, address, opening-hours, and photo URL fields extend the existing `Business` row through the additive `20261223120000_seller_business_profile` migration. Existing seller ownership, business status, category links, and verification records remain unchanged.

## Seller verification migrations

- The core migration `20261215070608_gen_bazaar` creates `Business`, `SellerProfile`, `BusinessDocument`, and `VerificationStatus`.
- `20261218120000_seller_verification_application` adds seller verification profile fields used to calculate document requirements.
- `20261222160000_seller_verification_documents` adds submission history and document review metadata; it depends on the core tables and enum.
- `20261223120000_seller_business_profile` adds nullable business-profile fields. It alters `Business` only and has no schema dependency on the document-submission tables, although Prisma applies migrations in timestamp order.

The Phase 2 API requires the core and seller-verification migrations before deployment. Check migration status only against the explicitly approved target database; never infer live database state from these files or apply them to production without explicit database-owner approval.

## Phase 3 product management

- `Product.status` is the moderation and lifecycle state. Only `PENDING` products may be approved or rejected; seller edits to an approved or rejected listing return it to `PENDING`. Archived products remain terminal and are not eligible for purchase.
- `Product.sellerMetadata` is the existing JSONB field for seller-supplied brand, MRP, SKU, product attributes, and fashion attributes. The reserved `adminReviewReason` key stores the latest Admin rejection reason; it is returned only by the authenticated seller-product API, never by the public catalogue. Admin decisions and their reason are also written to `AuditLog`. This does not add a schema migration; a separate review-history model would be needed if the product API must expose every past decision.
- Product images are files on the backend filesystem, not database blobs. Docker Compose stores them in the named `product-images` volume at `/app/private/product-images`. Backups must include this volume. A multi-replica deployment needs a durable shared filesystem mounted at the same configured path on every replica; a host-local Docker volume is not shared across hosts.

### Product schema gaps

The current model supports one product-level inventory record and a basic `ProductVariant` with a name, SKU, and optional price. It does not model selectable variant options or per-variant option combinations. Do not treat fashion metadata such as size/color as purchasable variants.

Before implementing true variants, add a normalized option/option-value and variant-value relation, define SKU and price rules, attach inventory/reservations and cart/order snapshots to the selected variant, and specify how product images relate to variants. This requires an additive migration and coordinated API/UI changes; it is intentionally outside this product-management pass.

There are no dedicated product fields for tax classification/rates, shipping weight/dimensions, returns, warranty, or product-specific compliance evidence. These should be added only after the required jurisdiction, units, validation rules, retention, and seller/admin workflows are specified. The current free-form product and fashion attributes are not substitutes for those structured fields.
