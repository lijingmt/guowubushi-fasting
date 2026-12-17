import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MealQualityTag, MealRecord } from '../types';

const LOCAL_BARCODE_CACHE_KEY = '@guowu_local_barcode_cache_v1';
const FAVORITE_MEALS_KEY = '@guowu_favorite_meals_v1';
const MAX_BARCODE_CACHE_ENTRIES = 200;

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
  if (!Array.isArray(rawPayloads)) return { barcodes, qrTexts };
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

  const safeOcrRound = (match: RegExpMatchArray | null, max: number): number | undefined => {
    if (!match) return undefined;
    const n = parseFloat(match[1]);
    if (!Number.isFinite(n) || n < 0) return undefined;
    return Math.min(max, Math.round(n));
  };

  let calories: number | null = null;
  const kcalMatch = normalized.match(/(?:能量|热量|熱量|Energy|Calories)[^\d]{0,16}(\d+(?:\.\d+)?)\s*kcal/i);
  if (kcalMatch) {
    const parsed = parseFloat(kcalMatch[1]);
    if (Number.isFinite(parsed) && parsed >= 0) {
      calories = Math.min(5000, Math.round(parsed));
    }
  } else {
    const kjMatch = normalized.match(/(?:能量|热量|熱量|Energy)[^\d]{0,16}(\d+(?:\.\d+)?)\s*k[jJ]/);
    if (kjMatch) {
      const parsedKj = parseFloat(kjMatch[1]);
      if (Number.isFinite(parsedKj) && parsedKj >= 0) {
        calories = Math.min(5000, Math.round(parsedKj / 4.184));
      }
    } else {
      const bareCalMatch = normalized.match(/\bCalories\s*[:：]?\s*(\d+(?:\.\d+)?)\b(?!\s*k[jJ])/i);
      if (bareCalMatch) {
        const parsedCal = parseFloat(bareCalMatch[1]);
        if (Number.isFinite(parsedCal) && parsedCal >= 0) {
          calories = Math.min(5000, Math.round(parsedCal));
        }
      }
    }
  }

  const proteinMatch = normalized.match(/(?:蛋白质|蛋白質|蛋白|Protein)[^\d]{0,16}(\d+(?:\.\d+)?)\s*g/i);
  const carbsMatch = normalized.match(/(?:碳水化合物|碳水|Carbohydrate|Carbs)[^\d]{0,16}(\d+(?:\.\d+)?)\s*g/i);
  const fatMatch = normalized.match(/(?:脂肪|Fat)[^\d]{0,16}(\d+(?:\.\d+)?)\s*g/i);
  const sodiumMatch = normalized.match(/(?:钠|鈉|Sodium)[^\d]{0,16}(\d+(?:\.\d+)?)\s*mg/i);

  const proteinGrams = safeOcrRound(proteinMatch, 200) ?? 0;
  const carbsGrams = safeOcrRound(carbsMatch, 500);
  const fatGrams = safeOcrRound(fatMatch, 300);
  const sodiumMg = safeOcrRound(sodiumMatch, 20000);

  if (calories === null && !proteinMatch && !carbsMatch && !fatMatch) {
    return null;
  }

  const rawEstimatedCalories =
    calories !== null
      ? calories
      : Math.round(proteinGrams * 4 + (carbsGrams || 0) * 4 + (fatGrams || 0) * 9);
  const estimatedCalories = Math.max(0, Math.min(3000, Number.isFinite(rawEstimatedCalories) ? rawEstimatedCalories : 0));

  return {
    name: fallbackName,
    calories: estimatedCalories,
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
  payload: unknown,
  barcode: string,
  isZh: boolean = true
): ParsedNutritionResult | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  if (root.status !== 1 || !root.product || typeof root.product !== 'object' || Array.isArray(root.product)) {
    return null;
  }
  const p = root.product as Record<string, unknown>;
  const n: Record<string, unknown> =
    p.nutriments && typeof p.nutriments === 'object' && !Array.isArray(p.nutriments)
      ? (p.nutriments as Record<string, unknown>)
      : {};

  const finiteVal = (v: unknown): number | null => {
    if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null;
    if (typeof v === 'string' && v.trim() !== '') {
      const parsed = Number(v.trim());
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
    }
    return null;
  };

  const pickText = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
  const rawName = isZh
    ? pickText(p.product_name_zh) ||
      pickText(p.product_name_en) ||
      pickText(p.product_name) ||
      pickText(p.generic_name_zh) ||
      pickText(p.generic_name)
    : pickText(p.product_name_en) ||
      pickText(p.product_name) ||
      pickText(p.product_name_zh) ||
      pickText(p.generic_name) ||
      pickText(p.generic_name_zh);
  const name = rawName || (isZh ? `食品 ${barcode}` : `Food ${barcode}`);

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

  const protein = rawProtein !== null ? Math.min(300, Math.max(0, Math.round(rawProtein))) : 0;
  const carbs = rawCarbs !== null ? Math.min(500, Math.max(0, Math.round(rawCarbs))) : undefined;
  const fat = rawFat !== null ? Math.min(300, Math.max(0, Math.round(rawFat))) : undefined;
  const sodium = rawSodium !== null ? Math.min(20000, Math.max(0, Math.round(rawSodium * 1000))) : undefined;

  const rawKcal = Math.round(kcal ?? protein * 4 + (carbs || 0) * 4 + (fat || 0) * 9);
  const roundedKcal = Math.min(5000, Math.max(0, Number.isFinite(rawKcal) ? rawKcal : 0));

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
  if (!Array.isArray(allMeals) || typeof todayDateStr !== 'string') return [];
  const [y, m, d] = todayDateStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return [];
  const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
  dt.setDate(dt.getDate() - 1);
  const yStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
  return allMeals.filter((meal) => Boolean(meal) && meal.date === yStr);
}

