/**
 * MET (Metabolic Equivalent of Task) values for common exercises, used to
 * estimate calories burned:
 *
 *   kcal = MET * 3.5 * weightKg / 200 * minutes
 *
 * Values are drawn from the Compendium of Physical Activities.
 */

export interface MetExercise {
  name: string;
  met: number;
  category: 'Cardio' | 'Strength' | 'Sports' | 'Lifestyle';
}

export const MET_EXERCISES: MetExercise[] = [
  // Cardio
  { name: 'Walking, 3.0 mph, moderate', met: 3.5, category: 'Cardio' },
  { name: 'Walking, 4.0 mph, brisk', met: 5.0, category: 'Cardio' },
  { name: 'Running, 5 mph (12 min/mile)', met: 8.3, category: 'Cardio' },
  { name: 'Running, 6 mph (10 min/mile)', met: 9.8, category: 'Cardio' },
  { name: 'Running, 7.5 mph (8 min/mile)', met: 11.8, category: 'Cardio' },
  { name: 'Cycling, 12–14 mph, moderate', met: 8.0, category: 'Cardio' },
  { name: 'Cycling, 16–19 mph, vigorous', met: 12.0, category: 'Cardio' },
  { name: 'Stationary cycling, moderate', met: 7.0, category: 'Cardio' },
  { name: 'Elliptical trainer, moderate', met: 5.0, category: 'Cardio' },
  { name: 'Rowing machine, moderate', met: 7.0, category: 'Cardio' },
  { name: 'Swimming laps, moderate', met: 5.8, category: 'Cardio' },
  { name: 'Swimming laps, vigorous', met: 9.8, category: 'Cardio' },
  { name: 'Jump rope, moderate', met: 11.8, category: 'Cardio' },
  { name: 'Stair climbing', met: 8.8, category: 'Cardio' },
  { name: 'HIIT / circuit training', met: 8.0, category: 'Cardio' },
  { name: 'Aerobics, general', met: 7.3, category: 'Cardio' },
  { name: 'Hiking, cross-country', met: 6.0, category: 'Cardio' },
  // Strength
  { name: 'Weight lifting, general', met: 3.5, category: 'Strength' },
  { name: 'Weight lifting, vigorous', met: 6.0, category: 'Strength' },
  { name: 'Bodyweight / calisthenics', met: 3.8, category: 'Strength' },
  { name: 'CrossFit', met: 5.0, category: 'Strength' },
  // Sports
  { name: 'Basketball, game', met: 8.0, category: 'Sports' },
  { name: 'Soccer, casual', met: 7.0, category: 'Sports' },
  { name: 'Tennis, singles', met: 8.0, category: 'Sports' },
  { name: 'Yoga, Hatha', met: 2.5, category: 'Lifestyle' },
  { name: 'Pilates', met: 3.0, category: 'Lifestyle' },
  { name: 'Dancing, general', met: 4.5, category: 'Lifestyle' },
  { name: 'Golf, walking', met: 4.3, category: 'Sports' },
  // Lifestyle
  { name: 'Housework, general', met: 3.3, category: 'Lifestyle' },
  { name: 'Gardening', met: 3.8, category: 'Lifestyle' },
];

export function caloriesBurned(met: number, weightKg: number, minutes: number): number {
  return Math.round((met * 3.5 * weightKg) / 200 * minutes);
}
