import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import type { MealQualityTag, MealRecord } from '../types';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
import {
  SATIETY_MEAL_PRESETS,
  computeMealSatietyScore,
  toZhHantMealSatietyText,
  type SatietyMealPreset,
} from './mealSatiety';

export interface VisionLabel {
  identifier: string;
  confidence: number;
}

export interface PlateColorProfile {
  greenRatio: number;
  warmProteinRatio: number;
  goldenCarbRatio: number;
  brothLightRatio: number;
  avgBrightness: number;
  avgSaturation: number;
}

export type VisionEngineType = 'apple_vision' | 'android_hsv' | 'smart_preset';

export interface MealPhotoAnalysisResult {
  engine: VisionEngineType;
  confidence: 'high' | 'medium' | 'estimated';
  primaryDish: {
    nameZh: string;
    nameEn: string;
    nameEs: string;
    calories: number;
    proteinGrams: number;
    qualityTags: MealQualityTag[];
    mealType: MealRecord['type'];
    satietyScore: number;
  };
  detectedTagsZh: string[];
  detectedTagsEn: string[];
  detectedTagsEs: string[];
  candidates: SatietyMealPreset[];
  rawLabels: VisionLabel[];
}

interface LabelRule {
  keywords: string[];
  presetId: string;
  tagZh: string;
  tagEn: string;
  tagEs: string;
  weight: number;
  extraTags?: MealQualityTag[];
  customDish?: {
    nameZh: string;
    nameEn: string;
    nameEs: string;
    calories: number;
    proteinGrams: number;
    mealType: MealRecord['type'];
    qualityTags: MealQualityTag[];
  };
}

