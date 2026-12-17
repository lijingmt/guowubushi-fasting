import type { MealQualityTag, MealRecord } from '../types';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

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
  { id: 'lan_zhou_beef', nameZh: '清汤牛肉面（多加牛肉少面）', nameEn: 'Clear Beef Noodle Soup (Light Noodles)', category: 'chinese_home', calories: 420, proteinGrams: 26, glycemicRisk: 'medium', qualityTags: ['protein', 'whole_food'], refeedTipZh: '点单嘱咐多萝卜牛肉、面减半，既有仪式感又不至于犯困。', refeedTipEn: 'Request half noodles and extra beef + radish for steady post-lunch energy.' },
  { id: 'cantonese_chicken', nameZh: '广式白切鸡腿（去皮）', nameEn: 'Cantonese Poached Chicken (Skinless)', category: 'protein_clean', calories: 245, proteinGrams: 34, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '少油姜葱蓉点蘸，外出快餐最稳的优质蛋白王牌。', refeedTipEn: 'Clean takeout protein winner when dipped lightly in ginger-scallion sauce.' },
  { id: 'multigrain_jianbing', nameZh: '杂粮煎饼果子（少脆饼加双蛋）', nameEn: 'Multigrain Crepe (2 Eggs, No Fried Crisp)', category: 'chinese_home', calories: 360, proteinGrams: 18, glycemicRisk: 'medium', qualityTags: ['protein', 'fiber'], refeedTipZh: '街头便捷午餐必点改法：去薄脆+加双蛋生菜，血糖稳得多。', refeedTipEn: 'Ask for no fried cracker and double egg + greens for crisp satiety.' },
  { id: 'veg_dumplings', nameZh: '素三鲜/白菜猪肉水饺（10只）', nameEn: 'Boiled Vegetable/Pork Dumplings (10 pcs)', category: 'chinese_home', calories: 390, proteinGrams: 16, glycemicRisk: 'medium', qualityTags: ['whole_food', 'protein'], refeedTipZh: '先吃一份凉拌青菜或喝碗饺子原汤再慢嚼，绝不暴冲。', refeedTipEn: 'Start with steamed greens before boiled dumplings for smooth digestion.' },
  { id: 'sesame_spinach', nameZh: '麻酱拌菠菜仁/果仁拌菠菜', nameEn: 'Spinach & Walnut Sesame Salad', category: 'vegetarian', calories: 165, proteinGrams: 7, glycemicRisk: 'low', qualityTags: ['fiber', 'whole_food'], refeedTipZh: '深绿叶富含镁与叶酸，芝麻核桃润肠不腻。', refeedTipEn: 'Rich in magnesium and walnuts for afternoon clarity.' },
  { id: 'wintermelon_rib_soup', nameZh: '冬瓜海带排骨清汤', nameEn: 'Winter Melon & Kelp Rib Broth', category: 'broth_drink', calories: 195, proteinGrams: 14, glycemicRisk: 'low', qualityTags: ['whole_food', 'protein'], refeedTipZh: '天然钾镁电解质丰富，午后断食极难虚乏心慌。', refeedTipEn: 'Natural potassium & iodine electrolyte broth keeps afternoon steady.' },
  { id: 'braised_beef_slices', nameZh: '五香卤牛腱切片（120g）', nameEn: 'Spiced Braised Beef Shank (120g)', category: 'protein_clean', calories: 210, proteinGrams: 31, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '耐咀嚼高蛋白零淀粉，配一小碗热汤就是满分过午午餐。', refeedTipEn: 'Dense chewing satiety and iron with near-zero sugar.' },
  { id: 'shrimp_wonton_soup', nameZh: '鲜虾紫菜云吞清汤（6只）', nameEn: 'Shrimp & Seaweed Wonton Broth (6 pcs)', category: 'broth_drink', calories: 270, proteinGrams: 19, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '清汤暖胃、纯虾滑易消化，办公室外食优选。', refeedTipEn: 'Light, easy-to-digest shrimp broth ideal for office takeout.' },
  { id: 'unsweet_yogurt_nuts', nameZh: '无糖浓稠酸奶配原味坚果', nameEn: 'Unsweetened Greek Yogurt & Raw Nuts', category: 'protein_clean', calories: 215, proteinGrams: 15, glycemicRisk: 'low', qualityTags: ['protein', 'whole_food'], refeedTipZh: '加一点核桃或奇亚籽，收窗前最后一口高蛋白加餐。', refeedTipEn: 'Probiotic protein + healthy fat right before closing your midday window.' },
  { id: 'steamed_sweet_potato', nameZh: '蒸红薯/贝贝南瓜（半个）', nameEn: 'Steamed Kabocha Pumpkin / Sweet Potato', category: 'vegetarian', calories: 135, proteinGrams: 3, glycemicRisk: 'low', qualityTags: ['fiber', 'whole_food'], refeedTipZh: '天然低升糖抗性淀粉替代白米饭，抗饥饿长达 5 小时。', refeedTipEn: 'Slow-release beta-carotene fiber swaps cleanly for white rice.' },
  { id: 'broccoli_shrimp', nameZh: '清炒西兰花虾仁', nameEn: 'Sauteed Broccoli & Shrimp', category: 'protein_clean', calories: 235, proteinGrams: 27, glycemicRisk: 'low', qualityTags: ['protein', 'fiber', 'whole_food'], refeedTipZh: '高蛋白低热量标杆中菜，过午前吃饱且体轻。', refeedTipEn: 'Crisp fiber and lean marine protein in one quick wok dish.' },
  { id: 'century_egg_congee', nameZh: '瘦肉青菜热粥配白灼菜心', nameEn: 'Lean Pork & Greens Congee + Choy Sum', category: 'chinese_home', calories: 295, proteinGrams: 17, glycemicRisk: 'medium', qualityTags: ['whole_food', 'protein', 'fiber'], refeedTipZh: '务必先吃菜心后喝肉粥，肠胃温和又兼顾稳糖。', refeedTipEn: 'Eat greens first, then warm lean-pork congee gently.' },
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
  const q = typeof query === 'string' ? query.trim().toLowerCase() : '';
  const validCategory: 'all' | RefeedFoodCategory =
    category === 'chinese_home' ||
    category === 'vegetarian' ||
    category === 'broth_drink' ||
    category === 'protein_clean'
      ? category
      : 'all';
  return REFEED_FOOD_LIBRARY.filter((item) => {
    if (validCategory !== 'all' && item.category !== validCategory) return false;
    if (!q) return true;
    return (
      item.nameZh.toLowerCase().includes(q) ||
      item.nameEn.toLowerCase().includes(q) ||
      item.refeedTipZh.toLowerCase().includes(q) ||
      item.refeedTipEn.toLowerCase().includes(q)
    );
  });
}

