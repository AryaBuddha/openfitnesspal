import type { DiaryEntry, Food } from './types';

/** Reconstruct a loggable Food from a previously-logged diary entry. */
export function entryToFood(e: DiaryEntry): Food {
  return {
    id: e.foodId,
    name: e.name,
    brand: e.brand,
    servingDescription: e.servingDescription,
    nutritionPerServing: e.nutrition,
    source: e.source,
    servings: [{ description: e.servingDescription, multiplier: 1 }],
  };
}