const VISION_LABEL_RULES: LabelRule[] = [
  {
    keywords: ['salmon', 'fish', 'seafood', 'shrimp', 'prawn', 'sushi', 'sashimi', 'tuna', 'cod', 'bass'],
    presetId: 'salmon_asparagus',
    tagZh: '海鲜/深海鱼',
    tagEn: 'Fish & Seafood',
    tagEs: 'Pescado y Marisco',
    weight: 3.2,
    extraTags: ['protein', 'whole_food'],
  },
  {
    keywords: ['steak', 'beef', 'meat', 'pork', 'lamb', 'stew', 'roast', 'bbq', 'barbecue'],
    presetId: 'beef_tofu_stew',
    tagZh: '肉类蛋白',
    tagEn: 'Lean Meat',
    tagEs: 'Proteína Cárnica',
    weight: 3.0,
    extraTags: ['protein', 'whole_food'],
  },
  {
    keywords: ['chicken', 'poultry', 'turkey', 'duck'],
    presetId: 'chicken_quinoa_bowl',
    tagZh: '禽肉蛋白',
    tagEn: 'Poultry',
    tagEs: 'Ave Magra',
    weight: 3.0,
    extraTags: ['protein', 'whole_food'],
  },
  {
    keywords: ['salad', 'vegetable', 'vegetables', 'greens', 'broccoli', 'spinach', 'cabbage', 'lettuce', 'herb', 'cucumber'],
    presetId: 'chicken_quinoa_bowl',
    tagZh: '高纤时蔬',
    tagEn: 'Fresh Greens',
    tagEs: 'Verduras y Fibra',
    weight: 2.6,
    extraTags: ['fiber', 'whole_food'],
  },
  {
    keywords: ['egg', 'omelet', 'omelette', 'scrambled'],
    presetId: 'avocado_egg_toast',
    tagZh: '蛋类蛋白',
    tagEn: 'Egg Protein',
    tagEs: 'Huevo',
    weight: 2.8,
    extraTags: ['protein', 'whole_food'],
  },
  {
    keywords: ['avocado', 'toast', 'bread', 'sandwich', 'bagel'],
    presetId: 'avocado_egg_toast',
    tagZh: '全麦轻食',
    tagEn: 'Whole Toast',
    tagEs: 'Tostada Integral',
    weight: 2.4,
    extraTags: ['fiber'],
  },
  {
    keywords: ['soup', 'broth', 'porridge', 'congee', 'oatmeal', 'cereal'],
    presetId: 'mushroom_tofu_soup',
    tagZh: '温热汤粥',
    tagEn: 'Warm Broth/Porridge',
    tagEs: 'Caldo o Gachas',
    weight: 2.9,
    extraTags: ['whole_food'],
  },
  {
    keywords: ['tofu', 'soy', 'bean', 'edamame', 'lentil'],
    presetId: 'edamame_tofu_salad',
    tagZh: '豆类植物蛋白',
    tagEn: 'Plant Protein',
    tagEs: 'Proteína Vegetal',
    weight: 2.7,
    extraTags: ['protein', 'fiber', 'whole_food'],
  },
  {
    keywords: ['noodle', 'pasta', 'ramen', 'spaghetti', 'udon'],
    presetId: 'shrimp_buckwheat',
    tagZh: '面食/荞麦',
    tagEn: 'Noodle Bowl',
    tagEs: 'Fideos',
    weight: 2.5,
  },
  {
    keywords: ['rice', 'grain', 'quinoa', 'bowl', 'bento'],
    presetId: 'steamed_bass_rice',
    tagZh: '谷物主食',
    tagEn: 'Grain Bowl',
    tagEs: 'Bol de Grano',
    weight: 2.3,
    extraTags: ['fiber'],
  },
  {
    keywords: ['yogurt', 'dairy', 'milk', 'smoothie', 'berry', 'chia'],
    presetId: 'greek_yogurt_chia',
    tagZh: '酸奶蛋白杯',
    tagEn: 'Yogurt & Dairy',
    tagEs: 'Yogur Natural',
    weight: 2.8,
    extraTags: ['protein'],
  },
  {
    keywords: ['dessert', 'cake', 'pastry', 'cookie', 'donut', 'ice_cream', 'chocolate', 'candy', 'sweet', 'pie', 'waffle', 'pancake'],
    presetId: 'soy_milk_almonds',
    tagZh: '高糖甜点提示',
    tagEn: 'Sweet/Refined',
    tagEs: 'Dulce Refinado',
    weight: 3.1,
    extraTags: ['sugar_refined'],
    customDish: {
      nameZh: '烘焙甜点/下午茶',
      nameEn: 'Pastry / Sweet Treat',
      nameEs: 'Postre o Repostería',
      calories: 420,
      proteinGrams: 7,
      mealType: 'snack',
      qualityTags: ['sugar_refined'],
    },
  },
  {
    keywords: ['pizza', 'burger', 'hamburger', 'fries', 'fried', 'fast_food', 'hot_dog'],
    presetId: 'broccoli_beef_stirfry',
    tagZh: '浓味重油餐食',
    tagEn: 'Savory Fast Food',
    tagEs: 'Comida Densa',
    weight: 3.0,
    extraTags: ['late_heavy'],
    customDish: {
      nameZh: '重油高碳快餐盘',
      nameEn: 'Savory Dense Meal',
      nameEs: 'Plato Denso',
      calories: 680,
      proteinGrams: 22,
      mealType: 'lunch',
      qualityTags: ['late_heavy'],
    },
  },
  {
    keywords: ['fruit', 'apple', 'banana', 'orange', 'grape', 'melon', 'nut', 'almond', 'seed'],
    presetId: 'soy_milk_almonds',
    tagZh: '坚果鲜果轻食',
    tagEn: 'Fruit & Nuts',
    tagEs: 'Fruta y Nueces',
    weight: 2.2,
    extraTags: ['fiber', 'whole_food'],
  },
  {
    keywords: ['coffee', 'tea', 'espresso', 'latte', 'beverage', 'drink'],
    presetId: 'soy_milk_almonds',
    tagZh: '饮品',
    tagEn: 'Beverage',
    tagEs: 'Bebida',
    weight: 2.0,
  },
];

function findPresetById(id: string): SatietyMealPreset {
  return SATIETY_MEAL_PRESETS.find((p) => p.id === id) || SATIETY_MEAL_PRESETS[0];
}

