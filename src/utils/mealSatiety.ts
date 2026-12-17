import type { MealQualityTag, MealRecord } from '../types';
import { computeMealQualityScore } from './fastingRhythm';

export type MealPresetCategory = 'pre_fast_lunch' | 'gentle_refeed' | 'light_snack';

export interface SatietyMealPreset {
  id: string;
  category: MealPresetCategory;
  mealType: MealRecord['type'];
  icon: string;
  nameZh: string;
  nameEn: string;
  nameEs: string;
  calories: number;
  proteinGrams: number;
  qualityTags: MealQualityTag[];
  tipZh: string;
  tipEn: string;
  tipEs: string;
}

export const SATIETY_MEAL_PRESETS: SatietyMealPreset[] = [
  {
    id: 'steamed_bass_rice',
    category: 'pre_fast_lunch',
    mealType: 'lunch',
    icon: '🐟',
    nameZh: '清蒸鲈鱼配糙米时蔬',
    nameEn: 'Steamed Sea Bass & Brown Rice',
    nameEs: 'Lubina al Vapor con Arroz Integral',
    calories: 520,
    proteinGrams: 38,
    qualityTags: ['protein', 'fiber', 'whole_food'],
    tipZh: '优质鱼肉蛋白配粗粮，稳糖耐饿长达 6 小时。',
    tipEn: 'Lean fish protein plus whole grains keeps blood sugar steady for 6+ hours.',
    tipEs: 'Proteína ligera y grano integral para mantener saciedad por más de 6 horas.',
  },
  {
    id: 'chicken_quinoa_bowl',
    category: 'pre_fast_lunch',
    mealType: 'lunch',
    icon: '🥗',
    nameZh: '香煎鸡胸杂粮能量碗',
    nameEn: 'Seared Chicken & Quinoa Bowl',
    nameEs: 'Bol de Pollo y Quinua',
    calories: 490,
    proteinGrams: 42,
    qualityTags: ['protein', 'fiber', 'whole_food'],
    tipZh: '高蛋白低升糖结构，减少下午困倦与晚间嘴馋。',
    tipEn: 'High protein and low glycemic carbs curb afternoon energy dips.',
    tipEs: 'Alta proteína y bajo índice glucémico para evitar bajones en la tarde.',
  },
  {
    id: 'beef_tofu_stew',
    category: 'pre_fast_lunch',
    mealType: 'lunch',
    icon: '🍲',
    nameZh: '番茄牛腩豆腐暖胃煲',
    nameEn: 'Tomato Beef & Tofu Stew',
    nameEs: 'Estofado de Res con Tofu',
    calories: 560,
    proteinGrams: 36,
    qualityTags: ['protein', 'whole_food'],
    tipZh: '双蛋白饱腹组合，适合封斋前作为正餐主菜。',
    tipEn: 'Dual animal and soy protein warms the gut ahead of the fasting window.',
    tipEs: 'Doble proteína tibia ideal como plato principal antes del ayuno.',
  },
  {
    id: 'salmon_asparagus',
    category: 'pre_fast_lunch',
    mealType: 'lunch',
    icon: '🍣',
    nameZh: '煎三文鱼配芦笋藜麦',
    nameEn: 'Pan-Seared Salmon & Asparagus',
    nameEs: 'Salmón a la Plancha con Espárragos',
    calories: 540,
    proteinGrams: 34,
    qualityTags: ['protein', 'fiber', 'whole_food'],
    tipZh: 'Omega-3 优质脂肪延长饱腹感并护持晚间平稳度。',
    tipEn: 'Healthy Omega-3 fats extend fullness smoothly into the evening.',
    tipEs: 'Grasas Omega-3 saludables que prolongan la saciedad nocturna.',
  },
  {
    id: 'shrimp_buckwheat',
    category: 'pre_fast_lunch',
    mealType: 'lunch',
    icon: '🍤',
    nameZh: '鲜虾荞麦面配绿叶菜',
    nameEn: 'Shrimp Buckwheat Noodles & Greens',
    nameEs: 'Fideos de Trigo Sarraceno con Camarón',
    calories: 440,
    proteinGrams: 30,
    qualityTags: ['protein', 'fiber', 'whole_food'],
    tipZh: '清爽不腻、纤维充足，午后不易昏沉。',
    tipEn: 'Light, fiber-rich lunch that avoids post-meal sluggishness.',
    tipEs: 'Almuerzo ligero y rico en fibra sin pesadez digestiva.',
  },
  {
    id: 'broccoli_beef_stirfry',
    category: 'pre_fast_lunch',
    mealType: 'lunch',
    icon: '🥩',
    nameZh: '西兰花炒瘦牛肉配紫薯',
    nameEn: 'Broccoli Lean Beef & Sweet Potato',
    nameEs: 'Res Magra con Brócoli y Boniato',
    calories: 510,
    proteinGrams: 35,
    qualityTags: ['protein', 'fiber', 'whole_food'],
    tipZh: '铁质、蛋白与慢碳均衡搭配，耐饿不反弹。',
    tipEn: 'Balanced iron, protein, and slow carbs prevent rebound hunger.',
    tipEs: 'Hierro, proteína y carbohidrato lento contra el hambre de rebote.',
  },
  {
    id: 'avocado_egg_toast',
    category: 'gentle_refeed',
    mealType: 'breakfast',
    icon: '🥑',
    nameZh: '水煮蛋牛油果全麦吐司',
    nameEn: 'Boiled Eggs & Avocado Toast',
    nameEs: 'Tostada Integral con Huevo y Aguacate',
    calories: 380,
    proteinGrams: 20,
    qualityTags: ['protein', 'fiber', 'whole_food'],
    tipZh: '晨起温和开斋优选，护胃且避免血糖骤飙。',
    tipEn: 'Gentle morning fast-breaker without a sharp glucose spike.',
    tipEs: 'Desayuno suave para romper el ayuno sin picos de glucosa.',
  },
  {
    id: 'mushroom_tofu_soup',
    category: 'gentle_refeed',
    mealType: 'breakfast',
    icon: '🥣',
    nameZh: '菌菇嫩豆腐鸡蛋暖胃汤',
    nameEn: 'Warm Mushroom Tofu Egg Broth',
    nameEs: 'Caldo Tibio de Champiñones y Tofu',
    calories: 240,
    proteinGrams: 21,
    qualityTags: ['protein', 'whole_food'],
    tipZh: '16 小时断食后先喝一碗温汤唤醒脾胃最稳妥。',
    tipEn: 'Ideal warm liquid refeed after 16h fasting to wake digestion gently.',
    tipEs: 'Caldo tibio ideal tras 16h de ayuno para despertar la digestión.',
  },
  {
    id: 'millet_yam_porridge',
    category: 'gentle_refeed',
    mealType: 'breakfast',
    icon: '🌾',
    nameZh: '小米山药粥配水煮蛋',
    nameEn: 'Millet Yam Porridge & Eggs',
    nameEs: 'Gachas de Mijo con Huevo Cocido',
    calories: 340,
    proteinGrams: 18,
    qualityTags: ['protein', 'whole_food'],
    tipZh: '东方养胃复食经典搭配，温和补充早间能量。',
    tipEn: 'Traditional stomach-soothing breakfast paired with clean egg protein.',
    tipEs: 'Desayuno suave reconfortante con proteína limpia de huevo.',
  },
  {
    id: 'greek_yogurt_chia',
    category: 'gentle_refeed',
    mealType: 'breakfast',
    icon: '🫐',
    nameZh: '无糖希腊酸奶奇亚籽坚果杯',
    nameEn: 'Plain Greek Yogurt & Chia Bowl',
    nameEs: 'Yogur Griego Natural con Chía',
    calories: 290,
    proteinGrams: 24,
    qualityTags: ['protein', 'fiber'],
    tipZh: '富含益生菌与高蛋白，兼顾肠道与饱腹。',
    tipEn: 'Probiotic-rich and high protein for gentle morning refeeding.',
    tipEs: 'Rico en probióticos y proteína para una reintroducción suave.',
  },
  {
    id: 'edamame_tofu_salad',
    category: 'light_snack',
    mealType: 'snack',
    icon: '🫛',
    nameZh: '烤豆腐毛豆藜麦轻食杯',
    nameEn: 'Roasted Tofu & Edamame Cup',
    nameEs: 'Copa de Tofu Asado y Edamame',
    calories: 260,
    proteinGrams: 22,
    qualityTags: ['protein', 'fiber', 'whole_food'],
    tipZh: '素食高蛋白加餐，午后补齐蛋白缺口无负担。',
    tipEn: 'Plant-based protein boost inside your eating window.',
    tipEs: 'Refuerzo vegetal de proteína ligera dentro de tu ventana.',
  },
  {
    id: 'soy_milk_almonds',
    category: 'light_snack',
    mealType: 'snack',
    icon: '🥛',
    nameZh: '无糖黑豆浆配原味杏仁',
    nameEn: 'Unsweetened Black Soy Milk & Almonds',
    nameEs: 'Leche de Soya sin Azúcar y Almendras',
    calories: 190,
    proteinGrams: 14,
    qualityTags: ['protein', 'whole_food'],
    tipZh: '过午前最后一小口轻量蛋白与健康脂肪垫底。',
    tipEn: 'A light protein and healthy-fat bridge before your cutoff hour.',
    tipEs: 'Puente ligero de proteína y grasa sana antes del cierre.',
  },
];