export function getSuggestedMealTypeForRefeed(): MealRecord['type'] {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  return 'snack';
}

export function scaleRefeedFood(
  item: RefeedFoodItem,
  multiplier: 0.5 | 1 | 1.5
): {
  calories: number;
  proteinGrams: number;
  labelSuffixZh: string;
  labelSuffixEn: string;
} {
  const safeMult =
    Number.isFinite(multiplier) && multiplier > 0
      ? Math.min(10, Math.max(0.25, multiplier))
      : 1;
  const baseCal = Number.isFinite(item?.calories) && item.calories >= 0 ? item.calories : 0;
  const basePro = Number.isFinite(item?.proteinGrams) && item.proteinGrams >= 0 ? item.proteinGrams : 0;
  return {
    calories: Math.round(baseCal * safeMult),
    proteinGrams: Math.round(basePro * safeMult),
    labelSuffixZh: safeMult === 1 ? '' : ` ×${safeMult}`,
    labelSuffixEn: safeMult === 1 ? '' : ` ×${safeMult}`,
  };
}

const REFEED_FOOD_HANT_CHAR_MAP: Record<string, string> = {
  '与': '與', '丝': '絲', '丰': '豐', '为': '為', '亚': '亞', '仪': '儀', '优': '優', '传': '傳',
  '伤': '傷', '体': '體', '云': '雲', '养': '養', '冲': '衝', '减': '減', '办': '辦', '务': '務',
  '动': '動', '单': '單', '卤': '滷', '双': '雙', '只': '隻', '叶': '葉', '后': '後', '嘱': '囑',
  '国': '國', '坚': '堅', '复': '復', '姜': '薑', '开': '開', '强': '強', '担': '擔', '斋': '齋',
  '断': '斷', '时': '時', '杂': '雜', '极': '極', '标': '標', '气': '氣', '汤': '湯', '润': '潤',
  '淀': '澱', '温': '溫', '湿': '濕', '满': '滿', '炖': '燉', '点': '點', '烧': '燒', '热': '熱',
  '猪': '豬', '现': '現', '盐': '鹽', '盘': '盤', '离': '離', '稳': '穩', '类': '類', '粮': '糧',
  '纤': '纖', '组': '組', '经': '經', '给': '給', '绝': '絕', '统': '統', '维': '維', '绿': '綠',
  '罗': '羅', '肠': '腸', '胶': '膠', '腻': '膩', '莲': '蓮', '萝': '蘿', '葱': '蔥', '虚': '虛',
  '虾': '蝦', '补': '補', '议': '議', '贝': '貝', '负': '負', '质': '質', '轻': '輕', '达': '達',
  '过': '過', '适': '適', '选': '選', '酱': '醬', '钟': '鐘', '钾': '鉀', '铁': '鐵', '镁': '鎂',
  '长': '長', '阳': '陽', '阴': '陰', '难': '難', '面': '麵', '顾': '顧', '颗': '顆', '饥': '饑',
  '饭': '飯', '饮': '飲', '饱': '飽', '饺': '餃', '饼': '餅', '饿': '餓', '鱼': '魚', '鲈': '鱸',
  '鲜': '鮮', '鸡': '雞', '麦': '麥', '黄': '黃', '齐': '齊',
};

