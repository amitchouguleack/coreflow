-- Migration 006: Add credit system to accounts, create credit_purchases table.
-- Run this in the Supabase SQL Editor.

ALTER TABLE accounts
  ADD COLUMN IF NOT EXISTS credit_balance INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS legal_disclaimer_accepted BOOLEAN DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS credit_purchases (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id TEXT NOT NULL,
  amount INTEGER NOT NULL,         -- dollar amount paid (e.g. 2000 = $20.00 in Stripe cents)
  credits INTEGER NOT NULL,         -- credits received (e.g. 100)
  stripe_session_id TEXT UNIQUE,    -- Stripe Checkout session ID
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_credit_purchases_user_id ON credit_purchases(user_id);

ALTER TABLE credit_purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own purchases"
  ON credit_purchases FOR SELECT
  USING (user_id = requesting_user_id());

CREATE POLICY "Service role can insert purchases"
  ON credit_purchases FOR INSERT
  WITH CHECK (true);