/**
 * Computes a 0-100 satiety score combining protein density, reasonable meal calories,
 * and selected nutrition quality tags.
 */
export function computeMealSatietyScore(params: {
  proteinGrams?: number;
  calories: number;
  qualityTags?: MealQualityTag[];
}): number {
  const protein = Number.isFinite(params?.proteinGrams) ? Math.max(0, params?.proteinGrams || 0) : 0;
  const calories = Number.isFinite(params?.calories) ? Math.max(1, params.calories) : 1;
  const tags = Array.isArray(params?.qualityTags) ? params.qualityTags : [];

  const tagBase = computeMealQualityScore(tags).score; // 0..100
  const proteinDensityPct = (protein * 4) / calories; // target >= 0.25 (25% calories from protein)
  const proteinBonus = Math.min(28, Math.round(protein * 0.65) + (proteinDensityPct >= 0.22 ? 8 : 0));
  const excessCalPenalty = calories > 950 ? Math.min(18, Math.round((calories - 950) / 40)) : 0;

  return Math.max(25, Math.min(100, Math.round(tagBase * 0.72 + proteinBonus - excessCalPenalty)));
}

export interface DailySatietySummary {
  totalCalories: number;
  totalProteinGrams: number;
  avgSatietyScore: number;
  grade: 'S' | 'A' | 'B' | 'C';
  proteinGoalGrams: number;
  proteinGoalProgressPct: number;
  preFastReady: boolean;
  messageZh: string;
  messageEn: string;
  messageEs: string;
}

