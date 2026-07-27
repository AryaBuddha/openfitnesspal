/**
 * Nutrition & energy calculations.
 *
 * Mirrors MyFitnessPal's approach: BMR via Mifflin-St Jeor, an activity
 * multiplier for maintenance calories (TDEE), then a deficit/surplus based on
 * the desired weekly rate of weight change. 1 kg of body fat ≈ 7700 kcal, and
 * 1 lb ≈ 3500 kcal, which is the constant MFP uses (500 kcal/day = 1 lb/week).
 */

import type {
  ActivityLevel,
  MacroSplit,
  Nutrition,
  Sex,
  UserProfile,
} from '../types';

export const KCAL_PER_KG = 7700;
export const KCAL_PER_LB = 3500;
export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

/** Calorie floors MFP enforces so goals stay in a safe range. */
export const CALORIE_FLOOR: Record<Sex, number> = {
  female: 1200,
  male: 1500,
};

// Reverse-engineered to approximate MyFitnessPal's NEAT-based goals (its exact
// per-label multipliers are unpublished). "Lightly Active ≈ 1.4" is the
// best-corroborated point.
export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  not_very_active: 1.25,
  lightly_active: 1.4,
  active: 1.6,
  very_active: 1.8,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  not_very_active: 'Not Very Active',
  lightly_active: 'Lightly Active',
  active: 'Active',
  very_active: 'Very Active',
};

export const ACTIVITY_DESCRIPTIONS: Record<ActivityLevel, string> = {
  not_very_active: 'Spend most of the day sitting (e.g. desk job)',
  lightly_active: 'On your feet a fair amount (e.g. teacher, cashier)',
  active: 'Standing & walking around often (e.g. nurse, server)',
  very_active: 'Physically demanding (e.g. warehouse, construction)',
};

/**
 * MyFitnessPal's "Complete Diary" projection: if every day looked like this
 * one, what would you weigh in 5 weeks? Positive delta = weight gain.
 */
export function fiveWeekProjection(params: {
  currentWeightKg: number;
  maintenance: number;
  netCaloriesToday: number; // food − exercise
}): number {
  const dailyDelta = params.netCaloriesToday - params.maintenance;
  const changeKg = (dailyDelta * 35) / KCAL_PER_KG;
  return params.currentWeightKg + changeKg;
}

/** MyFitnessPal's default macro split: 50% carbs, 30% fat, 20% protein. */
export const DEFAULT_MACRO_SPLIT: MacroSplit = {
  carbs: 50,
  fat: 30,
  protein: 20,
};

// ---------------------------------------------------------------------------
// Unit conversions
// ---------------------------------------------------------------------------

export const lbToKg = (lb: number) => lb * KG_PER_LB;
export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const inToCm = (inches: number) => inches * CM_PER_INCH;
export const cmToIn = (cm: number) => cm / CM_PER_INCH;
export const cmToFtIn = (cm: number) => {
  const totalIn = Math.round(cmToIn(cm));
  return { ft: Math.floor(totalIn / 12), in: totalIn % 12 };
};
export const ftInToCm = (ft: number, inches: number) => inToCm(ft * 12 + inches);

// ---------------------------------------------------------------------------
// Energy
// ---------------------------------------------------------------------------

/** Basal Metabolic Rate — Mifflin-St Jeor equation. */
export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

/** Total Daily Energy Expenditure (maintenance calories). */
export function tdee(params: {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  age: number;
  activityLevel: ActivityLevel;
}): number {
  return (
    bmr(params.sex, params.weightKg, params.heightCm, params.age) *
    ACTIVITY_MULTIPLIERS[params.activityLevel]
  );
}

export function ageFromBirthYear(birthYear: number, currentYear: number): number {
  return Math.max(13, currentYear - birthYear);
}

/**
 * Compute the recommended daily calorie goal given a maintenance level, goal
 * direction and weekly rate. Applies the sex-based safe floor.
 */
