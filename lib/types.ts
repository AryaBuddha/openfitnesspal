/**
 * Core domain types shared across OpenFitnessPal.
 */

export type Sex = 'male' | 'female';

/** Macro split as percentages of total calories. Must sum to 100. */
export interface MacroSplit {
  carbs: number;
  protein: number;
  fat: number;
}

export interface UserProfile {
  sex: Sex;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  goalWeightKg: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
  /** Weekly rate of change in kg (always positive; direction from goalType). */
  weeklyRateKg: number;
  units: Units;
  /** Daily calorie goal (computed, but user-editable). */
  calorieGoal: number;
  macroSplit: MacroSplit;
  // Fitness / behavioral goals
  waterGoalMl: number;
  stepGoal: number;
  exerciseCaloriesPerWeek: number;
  workoutsPerWeek: number;
  /** Whether logged exercise adds calories back to the daily budget. */
  addExerciseCalories: boolean;
  onboarded: boolean;
}

export type ActivityLevel =
  | 'not_very_active'
  | 'lightly_active'
  | 'active'
  | 'very_active';

export type GoalType = 'lose' | 'maintain' | 'gain';

export type Units = 'imperial' | 'metric';

export type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export const MEAL_KEYS: MealKey[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

export const MEAL_LABELS: Record<MealKey, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
};

/**
 * A full nutrition profile for a single serving. Only calories + the three
 * macros are required; micronutrients are optional and default to undefined
 * when a food source doesn't provide them.
 */
export interface Nutrition {
  calories: number;
  carbs: number; // g
  fat: number; // g
  protein: number; // g
  // Fat detail
  saturatedFat?: number;
  polyunsaturatedFat?: number;
  monounsaturatedFat?: number;
  transFat?: number;
  // Other macros / minerals
  cholesterol?: number; // mg
  sodium?: number; // mg
  potassium?: number; // mg
  fiber?: number; // g
  sugar?: number; // g
  addedSugar?: number; // g
  // Vitamins / minerals (% or absolute — we treat as mg/mcg where noted)
  vitaminA?: number; // % DV
  vitaminC?: number; // % DV
  vitaminD?: number; // % DV
  calcium?: number; // % DV
  iron?: number; // % DV
}

export const EMPTY_NUTRITION: Nutrition = {
  calories: 0,
  carbs: 0,
  fat: 0,
  protein: 0,
};

/** List of micronutrient keys we render in the nutrition detail views. */
export const MICRONUTRIENTS: {
  key: keyof Nutrition;
  label: string;
  unit: string;
  goal: number; // recommended daily value used for % calculations
}[] = [
  { key: 'saturatedFat', label: 'Saturated Fat', unit: 'g', goal: 20 },
  { key: 'polyunsaturatedFat', label: 'Polyunsaturated Fat', unit: 'g', goal: 0 },
  { key: 'monounsaturatedFat', label: 'Monounsaturated Fat', unit: 'g', goal: 0 },
  { key: 'transFat', label: 'Trans Fat', unit: 'g', goal: 0 },
  { key: 'cholesterol', label: 'Cholesterol', unit: 'mg', goal: 300 },
  { key: 'sodium', label: 'Sodium', unit: 'mg', goal: 2300 },
  { key: 'potassium', label: 'Potassium', unit: 'mg', goal: 3500 },
  { key: 'fiber', label: 'Fiber', unit: 'g', goal: 28 },
  { key: 'sugar', label: 'Sugar', unit: 'g', goal: 50 },
  { key: 'addedSugar', label: 'Added Sugars', unit: 'g', goal: 50 },
  { key: 'vitaminA', label: 'Vitamin A', unit: '%', goal: 100 },
  { key: 'vitaminC', label: 'Vitamin C', unit: '%', goal: 100 },
  { key: 'vitaminD', label: 'Vitamin D', unit: '%', goal: 100 },
  { key: 'calcium', label: 'Calcium', unit: '%', goal: 100 },
  { key: 'iron', label: 'Iron', unit: '%', goal: 100 },
];

/** A food item that can be logged. Nutrition is expressed per single serving. */
export interface Food {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  servingDescription: string; // e.g. "1 cup (240 ml)"
  servingWeightGrams?: number;
  nutritionPerServing: Nutrition;
  /** Alternate serving options a user can pick from. */
  servings?: FoodServing[];
  source: 'off' | 'custom' | 'recipe' | 'quick';
  verified?: boolean;
}

export interface FoodServing {
  description: string;
  /** Multiplier relative to nutritionPerServing (1 = the default serving). */
  multiplier: number;
}

/** A single logged food entry in the diary. */
export interface DiaryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealKey;
  foodId: string;
  name: string;
  brand?: string;
  servingDescription: string;
  quantity: number; // number of servings
  nutrition: Nutrition; // per single serving (multiply by quantity for totals)
  source: Food['source'];
  createdAt: number;
}

export type ExerciseType = 'cardio' | 'strength';

export interface ExerciseEntry {
  id: string;
  date: string;
  type: ExerciseType;
  name: string;
  // cardio
  durationMin?: number;
  caloriesBurned?: number;
  // strength
  sets?: number;
  reps?: number;
  weightKg?: number;
  createdAt: number;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  createdAt: number;
}

export interface MeasurementEntry {
  id: string;
  date: string;
  key: string; // 'waist' | 'neck' | 'hips' | 'chest' | 'arm' | 'thigh' | ...
  valueCm: number;
  createdAt: number;
}

export interface WaterEntry {
  id: string;
  date: string;
  amountMl: number;
  createdAt: number;
}

export interface RecipeIngredient {
  name: string;
  quantity: number;
  servingDescription: string;
  nutrition: Nutrition; // per single serving of the ingredient
}

export interface Recipe {
  id: string;
  name: string;
  servings: number;
  ingredients: RecipeIngredient[];
  createdAt: number;
}

/** A saved combination of foods that can be logged as a group. */
export interface SavedMeal {
  id: string;
  name: string;
  items: Omit<DiaryEntry, 'id' | 'date' | 'meal' | 'createdAt'>[];
  createdAt: number;
}