function getTimeContextMealType(hourOfDay: number): MealRecord['type'] {
  if (hourOfDay < 10) return 'breakfast';
  if (hourOfDay < 15) return 'lunch';
  return 'snack';
}

function scorePresetsByColorProfile(
  profile: PlateColorProfile | undefined,
  hourOfDay: number
): {
  presetIds: string[];
  tagsZh: string[];
  tagsEn: string[];
  tagsEs: string[];
  extraTags: MealQualityTag[];
} {
  if (!profile || typeof profile !== 'object') {
    const isMorning = hourOfDay < 10;
    return {
      presetIds: isMorning
        ? ['avocado_egg_toast', 'mushroom_tofu_soup', 'greek_yogurt_chia']
        : ['steamed_bass_rice', 'chicken_quinoa_bowl', 'beef_tofu_stew'],
      tagsZh: [isMorning ? '早间复食推荐' : '均衡蛋白估测'],
      tagsEn: [isMorning ? 'Morning Refeed Est.' : 'Balanced Plate Est.'],
      tagsEs: [isMorning ? 'Desayuno Suave Est.' : 'Plato Equilibrado Est.'],
      extraTags: ['protein', 'whole_food'],
    };
  }

  const safeRatio = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;

  const tagsZh: string[] = [];
  const tagsEn: string[] = [];
  const tagsEs: string[] = [];
  const extraTags: MealQualityTag[] = [];
  const scoredIds: Array<{ id: string; score: number }> = [
    { id: 'chicken_quinoa_bowl', score: 0 },
    { id: 'steamed_bass_rice', score: 0 },
    { id: 'beef_tofu_stew', score: 0 },
    { id: 'mushroom_tofu_soup', score: 0 },
    { id: 'avocado_egg_toast', score: 0 },
    { id: 'shrimp_buckwheat', score: 0 },
  ];

  const boost = (id: string, delta: number) => {
    const found = scoredIds.find((item) => item.id === id);
    if (found) found.score += delta;
  };

  if (safeRatio(profile.greenRatio) >= 0.14) {
    tagsZh.push('富含绿叶时蔬');
    tagsEn.push('High Veggie Greens');
    tagsEs.push('Alta Fibra Verde');
    extraTags.push('fiber', 'whole_food');
    boost('chicken_quinoa_bowl', 3.0);
    boost('avocado_egg_toast', 2.2);
  }

  if (safeRatio(profile.warmProteinRatio) >= 0.2) {
    tagsZh.push('熟肉/鱼鲜蛋白色泽');
    tagsEn.push('Warm Protein Tone');
    tagsEs.push('Tono Proteico');
    extraTags.push('protein');
    boost('beef_tofu_stew', 3.1);
    boost('steamed_bass_rice', 2.5);
  }

  if (safeRatio(profile.brothLightRatio) >= 0.32 && safeRatio(profile.avgBrightness) >= 0.56) {
    tagsZh.push('清淡汤羹/浅色碗餐');
    tagsEn.push('Light Broth / Bowl');
    tagsEs.push('Caldo Ligero');
    extraTags.push('whole_food');
    boost('mushroom_tofu_soup', 3.4);
  }

  if (safeRatio(profile.goldenCarbRatio) >= 0.24) {
    tagsZh.push('谷物慢碳/烘烤色泽');
    tagsEn.push('Golden Grain / Roast');
    tagsEs.push('Grano o Tostado');
    boost('shrimp_buckwheat', 2.4);
    boost('avocado_egg_toast', 2.1);
    boost('steamed_bass_rice', 1.8);
  }

  if (hourOfDay < 10) {
    boost('avocado_egg_toast', 1.5);
    boost('mushroom_tofu_soup', 1.5);
  } else {
    boost('steamed_bass_rice', 1.0);
    boost('chicken_quinoa_bowl', 1.0);
  }

  if (tagsZh.length === 0) {
    tagsZh.push('天然原型食物色泽');
    tagsEn.push('Whole-Food Palette');
    tagsEs.push('Colores Naturales');
    extraTags.push('whole_food');
  }

  scoredIds.sort((a, b) => b.score - a.score);
  return {
    presetIds: scoredIds.slice(0, 3).map((s) => s.id),
    tagsZh,
    tagsEn,
    tagsEs,
    extraTags: Array.from(new Set(extraTags)),
  };
}

