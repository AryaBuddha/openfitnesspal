import { useCallback, useEffect, useState } from 'react';
import { getEntriesByMeal, totalNutrition } from './db/diary';
import { getCaloriesBurned, getExerciseMinutes, getExercisesForDate } from './db/exercise';
import { getWaterTotal } from './db/tracking';
import { sumNutrition } from './nutrition/calculations';
import { EMPTY_NUTRITION, MEAL_KEYS } from './types';
import type { DiaryEntry, ExerciseEntry, MealKey, Nutrition } from './types';
import { useApp } from './store';

export interface DayData {
  entriesByMeal: Record<MealKey, DiaryEntry[]>;
  mealTotals: Record<MealKey, Nutrition>;
  foodTotals: Nutrition;
  exercises: ExerciseEntry[];
  exerciseCalories: number;
  exerciseMinutes: number;
  waterMl: number;
  loading: boolean;
  reload: () => void;
}

const emptyByMeal = (): Record<MealKey, DiaryEntry[]> => ({
  breakfast: [],
  lunch: [],
  dinner: [],
  snacks: [],
});

/** Loads and aggregates all logged data for a given date. */
export function useDayData(date: string): DayData {
  const { dataVersion } = useApp();
  const [state, setState] = useState<Omit<DayData, 'reload'>>({
    entriesByMeal: emptyByMeal(),
    mealTotals: { breakfast: EMPTY_NUTRITION, lunch: EMPTY_NUTRITION, dinner: EMPTY_NUTRITION, snacks: EMPTY_NUTRITION },
    foodTotals: EMPTY_NUTRITION,
    exercises: [],
    exerciseCalories: 0,
    exerciseMinutes: 0,
    waterMl: 0,
    loading: true,
  });

  const load = useCallback(async () => {
    const [byMeal, exercises, exerciseCalories, exerciseMinutes, waterMl] = await Promise.all([
      getEntriesByMeal(date),
      getExercisesForDate(date),
      getCaloriesBurned(date),
      getExerciseMinutes(date),
      getWaterTotal(date),
    ]);
    const mealTotals = {} as Record<MealKey, Nutrition>;
    for (const m of MEAL_KEYS) mealTotals[m] = totalNutrition(byMeal[m]);
    const foodTotals = sumNutrition(MEAL_KEYS.map((m) => mealTotals[m]));
    setState({
      entriesByMeal: byMeal,
      mealTotals,
      foodTotals,
      exercises,
      exerciseCalories,
      exerciseMinutes,
      waterMl,
      loading: false,
    });
  }, [date]);

  useEffect(() => {
    let active = true;
    load().catch(() => active && setState((s) => ({ ...s, loading: false })));
    return () => {
      active = false;
    };
  }, [load, dataVersion]);

  return { ...state, reload: load };
}

/** Meal to default to based on the current hour. */
export function mealForNow(): MealKey {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snacks';
}
