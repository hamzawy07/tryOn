# VOSKI — AI Virtual Try-On Platform

A production-ready AI virtual try-on storefront. Users register, upload a photo of
themselves plus a garment, generate a photorealistic try-on with the **FASHN API**,
save results to their account, and check out securely.

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion
- **Backend:** Flask (application-factory + blueprints), SQLAlchemy, Alembic
- **Database:** PostgreSQL in production (SQLite for zero-config local dev)
- **Auth:** JWT access/refresh tokens, scrypt password hashing
- **AI:** FASHN virtual try-on API (swappable for a self-hosted endpoint)
- **Payments:** Stripe PaymentIntents (card data never touches our server)

---

## Repository layout

```
.
├── src/                      # React app
│   ├── components/           # Navbar, Sidebar, CartSidebar, ProtectedRoute…
│   ├── context/              # AuthContext, CartContext
│   ├── lib/api.ts            # typed API client (JWT + auto-refresh)
│   └── pages/                # Home, TryOn, Checkout, Account, AuthPage, About
├── backend/
│   ├── app/                  # Flask package (factory pattern)
│   │   ├── blueprints/       # auth, tryon, products, orders, payments, health
│   │   ├── models/           # SQLAlchemy models
│   │   ├── services/         # ai_service, payment_service, storage
│   │   ├── utils/            # security, decorators, validators
│   │   ├── config.py         # env-driven config (dev/test/prod)
│   │   └── extensions.py     # db, migrate, limiter
│   ├── migrations/           # Alembic migrations
│   ├── schema.sql            # canonical SQL schema (documentation)
│   ├── seed.py               # demo products + admin
│   ├── wsgi.py / manage.py   # entry points
│   └── requirements.txt
├── docker-compose.yml        # db + api + nginx SPA
├── Dockerfile                # frontend (build -> nginx)
├── render.yaml               # Render blueprint
├── DEPLOYMENT.md             # full deployment guide
├── SCHEMA.md                 # database schema + ERD
├── MODIFICATIONS.md          # everything that changed and why
├── PRODUCTION_CHECKLIST.md
└── SECURITY_CHECKLIST.md
```

---

## Quickstart (local development)

### 1. Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # then edit secrets
export FLASK_APP=manage.py                             # Windows: set FLASK_APP=manage.py
flask db upgrade                                       # create tables (SQLite by default)
flask seed                                             # load demo products
python app.py                                          # http://localhost:5000
```

With no `FASHN_API_KEY` the AI runs in **simulation mode**; with no
`STRIPE_SECRET_KEY` checkout runs in **test mode**. Both flows work end-to-end so
you can develop without external accounts.

### 2. Frontend

```bash
npm install
cp .env.example .env            # VITE_API_URL=http://localhost:5000
npm run dev                     # http://localhost:5173
```

### 3. One-command full stack (Docker)

```bash
cp backend/.env.example backend/.env     # fill secrets
docker compose up --build                # http://localhost:8080
```

---

## Key API endpoints

| Method | Path                              | Auth | Purpose                          |
|-------:|-----------------------------------|:----:|----------------------------------|
| GET    | `/health`                         |  –   | Liveness probe                   |
| GET    | `/api/config`                     |  –   | Public client config             |
| POST   | `/api/auth/register`              |  –   | Create account                   |
| POST   | `/api/auth/login`                 |  –   | Obtain tokens                    |
| POST   | `/api/auth/refresh`               |  –   | Refresh access token             |
| GET    | `/api/auth/me`                    | JWT  | Current user                     |
| PATCH  | `/api/auth/me`                    | JWT  | Update profile                   |
| POST   | `/api/auth/forgot-password`       |  –   | Email a reset link               |
| POST   | `/api/auth/reset-password`        |  –   | Set a new password via token     |
| POST   | `/api/auth/verify-email`          |  –   | Confirm email via token          |
| POST   | `/api/auth/resend-verification`   | JWT  | Resend the verification email    |
| GET    | `/api/products`                   |  –   | List catalogue                   |
| POST   | `/api/tryon`                      | opt  | Generate try-on (saves if auth)  |
| GET    | `/api/tryon/history`              | JWT  | User's saved fits                |
| POST   | `/api/checkout`                   | JWT  | Create order + payment intent    |
| POST   | `/api/orders/<num>/confirm`       | JWT  | Finalise payment                 |
| GET    | `/api/orders`                     | JWT  | Order history                    |
| POST   | `/api/payments/webhook`           |  –*  | Stripe webhook (signed)          |

\* Verified by Stripe signature, not a JWT.

See `DEPLOYMENT.md` for going to production and `SECURITY_CHECKLIST.md` before launch.
