# Security Checklist

## Secrets
- [x] No secrets in source control (leaked Replicate token removed)
- [ ] **Rotate the previously-committed Replicate token immediately**
- [x] All secrets read from environment; `.env*` gitignored
- [x] Production config refuses to boot with weak/placeholder `SECRET_KEY`

## Authentication & authorization
- [x] Passwords hashed with scrypt (Werkzeug); never stored in plaintext
- [x] JWT access (short-lived) + refresh tokens; wrong token type rejected
- [x] Expired/invalid tokens rejected; disabled accounts blocked
- [x] Login does not reveal whether an email exists (generic error)
- [x] Admin-only actions gated by `admin_required`
- [ ] Consider email verification + password-reset flow before public launch

## Input validation & data integrity
- [x] All request bodies validated (marshmallow schemas)
- [x] Order prices recomputed server-side; client prices for catalogue items ignored
- [x] Custom-item prices capped to prevent tampering
- [x] SQL handled exclusively via SQLAlchemy ORM (no string-built queries)

## File uploads
- [x] Extension allow-list (png/jpg/jpeg/webp)
- [x] Real-image verification + re-encoding via Pillow (strips metadata/payloads)
- [x] Global size limit (`MAX_CONTENT_LENGTH`) → 413 on oversize
- [x] Randomised, path-traversal-safe stored filenames

## Web vulnerabilities
- [x] CORS restricted to an allow-list (no `*` in prod)
- [x] Security headers: nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy
- [x] HSTS in production
- [x] Stack traces never returned to clients; generic 500s
- [x] Rate limiting on auth/try-on/checkout (brute-force & abuse mitigation)
- [ ] Add a Content-Security-Policy header at the edge/nginx for the SPA

## Payments
- [x] PCI scope minimised: card data never reaches our server (Stripe-hosted)
- [x] Payment status confirmed server-side via Stripe + signed webhook
- [x] Transactions recorded as an auditable ledger

## Operational
- [ ] TLS everywhere; secure cookies if cookies are later introduced
- [ ] Dependency scanning (`pip-audit`, `npm audit`) in CI
- [ ] Redis-backed rate limiting in multi-worker deployments
- [ ] Regular DB backups with restore tested
