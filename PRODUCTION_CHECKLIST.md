# Production Readiness Checklist

## Configuration
- [ ] `FLASK_CONFIG=production` and `FLASK_DEBUG=False`
- [ ] `SECRET_KEY` and `JWT_SECRET_KEY` set to unique 32-byte random values
- [ ] `DATABASE_URL` points at managed PostgreSQL (not SQLite)
- [ ] `CORS_ORIGINS` lists only your real frontend origin(s); no `*`
- [ ] `VITE_API_URL` (frontend) points at the production API URL
- [ ] `AI_ALLOW_SIMULATION=False` so missing AI config fails loudly
- [ ] `.env` files are NOT committed (verified by `.gitignore`)

## Database
- [ ] `flask db upgrade` run against the production DB
- [ ] Demo/admin seed reviewed (`flask seed`) — change/disable default admin creds
- [ ] Automated backups enabled on the database
- [ ] Connection pooling sane (`pool_pre_ping` on by default)

## AI inference
- [ ] `FASHN_API_KEY` configured (from https://app.fashn.ai/api)
- [ ] Inference timeout (`GUNICORN_TIMEOUT`) ≥ model latency (default 120s)
- [ ] Errors surface as user-friendly messages, not stack traces (verified)

## Payments
- [ ] Live Stripe keys configured; Stripe PaymentElement mounted for real cards
- [ ] Webhook endpoint registered and `STRIPE_WEBHOOK_SECRET` set
- [ ] Verified an end-to-end test purchase in Stripe test mode
- [ ] Refund/cancel policy reviewed; order statuses behave as expected

## Web / serving
- [ ] HTTPS/TLS terminated in front of the app; HSTS active
- [ ] gunicorn run under a process manager (systemd/Docker restart policy)
- [ ] `MAX_UPLOAD_MB` and nginx `client_max_body_size` aligned
- [ ] Static assets cached; SPA fallback to `index.html` works on deep links
- [ ] `/health` wired to the platform health check

## Observability & ops
- [ ] Centralised logs captured (gunicorn logs to stdout by default)
- [ ] Error monitoring (e.g. Sentry) added if desired
- [ ] Rate-limit storage uses Redis (`RATELIMIT_STORAGE_URI`) for multi-worker setups
- [ ] Uploads/results persisted (volume or object storage) on non-ephemeral hosts

## Frontend build
- [ ] Fresh `npm install` on the build host (fixes platform rollup binary)
- [ ] `npm run build` succeeds; `dist/` deployed
- [ ] Tested on mobile + desktop; navigation, cart, auth, checkout all work
