# LocalKart Backend

NestJS modular-monolith backend for the existing LocalKart React frontend.

## Stack

- NestJS 11 and TypeScript
- PostgreSQL and Prisma 6
- JWT and Passport
- Argon2
- Swagger
- Redis/BullMQ readiness
- Jest and Supertest
- Docker and Docker Compose

## Setup

```powershell
Copy-Item .env.example .env
docker compose up -d postgres redis
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

API base: `http://localhost:3000/api/v1`

Swagger: `http://localhost:3000/docs`

Health: `http://localhost:3000/api/v1/health`

For Supabase projects on IPv4-only development networks, configure `DATABASE_URL` with the project's Session Pooler connection string from the Supabase Connect panel. The direct `db.<project>.supabase.co` endpoint can resolve to IPv6 only; the API health endpoint returns HTTP 503 when PostgreSQL is unreachable. Keep the connection string and password in the backend environment only.

## Tests

```powershell
npm test
npm run build
npm run test:e2e
```

## Authentication

- `POST /api/v1/auth/email-verifications/request`
- `POST /api/v1/auth/email-verifications/verify`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me` (Bearer access token)
- `GET /api/v1/customers/me` and `PATCH /api/v1/customers/me` (Bearer customer token)
- `GET /api/v1/customers/me/addresses`
- `POST /api/v1/customers/me/addresses`
- `PATCH /api/v1/customers/me/addresses/:id`
- `DELETE /api/v1/customers/me/addresses/:id`
- `POST /api/v1/customers/me/deactivate`
- `DELETE /api/v1/customers/me/account`

Email codes are returned in API responses only when `NODE_ENV=development`; no email delivery provider is configured. Production OTP requests fail explicitly until email delivery is integrated. Admin account creation is not public; provision admins separately.

### Customer account deletion and retention

`DELETE /api/v1/customers/me/account` requires a customer Bearer token and a JSON body containing the current password and the exact confirmation string:

```json
{
  "currentPassword": "your current password",
  "confirmation": "DELETE"
}
```

The authenticated user ID is used; clients cannot choose an account ID. The endpoint only accepts active, single-role customer accounts, verifies the current password, anonymizes the user record, disables the account, removes its customer role, and revokes refresh tokens in one transaction. Login, token refresh, and protected requests reject the resulting inactive account. Repeated deletion requests are rejected.

The operation preserves the customer profile tombstone and order, payment, refund, and audit records. It removes the customer cart, notifications, virtual try-on request records, verification challenges, and addresses not linked to orders. Review text and complaint free text are redacted; review ratings and complaint case metadata remain. Addresses linked to orders remain unchanged.

**Address-retention automation is blocked pending policy approval.** No retention duration, settled-refund signal, or return-workflow source is defined, so the application does not automatically redact or delete order-linked addresses. After those rules are approved, configure the validated retention duration in backend retention configuration and run the cleanup through a backend scheduled or host-run worker. Do not infer completion from the presence of a refund record.

### Product reviews

- `GET /api/v1/reviews/products/:productId` returns visible reviews and their aggregate rating.
- `GET /api/v1/reviews/products/:productId/eligible-order-items` requires a customer Bearer token and returns delivered, paid purchases eligible for review.
- `POST /api/v1/reviews/products/:productId` requires a customer Bearer token and an eligible purchase. Optional `photos` multipart fields accept up to four JPG, PNG, or WebP images, up to 5 MB each.
- Apply the `20261216000000_add_review_photo_keys` Prisma migration before deploying the review API. Keep `REVIEW_PHOTO_STORAGE_DIR` on private, durable storage in production; uploaded review photos are not stored in the database.

## Frontend compatibility

- CORS defaults to `http://localhost:5173`.
- Customer and seller login/registration use the backend. The frontend stores access and refresh tokens in `sessionStorage`.
- Customer profile details and delivery addresses are stored in PostgreSQL; email changes require a verified email code.
- Seller My Products listing, creation, editing, approval-aware activation, archival, and product-image upload use authenticated backend APIs. Seller stock changes reuse the reservation-aware inventory service.
- Seller verification and Admin document review use authenticated APIs. Private document files are stored under `SELLER_DOCUMENT_STORAGE_DIR` (default: `backend/private/seller-documents`), outside the public directory; production deployments must configure a persistent private volume and backups.
- Seller product images are stored under `PRODUCT_IMAGE_STORAGE_DIR` (default: `backend/public/product-images`). Docker Compose uses the persistent `product-images` volume at `/app/private/product-images`; include it in backups. A multi-replica deployment needs a durable shared filesystem mounted at the same path for every replica. The local Compose volume is not shared across hosts.
- Seller verification requires the core schema, `20261218120000_seller_verification_application`, and `20261222160000_seller_verification_documents`. The separate `20261223120000_seller_business_profile` migration adds business fields and is applied later by timestamp. Verify migration status only against the explicitly approved target; do not infer live status from repository files or apply migrations to production without database-owner approval.
- Seller product management requires `20261222120000_seller_product_management`. Verify migration status only against the explicitly approved target; do not infer external database state from repository files or apply migrations to production without explicit database-owner approval.
- Other marketplace services remain scaffolded and are not yet integrated.

