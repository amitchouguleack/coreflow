-- Migration 007: Add blacklist table for permanent opt-outs.
-- Run this in the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS blacklist (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  business_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(business_id, phone)
);

CREATE INDEX idx_blacklist_business_phone ON blacklist(business_id, phone);

ALTER TABLE blacklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage blacklist"
  ON blacklist FOR ALL
  WITH CHECK (true);
