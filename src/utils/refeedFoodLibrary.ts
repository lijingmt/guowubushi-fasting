import type { MealQualityTag, MealRecord } from '../types';

export type RefeedFoodCategory = 'chinese_home' | 'vegetarian' | 'broth_drink' | 'protein_clean';

export interface RefeedFoodItem {
  id: string;
  nameZh: string;
  nameEn: string;
  category: RefeedFoodCategory;
  calories: number;
  proteinGrams: number;
  glycemicRisk: 'low' | 'medium' | 'high';
  qualityTags: MealQualityTag[];
  refeedTipZh: string;
  refeedTipEn: string;
}

export interface SeasonalRefeedRecipe {
  seasonKey: 'spring' | 'summer' | 'autumn' | 'winter';
  titleZh: string;
  titleEn: string;
  ingredientsZh: string;
  ingredientsEn: string;
  tipZh: string;
  tipEn: string;
  calories: number;
  proteinGrams: number;
}

export const REFEED_FOOD_LIBRARY: readonly RefeedFoodItem[] = [
  { id: 'steamed_egg', nameZh: '清蒸水蛋（2蛋）', nameEn: 'Steamed Egg Custard', category: 'protein_clean', calories: 165, proteinGrams: 14, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '极其温和好吸收，适合破断食第一道蛋白。', refeedTipEn: 'Ultra-gentle protein ideal for opening a fast.' },
  { id: 'tofu_greens_soup', nameZh: '嫩豆腐青菜汤', nameEn: 'Silken Tofu & Greens Broth', category: 'vegetarian', calories: 140, proteinGrams: 12, glycemicRisk: 'low', qualityTags: ['fiber', 'whole_food', 'protein'], refeedTipZh: '温润护胃、植物蛋白与钾离子同步补足。', refeedTipEn: 'Warm, soothing plant protein plus potassium.' },
  { id: 'steamed_sea_bass', nameZh: '清蒸鲈鱼（半条）', nameEn: 'Steamed Sea Bass', category: 'protein_clean', calories: 220, proteinGrams: 32, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '高蛋白零负担，午后极难犯困。', refeedTipEn: 'Lean clean protein that keeps afternoon alertness crisp.' },
  { id: 'braised_shiitake', nameZh: '素斋冬菇烧豆腐', nameEn: 'Braised Shiitake & Tofu', category: 'vegetarian', calories: 210, proteinGrams: 15, glycemicRisk: 'low', qualityTags: ['fiber', 'protein', 'whole_food'], refeedTipZh: '寺庙经典高鲜素斋，搭配糙米少量尤佳。', refeedTipEn: 'Traditional monastic savory dish high in umami and fiber.' },
  { id: 'napa_ginger_broth', nameZh: '姜丝白菜粉丝清汤', nameEn: 'Ginger Cabbage Clear Broth', category: 'broth_drink', calories: 95, proteinGrams: 3, glycemicRisk: 'low', qualityTags: ['whole_food', 'fiber'], refeedTipZh: '建议开餐先喝一碗暖胃，等 5 分钟再吃固体菜肴。', refeedTipEn: 'Sip warm 5 minutes before solid food to wake digestion softly.' },
  { id: 'millet_yam_congee', nameZh: '小米山药暖胃粥', nameEn: 'Millet & Chinese Yam Congee', category: 'chinese_home', calories: 185, proteinGrams: 5, glycemicRisk: 'medium', qualityTags: ['whole_food'], refeedTipZh: '配一颗水煮蛋或豆腐乳同食可稳住升糖速度。', refeedTipEn: 'Pair with a boiled egg to buffer glycemic speed.' },
  { id: 'chicken_broccoli', nameZh: '白灼鸡胸西兰花', nameEn: 'Poached Chicken & Broccoli', category: 'protein_clean', calories: 290, proteinGrams: 38, glycemicRisk: 'low', qualityTags: ['protein', 'fiber', 'whole_food'], refeedTipZh: '减脂与耐力期黄金午餐组合。', refeedTipEn: 'Top-tier satiety & lean protein combo for midday.' },
  { id: 'mixed_grain_bowl', nameZh: '三色糙米藜麦饭（半碗）', nameEn: 'Brown Rice & Quinoa (Half Bowl)', category: 'chinese_home', calories: 170, proteinGrams: 5, glycemicRisk: 'low', qualityTags: ['whole_food', 'fiber'], refeedTipZh: '作为最后一步慢嚼的主食，长效供能不困倦。', refeedTipEn: 'Slow-release complex carbs eaten after protein and greens.' },
  { id: 'garlic_bokchoy', nameZh: '蒜蓉清炒小白菜', nameEn: 'Light Stir-Fry Bok Choy', category: 'vegetarian', calories: 110, proteinGrams: 4, glycemicRisk: 'low', qualityTags: ['fiber', 'whole_food'], refeedTipZh: '丰富叶绿素与镁元素，午后断食更平稳。', refeedTipEn: 'Rich in magnesium and insoluble fiber.' },
  { id: 'luohan_veg', nameZh: '传统素食罗汉斋', nameEn: 'Monastic Mixed Vegetables (Luohan Zhai)', category: 'vegetarian', calories: 240, proteinGrams: 11, glycemicRisk: 'low', qualityTags: ['fiber', 'whole_food', 'protein'], refeedTipZh: '木耳腐竹菇类全齐，咀嚼饱腹感极强。', refeedTipEn: 'Rich mushroom, bean curd skin, and wood-ear fiber medley.' },
  { id: 'tomato_egg_stir', nameZh: '家常少油番茄炒蛋', nameEn: 'Light Tomato & Egg Stir-Fry', category: 'chinese_home', calories: 230, proteinGrams: 15, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '国民家常菜，控制放油并少放白糖即完美。', refeedTipEn: 'Comforting Chinese classic when cooked with minimal sugar/oil.' },
  { id: 'bone_radish_soup', nameZh: '白萝卜清炖排骨汤', nameEn: 'White Radish Pork Rib Broth', category: 'broth_drink', calories: 220, proteinGrams: 16, glycemicRisk: 'low', qualityTags: ['whole_food', 'protein'], refeedTipZh: '撇去浮油后极补电解质与胶原蛋白，适合深修或冬日复食。', refeedTipEn: 'Skim surface fat for warm collagen and natural electrolytes.' },
  { id: 'salmon_avocado', nameZh: '香煎三文鱼配牛油果', nameEn: 'Pan-Seared Salmon & Avocado', category: 'protein_clean', calories: 410, proteinGrams: 30, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '优质 Omega-3 + 高饱腹脂肪，18h 以上轻断食绝配。', refeedTipEn: 'Rich omega-3 fats anchor long afternoon fasting hours.' },
  { id: 'edamame_black_bean', nameZh: '盐水毛豆仁拌黑木耳', nameEn: 'Edamame & Wood-Ear Salad', category: 'vegetarian', calories: 160, proteinGrams: 13, glycemicRisk: 'low', qualityTags: ['protein', 'fiber', 'whole_food'], refeedTipZh: '植物蛋白+高纤维，非常适合加餐小盘。', refeedTipEn: 'Crunchy plant protein & gut-friendly fiber.' },
  { id: 'soy_milk_unsweet', nameZh: '现磨无糖热豆浆（300ml）', nameEn: 'Warm Unsweetened Soy Milk', category: 'broth_drink', calories: 115, proteinGrams: 10, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '无糖温饮，早上温柔打开蛋白补给。', refeedTipEn: 'Light morning plant protein with zero added sugar.' },
  { id: 'steamed_beef_celery', nameZh: '芹菜炒瘦牛肉丝', nameEn: 'Lean Beef & Celery Stir-Fry', category: 'chinese_home', calories: 280, proteinGrams: 28, glycemicRisk: 'low', qualityTags: ['protein', 'fiber', 'whole_food'], refeedTipZh: '补铁与高蛋白兼顾，女性生理期恢复期极佳。', refeedTipEn: 'Iron and protein boost ideal on recovery days.' },
];

