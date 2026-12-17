CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
  email_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  author TEXT NOT NULL,
  description TEXT NOT NULL,
  format TEXT NOT NULL,
  page_count INTEGER NOT NULL CHECK (page_count > 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  front_cover_path TEXT,
  back_cover_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS countries (
  code CHAR(2) PRIMARY KEY,
  name TEXT NOT NULL,
  local_currency CHAR(3) NOT NULL,
  currency_symbol TEXT NOT NULL,
  international BOOLEAN NOT NULL DEFAULT TRUE,
  pothi_listed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS country_pricing (
  country_code CHAR(2) PRIMARY KEY REFERENCES countries(code),
  display_currency CHAR(3) NOT NULL,
  display_amount_minor BIGINT,
  payment_currency CHAR(3) NOT NULL,
  payment_amount_minor BIGINT,
  shipping_minor BIGINT,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  country_code CHAR(2) NOT NULL REFERENCES countries(code),
  state TEXT NOT NULL,
  city TEXT NOT NULL,
  address_line TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_reference TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  country_code CHAR(2) NOT NULL REFERENCES countries(code),
  currency CHAR(3) NOT NULL,
  amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
  payment_status TEXT NOT NULL DEFAULT 'created',
  fulfilment_status TEXT NOT NULL DEFAULT 'awaiting_payment',
  shipping_address JSONB NOT NULL,
  razorpay_order_id TEXT UNIQUE,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS orders_customer_email_idx ON orders(customer_email);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  unit_amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  razorpay_order_id TEXT NOT NULL,
  razorpay_payment_id TEXT NOT NULL UNIQUE,
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL,
  status TEXT NOT NULL,
  refund_status TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fulfilments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'paid',
  pothi_order_reference TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id TEXT PRIMARY KEY,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed BOOLEAN NOT NULL DEFAULT FALSE,
  processed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS api_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0
);

INSERT INTO products (id, sku, name, subtitle, author, description, format, page_count, active, front_cover_path, back_cover_path)
VALUES (
  'beyond-money', 'UB-BM-001', 'Beyond Money', 'A Different View of Wealth', 'Unknown',
  'A thoughtful guide to understanding wealth beyond appearances. Explore how our relationship with money shapes our choices, how every decision carries trade-offs, and how to pursue meaningful goals without losing sight of what matters.',
  'Paperback', 150, TRUE, '/images/beyond-money-front.webp', '/images/beyond-money-back.webp'
) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, subtitle = EXCLUDED.subtitle, author = EXCLUDED.author, description = EXCLUDED.description, format = EXCLUDED.format, page_count = 150, active = TRUE, updated_at = NOW();

INSERT INTO countries (code, name, local_currency, currency_symbol, international, pothi_listed) VALUES
('IN','India','INR','₹',FALSE,FALSE),
('AU','Australia','AUD','A$',TRUE,TRUE),
('AT','Austria','EUR','€',TRUE,TRUE),
('BE','Belgium','EUR','€',TRUE,TRUE),
('CA','Canada','CAD','C$',TRUE,TRUE),
('HR','Croatia','EUR','€',TRUE,TRUE),
('CZ','Czech Republic','CZK','Kč',TRUE,TRUE),
('FI','Finland','EUR','€',TRUE,TRUE),
('FR','France','EUR','€',TRUE,TRUE),
('DE','Germany','EUR','€',TRUE,TRUE),
('GR','Greece','EUR','€',TRUE,TRUE),
('HK','Hong Kong','HKD','HK$',TRUE,TRUE),
('HU','Hungary','HUF','Ft',TRUE,TRUE),
('ID','Indonesia','IDR','Rp',TRUE,TRUE),
('IE','Ireland','EUR','€',TRUE,TRUE),
('IT','Italy','EUR','€',TRUE,TRUE),
('JP','Japan','JPY','¥',TRUE,TRUE),
('KR','Korea','KRW','₩',TRUE,TRUE),
('LV','Latvia','EUR','€',TRUE,TRUE),
('NL','Netherlands','EUR','€',TRUE,TRUE),
('NZ','New Zealand','NZD','NZ$',TRUE,TRUE),
('NO','Norway','NOK','kr',TRUE,TRUE),
('PH','Philippines','PHP','₱',TRUE,TRUE),
('PL','Poland','PLN','zł',TRUE,TRUE),
('PT','Portugal','EUR','€',TRUE,TRUE),
('RO','Romania','RON','lei',TRUE,TRUE),
('RU','Russia','RUB','₽',TRUE,TRUE),
('SG','Singapore','SGD','S$',TRUE,TRUE),
('ES','Spain','EUR','€',TRUE,TRUE),
('SE','Sweden','SEK','kr',TRUE,TRUE),
('CH','Switzerland','CHF','CHF',TRUE,TRUE),
('TW','Taiwan','TWD','NT$',TRUE,TRUE),
('TH','Thailand','THB','฿',TRUE,TRUE),
('TR','Turkey','TRY','₺',TRUE,TRUE),
('UA','Ukraine','UAH','₴',TRUE,TRUE),
('GB','United Kingdom','GBP','£',TRUE,TRUE),
('US','United States','USD','$',TRUE,TRUE)
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, local_currency = EXCLUDED.local_currency, currency_symbol = EXCLUDED.currency_symbol, pothi_listed = EXCLUDED.pothi_listed;

INSERT INTO country_pricing (country_code, display_currency, display_amount_minor, payment_currency, payment_amount_minor, shipping_minor, enabled)
VALUES ('IN','INR',54900,'INR',54900,NULL,TRUE)
ON CONFLICT (country_code) DO NOTHING;

INSERT INTO country_pricing (country_code, display_currency, display_amount_minor, payment_currency, payment_amount_minor, shipping_minor, enabled)
SELECT code, local_currency, NULL, 'INR', NULL, NULL, FALSE FROM countries WHERE international = TRUE
ON CONFLICT (country_code) DO NOTHING;