/**
 * Aggregates today's logged meals into protein progress and satiety grade (S/A/B/C)
 * so users immediately know whether their eating window prepares them cleanly for fasting.
 */
export function getDailySatietySummary(
  meals: MealRecord[],
  dailyProteinGoalGrams = 70
): DailySatietySummary {
  const goal = Number.isFinite(dailyProteinGoalGrams)
    ? Math.max(30, Math.min(400, Math.round(dailyProteinGoalGrams || 70)))
    : 70;
  const safeMeals = Array.isArray(meals)
    ? meals.filter((m): m is MealRecord => Boolean(m) && typeof m === 'object')
    : [];

  if (safeMeals.length === 0) {
    return {
      totalCalories: 0,
      totalProteinGrams: 0,
      avgSatietyScore: 0,
      grade: 'C',
      proteinGoalGrams: goal,
      proteinGoalProgressPct: 0,
      preFastReady: false,
      messageZh: '记录一餐高蛋白饮食，看看今天封斋前的抗饿底气如何。',
      messageEn: 'Log a protein-rich meal to check your fasting readiness for tonight.',
      messageEs: 'Registra una comida proteica para medir tu saciedad antes del ayuno.',
    };
  }

  let totalCalories = 0;
  let totalProteinGrams = 0;
  let scoreSum = 0;

  for (const meal of safeMeals) {
    const safeTags = Array.isArray(meal.qualityTags) ? meal.qualityTags : [];
    totalCalories += Number.isFinite(meal.calories) ? Math.max(0, meal.calories) : 0;
    const protein = Number.isFinite(meal.proteinGrams)
      ? Math.max(0, meal.proteinGrams || 0)
      : safeTags.includes('protein')
      ? 25
      : 10;
    totalProteinGrams += protein;
    const score =
      typeof meal.satietyScore === 'number' && Number.isFinite(meal.satietyScore)
        ? Math.max(0, Math.min(100, meal.satietyScore))
        : computeMealSatietyScore({
            proteinGrams: protein,
            calories: meal.calories,
            qualityTags: safeTags,
          });
    scoreSum += score;
  }

  const avgSatietyScore = Math.round(scoreSum / safeMeals.length);
  const proteinGoalProgressPct = Math.min(100, Math.round((totalProteinGrams / goal) * 100));
  const preFastReady = avgSatietyScore >= 75 && proteinGoalProgressPct >= 60;

  let grade: 'S' | 'A' | 'B' | 'C' = 'C';
  if (avgSatietyScore >= 88 && proteinGoalProgressPct >= 80) grade = 'S';
  else if (avgSatietyScore >= 76) grade = 'A';
  else if (avgSatietyScore >= 60) grade = 'B';

  const gapGrams = Math.max(0, goal - Math.round(totalProteinGrams));

  return {
    totalCalories: Math.round(totalCalories),
    totalProteinGrams: Math.round(totalProteinGrams),
    avgSatietyScore,
    grade,
    proteinGoalGrams: goal,
    proteinGoalProgressPct,
    preFastReady,
    messageZh:
      gapGrams > 15
        ? `今日饱腹评分 ${avgSatietyScore} 分，再补约 ${gapGrams}g 优质蛋白会更扛饿。`
        : `今日蛋白与饱腹结构极佳（${grade}级），封斋后晚间更易平稳。`,
    messageEn:
      gapGrams > 15
        ? `Satiety ${avgSatietyScore}/100. Add ~${gapGrams}g lean protein to sail through tonight.`
        : `Great Grade-${grade} protein balance today for an effortless evening fast.`,
    messageEs:
      gapGrams > 15
        ? `Saciedad ${avgSatietyScore}/100. Añade ~${gapGrams}g de proteína limpia para esta noche.`
        : `Excelente equilibrio Grado ${grade} para una noche de ayuno tranquila.`,
  };
}