/**
 * Pure on-device food vision classifier combining Apple Vision classification labels (when present),
 * downsampled 48x48 HSV plate color composition, and mealtime window context. Zero cloud APIs.
 */
export function classifyMealFromVisionSignals(params: {
  labels?: VisionLabel[];
  colorProfile?: PlateColorProfile;
  hourOfDay?: number;
  engine?: VisionEngineType;
}): MealPhotoAnalysisResult {
  const safeParams = params && typeof params === 'object' ? params : {};
  const hourOfDay =
    typeof safeParams.hourOfDay === 'number' && Number.isFinite(safeParams.hourOfDay)
      ? Math.max(0, Math.min(23, Math.floor(safeParams.hourOfDay)))
      : 12;
  const labels = (Array.isArray(safeParams.labels) ? safeParams.labels : []).filter(
    (l) => Boolean(l) && typeof l.identifier === 'string' && Number.isFinite(l.confidence) && l.confidence > 0
  );
  const hasColorProfile = Boolean(safeParams.colorProfile && typeof safeParams.colorProfile === 'object');
  const engine: VisionEngineType =
    safeParams.engine || (labels.length > 0 ? 'apple_vision' : hasColorProfile ? 'android_hsv' : 'smart_preset');

  const presetScores = new Map<string, number>();
  const tagsZh: string[] = [];
  const tagsEn: string[] = [];
  const tagsEs: string[] = [];
  const combinedQualityTags = new Set<MealQualityTag>();
  let customDishCandidate: { rule: LabelRule; score: number } | null = null;
  let matchedFoodRuleCount = 0;

  for (const label of labels) {
    const token = label.identifier.toLowerCase();
    const conf = Math.min(1, label.confidence);
    for (const rule of VISION_LABEL_RULES) {
      const matched = rule.keywords.some((kw) => token.includes(kw));
      if (!matched) continue;
      matchedFoodRuleCount += 1;

      const contribution = conf * rule.weight;
      presetScores.set(rule.presetId, (presetScores.get(rule.presetId) || 0) + contribution);

      if (!tagsZh.includes(rule.tagZh)) {
        tagsZh.push(rule.tagZh);
        tagsEn.push(rule.tagEn);
        tagsEs.push(rule.tagEs);
      }
      if (rule.extraTags) {
        for (const qt of rule.extraTags) combinedQualityTags.add(qt);
      }
      if (rule.customDish && (!customDishCandidate || contribution > customDishCandidate.score)) {
        customDishCandidate = { rule, score: contribution };
      }
    }
  }

  const colorSignals = scorePresetsByColorProfile(safeParams.colorProfile, hourOfDay);
  for (let i = 0; i < colorSignals.presetIds.length; i += 1) {
    const pid = colorSignals.presetIds[i];
    const colorBoost = (3 - i) * 0.28;
    presetScores.set(pid, (presetScores.get(pid) || 0) + colorBoost);
  }
  if (tagsZh.length < 2) {
    for (let i = 0; i < colorSignals.tagsZh.length; i += 1) {
      if (!tagsZh.includes(colorSignals.tagsZh[i])) {
        tagsZh.push(colorSignals.tagsZh[i]);
        tagsEn.push(colorSignals.tagsEn[i]);
        tagsEs.push(colorSignals.tagsEs[i]);
      }
    }
    for (const qt of colorSignals.extraTags) {
      combinedQualityTags.add(qt);
    }
  }

  const rankedPresetIds = Array.from(presetScores.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  const fallbackOrder = colorSignals.presetIds;
  const candidateIds: string[] = [];
  for (const id of [...rankedPresetIds, ...fallbackOrder, 'steamed_bass_rice', 'chicken_quinoa_bowl', 'avocado_egg_toast']) {
    if (!candidateIds.includes(id)) candidateIds.push(id);
    if (candidateIds.length >= 3) break;
  }

  const candidates = candidateIds.map(findPresetById);
  const topPreset = candidates[0];

  const useCustomDish = Boolean(customDishCandidate && customDishCandidate.score >= 0.45);
  const topRuleDish = useCustomDish ? customDishCandidate?.rule.customDish : undefined;

  const finalNameZh = topRuleDish ? topRuleDish.nameZh : topPreset.nameZh;
  const finalNameEn = topRuleDish ? topRuleDish.nameEn : topPreset.nameEn;
  const finalNameEs = topRuleDish ? topRuleDish.nameEs : topPreset.nameEs;
  const finalCalories = topRuleDish ? topRuleDish.calories : topPreset.calories;
  const finalProtein = topRuleDish ? topRuleDish.proteinGrams : topPreset.proteinGrams;
  const finalMealType = topRuleDish
    ? topRuleDish.mealType
    : matchedFoodRuleCount > 0
    ? topPreset.mealType
    : getTimeContextMealType(hourOfDay);

  const finalTags = topRuleDish
    ? topRuleDish.qualityTags
    : Array.from(new Set([...topPreset.qualityTags, ...Array.from(combinedQualityTags)])).filter(
        (t) => !(combinedQualityTags.has('sugar_refined') && t === 'protein')
      );

  const satietyScore = computeMealSatietyScore({
    proteinGrams: finalProtein,
    calories: finalCalories,
    qualityTags: finalTags,
  });

  const confidence: MealPhotoAnalysisResult['confidence'] =
    matchedFoodRuleCount > 0
      ? 'high'
      : hasColorProfile
      ? 'medium'
      : 'estimated';

  return {
    engine,
    confidence,
    primaryDish: {
      nameZh: finalNameZh,
      nameEn: finalNameEn,
      nameEs: finalNameEs,
      calories: finalCalories,
      proteinGrams: finalProtein,
      qualityTags: finalTags,
      mealType: finalMealType,
      satietyScore,
    },
    detectedTagsZh: tagsZh.slice(0, 3),
    detectedTagsEn: tagsEn.slice(0, 3),
    detectedTagsEs: tagsEs.slice(0, 3),
    candidates,
    rawLabels: labels.slice(0, 6),
  };
}

const MEAL_PHOTO_HANT_CHAR_MAP: Record<string, string> = {
  叶: '葉',
  坚: '堅',
  复: '復',
  时: '時',
  汤: '湯',
  泽: '澤',
  浅: '淺',
  测: '測',
  浓: '濃',
  温: '溫',
  点: '點',
  热: '熱',
  盘: '盤',
  类: '類',
  纤: '纖',
  绿: '綠',
  荐: '薦',
  荞: '蕎',
  谷: '穀',
  轻: '輕',
  间: '間',
  面: '麵',
  饮: '飲',
  鱼: '魚',
  鲜: '鮮',
  麦: '麥',
};

const MEAL_PHOTO_HANT_REGEX = new RegExp(`[${Object.keys(MEAL_PHOTO_HANT_CHAR_MAP).join('')}]`, 'g');

/**
 * Converts meal photo analysis labels, dish names & tags cleanly into Traditional Chinese.
 */
export function toZhHantMealPhotoText(text: string): string {
  if (!text) return '';
  return toZhHantMealSatietyText(
    text.replace(MEAL_PHOTO_HANT_REGEX, (ch) => MEAL_PHOTO_HANT_CHAR_MAP[ch] ?? ch)
  );
}

type MealPhotoExtendedLocaleKey =
  | 'ja'
  | 'ko'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'ru'
  | 'ar'
  | 'hi'
  | 'th'
  | 'vi'
  | 'id';

const MEAL_PHOTO_TAG_I18N: Record<MealPhotoExtendedLocaleKey, Record<string, string>> = {
  ja: {
    'Morning Refeed Est.': '朝のやさしい復食目安',
    'Balanced Plate Est.': 'バランス食事の目安',
    'High Veggie Greens': '緑黄色野菜が豊富',
    'Warm Protein Tone': 'たんぱく質メインの色合い',
    'Light Broth / Bowl': 'あっさりスープ・椀もの',
    'Golden Grain / Roast': '穀物・香ばしい焼き色',
    'Whole-Food Palette': '自然な原型食材の色合い',
  },
  ko: {
    'Morning Refeed Est.': '아침 보식 추천 추정',
    'Balanced Plate Est.': '균형 단백질 식단 추정',
    'High Veggie Greens': '풍부한 녹황색 채소',
    'Warm Protein Tone': '육류·생선 단백질 색감',
    'Light Broth / Bowl': '맑은 국물 · 담백한 한 그릇',
    'Golden Grain / Roast': '통곡물 · 구이 색감',
    'Whole-Food Palette': '자연 원물 식재료 색조',
  },
  fr: {
    'Morning Refeed Est.': 'Reprise matinale est.',
    'Balanced Plate Est.': 'Assiette équilibrée est.',
    'High Veggie Greens': 'Riche en légumes verts',
    'Warm Protein Tone': 'Teinte protéinée chaude',
    'Light Broth / Bowl': 'Bouillon léger / bol clair',
    'Golden Grain / Roast': 'Céréales / doré au four',
    'Whole-Food Palette': 'Palette d’aliments bruts',
  },
  de: {
    'Morning Refeed Est.': 'Morgendliche Kost (Schätzung)',
    'Balanced Plate Est.': 'Ausgewogener Teller',
    'High Veggie Greens': 'Reich an frischem Grün',
    'Warm Protein Tone': 'Warme Protein-Töne',
    'Light Broth / Bowl': 'Leichte Brühe / Schale',
    'Golden Grain / Roast': 'Goldenes Korn / Röstaromen',
    'Whole-Food Palette': 'Natürliche Vollwert-Farben',
  },
  pt: {
    'Morning Refeed Est.': 'Reabertura matinal est.',
    'Balanced Plate Est.': 'Prato equilibrado est.',
    'High Veggie Greens': 'Rico em folhas verdes',
    'Warm Protein Tone': 'Tom proteico cozido',
    'Light Broth / Bowl': 'Caldo leve / tigela suave',
    'Golden Grain / Roast': 'Grãos dourados / assado',
    'Whole-Food Palette': 'Paleta natural integral',
  },
  it: {
    'Morning Refeed Est.': 'Ripresa mattutina st.',
    'Balanced Plate Est.': 'Piatto bilanciato st.',
    'High Veggie Greens': 'Ricco di verdure verdi',
    'Warm Protein Tone': 'Tono proteico caldo',
    'Light Broth / Bowl': 'Brodo leggero / ciotola',
    'Golden Grain / Roast': 'Cereali dorati / arrosto',
    'Whole-Food Palette': 'Colori naturali integrali',
  },
  ru: {
    'Morning Refeed Est.': 'Утренний мягкий старт',
    'Balanced Plate Est.': 'Сбалансированная тарелка',
    'High Veggie Greens': 'Богато зеленью и овощами',
    'Warm Protein Tone': 'Тёплый белковый оттенок',
    'Light Broth / Bowl': 'Лёгкий бульон / чаша',
    'Golden Grain / Roast': 'Злаки / золотистая корочка',
    'Whole-Food Palette': 'Палитра цельных продуктов',
  },
  ar: {
    'Morning Refeed Est.': 'تقدير إفطار صباحي لطيف',
    'Balanced Plate Est.': 'تقدير طبق بروتيني متوازن',
    'High Veggie Greens': 'غني بالخضروات الورقية',
    'Warm Protein Tone': 'درجة بروتين دافئة',
    'Light Broth / Bowl': 'مرق خفيف / وعاء فاتح',
    'Golden Grain / Roast': 'حبوب كاملة / تحميص ذهبي',
    'Whole-Food Palette': 'ألوان أطعمة طبيعية كاملة',
  },
  hi: {
    'Morning Refeed Est.': 'प्रातःकालीन सौम्य आहार अनुमान',
    'Balanced Plate Est.': 'संतुलित थाली अनुमान',
    'High Veggie Greens': 'हरी पत्तेदार सब्ज़ियों से भरपूर',
    'Warm Protein Tone': 'प्रोटीन-समृद्ध सुनहरा रंग',
    'Light Broth / Bowl': 'हल्का शोरबा / कटोरा',
    'Golden Grain / Roast': 'साबुत अनाज / भुना रंग',
    'Whole-Food Palette': 'प्राकृतिक संपूर्ण आहार रंग',
  },
  th: {
    'Morning Refeed Est.': 'ประมาณมื้อเช้าอ่อนโยน',
    'Balanced Plate Est.': 'จานสมดุลโปรตีน (ประมาณ)',
    'High Veggie Greens': 'อุดมผักใบเขียว',
    'Warm Protein Tone': 'โทนสีโปรตีนปรุงสุก',
    'Light Broth / Bowl': 'ซุปใส / ชามอาหารเบา',
    'Golden Grain / Roast': 'ธัญพืชสีทอง / อบย่าง',
    'Whole-Food Palette': 'โทนสีอาหารธรรมชาติเต็มส่วน',
  },
  vi: {
    'Morning Refeed Est.': 'Ước lượng khai vị sáng',
    'Balanced Plate Est.': 'Đĩa cân bằng đạm ước tính',
    'High Veggie Greens': 'Giàu rau xanh nhiều xơ',
    'Warm Protein Tone': 'Sắc đạm chín ấm',
    'Light Broth / Bowl': 'Canh thanh / bát màu nhạt',
    'Golden Grain / Roast': 'Ngũ cốc / sắc nướng vàng',
    'Whole-Food Palette': 'Bảng màu thực phẩm nguyên bản',
  },
  id: {
    'Morning Refeed Est.': 'Est. Buka Pagi Lembut',
    'Balanced Plate Est.': 'Est. Piring Seimbang',
    'High Veggie Greens': 'Tinggi Sayuran Hijau',
    'Warm Protein Tone': 'Nuansa Protein Hangat',
    'Light Broth / Bowl': 'Kuah Ringan / Mangkuk',
    'Golden Grain / Roast': 'Biji Emas / Panggang',
    'Whole-Food Palette': 'Warna Pangan Utuh Alami',
    'Fish & Seafood': 'Ikan & Hidangan Laut',
    'Lean Meat': 'Daging Tanpa Lemak',
    'Poultry': 'Unggas',
    'Fresh Greens': 'Sayuran Hijau Segar',
    'Egg Protein': 'Protein Telur',
    'Whole Toast': 'Roti Panggang Utuh',
    'Warm Broth/Porridge': 'Kuah / Bubur Hangat',
    'Plant Protein': 'Protein Nabati',
    'Noodle Bowl': 'Mangkuk Mi',
    'Grain Bowl': 'Mangkuk Biji-bijian',
    'Yogurt & Dairy': 'Yogurt & Produk Susu',
    'Sweet/Refined': 'Manis / Olahan',
    'Savory Fast Food': 'Makanan Cepat Saji Gurih',
    'Fruit & Nuts': 'Buah & Kacang',
    'Beverage': 'Minuman',
  },
};

export function localizeMealPhotoTags(
  result: Pick<MealPhotoAnalysisResult, 'detectedTagsZh' | 'detectedTagsEn' | 'detectedTagsEs'>,
  language: Language | string
): string[] {
  if (isTraditionalChineseLanguage(language)) {
    return result.detectedTagsZh.map(toZhHantMealPhotoText);
  }
  if (isChineseLanguage(language)) {
    return [...result.detectedTagsZh];
  }
  if (isSpanishLanguage(language)) {
    return [...result.detectedTagsEs];
  }
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const extKey = base === 'in' ? 'id' : base;
  if (Object.prototype.hasOwnProperty.call(MEAL_PHOTO_TAG_I18N, extKey)) {
    const table = MEAL_PHOTO_TAG_I18N[extKey as MealPhotoExtendedLocaleKey];
    return result.detectedTagsEn.map((tag) =>
      Object.prototype.hasOwnProperty.call(table, tag)
        ? table[tag]
        : extKey === 'id'
        ? tag
        : tx(language, tag)
    );
  }
  return [...result.detectedTagsEn];
}
