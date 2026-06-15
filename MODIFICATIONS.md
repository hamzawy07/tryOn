# Modifications Performed

This is the full record of what changed to take the project from a demo to a
production-ready application, grouped by area.

## 1. Critical security fixes
- **Removed a live secret from version control.** `backend/.env` contained a real
  Replicate API token. The file was deleted from the deliverable; only
  `.env.example` (placeholders) remains. **Action required: rotate that token in the
  Replicate dashboard — treat it as compromised.**
- **Locked down CORS.** Was `origins: "*"`; now an environment-driven allow-list
  (`CORS_ORIGINS`), and the production config refuses to boot if it contains `*`.
- **Disabled debug in production.** `FLASK_DEBUG` no longer defaults on for prod;
  the production config validates `SECRET_KEY`, database and CORS at startup.
- **Hardened file uploads.** Uploads are now validated as real images with Pillow,
  re-encoded (stripping EXIF/metadata and any embedded payloads), size-limited
  (`MAX_CONTENT_LENGTH`), and stored under randomised, traversal-safe names.
- **Added security headers** (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, and HSTS in production).
- **Added rate limiting** (Flask-Limiter) on auth, try-on and checkout endpoints.

## 2. Database (was: none)
- Introduced SQLAlchemy + Flask-Migrate. New models: `User`, `Product`,
  `TryOnResult`, `Order`, `OrderItem`, `Transaction`, `Subscription`.
- Added the initial Alembic migration, a canonical `schema.sql`, and a `seed.py`
  for demo products and an optional admin user.
- Money stored as integer minor units everywhere; timestamps on every table.

## 3. Authentication & accounts (was: none)
- JWT access + refresh tokens; scrypt password hashing via Werkzeug.
- Endpoints: register, login, refresh, `GET/PATCH /me`, plus **password reset**
  (`forgot-password`/`reset-password`) and **email verification**
  (`verify-email`/`resend-verification`) backed by signed, expiring tokens and a
  pluggable email service (logs links in dev, SMTP in prod).
- Frontend `AuthContext`, `lib/api.ts` client with transparent token refresh,
  `Login`/`Register` pages, an `Account` page (profile + order history + saved
  try-on fits), and a `ProtectedRoute` guard.
- Navbar user icon now routes to account/sign-in; Sidebar shows account/sign-in.
- Added Forgot-password, Reset-password and Verify-email pages with routes and a
  "Forgot your password?" link on sign-in.

## 4. Checkout & payments (was: fully faked)
- Replaced the `setTimeout` fake with a real flow: `POST /api/checkout` creates an
  `Order` + `OrderItem`s, **recomputes prices server-side** (client prices for
  catalogue items are ignored, custom items are capped), then creates a Stripe
  PaymentIntent and a `Transaction` row.
- **Card data no longer collected on our server.** The PCI-sensitive card inputs
  were removed; the design uses Stripe's hosted element (live) or a clearly-flagged
  test mode (no key configured).
- Added order confirmation that verifies PaymentIntent status with Stripe, a Stripe
  **webhook** receiver as the authoritative payment-status writer, and order-history
  endpoints. Order status tracking added (`pending → paid → … → delivered`).

## 5. Backend architecture
- Refactored the single 164-line `app.py` into an application-factory package with
  blueprints (`auth`, `tryon`, `products`, `orders`, `payments`, `health`),
  services (`ai_service`, `payment_service`, `storage`), utils and config classes.
- Centralised JSON error handling (413/429/404/500 and generic), input validation
  with marshmallow schemas, and structured logging. Stack traces are never leaked
  to clients.
- `app.py` kept as a thin compatibility shim so `python app.py` still works;
  `wsgi.py` + `gunicorn.conf.py` added for production serving.

## 6. AI integration
- Moved inference into `services/ai_service.py`: retries with backoff, robust output
  parsing across Replicate client versions, graceful fallback, and a swap point for a
  self-hosted IDM-VTON endpoint. Model id, steps and simulation toggle are env-driven.
- Results are persisted and linked to the user; failures are recorded, not crashed.

## 7. Frontend fixes & UX
- **Bug:** Navbar used `lg:pl-70` (not a Tailwind class) → fixed to `lg:pl-64` to
  align with the 16rem sidebar.
- **Bug:** the mobile hamburger and search buttons did nothing → hamburger now opens a
  working mobile menu; the dead search button was removed.
- **Bug:** `tsconfig.app.json`/`tsconfig.node.json` had an invalid
  `"ignoreDeprecations": "6.0"` and referenced a deleted `vite.config.js` → both fixed;
  the project now typechecks cleanly.
- TryOn now uses the shared API client (auth header, env base URL, real error
  messages) instead of a hard-coded `http://localhost:5000`.
- Added loading indicators, inline form validation and friendly error states across
  auth, checkout and account flows.

## 8. Project hygiene / deployment
- **Removed 318 MB of committed bloat:** a bundled Windows Node runtime
  (`node-v22.14.0-win-x64`, 101 MB) and `.npm_cache` (217 MB), plus `dist/`, `.vscode/`,
  and duplicate files (`vite.config.js`, `copy_images.js/.cjs`, `start.bat`).
- Added `.gitignore`, frontend + backend `Dockerfile`s, `nginx.conf`,
  `docker-compose.yml`, `render.yaml`, Railway `nixpacks.toml`/`Procfile`,
  `runtime.txt`, and `.env.example` templates for both apps.

> Note: `node_modules` was shipped from a Windows machine and contains only Windows
> rollup binaries, so a production `vite build` must be run after a fresh
> `npm install` (which fetches the correct platform binary). The TypeScript
> typecheck passes cleanly as-is.
