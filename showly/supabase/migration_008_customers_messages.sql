-- Migration 008: Add customers, message_log, attributions tables + preset_discounts column.
-- Run this in the Supabase SQL Editor.

-- Add preset_discounts JSON to accounts
ALTER TABLE accounts
  ADD COLUMN IF NOT EXISTS preset_discounts JSONB DEFAULT '{"hair":"50%","nails":"40%"}';

-- Customers table (synced from Google Calendar)
CREATE TABLE IF NOT EXISTS customers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  first_name TEXT,
  phone TEXT NOT NULL,
  last_visit TIMESTAMPTZ,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(business_id, phone)
);

CREATE INDEX idx_customers_business_phone ON customers(business_id, phone);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage customers"
  ON customers FOR ALL
  WITH CHECK (true);

-- Message log (tracks every SMS sent)
CREATE TABLE IF NOT EXISTS message_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  target_number TEXT NOT NULL,
  text_content TEXT NOT NULL,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'failed', 'queued')),
  twilio_sid TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_message_log_business_status ON message_log(business_id, status);

ALTER TABLE message_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage message_log"
  ON message_log FOR ALL
  WITH CHECK (true);

-- Attributions (tracks revenue from SMS-driven bookings)
CREATE TABLE IF NOT EXISTS attributions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  customer_phone TEXT NOT NULL,
  revenue NUMERIC(10,2) DEFAULT 0,
  source TEXT DEFAULT 'sms_blast',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_attributions_business_date ON attributions(business_id, created_at);

ALTER TABLE attributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage attributions"
  ON attributions FOR ALL
  WITH CHECK (true);
