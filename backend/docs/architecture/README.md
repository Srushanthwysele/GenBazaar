# LocalKart Backend Architecture

The backend is a NestJS modular monolith. HTTP concerns are handled by controllers, business logic by services, database access by Prisma, and authorization by guards/decorators.

## Frontend-derived modules

- authentication and roles
- customer profiles and addresses
- seller profiles and verification
- businesses and storefront discovery
- categories and products
- inventory and media
- cart and checkout
- parent and seller-specific orders
- payments and subscriptions
- delivery options
- reviews and complaints
- notifications
- admin operations and audit logs

## Core marketplace rule

An order has a parent `Order` plus one `SellerOrder` per seller. `OrderItem` snapshots product name, variant, and price. Seller isolation must be enforced by ownership guards.
