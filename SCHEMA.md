# Database Schema

The schema is implemented with SQLAlchemy models and versioned with Alembic
migrations (`backend/migrations/`). `backend/schema.sql` is the equivalent raw
PostgreSQL DDL for reference. All monetary values are stored as **integer minor
units** (e.g. piastres for EGP) to avoid floating-point rounding errors.

## Entity-relationship overview

```
                        ┌────────────┐
                        │   users    │
                        │────────────│
                        │ id (PK)    │
                        │ email (UQ) │
                        │ password_  │
                        │   hash     │
                        │ full_name  │
                        │ role       │
                        │ is_active  │
                        └─────┬──────┘
            ┌─────────────────┼─────────────────┬───────────────┐
            │ 1:N             │ 1:N             │ 1:N           │ 1:N
            ▼                 ▼                 ▼               ▼
   ┌────────────────┐  ┌────────────┐   ┌──────────────┐  ┌────────────────┐
   │ tryon_results  │  │   orders   │   │ transactions │  │ subscriptions  │
   │────────────────│  │────────────│   │──────────────│  │────────────────│
   │ id (PK)        │  │ id (PK)    │   │ id (PK)      │  │ id (PK)        │
   │ user_id (FK)   │  │ order_num  │   │ order_id(FK) │  │ user_id (FK)   │
   │ person_image   │  │ user_id(FK)│   │ user_id (FK) │  │ plan           │
   │ garment_image  │  │ status     │   │ provider     │  │ status         │
   │ result_url     │  │ *_cents    │   │ provider_ref │  │ provider_ref   │
   │ mode / status  │  │ shipping_* │   │ amount_cents │  │ period_end     │
   └────────────────┘  └─────┬──────┘   │ status       │  └────────────────┘
                             │ 1:N      └──────────────┘
                             ▼                 ▲
                      ┌──────────────┐         │ N:1
                      │ order_items  │         │
                      │──────────────│         │
                      │ id (PK)      │  orders ─┘ (transactions.order_id)
                      │ order_id(FK) │
                      │ product_id ──┼──► products (SET NULL on delete)
                      │ name         │
                      │ unit_price_  │
                      │   cents      │
                      │ quantity     │
                      └──────────────┘

   ┌────────────┐
   │  products  │  (referenced by order_items.product_id)
   │────────────│
   │ id (PK)    │
   │ slug (UQ)  │
   │ name       │
   │ price_cents│
   │ category   │
   │ stock      │
   │ is_active  │
   └────────────┘
```

## Tables

### `users`
The account record. Passwords are stored only as a **scrypt** hash
(`werkzeug.security`); plaintext is never persisted. `role` is `user` or `admin`.
Deleting a user cascades to their try-ons, orders and subscriptions.

### `products`
The catalogue. `price_cents` + `currency` define price; `slug` is the unique URL
key; `is_active` toggles visibility; `stock` supports inventory checks.

### `tryon_results`
One row per generation, linked to a user (nullable so guests can try once before
signing up). Stores the source filenames, the output `result_url`, the `mode`
(`live` vs `simulated`) and a `status` (`pending` → `done`/`failed`). This is the
"saved fits" gallery on the account page.

### `orders`
A purchase. `order_number` (e.g. `VOSKI-1A2B3C4D`) is the customer-facing id.
`status` follows the lifecycle `pending → paid → processing → shipped → delivered`
(plus `cancelled`/`refunded`). Totals are denormalised into `subtotal_cents`,
`shipping_cents`, `tax_cents`, `total_cents`. The shipping address is **snapshotted**
onto the order so history stays immutable even if the user later edits their data.

### `order_items`
Line items. `product_id` references `products` but is `SET NULL` on product deletion
so historical orders survive catalogue changes. `unit_price_cents` is captured at
purchase time (not read live from the product) so receipts never change.

### `transactions`
The payment ledger. One row per payment attempt with `provider` (`stripe`/`test`),
`provider_ref` (the Stripe PaymentIntent id), `amount_cents` and a `status`
(`requires_payment → processing → succeeded`/`failed`/`refunded`). The Stripe webhook
is the authoritative writer of the terminal status.

### `subscriptions`
Optional recurring plans (`free`/`pro`/`studio`) with `status`, `provider_ref` (the
Stripe subscription id) and `current_period_end`. Wired into the schema and models so
metered/subscription try-on tiers can be enabled without a migration to the core tables.

## Indexes
Indexes exist on every foreign key and on the high-traffic lookup columns:
`users.email`, `products.slug`, `orders.order_number`, `orders.status`,
`transactions.provider_ref`. These back the login, catalogue, order-lookup and
webhook-reconciliation paths.

## Migrations

```bash
export FLASK_APP=manage.py
flask db upgrade            # apply all migrations
flask db migrate -m "msg"  # autogenerate a new migration after model changes
flask db downgrade -1      # roll back one revision
```

The initial migration `0001_initial` creates every table above.
