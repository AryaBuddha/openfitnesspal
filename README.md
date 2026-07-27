# OpenFitnessPal

A free, open-source, **no-paywall** clone of MyFitnessPal — built to be published
on the App Store and Play Store at **$0 running cost**.

Every feature MyFitnessPal locks behind Premium (barcode scanning, gram-level
macro goals, per-meal goals, net-carbs, weekly reports, CSV export, the
intermittent-fasting tracker) ships here **free**.

## Why it's cheap to run
- **Local-first:** all data lives in on-device SQLite (`expo-sqlite`). The app is
  fully usable offline with **no server and no monthly bill**.
- **Free food data:** [Open Food Facts](https://openfoodfacts.org) (3M+ products,
  no API key) for search + barcode lookup, cached locally.
- **Optional cloud sync:** sign in (magic link / Google / Apple / guest) to back
  up and sync to **Supabase** — which fits comfortably in its free tier.
- No ads, no paywall, no subscriptions.

## Features
- **Onboarding** → BMR/TDEE via Mifflin-St Jeor, calorie & macro goals (MFP-parity
  formulas: 50/30/20 default macros, 1200/1500 kcal floors, activity multipliers).
- **Diary** — Breakfast/Lunch/Dinner/Snacks, `Goal − Food + Exercise = Remaining`,
  copy day, Complete Diary with the 5-week weight projection.
- **Food** — search (Open Food Facts), **free barcode scanner**, custom foods,
  recipes, saved meals, quick add (calories + macros).
- **Exercise** — cardio (MET-based calorie burn) and strength (0 diary calories,
  matching MFP).
- **Progress** — weight trend chart, body measurements, BMI.
- **Water** tracking, **Intermittent Fasting** timer (12:12 → 20:4).
- **Nutrition reports** — calories-by-meal, macro donut, nutrient table, Day/Week.
- **Goals editor** — calorie goal, macro split (5% steps or grams), rate, activity.
- **Reminders** — local daily notifications. **Settings** — units, exercise-calorie
  toggle, CSV export, reset.

## Tech
Expo (React Native) + TypeScript · Expo Router · expo-sqlite · expo-camera ·
react-native-svg (custom charts + icons, no heavy deps) · Supabase (auth + sync).

## Run it
```bash
npm install
npx expo start          # then press i / a / w for iOS / Android / web
```

## Cloud sync (optional)
See [`supabase/README.md`](./supabase/README.md). Copy `.env.example` → `.env`,
add your **project URL** and **anon/publishable key**, run the migration. Without
these the app runs local-only.

> ⚠️ Never put the `sb_secret_...` service-role key in `.env` or the client — it
> bypasses Row-Level Security. The client only ever uses the publishable key.

## Build for the stores
```bash
npm i -g eas-cli && eas login
eas build --platform ios       # App Store
eas build --platform android   # Play Store
```

## Notes / limitations
- **Web** is a bonus target. Text food-search is blocked in browsers by Open Food
  Facts' CORS policy (native has no such restriction, so it works on iOS/Android).
  Barcode lookup's endpoint is CORS-enabled.
- Sync v1 is an additive union-merge; cross-device deletions aren't propagated yet.

## License
MIT — free to use, modify, and publish.