### DailyMrt Shopping Circles

Shopping Circles are an additive NestJS/Prisma feature using the existing customer, product, inventory, address, order, and payment records.

- Apply the additive `20261228120000_shopping_groups` migration to the intended PostgreSQL database, then run `npm run prisma:generate` before deploying the API. The migration creates the circle, contribution, invitation, poll, tier, group-order, and group-payment tables, seeds the initial ₹1,000/2%, ₹2,000/5%, and ₹3,000/8% tiers, and enables row-level security on the new tables.
- The RLS read policies use the Supabase JWT subject claim. Writes are performed through the authenticated NestJS API, which independently checks customer identity, active membership, ownership, and poll permissions. Do not expose the backend database credentials to the browser.
- Customer routes are under `/api/v1/shopping-groups`: create/list circles, `discover`, `join`, circle details, invitations, shared cart, polls, recommendations, checkout, order history, and savings. Discount-tier administration is restricted to Super Admin and Operations Admin roles.
- Group checkout recalculates catalogue prices, stock, delivery, and the active discount tier on the server, then uses the existing order and inventory-reservation flow. The current payment option remains cash on delivery; new group payments remain pending and are never marked successful by this feature.
- Recommendations are based on circle members' delivered, paid order items. Public discovery returns an area label and aggregate progress only; it never returns members' addresses or contact details.

## AI Virtual Try-On

The Virtual Try-On endpoints are protected by the existing JWT authentication:

- `GET /api/v1/virtual-try-on/config`
- `POST /api/v1/virtual-try-on/requests` (`multipart/form-data`, photo field name `photo`)
- `GET /api/v1/virtual-try-on/requests/:id`
- `GET /api/v1/virtual-try-on/requests/:id/result`
- `POST /api/v1/virtual-try-on/requests/:id/regenerate`
- `DELETE /api/v1/virtual-try-on/requests/:id/photo`
- `POST /api/v1/virtual-try-on/requests/:id/feedback`
- `GET/PATCH /api/v1/virtual-try-on/admin/settings`
- `GET /api/v1/virtual-try-on/admin/analytics`

The Prisma migration `20261217120000_virtual_tryon` creates the request and settings tables. Run `npm run prisma:generate` and `npm run prisma:migrate` after applying it.

### Provider setup and cost controls

