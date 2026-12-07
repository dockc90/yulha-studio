-- ==============================================================================
-- Yulha Studio - Cloudflare D1 (SQLite) Production Schema
-- Database: yulha-studio-db
-- Replaces legacy Supabase storage for projects, 6-digit sync codes, and cloud drafts
-- ==============================================================================

CREATE TABLE IF NOT EXISTS yulha_projects (
  id TEXT PRIMARY KEY,
  figure_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'entertainment',
  full_script TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_yulha_projects_updated_at
  ON yulha_projects (updated_at DESC);

CREATE TABLE IF NOT EXISTS yulha_sync_codes (
  code TEXT PRIMARY KEY,
  projects_json TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_yulha_sync_codes_expires_at
  ON yulha_sync_codes (expires_at);

CREATE TABLE IF NOT EXISTS yulha_drafts (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
