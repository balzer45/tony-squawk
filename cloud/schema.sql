-- Tony Squawk Cloud Sync schema for Cloudflare D1 (SQLite)
-- Apply with: npx wrangler d1 execute tony-squawk-cloud --remote --file=cloud/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT NOT NULL,
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_saves (
  user_id INTEGER PRIMARY KEY,
  saves_json TEXT NOT NULL DEFAULT '{}',
  phone_profile_json TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