const isSafeKey = (key: string): boolean =>
  typeof key === 'string' &&
  key.length > 0 &&
  key !== '__proto__' &&
  key !== 'constructor' &&
  key !== 'prototype';

export async function loadLocalBarcodeEntry(
  barcode: string
): Promise<ParsedNutritionResult | null> {
  if (!isSafeKey(barcode)) return null;
  try {
    const raw = await AsyncStorage.getItem(LOCAL_BARCODE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const map = parsed as Record<string, ParsedNutritionResult>;
    if (!Object.prototype.hasOwnProperty.call(map, barcode)) return null;
    const hit = map[barcode];
    return hit && typeof hit === 'object' ? { ...hit, barcode, source: 'local_cache' } : null;
  } catch {
    return null;
  }
}

let barcodeWriteQueue: Promise<void> = Promise.resolve();

export function saveLocalBarcodeEntry(
  barcode: string,
  entry: ParsedNutritionResult
): Promise<void> {
  if (!isSafeKey(barcode) || !entry || typeof entry !== 'object') return Promise.resolve();
  const run = async () => {
    try {
      const raw = await AsyncStorage.getItem(LOCAL_BARCODE_CACHE_KEY);
      let parsed: unknown = null;
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = null;
        }
      }
      const map: Record<string, ParsedNutritionResult> = Object.create(null);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (isSafeKey(k) && v && typeof v === 'object') {
            map[k] = v as ParsedNutritionResult;
          }
        }
      }
      map[barcode] = { ...entry, barcode };
      const keys = Object.keys(map);
      if (keys.length > MAX_BARCODE_CACHE_ENTRIES) {
        const overflow = keys.length - MAX_BARCODE_CACHE_ENTRIES;
        for (const oldKey of keys.slice(0, overflow)) {
          delete map[oldKey];
        }
      }
      await AsyncStorage.setItem(LOCAL_BARCODE_CACHE_KEY, JSON.stringify(map));
    } catch {
      // Non-fatal storage error
    }
  };
  const task = barcodeWriteQueue.then(run, run);
  barcodeWriteQueue = task.then(() => undefined, () => undefined);
  return task;
}

export async function loadFavoriteMeals(): Promise<FavoriteMealItem[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITE_MEALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is FavoriteMealItem =>
            Boolean(item) &&
            typeof item === 'object' &&
            !Array.isArray(item) &&
            typeof item.name === 'string' &&
            item.name.trim().length > 0 &&
            typeof item.calories === 'number' &&
            Number.isFinite(item.calories) &&
            item.calories >= 0
        )
      : [];
  } catch {
    return [];
  }
}

export async function toggleFavoriteMeal(
  current: readonly FavoriteMealItem[],
  candidate: Omit<FavoriteMealItem, 'id' | 'savedAt'>
): Promise<FavoriteMealItem[]> {
  const safeCurrent = Array.isArray(current) ? current : [];
  const trimmedName = typeof candidate?.name === 'string' ? candidate.name.trim() : '';
  if (!trimmedName) return [...safeCurrent];
  const cleanName = trimmedName.toLowerCase();
  const safeCalories =
    typeof candidate.calories === 'number' && Number.isFinite(candidate.calories) && candidate.calories >= 0
      ? Math.round(candidate.calories)
      : 0;
  const safeProtein =
    typeof candidate.proteinGrams === 'number' && Number.isFinite(candidate.proteinGrams) && candidate.proteinGrams >= 0
      ? Math.min(300, Math.round(candidate.proteinGrams))
      : undefined;
  const safeTags = Array.isArray(candidate.qualityTags) ? candidate.qualityTags : [];
  const existingIdx = safeCurrent.findIndex((f) => f && typeof f.name === 'string' && f.name.trim().toLowerCase() === cleanName);
  const next =
    existingIdx >= 0
      ? safeCurrent.filter((_, i) => i !== existingIdx)
      : [
          {
            ...candidate,
            name: trimmedName,
            calories: safeCalories,
            proteinGrams: safeProtein,
            qualityTags: safeTags,
            id: `fav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            savedAt: Date.now(),
          },
          ...safeCurrent,
        ].slice(0, 40);
  try {
    await AsyncStorage.setItem(FAVORITE_MEALS_KEY, JSON.stringify(next));
  } catch {
    // Non-fatal storage error
  }
  return next;
}

const FOOD_OCR_HANT_CHAR_MAP: Record<string, string> = {
  别: '別',
  养: '養',
  营: '營',
  装: '裝',
  识: '識',
};

const FOOD_OCR_HANT_REGEX = new RegExp(`[${Object.keys(FOOD_OCR_HANT_CHAR_MAP).join('')}]`, 'g');

/**
 * Converts Chinese barcode/OCR fallback food names into Traditional Chinese cleanly.
 */
export function toZhHantFoodOcrText(text: string): string {
  if (!text) return '';
  return text.replace(FOOD_OCR_HANT_REGEX, (ch) => FOOD_OCR_HANT_CHAR_MAP[ch] ?? ch);
}
