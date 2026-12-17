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
- Soft deletion is not added globally; add it only if a module justifies retaining a deleted business record.
