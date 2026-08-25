/**
 * Open Food Facts API client.
 *
 * Open Food Facts is a free, open, collaborative food database with 3M+
 * products and barcode coverage. It requires no API key, which keeps
 * OpenFitnessPal free to run. We normalize its per-100g / per-serving
 * nutriment data into our internal Food model and cache lookups locally.
 *
 * Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
 */

import type { Food, FoodServing, Nutrition } from '../types';
import { cacheFood } from '../db/foods';

const UA = 'OpenFitnessPal/1.0 (open-source nutrition tracker)';
// Free-text search tries Open Food Facts' "search-a-licious" service first,
// then falls back to the legacy v1 search API, which sends CORS headers for
// browser use. Barcode lookups use the CORS-enabled v2 product endpoint.
const SEARCH_URL = 'https://search.openfoodfacts.org/search';
const SEARCH_FALLBACK_URL = 'https://world.openfoodfacts.org/cgi/search.pl';
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product';

const FIELDS = [
  'code',
  'product_name',
  'brands',
  'serving_size',
  'serving_quantity',
  'nutriments',
  'nutrition_grades',
  'image_small_url',
].join(',');

function num(v: unknown): number | undefined {
  if (v == null || v === '') return undefined;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : undefined;
}

/** grams → mg */
const gToMg = (g?: number) => (g == null ? undefined : Math.round(g * 1000 * 10) / 10);

interface OffNutriments {
  [key: string]: unknown;
  'energy-kcal_100g'?: number;
  'carbohydrates_100g'?: number;
  'fat_100g'?: number;
  'proteins_100g'?: number;
}

interface OffProduct {
  code?: string;
  product_name?: string;
  brands?: string | string[];
  serving_size?: string;
  serving_quantity?: number | string;
  nutriments?: OffNutriments;
  image_small_url?: string;
}

function firstBrand(brands?: string | string[]): string | undefined {
  if (!brands) return undefined;
  if (Array.isArray(brands)) return brands[0]?.trim();
  return brands.split(',')[0]?.trim();
}

/** Build the per-100g nutrition object from OFF nutriments. */
function nutrimentsPer100g(n: OffNutriments): Nutrition {
  const kcal =
    num(n['energy-kcal_100g']) ??
    (num(n['energy_100g']) != null ? Math.round((num(n['energy_100g']) as number) / 4.184) : undefined);
  return {
    calories: kcal ?? 0,
    carbs: num(n['carbohydrates_100g']) ?? 0,
    fat: num(n['fat_100g']) ?? 0,
    protein: num(n['proteins_100g']) ?? 0,
    saturatedFat: num(n['saturated-fat_100g']),
    monounsaturatedFat: num(n['monounsaturated-fat_100g']),
    polyunsaturatedFat: num(n['polyunsaturated-fat_100g']),
    transFat: num(n['trans-fat_100g']),
    sugar: num(n['sugars_100g']),
    fiber: num(n['fiber_100g']),
    sodium: gToMg(num(n['sodium_100g'])),
    potassium: gToMg(num(n['potassium_100g'])),
    cholesterol: gToMg(num(n['cholesterol_100g'])),
  };
}

function scale(n: Nutrition, factor: number): Nutrition {
  const out: Nutrition = { calories: 0, carbs: 0, fat: 0, protein: 0 };
  for (const k of Object.keys(n) as (keyof Nutrition)[]) {
    const v = n[k];
    if (typeof v === 'number') out[k] = Math.round(v * factor * 10) / 10;
  }
  return out;
}

/** Alternate serving options relative to the default serving. */
function buildServings(servingGrams: number | undefined): FoodServing[] {
  if (servingGrams && servingGrams > 0) {
    return [
      { description: `1 serving (${servingGrams} g)`, multiplier: 1 },
      { description: '100 g', multiplier: 100 / servingGrams },
      { description: '1 g', multiplier: 1 / servingGrams },
      { description: '1 oz (28 g)', multiplier: 28 / servingGrams },
    ];
  }
  return [
    { description: '100 g', multiplier: 1 },
    { description: '1 g', multiplier: 0.01 },
    { description: '1 oz (28 g)', multiplier: 0.28 },
    { description: '1 serving (100 g)', multiplier: 1 },
  ];
}

export function normalizeProduct(p: OffProduct): Food | null {
  if (!p.nutriments || !p.product_name) return null;
  const per100 = nutrimentsPer100g(p.nutriments);
  if (!per100.calories && !per100.carbs && !per100.fat && !per100.protein) return null;

  const servingGrams = num(p.serving_quantity);
  const defaultNutrition = servingGrams ? scale(per100, servingGrams / 100) : per100;
  const servingDescription = servingGrams
    ? `1 serving (${servingGrams} g)`
    : '100 g';

  return {
    id: `off_${p.code ?? p.product_name}`,
    name: p.product_name.trim(),
    brand: firstBrand(p.brands),
    barcode: p.code,
    servingDescription,
    servingWeightGrams: servingGrams,
    nutritionPerServing: defaultNutrition,
    servings: buildServings(servingGrams),
    source: 'off',
    verified: true,
  };
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<any> {
  // Browsers refuse to set the User-Agent header, so identify ourselves with
  // X-User-Agent, which Open Food Facts explicitly allows via CORS.
  const res = await fetch(url, {
    headers: { 'X-User-Agent': UA, Accept: 'application/json' },
    signal,
  });
  if (!res.ok) throw new Error(`OFF request failed: ${res.status}`);
  return res.json();
}

function normalizeAll(products: OffProduct[]): Food[] {
  const foods: Food[] = [];
  const seen = new Set<string>();
  for (const p of products) {
    const food = normalizeProduct(p);
    if (food && !seen.has(food.id)) {
      seen.add(food.id);
      foods.push(food);
    }
  }
  return foods;
}

/** Full-text food search. */
export async function searchFoods(
  query: string,
  opts: { page?: number; signal?: AbortSignal } = {},
): Promise<Food[]> {
  const q = query.trim();
  if (!q) return [];
  const page = String(opts.page ?? 1);

  // Primary: search-a-licious (fast, typo-tolerant). Its CORS policy has been
  // inconsistent, so any failure falls through to the legacy search API.
  try {
    const params = new URLSearchParams({ q, page_size: '40', page, fields: FIELDS });
    const data = await fetchJson(`${SEARCH_URL}?${params.toString()}`, opts.signal);
    const products: OffProduct[] = Array.isArray(data?.hits) ? data.hits : [];
    return normalizeAll(products);
  } catch (e) {
    if (opts.signal?.aborted) throw e;
  }

  // Fallback: legacy v1 full-text search (CORS-enabled).
  const params = new URLSearchParams({
    search_terms: q,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: '40',
    page,
    fields: FIELDS,
  });
  const data = await fetchJson(`${SEARCH_FALLBACK_URL}?${params.toString()}`, opts.signal);
  const products: OffProduct[] = Array.isArray(data?.products) ? data.products : [];
  return normalizeAll(products);
}

/** Look up a product by barcode. */
export async function lookupBarcode(
  barcode: string,
  signal?: AbortSignal,
): Promise<Food | null> {
  const url = `${PRODUCT_URL}/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`;
  const data = await fetchJson(url, signal);
  if (data?.status !== 1 || !data?.product) return null;
  const food = normalizeProduct({ ...data.product, code: barcode });
  if (food) {
    // Fire and forget — cache for offline re-use.
    cacheFood(food).catch(() => {});
  }
  return food;
}
