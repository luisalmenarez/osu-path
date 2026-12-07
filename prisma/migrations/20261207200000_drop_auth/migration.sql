-- Better Auth leaves with the template's private area (docs/decisions.md, osu!path 015): osu!path
-- has no users, sessions or API keys. Children first, then users.
DROP TABLE IF EXISTS "api_keys";
DROP TABLE IF EXISTS "sessions";
DROP TABLE IF EXISTS "accounts";
DROP TABLE IF EXISTS "verifications";
DROP TABLE IF EXISTS "rate_limits";
DROP TABLE IF EXISTS "users";
