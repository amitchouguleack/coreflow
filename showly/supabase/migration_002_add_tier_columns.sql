-- Migration 002: Add multi-tier and analytics columns to accounts table
-- Run this against existing production databases

ALTER TABLE accounts
  ADD COLUMN IF NOT EXISTS opted_out_numbers TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS total_texts_sent INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_shows_saved INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_revenue_saved INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS account_tier TEXT DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS external_calendar_url TEXT DEFAULT NULL;
