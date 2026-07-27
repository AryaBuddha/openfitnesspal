/**
 * A tiny cross-screen buffer for ingredients picked via the food search while
 * building a recipe. The recipe builder drains it when it regains focus.
 */
import type { RecipeIngredient } from './types';

let pending: RecipeIngredient[] = [];

export function addPendingIngredient(ingredient: RecipeIngredient): void {
  pending.push(ingredient);
}

export function drainPendingIngredients(): RecipeIngredient[] {
  const current = pending;
  pending = [];
  return current;
}