export const SEASONAL_REFEED_RECIPES: readonly SeasonalRefeedRecipe[] = [
  {
    seasonKey: 'spring',
    titleZh: '春生清肝复食盅',
    titleEn: 'Spring Renewal Broth & Greens',
    ingredientsZh: '菠菜猪肝/豆腐汤 1 碗 + 蒸鸡蛋羹 1 份 + 三色糙米半碗',
    ingredientsEn: 'Spinach tofu broth + steamed egg + 1/2 bowl brown rice',
    tipZh: '春日宜少酸多甘微温，先汤后蛋最后主食，午后气清不春困。',
    tipEn: 'Warm broth first, protein second, grains last to avoid spring drowsiness.',
    calories: 440,
    proteinGrams: 28,
  },
  {
    seasonKey: 'summer',
    titleZh: '夏长祛湿轻盈餐',
    titleEn: 'Summer Electrolyte Light Plate',
    ingredientsZh: '冬瓜海带淡盐清汤 + 清蒸鲈鱼 150g + 凉拌毛豆木耳',
    ingredientsEn: 'Winter melon kelp broth + steamed sea bass + edamame salad',
    tipZh: '苦夏出汗多，重在补钾镁电解质与好消化白肉，忌重油冰饮。',
    tipEn: 'Replenish sweat minerals cleanly while skipping heavy oil and iced sugar drinks.',
    calories: 460,
    proteinGrams: 42,
  },
  {
    seasonKey: 'autumn',
    titleZh: '秋收润燥养阴席',
    titleEn: 'Autumn Moistening Monastic Bowl',
    ingredientsZh: '莲藕山药排骨/素菇清汤 + 香菇烧老豆腐 + 半碗小米饭',
    ingredientsEn: 'Lotus root yam broth + braised tofu shiitake + 1/2 bowl millet rice',
    tipZh: '秋燥伤津，选山药莲藕润泽肺胃，搭配足量豆制品保稳重。',
    tipEn: 'Moistening root vegetables with clean soy protein cushion dry autumn winds.',
    calories: 480,
    proteinGrams: 29,
  },
  {
    seasonKey: 'winter',
    titleZh: '冬藏温元培固膳',
    titleEn: 'Winter Deep Warmth Refeed',
    ingredientsZh: '姜丝白萝卜暖汤 + 瘦牛肉炒时蔬 + 黑豆杂粮半碗',
    ingredientsEn: 'Ginger radish broth + lean beef stir-fry greens + black-bean multigrain',
    tipZh: '寒冬不宜生冷沙拉破断食，温汤暖肉培补中焦最护阳气。',
    tipEn: 'Favor steaming broth and warm lean cuts over cold raw salads in winter.',
    calories: 520,
    proteinGrams: 36,
  },
];

export function searchRefeedFoods(
  query: string,
  category: 'all' | RefeedFoodCategory = 'all'
): RefeedFoodItem[] {
  const q = query.trim().toLowerCase();
  return REFEED_FOOD_LIBRARY.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.nameZh.toLowerCase().includes(q) ||
      item.nameEn.toLowerCase().includes(q) ||
      item.refeedTipZh.toLowerCase().includes(q)
    );
  });
}

export function getSuggestedMealTypeForRefeed(): MealRecord['type'] {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  return 'snack';
}
