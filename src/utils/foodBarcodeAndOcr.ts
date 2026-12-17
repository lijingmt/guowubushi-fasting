import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MealQualityTag, MealRecord } from '../types';

const LOCAL_BARCODE_CACHE_KEY = '@guowu_local_barcode_cache_v1';
const FAVORITE_MEALS_KEY = '@guowu_favorite_meals_v1';

export interface ParsedNutritionResult {
  name: string;
  calories: number;
  proteinGrams: number;
  carbsGrams?: number;
  fatGrams?: number;
  sodiumMg?: number;
  barcode?: string;
  source: 'local_cache' | 'open_food_facts' | 'nutrition_ocr';
  attribution?: string;
  qualityTags: MealQualityTag[];
}

export interface FavoriteMealItem {
  id: string;
  name: string;
  calories: number;
  proteinGrams?: number;
  qualityTags: MealQualityTag[];
  savedAt: number;
}

const BARCODE_REGEX = /^\d{8}$|^\d{12,14}$/;

/**
 * Separates EAN/UPC numeric food barcodes (including China 690-699) from QR text/URL payloads.
 */
export function extractBarcodeCandidates(rawPayloads: readonly string[]): {
  barcodes: string[];
  qrTexts: string[];
} {
  const barcodes: string[] = [];
  const qrTexts: string[] = [];
  const seenBarcodes = new Set<string>();
  const seenQr = new Set<string>();

  for (const raw of rawPayloads) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;
    const digitsOnly = trimmed.replace(/\s+/g, '');
    if (BARCODE_REGEX.test(digitsOnly)) {
      if (!seenBarcodes.has(digitsOnly)) {
        seenBarcodes.add(digitsOnly);
        barcodes.push(digitsOnly);
      }
      continue;
    }
    const embeddedMatch = trimmed.match(/(?:^|[^\d])(69\d{11}|\d{13}|\d{12}|\d{8})(?:[^\d]|$)/);
    if (embeddedMatch && embeddedMatch[1] && !seenBarcodes.has(embeddedMatch[1])) {
      seenBarcodes.add(embeddedMatch[1]);
      barcodes.push(embeddedMatch[1]);
    }
    if (!seenQr.has(trimmed)) {
      seenQr.add(trimmed);
      qrTexts.push(trimmed);
    }
  }
  return { barcodes, qrTexts };
}

function normalizeTagList(
  calories: number,
  proteinGrams: number,
  carbsGrams?: number
): MealQualityTag[] {
  const tags: MealQualityTag[] = [];
  if (proteinGrams >= 10) tags.push('protein');
  if (calories <= 320 && proteinGrams >= 6) tags.push('whole_food');
  if (typeof carbsGrams === 'number' && carbsGrams >= 45 && proteinGrams < 5) {
    tags.push('sugar_refined');
  }
  if (tags.length === 0) tags.push('whole_food');
  return tags;
}

/**
 * Parses Chinese & English nutrition facts tables (e.g. from Apple Vision / ML Kit OCR).
 * Automatically converts kJ / 千焦 to kcal by dividing by 4.184.
 */
export function parseChineseNutritionLabelText(
  rawText: string,
  fallbackName: string = '包装食品（营养表识别）'
): ParsedNutritionResult | null {
  const normalized = String(rawText || '')
    .replace(/[\r\t]+/g, ' ')
    .replace(/千卡|大卡/g, 'kcal')
    .replace(/千焦/g, 'kJ')
    .replace(/毫克/g, 'mg')
    .replace(/克/g, 'g');

  if (!normalized.trim()) return null;

  let calories: number | null = null;
  const kcalMatch = normalized.match(/(?:能量|热量|Energy|Calories)[^\d]{0,16}(\d+(?:\.\d+)?)\s*kcal/i);
  if (kcalMatch) {
    calories = Math.round(parseFloat(kcalMatch[1]));
  } else {
    const kjMatch = normalized.match(/(?:能量|热量|Energy)[^\d]{0,16}(\d+(?:\.\d+)?)\s*k[jJ]/);
    if (kjMatch) {
      calories = Math.round(parseFloat(kjMatch[1]) / 4.184);
    }
  }

  const proteinMatch = normalized.match(/(?:蛋白质|蛋白|Protein)[^\d]{0,16}(\d+(?:\.\d+)?)\s*g/i);
  const carbsMatch = normalized.match(/(?:碳水化合物|碳水|Carbohydrate|Carbs)[^\d]{0,16}(\d+(?:\.\d+)?)\s*g/i);
  const fatMatch = normalized.match(/(?:脂肪|Fat)[^\d]{0,16}(\d+(?:\.\d+)?)\s*g/i);
  const sodiumMatch = normalized.match(/(?:钠|Sodium)[^\d]{0,16}(\d+(?:\.\d+)?)\s*mg/i);

  const proteinGrams = proteinMatch ? Math.round(parseFloat(proteinMatch[1])) : 0;
  const carbsGrams = carbsMatch ? Math.round(parseFloat(carbsMatch[1])) : undefined;
  const fatGrams = fatMatch ? Math.round(parseFloat(fatMatch[1])) : undefined;
  const sodiumMg = sodiumMatch ? Math.round(parseFloat(sodiumMatch[1])) : undefined;

  if (calories === null && !proteinMatch && !carbsMatch && !fatMatch) {
    return null;
  }

  const estimatedCalories =
    calories !== null
      ? calories
      : Math.round(proteinGrams * 4 + (carbsGrams || 0) * 4 + (fatGrams || 0) * 9);

  return {
    name: fallbackName,
    calories: Math.max(0, Math.min(3000, estimatedCalories)),
    proteinGrams: Math.max(0, Math.min(200, proteinGrams)),
    carbsGrams,
    fatGrams,
    sodiumMg,
    source: 'nutrition_ocr',
    qualityTags: normalizeTagList(estimatedCalories, proteinGrams, carbsGrams),
  };
}

