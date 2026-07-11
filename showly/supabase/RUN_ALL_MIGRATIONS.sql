-- Bare minimum SQL for Showly mock mode
-- Copy-paste this into Supabase SQL Editor, then run: npm run seed

-- 1. Add missing columns to accounts
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS credit_balance INTEGER DEFAULT 0;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS legal_disclaimer_accepted BOOLEAN DEFAULT FALSE;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS preset_discounts JSONB DEFAULT '{"hair":"50%","nails":"40%"}';

-- 2. Customers
CREATE TABLE IF NOT EXISTS customers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL,
  first_name TEXT,
  phone TEXT NOT NULL,
  last_visit TIMESTAMPTZ,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(business_id, phone)
);

-- 3. Message log
CREATE TABLE IF NOT EXISTS message_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL,
  target_number TEXT NOT NULL,
  text_content TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  twilio_sid TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Blacklist
CREATE TABLE IF NOT EXISTS blacklist (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(business_id, phone)
);

-- 5. Attributions
CREATE TABLE IF NOT EXISTS attributions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  revenue NUMERIC(10,2) DEFAULT 0,
  source TEXT DEFAULT 'sms_blast',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
