-- Migration 005: Create profiles table with Clerk JWT-based RLS
-- Run this in the Supabase SQL Editor.

-- Helper function to extract the Clerk user ID from the JWT.
-- Clerk's JWT template puts the user ID in the "sub" claim.
CREATE OR REPLACE FUNCTION requesting_user_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
AS $$
  SELECT auth.jwt()->>'sub';
$$;

-- Profiles table: id matches the Clerk user ID (e.g. "user_2abc123")
CREATE TABLE profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users can only read their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (id = requesting_user_id());

-- Users can insert their own profile row
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (id = requesting_user_id());

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (id = requesting_user_id())
  WITH CHECK (id = requesting_user_id());