1. Copy the new variables from `.env.example` into the backend `.env`; keep `VIRTUAL_TRYON_MODE=demo` until live API use is explicitly approved.
2. Obtain an API key from the [FASHN API dashboard](https://app.fashn.ai/api), then set it only as backend `FASHN_API_KEY`. Never use a `VITE_` prefix.
3. Before enabling live mode, configure `VIRTUAL_TRYON_ALLOWED_PRODUCT_HOSTS` with the exact HTTPS hostnames used by approved product images. Live requests resolve the product ID, approval status, fashion category, and first catalog image from PostgreSQL; browser-supplied product metadata is not trusted.
4. Change `VIRTUAL_TRYON_MODE=live` only after you have reviewed the provider's cost and retention terms. No provider request is made in demo mode.

The integration uses FASHN's current `tryon-max` single-task endpoint with `generation_mode=fast`, `resolution=1k`, and one JPEG output. FASHN documents this combination at one credit per successful image. The API key remains on the backend, customer photos are sent as base64, and `return_base64=true` avoids creating a public output URL. The estimated currency cost is an operator-configured value (`VIRTUAL_TRYON_ESTIMATED_COST_PER_CREDIT`); it is not fetched from the FASHN account.

The defaults cap customers at two successful generations per UTC day, limit live provider usage to 20 credits per day and 200 per month, and allow two concurrent requests. Admins with the Super Admin or Operations Admin role can adjust these settings or disable the feature. Active requests reserve customer and provider capacity until they finish. Failed generations do not consume the customer success allowance or provider credits.

### Self-hosted FASHN VTON (no per-image API credits)

The optional `backend/ai-service` FastAPI adapter calls the official FASHN VTON v1.5 pipeline on a self-managed CUDA GPU. It does not download model weights, use a paid image API, or write customer images to disk. This workspace's current laptop has Intel UHD graphics and no CUDA GPU, so do not enable inference on this machine; use a separate GPU host with at least the upstream-documented 8 GB VRAM. See `backend/ai-service/README.md` for the upstream license notes, GPU setup, dependencies, health checks, and startup steps.

After the GPU service is installed, set these values in the private NestJS environment. Selecting the local provider and configuring its URL opts into FASHN mode automatically; every config check and generation request still requires a successful `/health` response identifying the loaded v1.5 model before generation is enabled.

```env
VIRTUAL_TRYON_PROVIDER=local
VIRTUAL_TRYON_LOCAL_URL=https://your-private-gpu-host
VIRTUAL_TRYON_LOCAL_API_KEY=<same-long-random-secret-configured-on-the-GPU-host>
```

Use a loopback URL only for local development. Production requires HTTPS and a service key of at least 32 characters. With no URL configured the default remains demo/unavailable. The UI never substitutes a static sample for a successful AI result; if the host is offline or the model is not ready, the service stays disabled and explains why.

Model v1.5 categories are `tops`, `bottoms`, and `one-pieces`. Sarees, lehengas, kurtas/kurtis and other Indian garments are not represented as a verified model category in this integration; they are not generated until separately evaluated. Confirm the Apache-2.0 model and the separate Human Parser/dependency licenses and deployment terms before commercial use.

### Hugging Face VTON alternative

Set `VIRTUAL_TRYON_PROVIDER=huggingface`, `VIRTUAL_TRYON_MODE=live`, and `HF_TOKEN=<your Hugging Face token>` to use the public Gradio API for `fashn-ai/fashn-vton-1.5`. The backend uses the official `@gradio/client` package. The confirmed public endpoint is `/try_on` and its inputs are person image, garment image, `tops|bottoms|one-pieces`, `model|flat-lay`, sampling steps, guidance scale, seed, and segmentation-free mode. GenBazaar sends buffers to the Space through the Gradio client rather than exposing customer images through GenBazaar URLs.

Development may use the frontend's numeric demo catalogue entries and local garment images only when `NODE_ENV` is not `production`; production remains database/UUID/HTTPS gated. The Hugging Face route is not an automatic fallback and never activates FASHN. Live Hugging Face requests require a valid backend `HF_TOKEN`, migration-backed request storage, and available Hugging Face/ZeroGPU quota.

The Hugging Face model card identifies the model as Apache-2.0 and lists DWPose and YOLOX Apache-2.0 third-party components; verify the full model, Space, human-parser and dependency licences and the Hugging Face/Space terms before commercial use. Free quota, GPU availability, queue capacity and Space availability are external and can change.

Actual generation testing could not be completed until `HF_TOKEN` is configured in the backend environment and a non-sensitive person/garment sample pair is approved for a live request. Anonymous or missing-token calls are not treated as successful generation.

### Photo privacy and retention

- The backend validates photo size and actual JPEG/PNG/WEBP signatures. Files are held in request memory only and are not written to disk or database.
- Consent and adult/person-permission attestations are required before the provider is called. GenBazaar does not use photos for training, advertising, or other purposes.
- The provider output is held in process memory and is available only through the owning customer's authenticated result endpoint for up to 60 minutes. It is not served from a public GenBazaar URL; deleting a photo clears the temporary result immediately. A process restart also clears temporary result bytes.
- FASHN's [retention documentation](https://docs.fashn.ai/api-overview/data-retention-privacy) says base64 input copies are removed when processing finishes (with a one-day cleanup backstop), output base64 is available for 60 minutes, and request metadata is not automatically deleted. Review FASHN's terms and data-processing terms before enabling live requests.
- The consent gate is an attestation, not identity or consent verification. Do not upload another person's photo without their permission, or photos of minors or intimate content. The provider may reject requests that fail its own safety checks.

### API reference

- [FASHN Try-On Max](https://docs.fashn.ai/api-reference/tryon-max)
- [FASHN API fundamentals and status polling](https://docs.fashn.ai/api-overview/api-fundamentals)
- [FASHN data retention and privacy](https://docs.fashn.ai/api-overview/data-retention-privacy)

The storefront currently includes local demo catalog entries. They work in demo mode only; live generation requires an approved database product with a supported men's or women's fashion category and a publicly reachable, allow-listed product image.

### Local verification

1. Apply the migration and generate the Prisma client using the setup commands above.
2. Keep `VIRTUAL_TRYON_MODE=demo`, start the API and Vite frontend, and sign in using a backend-authenticated customer account. Open a supported product, choose **See it on you**, upload a permitted sample photo, and accept consent. Demo mode clearly reports that inference is off and never shows a static image as a generated result.
3. Use **Backend account** on the Admin login screen with a pre-provisioned Super Admin or Operations Admin account to review analytics and change limits. The demo Admin adapter is intentionally not authorized for these endpoints.
4. To test the self-hosted path, configure a GPU host following `backend/ai-service/README.md`, verify its health response and HTTPS/private network access, set the local provider environment variables, and use an approved UUID product whose first image uses an allow-listed HTTPS host. Do not send customer photos until the host is ready and the customer consents. No end-to-end inference was run in this workspace because it has no CUDA GPU and model weights were not downloaded.

The customer workflow uses `POST /requests`, then polls `GET /requests/:id` until `completed` or `failed`, and requests the private result from `GET /requests/:id/result`. `POST /requests/:id/regenerate` makes a new, separately limited generation. A customer can remove their in-session preview and the temporary server result with `DELETE /requests/:id/photo`.
