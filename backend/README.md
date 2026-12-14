# GenMart API

FastAPI foundation for customer and seller accounts, role-based access, and MySQL persistence.

## Setup

From this directory, create and activate a virtual environment, then install dependencies:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

Set `GENMART_JWT_SECRET` in `.env` to a unique random value of at least 32 characters. Create the MySQL database named in `GENMART_DATABASE_URL` before starting the API.

For local development without MySQL, set `GENMART_DATABASE_URL=sqlite:///./genmart.db` in `.env`.

Run the API:

```powershell
uvicorn src.main:app --reload
```

Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

## Authentication API

- `POST /api/v1/auth/register` — create a customer or seller account and receive a bearer token.
- `POST /api/v1/auth/login` — authenticate with email and password.
- `GET /api/v1/auth/me` — return the authenticated account.
- `GET /api/v1/sellers/me` — example seller-only endpoint.
- `GET /health` — API health check.

Registration and login accept camelCase or snake_case field names. Seller registration requires `businessName` and `phoneNumber`. Passwords are hashed with Argon2; tokens are signed using the configured JWT secret.

Tables are initialized from SQLAlchemy metadata at application startup for this initial slice. Use versioned migrations before deploying schema changes to production.

Run tests with:

```powershell
pytest
```