/**
 * Parses Open Food Facts v0 JSON product payload into NoonFast nutrition summary.
 */
export function parseOpenFoodFactsProduct(
  payload: any,
  barcode: string,
  isZh: boolean = true
): ParsedNutritionResult | null {
  if (!payload || payload.status !== 1 || !payload.product) return null;
  const p = payload.product;
  const n = p.nutriments || {};

  const finiteVal = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) ? v : null;

  const rawName = isZh
    ? p.product_name_zh ||
      p.product_name_en ||
      p.product_name ||
      p.generic_name_zh ||
      p.generic_name ||
      ''
    : p.product_name_en ||
      p.product_name ||
      p.product_name_zh ||
      p.generic_name ||
      p.generic_name_zh ||
      '';
  const name = String(rawName).trim() || (isZh ? `食品 ${barcode}` : `Food ${barcode}`);

  let kcal =
    finiteVal(n['energy-kcal_100g']) ??
    finiteVal(n['energy-kcal_value']);

  if (kcal === null) {
    const kj =
      finiteVal(n['energy-kj_100g']) ??
      finiteVal(n.energy_100g);
    if (kj !== null) {
      kcal = kj / 4.184;
    }
  }

  const rawProtein = finiteVal(n.proteins_100g);
  const rawCarbs = finiteVal(n.carbohydrates_100g);
  const rawFat = finiteVal(n.fat_100g);
  const rawSodium = finiteVal(n.sodium_100g);

  const protein = rawProtein !== null ? Math.max(0, Math.round(rawProtein)) : 0;
  const carbs = rawCarbs !== null ? Math.max(0, Math.round(rawCarbs)) : undefined;
  const fat = rawFat !== null ? Math.max(0, Math.round(rawFat)) : undefined;
  const sodium = rawSodium !== null ? Math.max(0, Math.round(rawSodium * 1000)) : undefined;

  const roundedKcal = Math.max(
    0,
    Math.round(kcal ?? protein * 4 + (carbs || 0) * 4 + (fat || 0) * 9)
  );

  return {
    name,
    calories: roundedKcal,
    proteinGrams: protein,
    carbsGrams: carbs,
    fatGrams: fat,
    sodiumMg: sodium,
    barcode,
    source: 'open_food_facts',
    attribution: 'Open Food Facts (ODbL)',
    qualityTags: normalizeTagList(roundedKcal, protein, carbs),
  };
}

/**
 * Finds meals logged on yesterday's local calendar date for 1-tap re-logging.
 */
export function buildYesterdayMealsToCopy(
  allMeals: readonly MealRecord[],
  todayDateStr: string
): MealRecord[] {
  const [y, m, d] = todayDateStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return [];
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  const yStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
  return allMeals.filter((meal) => meal.date === yStr);
}

export async function loadLocalBarcodeEntry(
  barcode: string
): Promise<ParsedNutritionResult | null> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_BARCODE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const map = parsed as Record<string, ParsedNutritionResult>;
    const hit = map[barcode];
    return hit ? { ...hit, barcode, source: 'local_cache' } : null;
  } catch {
    return null;
  }
}

export async function saveLocalBarcodeEntry(
  barcode: string,
  entry: ParsedNutritionResult
): Promise<void> {
  if (!barcode) return;
  try {
    const raw = await AsyncStorage.getItem(LOCAL_BARCODE_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const map: Record<string, ParsedNutritionResult> =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, ParsedNutritionResult>)
        : {};
    map[barcode] = { ...entry, barcode };
    await AsyncStorage.setItem(LOCAL_BARCODE_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Non-fatal storage error
  }
}

export async function loadFavoriteMeals(): Promise<FavoriteMealItem[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITE_MEALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FavoriteMealItem[]) : [];
  } catch {
    return [];
  }
}

export async function toggleFavoriteMeal(
  current: readonly FavoriteMealItem[],
  candidate: Omit<FavoriteMealItem, 'id' | 'savedAt'>
): Promise<FavoriteMealItem[]> {
  const cleanName = candidate.name.trim().toLowerCase();
  const existingIdx = current.findIndex((f) => f.name.trim().toLowerCase() === cleanName);
  const next =
    existingIdx >= 0
      ? current.filter((_, i) => i !== existingIdx)
      : [
          {
            ...candidate,
            id: `fav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            savedAt: Date.now(),
          },
          ...current,
        ].slice(0, 40);
  try {
    await AsyncStorage.setItem(FAVORITE_MEALS_KEY, JSON.stringify(next));
  } catch {
    // Non-fatal storage error
  }
  return next;
}
