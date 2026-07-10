-- Migration 004: Create calendars table with Clerk JWT-based RLS

CREATE TABLE calendars (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  text_content TEXT,
  target_number TEXT,
  processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_calendars_user_id ON calendars(user_id);

ALTER TABLE calendars ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own calendars"
  ON calendars FOR SELECT
  USING (user_id = auth.jwt()->>'sub');

CREATE POLICY "Users can insert own calendars"
  ON calendars FOR INSERT
  WITH CHECK (user_id = auth.jwt()->>'sub');

CREATE POLICY "Users can delete own calendars"
  ON calendars FOR DELETE
  USING (user_id = auth.jwt()->>'sub');
