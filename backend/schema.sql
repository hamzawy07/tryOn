-- =====================================================================
-- VOSKI AI Try-On — Canonical database schema (PostgreSQL)
-- This file documents the schema. In practice, tables are created and
-- evolved through Flask-Migrate / Alembic migrations (migrations/).
-- =====================================================================

-- ---------- USERS ----------
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(120),
    role          VARCHAR(20)  NOT NULL DEFAULT 'user',   -- user | admin
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    email_verified BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);

-- ---------- PRODUCTS ----------
CREATE TABLE IF NOT EXISTS products (
    id          SERIAL PRIMARY KEY,
    slug        VARCHAR(140) NOT NULL UNIQUE,
    name        VARCHAR(160) NOT NULL,
    description TEXT,
    price_cents INTEGER      NOT NULL DEFAULT 0,           -- minor units
    currency    VARCHAR(8)   NOT NULL DEFAULT 'egp',
    image_url   VARCHAR(512),
    category    VARCHAR(40)  NOT NULL DEFAULT 'upper_body',
    stock       INTEGER      NOT NULL DEFAULT 0,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------- TRY-ON RESULTS ----------
CREATE TABLE IF NOT EXISTS tryon_results (
    id            SERIAL PRIMARY KEY,
    user_id       INTEGER REFERENCES users(id) ON DELETE CASCADE,
    person_image  VARCHAR(255),
    garment_image VARCHAR(255),
    garment_label VARCHAR(160),
    category      VARCHAR(40)  NOT NULL DEFAULT 'upper_body',
    result_url    TEXT,
    mode          VARCHAR(20)  NOT NULL DEFAULT 'simulated', -- live | simulated
    status        VARCHAR(20)  NOT NULL DEFAULT 'pending',   -- pending|done|failed
    error         TEXT,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_tryon_user ON tryon_results (user_id);

-- ---------- ORDERS ----------
CREATE TABLE IF NOT EXISTS orders (
    id               SERIAL PRIMARY KEY,
    order_number     VARCHAR(32)  NOT NULL UNIQUE,
    user_id          INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status           VARCHAR(20)  NOT NULL DEFAULT 'pending',
    subtotal_cents   INTEGER      NOT NULL DEFAULT 0,
    shipping_cents   INTEGER      NOT NULL DEFAULT 0,
    tax_cents        INTEGER      NOT NULL DEFAULT 0,
    total_cents      INTEGER      NOT NULL DEFAULT 0,
    currency         VARCHAR(8)   NOT NULL DEFAULT 'egp',
    shipping_name    VARCHAR(160),
    shipping_email   VARCHAR(255),
    shipping_address VARCHAR(255),
    shipping_city    VARCHAR(120),
    shipping_zip     VARCHAR(40),
    shipping_country VARCHAR(80),
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_orders_user ON orders (user_id);
CREATE INDEX IF NOT EXISTS ix_orders_number ON orders (order_number);
CREATE INDEX IF NOT EXISTS ix_orders_status ON orders (status);

-- ---------- ORDER ITEMS ----------
CREATE TABLE IF NOT EXISTS order_items (
    id               SERIAL PRIMARY KEY,
    order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id       INTEGER REFERENCES products(id) ON DELETE SET NULL,
    name             VARCHAR(200) NOT NULL,
    image_url        VARCHAR(512),
    unit_price_cents INTEGER NOT NULL DEFAULT 0,
    quantity         INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS ix_order_items_order ON order_items (order_id);

-- ---------- TRANSACTIONS ----------
CREATE TABLE IF NOT EXISTS transactions (
    id           SERIAL PRIMARY KEY,
    order_id     INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
    provider     VARCHAR(40)  NOT NULL DEFAULT 'stripe',
    provider_ref VARCHAR(255),
    amount_cents INTEGER      NOT NULL DEFAULT 0,
    currency     VARCHAR(8)   NOT NULL DEFAULT 'egp',
    status       VARCHAR(30)  NOT NULL DEFAULT 'requires_payment',
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_txn_order ON transactions (order_id);
CREATE INDEX IF NOT EXISTS ix_txn_ref ON transactions (provider_ref);

-- ---------- SUBSCRIPTIONS ----------
CREATE TABLE IF NOT EXISTS subscriptions (
    id                 SERIAL PRIMARY KEY,
    user_id            INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan               VARCHAR(40)  NOT NULL DEFAULT 'free',   -- free|pro|studio
    status             VARCHAR(30)  NOT NULL DEFAULT 'active', -- active|cancelled|past_due
    provider           VARCHAR(40)  NOT NULL DEFAULT 'stripe',
    provider_ref       VARCHAR(255),
    current_period_end TIMESTAMP,
    created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_subs_user ON subscriptions (user_id);
