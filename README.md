# OpenFitnessPal

A free, open-source, **no-paywall** clone of MyFitnessPal — built as a
**phone-first web app** you install straight from the browser, at **$0 running
cost**.

Every feature MyFitnessPal locks behind Premium (barcode scanning, gram-level
macro goals, per-meal goals, net-carbs, weekly reports, CSV export, the
intermittent-fasting tracker) ships here **free**.

## Install it like an app

OpenFitnessPal is a PWA: open it in your phone's browser and pin it to your
home screen. It launches full-screen (no browser chrome), keeps its own icon,
and works offline.

- **iPhone / iPad (Safari):** tap **Share** → **Add to Home Screen**.
- **Android (Chrome):** tap the **⋮ menu** → **Add to Home screen** (or the
  "Install app" prompt).

## Why it's cheap to run

- **Local-first:** all data lives in on-device SQLite (`expo-sqlite`'s WASM
  build, persisted in the browser's origin-private file system). The app is
  fully usable offline with **no server and no monthly bill**.
- **Free food data:** [Open Food Facts](https://openfoodfacts.org) (3M+
  products, no API key) for search + barcode lookup, cached locally.
- **Optional cloud sync:** sign in (magic link / Google / guest) to back up and
  sync to **Supabase** — which fits comfortably in its free tier.
- No ads, no paywall, no subscriptions.

## Features

- **Onboarding** → BMR/TDEE via Mifflin-St Jeor, calorie & macro goals (MFP-parity
  formulas: 50/30/20 default macros, 1200/1500 kcal floors, activity multipliers).
- **Diary** — Breakfast/Lunch/Dinner/Snacks, `Goal − Food + Exercise = Remaining`,
  copy day, Complete Diary with the 5-week weight projection.
- **Food** — search (Open Food Facts), **free barcode scanner** (uses your
  phone camera in the browser), custom foods, recipes, saved meals, quick add.
- **Exercise** — cardio (MET-based calorie burn) and strength (0 diary calories,
  matching MFP).
- **Progress** — weight trend chart, body measurements, BMI.
- **Water** tracking, **Intermittent Fasting** timer (12:12 → 20:4).
- **Nutrition reports** — calories-by-meal, macro donut, nutrient table, Day/Week.
- **Goals editor** — calorie goal, macro split (5% steps or grams), rate, activity.
- **Settings** — units, exercise-calorie toggle, CSV export (share sheet or
  download), reset.

## Tech

Expo (React Native for Web) + TypeScript · Expo Router · expo-sqlite (WASM/OPFS) ·
expo-camera (browser barcode scanning via `BarcodeDetector`, with a WASM
fallback for Safari) · react-native-svg (custom charts + icons, no heavy deps) ·
Supabase (auth + sync).

## Run it

```bash
npm install
npm start            # expo dev server on http://localhost:8081
```

## Build & deploy

```bash
npm run build        # static site in dist/
npm run serve        # test the production build locally
```

Deploy `dist/` to any static host. **Two requirements:**

1. **HTTPS** (the camera and offline storage require a secure context).
2. **Cross-origin isolation headers** on every response — SQLite-on-web needs
   `SharedArrayBuffer`:

   ```
   Cross-Origin-Embedder-Policy: credentialless
   Cross-Origin-Opener-Policy: same-origin
   ```

   Netlify and Cloudflare Pages pick these up automatically from the bundled
   `public/_headers` file. On EAS Hosting they come from the `expo-router`
   plugin config in `app.json`. For other hosts (Vercel, nginx, …) configure
   the headers yourself.

Single-page-app routing: all paths must serve `index.html` (Netlify/Cloudflare
handle this; `public/serve.json` covers local testing with `npx serve`).

## Cloud sync (optional)

See [`supabase/README.md`](./supabase/README.md). Copy `.env.example` → `.env`,
add your **project URL** and **anon/publishable key**, run the migration. Without
these the app runs local-only. In the Supabase dashboard, add your deployed URL
(and `http://localhost:8081` for dev) to **Auth → URL Configuration → Redirect
URLs** so magic links and Google OAuth can return to the app.

> ⚠️ Never put the `sb_secret_...` service-role key in `.env` or the client — it
> bypasses Row-Level Security. The client only ever uses the publishable key.

## Notes / limitations

- Your data lives in this browser's storage for the site. Clearing site data
  deletes it (export a CSV backup first, or turn on cloud sync). iOS can evict
  storage for websites you haven't used in a while — **installed** home-screen
  apps are exempt, so pin it.
- Food text search falls back between two Open Food Facts endpoints; barcode
  lookup uses the CORS-enabled v2 API.
- Sync v1 is an additive union-merge; cross-device deletions aren't propagated yet.
- Daily reminder notifications were a native-app feature and are gone in the
  web version (scheduled web push needs a server, which conflicts with the $0
  goal).

## License

MIT — free to use, modify, and publish.
