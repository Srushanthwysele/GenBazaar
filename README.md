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

Email codes are returned in API responses only when `NODE_ENV=development`; no email delivery provider is configured. Production OTP requests fail explicitly until email delivery is integrated. Admin account creation is not public; provision admins separately.

## Frontend compatibility

- CORS defaults to `http://localhost:5173`.
- Customer and seller login/registration use the backend. The frontend stores access and refresh tokens in `sessionStorage`.
- Customer profile details and delivery addresses are stored in PostgreSQL; email changes require a verified email code.
- Other marketplace services remain scaffolded and are not yet integrated.
