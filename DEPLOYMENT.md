# Deployment Guide

This covers four supported targets: Docker/VPS, Render, Railway, and a manual VPS
setup. Whichever you pick, the prerequisites are the same.

## 0. Prerequisites & secrets

Generate two strong secrets:

```bash
python -c "import secrets; print(secrets.token_hex(32))"   # SECRET_KEY
python -c "import secrets; print(secrets.token_hex(32))"   # JWT_SECRET_KEY
```

Collect these values:

| Variable | Where to get it |
|---|---|
| `SECRET_KEY`, `JWT_SECRET_KEY` | generated above |
| `DATABASE_URL` | your Postgres instance (`postgresql+psycopg2://…`) |
| `CORS_ORIGINS` | your frontend's public URL(s), comma-separated |
| `FASHN_API_KEY` | https://app.fashn.ai/api (Developer API → create key) |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` | https://dashboard.stripe.com/apikeys |
| `STRIPE_WEBHOOK_SECRET` | created when you add the webhook (step in §5) |

Set `FLASK_CONFIG=production` and `AI_ALLOW_SIMULATION=False` for a real launch.

---

## 1. Docker Compose (single VPS, recommended)

```bash
cp backend/.env.example backend/.env     # fill in all secrets
# set a strong POSTGRES_PASSWORD in your shell or a root .env
docker compose up --build -d
```

This starts Postgres, the Flask API (gunicorn, migrations auto-applied on boot) and
an nginx container serving the built SPA and proxying `/api`. App is on
`http://<server>:8080`. Put a TLS-terminating reverse proxy (Caddy/Traefik/nginx +
Let's Encrypt) in front for HTTPS, and point `CORS_ORIGINS` at your real domain.

Seed demo data once:

```bash
docker compose exec backend flask seed
```

---

## 2. Render (managed)

1. Push the repo to GitHub.
2. In Render: **New → Blueprint**, select the repo. `render.yaml` provisions the
   Postgres DB, the Python API and the static site.
3. Fill the `sync: false` env vars in the dashboard: `CORS_ORIGINS` (= the static
   site URL), `FASHN_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
   and on the static site `VITE_API_URL` (= the API URL).
4. Migrations run automatically via the start command (`flask db upgrade`).

---

## 3. Railway

1. **New Project → Deploy from repo**, add a **PostgreSQL** plugin.
2. Backend service root = `backend/` (Nixpacks reads `nixpacks.toml`). Railway injects
   `DATABASE_URL`; add the remaining secrets. Start command applies migrations then
   runs gunicorn.
3. Add a second service for the frontend (static) or deploy the frontend separately
   (Vercel/Netlify) with `VITE_API_URL` pointing at the Railway API URL.

---

## 4. Manual VPS (no Docker)

```bash
# Backend
cd backend && python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
export FLASK_APP=manage.py FLASK_CONFIG=production
# export all secrets / use a process manager's env file
flask db upgrade && flask seed
gunicorn -c gunicorn.conf.py wsgi:app        # run under systemd or supervisor

# Frontend (build once, serve with nginx)
npm ci && VITE_API_URL=https://api.yourdomain.com npm run build
# copy dist/ to your web root; use nginx.conf as a starting point
```

Run gunicorn behind nginx; serve `dist/` statically and proxy `/api` + `/health`
to gunicorn (see `nginx.conf`).

---

## 5. Going live with Stripe

1. Add **publishable** + **secret** keys to the frontend/backend env.
2. Create a webhook endpoint in the Stripe dashboard pointing at
   `https://api.yourdomain.com/api/payments/webhook`, subscribing to
   `payment_intent.succeeded` and `payment_intent.payment_failed`. Copy its signing
   secret into `STRIPE_WEBHOOK_SECRET`.
3. To collect real cards, mount Stripe's PaymentElement on the checkout page:
   `npm i @stripe/stripe-js @stripe/react-stripe-js`, initialise with the
   publishable key from `/api/config`, and confirm the PaymentIntent using the
   `client_secret` returned by `/api/checkout`. The webhook then flips the order to
   `paid`. The integration point is marked in `src/pages/Checkout.tsx`.

---

## 6. Swapping the inference provider (optional)

The [FASHN API](https://docs.fashn.ai/) is the default inference provider. The
inference concern is isolated in `backend/app/services/ai_service.py`: to use a
different provider (or a self-hosted try-on model), replace `_run_fashn()` with an
HTTP call to your endpoint. Everything else (persistence, retries, simulation
fallback) is unchanged.

---

## 7. Storage note

Uploads/results are written to local disk by default. On ephemeral hosts (Render free,
Railway) use object storage (S3/Cloudflare R2) for `result` images, or rely on the
FASHN-hosted result URLs (`https://cdn.fashn.ai/…`, which is what the app stores by
default). The Docker setup uses named volumes for persistence.