export function calorieGoalFor(params: {
  maintenance: number;
  goalType: UserProfile['goalType'];
  weeklyRateKg: number;
  sex: Sex;
}): number {
  const dailyDelta = (params.weeklyRateKg * KCAL_PER_KG) / 7;
  let goal = params.maintenance;
  if (params.goalType === 'lose') goal -= dailyDelta;
  if (params.goalType === 'gain') goal += dailyDelta;
  goal = Math.round(goal / 10) * 10; // round to nearest 10 like MFP
  return Math.max(goal, CALORIE_FLOOR[params.sex]);
}

/** Recompute the calorie goal from the parts of a profile that drive it. */
export function recommendedCalories(
  profile: Pick<
    UserProfile,
    | 'sex'
    | 'weightKg'
    | 'heightCm'
    | 'birthYear'
    | 'activityLevel'
    | 'goalType'
    | 'weeklyRateKg'
  >,
  currentYear: number,
): number {
  const age = ageFromBirthYear(profile.birthYear, currentYear);
  const maintenance = tdee({
    sex: profile.sex,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    age,
    activityLevel: profile.activityLevel,
  });
  return calorieGoalFor({
    maintenance,
    goalType: profile.goalType,
    weeklyRateKg: profile.weeklyRateKg,
    sex: profile.sex,
  });
}

// ---------------------------------------------------------------------------
// Macros
// ---------------------------------------------------------------------------

export interface MacroGoals {
  carbsG: number;
  proteinG: number;
  fatG: number;
}

/** Convert a calorie goal + percentage split into gram targets. */
export function macroGrams(calorieGoal: number, split: MacroSplit): MacroGoals {
  return {
    carbsG: Math.round((calorieGoal * (split.carbs / 100)) / 4),
    proteinG: Math.round((calorieGoal * (split.protein / 100)) / 4),
    fatG: Math.round((calorieGoal * (split.fat / 100)) / 9),
  };
}

/** Calories contributed by each macro (4/4/9 rule). */
export function caloriesFromMacros(n: Pick<Nutrition, 'carbs' | 'protein' | 'fat'>): number {
  return Math.round(n.carbs * 4 + n.protein * 4 + n.fat * 9);
}

// ---------------------------------------------------------------------------
// BMI
// ---------------------------------------------------------------------------

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function bmiCategory(value: number): string {
  if (value < 18.5) return 'Underweight';
  if (value < 25) return 'Normal';
  if (value < 30) return 'Overweight';
  return 'Obese';
}

// ---------------------------------------------------------------------------
// Nutrition aggregation
// ---------------------------------------------------------------------------

const NUTRITION_KEYS: (keyof Nutrition)[] = [
  'calories',
  'carbs',
  'fat',
  'protein',
  'saturatedFat',
  'polyunsaturatedFat',
  'monounsaturatedFat',
  'transFat',
  'cholesterol',
  'sodium',
  'potassium',
  'fiber',
  'sugar',
  'addedSugar',
  'vitaminA',
  'vitaminC',
  'vitaminD',
  'calcium',
  'iron',
];

/** Scale a per-serving nutrition object by a quantity. */
export function scaleNutrition(n: Nutrition, quantity: number): Nutrition {
  const out: Nutrition = { calories: 0, carbs: 0, fat: 0, protein: 0 };
  for (const key of NUTRITION_KEYS) {
    const v = n[key];
    if (typeof v === 'number') out[key] = round1(v * quantity);
  }
  return out;
}

/** Sum a list of nutrition objects into a single total. */
export function sumNutrition(items: Nutrition[]): Nutrition {
  const out: Nutrition = { calories: 0, carbs: 0, fat: 0, protein: 0 };
  for (const item of items) {
    for (const key of NUTRITION_KEYS) {
      const v = item[key];
      if (typeof v === 'number') out[key] = round1((out[key] ?? 0) + v);
    }
  }
  return out;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
