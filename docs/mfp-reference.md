# MyFitnessPal Feature Reference (implementation guide)

Condensed from research (2026-07-26). Drives feature parity for OpenFitnessPal.
Everything MFP gates behind Premium, we ship **free**.

## Load-bearing numbers (confirmed)
- **BMR:** Mifflin–St Jeor. Men `10·kg + 6.25·cm − 5·age + 5`; Women `−161`.
- **Model:** NEAT — activity level excludes workouts; logged exercise is *added back*.
- **Maintenance:** `BMR × activityMultiplier`.
- **Daily goal:** `maintenance − deficit`, clamped to floor. Runtime remaining: `goal − food + exercise`.
- **Deficit:** 500 kcal/day per 1 lb/week (3500 kcal ≈ 1 lb; 7700 ≈ 1 kg).
- **Floors:** 1200 kcal women / 1500 kcal men.
- **Default macros:** 50% carbs / 20% protein / 30% fat. Macro % editable in 5% steps, sum 100.
- **Activity multipliers (MFP-approx, reverse-engineered):** Not Very 1.25 · Lightly 1.4 · Active 1.6 · Very 1.8.
- **Weekly rate options:** 0.5 / 1 / 1.5 / 2 lb per week.
- **Steps goal default:** 10,000.

## Onboarding
Goal type (lose/maintain/gain) → activity level (4) → sex → age/DOB → height → current weight → goal weight (reporting only, NOT in calc) → weekly rate → account.

## Diary
- Meals: Breakfast, Lunch, Dinner, Snacks; renameable; up to **6** meals (global names).
- Header: Goal − Food + Exercise = Remaining.
- Copy meal / copy day (to/from date).
- Per-day food + exercise notes.
- **Complete Diary:** 5-week weight projection — "if every day were like today, you'd weigh X in 5 weeks" (dailyDelta = food − maintenance; Δweight = dailyDelta·35/7700 kg). Under-eating warning below floors.
- Food picker tabs: Recent · Frequent · My Foods · Meals · Recipes.

## Food model (17 fields)
Required: Calories, Carbs, Fat, Protein. Plus: saturated/poly/mono/trans fat, cholesterol(mg), sodium(mg), potassium(mg), fiber(g), sugar(g), vitamin A/C, calcium, iron (% DV). (Added Sugars/Vitamin D assumed absent.) Serving unit + servings-per-container; fractional/decimal quantities.

## Barcode
Scan UPC → prefill nutrition. (Premium in MFP → **free here** via Open Food Facts.) Multi-add supported.

## Custom foods & recipes
- Custom food: brand, description, serving size, servings/container, nutrients.
- Recipe builder: set servings → add ingredients → per-serving nutrition. Save to box / save & log.
- Recipe import from URL (nice-to-have).
- Saved Meals: group foods for one-tap logging.

## Quick add
Quick Add calories (free); Quick Add macros (grams → auto calories).

## Exercise
- Cardio: name, minutes, calories burned (MET × weight/age/sex). Added to day immediately.
- **Strength: sets/reps/weight → 0 diary calories** (confirmed). Exception: Workout Routines count.
- Recent exercises for quick re-log.

## Nutrition reports
- Tabs: Calories (per-meal % pie), Macros (pie + grams, % of calories via 4/4/9), Nutrients (table consumed/goal/remaining). Day/Week toggle.
- Weekly bar charts.

## Progress
- Weight (1/day), goal weight (reporting), starting weight.
- Measurements: Weight, Neck, Waist, Hips (+ custom). 1 value/measurement/day.
- Progress photos (mobile).
- Chart windows: 7/30/60/90/365/All.
- BMI: computed (not first-class in MFP; we can surface it).

## Water
Store mL; display cups/fl oz/mL; quick-add presets; goal default ~8 cups (2000 mL).

## Goals settings (all free here)
Calorie goal; macros by % or **grams**; per-meal goals; per-weekday goals; micronutrient goals; fitness goals (steps 10k, exercise cal/week, workouts/week).

## Extras to include
- Streak: consecutive days with ≥1 food logged.
- Reminders (meal/water/weigh-in) — local notifications.
- **Intermittent Fasting tracker:** presets 12:12 / 14:10 / 16:8 (+ we can add 18:6/20:4), timer start/stop, fasting history.
- Units: weight lb/kg/st, height ft-in/cm, energy cal/kJ, water cups/floz/mL.
- Data export (CSV) — free here.

## Skipped / future (need paid infra → keep app free)
- AI trio: Meal Scan (vision), Voice Log, AI Coach — need an LLM/vision budget. Stub or omit to stay $0.
- Grocery delivery integrations, wearable syncs (Apple Health/Google Fit) — later.