/**
 * Converts Refeed Food Library and seasonal recipe Simplified Chinese copy to
 * Traditional Chinese (converting culinary 面->麵, 姜->薑, 只->隻, 云吞->雲吞).
 */
export function toZhHantRefeedFoodText(input: string): string {
  if (!input) return input;
  let out = '';
  for (const ch of input) {
    out += REFEED_FOOD_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}

export type RefeedCategoryTabId = 'all' | RefeedFoodCategory;
export type MealPresetCategoryId = 'pre_fast_lunch' | 'gentle_refeed' | 'light_snack';

type RefeedLibraryLocale =
  | 'zh'
  | 'zh-Hant'
  | 'en'
  | 'es'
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

export const REFEED_CATEGORY_I18N: Record<
  RefeedLibraryLocale,
  Record<RefeedCategoryTabId, string>
> = {
  zh: { all: '全部', chinese_home: '家常中餐', vegetarian: '素斋高纤', protein_clean: '高蛋白', broth_drink: '暖汤温饮' },
  'zh-Hant': { all: '全部', chinese_home: '家常中餐', vegetarian: '素齋高纖', protein_clean: '高蛋白', broth_drink: '暖湯溫飲' },
  en: { all: 'All', chinese_home: 'Chinese', vegetarian: 'Vegan', protein_clean: 'Protein', broth_drink: 'Broth' },
  es: { all: 'Todo', chinese_home: 'China', vegetarian: 'Vegano', protein_clean: 'Proteína', broth_drink: 'Caldos' },
  ja: { all: 'すべて', chinese_home: '中華おかず', vegetarian: 'ベジ高繊維', protein_clean: '高たんぱく', broth_drink: '温かいスープ' },
  ko: { all: '전체', chinese_home: '중식 가정식', vegetarian: '채식 고섬유', protein_clean: '고단백', broth_drink: '따뜻한 국' },
  fr: { all: 'Tout', chinese_home: 'Chinois', vegetarian: 'Végétal', protein_clean: 'Protéines', broth_drink: 'Bouillons' },
  de: { all: 'Alle', chinese_home: 'Chinesisch', vegetarian: 'Pflanzlich', protein_clean: 'Eiweiß', broth_drink: 'Brühen' },
  pt: { all: 'Tudo', chinese_home: 'Chinesa', vegetarian: 'Vegano', protein_clean: 'Proteína', broth_drink: 'Caldos' },
  it: { all: 'Tutto', chinese_home: 'Cinese', vegetarian: 'Vegano', protein_clean: 'Proteine', broth_drink: 'Brodi' },
  ru: { all: 'Все', chinese_home: 'Китайская', vegetarian: 'Растит.', protein_clean: 'Белок', broth_drink: 'Бульоны' },
  ar: { all: 'الكل', chinese_home: 'صيني', vegetarian: 'نباتي', protein_clean: 'بروتين', broth_drink: 'مرق دافئ' },
  hi: { all: 'सभी', chinese_home: 'चीनी', vegetarian: 'शाकाहारी', protein_clean: 'प्रोटीन', broth_drink: 'गर्म सूप' },
  th: { all: 'ทั้งหมด', chinese_home: 'อาหารจีน', vegetarian: 'มังสวิรัติ', protein_clean: 'โปรตีนสูง', broth_drink: 'ซุปอุ่น' },
  vi: { all: 'Tất cả', chinese_home: 'Món Hoa', vegetarian: 'Thuần chay', protein_clean: 'Giàu đạm', broth_drink: 'Canh ấm' },
  id: { all: 'Semua', chinese_home: 'Tionghoa', vegetarian: 'Nabati', protein_clean: 'Tinggi Protein', broth_drink: 'Kaldu Hangat' },
};

export const MEAL_PRESET_CATEGORY_I18N: Record<
  RefeedLibraryLocale,
  Record<MealPresetCategoryId, string>
> = {
  zh: { pre_fast_lunch: '封斋正餐', gentle_refeed: '温和复食', light_snack: '轻量加餐' },
  'zh-Hant': { pre_fast_lunch: '封齋正餐', gentle_refeed: '溫和復食', light_snack: '輕量加餐' },
  en: { pre_fast_lunch: 'Pre-Fast', gentle_refeed: 'Refeed', light_snack: 'Snack' },
  es: { pre_fast_lunch: 'Pre-Ayuno', gentle_refeed: 'Reinicio', light_snack: 'Ligero' },
  ja: { pre_fast_lunch: '断食前の食事', gentle_refeed: 'やさしい回復食', light_snack: '軽い間食' },
  ko: { pre_fast_lunch: '단식 전 식사', gentle_refeed: '부드러운 회복식', light_snack: '가벼운 간식' },
  fr: { pre_fast_lunch: 'Pré-jeûne', gentle_refeed: 'Reprise', light_snack: 'Collation' },
  de: { pre_fast_lunch: 'Vor Fasten', gentle_refeed: 'Aufbaukost', light_snack: 'Imbiss' },
  pt: { pre_fast_lunch: 'Pré-Jejum', gentle_refeed: 'Retomada', light_snack: 'Lanche' },
  it: { pre_fast_lunch: 'Pre-Digiuno', gentle_refeed: 'Ripresa', light_snack: 'Spuntino' },
  ru: { pre_fast_lunch: 'До поста', gentle_refeed: 'Выход', light_snack: 'Перекус' },
  ar: { pre_fast_lunch: 'قبل الصيام', gentle_refeed: 'إفطار لطيف', light_snack: 'وجبة خفيفة' },
  hi: { pre_fast_lunch: 'उपवास पूर्व', gentle_refeed: 'सौम्य आहार', light_snack: 'हल्का नाश्ता' },
  th: { pre_fast_lunch: 'ก่อนอดอาหาร', gentle_refeed: 'มื้อเปิดท้อง', light_snack: 'ของว่างเบาๆ' },
  vi: { pre_fast_lunch: 'Trước nhịn', gentle_refeed: 'Ăn lại nhẹ', light_snack: 'Bữa phụ' },
  id: { pre_fast_lunch: 'Pra-Puasa', gentle_refeed: 'Buka Lembut', light_snack: 'Camilan' },
};

function resolveRefeedLibraryLocale(language?: string): RefeedLibraryLocale {
  if (isTraditionalChineseLanguage(language)) return 'zh-Hant';
  if (isChineseLanguage(language)) return 'zh';
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const norm = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(REFEED_CATEGORY_I18N, norm)
    ? (norm as RefeedLibraryLocale)
    : 'en';
}

/**
 * Resolves a Refeed Food Search category tab label across all 16 locales.
 */
export function localizeRefeedFoodCategory(
  catId: RefeedCategoryTabId,
  language?: string
): string {
  const loc = resolveRefeedLibraryLocale(language);
  const dict = REFEED_CATEGORY_I18N[loc] ?? REFEED_CATEGORY_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, catId) ? dict[catId] : REFEED_CATEGORY_I18N.en.all;
}

/**
 * Resolves a Quick Meal Preset category tab label across all 16 locales.
 */
export function localizeMealPresetCategory(
  catId: MealPresetCategoryId,
  language?: string
): string {
  const loc = resolveRefeedLibraryLocale(language);
  const dict = MEAL_PRESET_CATEGORY_I18N[loc] ?? MEAL_PRESET_CATEGORY_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, catId)
    ? dict[catId]
    : MEAL_PRESET_CATEGORY_I18N.en.pre_fast_lunch;
}
