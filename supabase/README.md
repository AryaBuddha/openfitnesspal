# Supabase setup

OpenFitnessPal is **offline-first**: all data lives in on-device SQLite and the
app works with no account. Signing in (magic link, Google, Apple, or guest)
backs everything up to Supabase and syncs across devices — on the free tier.

## 1. Create the schema
Run [`migrations/0001_init.sql`](./migrations/0001_init.sql) in the Supabase
**SQL editor** (or `supabase db push`). It creates one table per data type,
all protected by Row-Level Security (`user_id = auth.uid()`).

## 2. Get your client keys
In **Project Settings → API**, copy:
- **Project URL** → `EXPO_PUBLIC_SUPABASE_URL`
- **anon / publishable key** (`sb_publishable_...`) → `EXPO_PUBLIC_SUPABASE_ANON_KEY`

Put them in `.env` (see `.env.example`). Restart Metro with `-c` to clear cache.

> ⚠️ The **service-role** (`sb_secret_...`) key must NEVER go in the app or
> `.env` — it bypasses RLS. Use it only for server-side admin tasks.

## 3. Enable auth providers
In **Authentication → Providers**:
- **Email**: enable; magic-link / OTP works out of the box.
- **Anonymous**: enable to allow "Continue as guest".
- **Google**: add OAuth client ID/secret; add redirect `openfitnesspal://auth-callback`.
- **Apple**: configure Services ID + key; native iOS sign-in uses the identity token.

Add `openfitnesspal://auth-callback` to **URL Configuration → Redirect URLs**.

## 4. Sync behavior (v1)
- On sign-in and via "Sync now", local rows are upserted to Supabase and
  remote rows missing locally are pulled down (additive union merge).
- Deletions are not yet propagated across devices (tombstones are the planned
  follow-up).
