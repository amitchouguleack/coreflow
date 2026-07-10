CREATE TABLE accounts (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL,
  business_name TEXT,
  business_type TEXT,
  google_refresh_token TEXT,
  twilio_phone TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  status TEXT DEFAULT 'trial' CHECK (status IN ('trial', 'active', 'canceled')),
  timezone TEXT DEFAULT 'America/New_York',
  texts_sent INTEGER DEFAULT 0,
  opted_out_numbers TEXT[] DEFAULT '{}',
  total_texts_sent INTEGER DEFAULT 0,
  total_shows_saved INTEGER DEFAULT 0,
  total_revenue_saved INTEGER DEFAULT 0,
  account_tier TEXT DEFAULT 'standard',
  external_calendar_url TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_accounts_status ON accounts(status);

-- Row Level Security
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own account"
  ON accounts FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can insert own account"
  ON accounts FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "Users can update own account"
  ON accounts FOR UPDATE
  USING (id = auth.uid());