const MEAL_SATIETY_HANT_CHAR_MAP: Record<string, string> = {
  '与': '與', '东': '東', '亚': '亞', '优': '優', '会': '會', '兰': '蘭', '养': '養', '减': '減',
  '坚': '堅', '双': '雙', '叶': '葉', '后': '後', '复': '復', '开': '開', '弹': '彈', '录': '錄', '斋': '齋', '断': '斷', '时': '時',
  '无': '無', '杂': '雜', '极': '極', '构': '構', '气': '氣', '汤': '湯', '浆': '漿', '温': '溫', '稳': '穩', '笋': '筍', '粮': '糧',
  '纤': '纖', '约': '約', '级': '級', '组': '組', '经': '經', '结': '結', '维': '維', '绿': '綠',
  '肠': '腸', '腊': '臘', '腻': '膩', '芦': '蘆', '荞': '蕎', '药': '藥', '虾': '蝦', '补': '補',
  '记': '記', '评': '評', '负': '負', '质': '質', '轻': '輕', '达': '達', '过': '過', '适': '適',
  '选': '選', '铁': '鐵', '长': '長', '间': '間', '顾': '顧', '飙': '飆', '饮': '飲', '饱': '飽',
  '饿': '餓', '馋': '饞', '骤': '驟', '鱼': '魚', '鲈': '鱸', '鲜': '鮮', '鸡': '雞', '麦': '麥',
  '齐': '齊',
};

/**
 * Converts Meal Satiety presets and daily summary Simplified Chinese copy to
 * Traditional Chinese, converting noodle culinary 面 (`荞麦面 -> 蕎麥麵`) safely.
 */
export function toZhHantMealSatietyText(input: string): string {
  if (!input) return input;
  const text = input.includes('荞麦面') ? input.split('荞麦面').join('蕎麥麵') : input;
  let out = '';
  for (const ch of text) {
    out += MEAL_SATIETY_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}
