import { Achievement } from '../types';

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_check',
    titleKey: 'achievement_first_check_title',
    descriptionKey: 'achievement_first_check_desc',
    icon: '🌱',
    condition: (stats) => stats.totalCheckInDays >= 1,
  },
  {
    id: 'first_completed',
    titleKey: 'achievement_first_completed_title',
    descriptionKey: 'achievement_first_completed_desc',
    icon: '✅',
    condition: (stats) => stats.completedDays >= 1,
  },
  {
    id: 'three_days',
    titleKey: 'achievement_three_days_title',
    descriptionKey: 'achievement_three_days_desc',
    icon: '🌿',
    condition: (stats) => stats.longestStreak >= 3,
  },
  {
    id: 'week_master',
    titleKey: 'achievement_week_master_title',
    descriptionKey: 'achievement_week_master_desc',
    icon: '🌳',
    condition: (stats) => stats.longestStreak >= 7,
  },
  {
    id: 'two_weeks',
    titleKey: 'achievement_two_weeks_title',
    descriptionKey: 'achievement_two_weeks_desc',
    icon: '🏆',
    condition: (stats) => stats.longestStreak >= 14,
  },
  {
    id: 'month_warrior',
    titleKey: 'achievement_month_warrior_title',
    descriptionKey: 'achievement_month_warrior_desc',
    icon: '⚔️',
    condition: (stats) => stats.longestStreak >= 30,
  },
  {
    id: 'hundred_days',
    titleKey: 'achievement_hundred_days_title',
    descriptionKey: 'achievement_hundred_days_desc',
    icon: '💎',
    condition: (stats) => stats.completedDays >= 100,
  },
  {
    id: 'meals_skipped_10',
    titleKey: 'achievement_meals_skipped_10_title',
    descriptionKey: 'achievement_meals_skipped_10_desc',
    icon: '🍽️',
    condition: (stats) => stats.totalMealsSkipped >= 10,
  },
  {
    id: 'meals_skipped_100',
    titleKey: 'achievement_meals_skipped_100_title',
    descriptionKey: 'achievement_meals_skipped_100_desc',
    icon: '🍽️🍽️',
    condition: (stats) => stats.totalMealsSkipped >= 100,
  },
  {
    id: 'calorie_saver_10k',
    titleKey: 'achievement_calorie_saver_10k_title',
    descriptionKey: 'achievement_calorie_saver_10k_desc',
    icon: '🔥',
    condition: (stats) => stats.totalCaloriesSaved >= 10000,
  },
  {
    id: 'weight_loss_1kg',
    titleKey: 'achievement_weight_loss_1kg_title',
    descriptionKey: 'achievement_weight_loss_1kg_desc',
    icon: '⚖️',
    condition: (stats) => stats.totalWeightLost >= 1,
  },
  {
    id: 'weight_loss_5kg',
    titleKey: 'achievement_weight_loss_5kg_title',
    descriptionKey: 'achievement_weight_loss_5kg_desc',
    icon: '⚖️⚖️',
    condition: (stats) => stats.totalWeightLost >= 5,
  },
  {
    id: 'dedicated_user',
    titleKey: 'achievement_dedicated_user_title',
    descriptionKey: 'achievement_dedicated_user_desc',
    icon: '💪',
    condition: (stats) => stats.completionRate >= 80,
  },
  {
    id: 'hundred_abstinence',
    titleKey: 'achievement_hundred_abstinence_title',
    descriptionKey: 'achievement_hundred_abstinence_desc',
    icon: '🧘',
    condition: (stats) => stats.longestAbstinenceStreak >= 100,
  },
  // 打坐成就
  {
    id: 'meditation_first',
    titleKey: 'achievement_meditation_first_title',
    descriptionKey: 'achievement_meditation_first_desc',
    icon: '🧘',
    condition: (stats) => stats.totalMeditationDays >= 1,
  },
  {
    id: 'meditation_week',
    titleKey: 'achievement_meditation_week_title',
    descriptionKey: 'achievement_meditation_week_desc',
    icon: '🧘🧘',
    condition: (stats) => stats.longestMeditationStreak >= 7,
  },
  {
    id: 'meditation_100min',
    titleKey: 'achievement_meditation_100min_title',
    descriptionKey: 'achievement_meditation_100min_desc',
    icon: '⏰',
    condition: (stats) => stats.totalMeditationMinutes >= 100,
  },
  {
    id: 'meditation_1000min',
    titleKey: 'achievement_meditation_1000min_title',
    descriptionKey: 'achievement_meditation_1000min_desc',
    icon: '⏰⏰',
    condition: (stats) => stats.totalMeditationMinutes >= 1000,
  },
  // 站桩成就
  {
    id: 'standing_first',
    titleKey: 'achievement_standing_first_title',
    descriptionKey: 'achievement_standing_first_desc',
    icon: '🧍',
    condition: (stats) => stats.totalStandingMeditationDays >= 1,
  },
  {
    id: 'standing_100min',
    titleKey: 'achievement_standing_100min_title',
    descriptionKey: 'achievement_standing_100min_desc',
    icon: '🧍⏰',
    condition: (stats) => stats.totalStandingMeditationMinutes >= 100,
  },
  {
    id: 'standing_500min',
    titleKey: 'achievement_standing_500min_title',
    descriptionKey: 'achievement_standing_500min_desc',
    icon: '🧍⏰⏰',
    condition: (stats) => stats.totalStandingMeditationMinutes >= 500,
  },
  // 功德成就
  {
    id: 'merit_10',
    titleKey: 'achievement_merit_10_title',
    descriptionKey: 'achievement_merit_10_desc',
    icon: '📿',
    condition: (stats) => stats.totalMerit >= 10,
  },
  {
    id: 'merit_100',
    titleKey: 'achievement_merit_100_title',
    descriptionKey: 'achievement_merit_100_desc',
    icon: '📿📿',
    condition: (stats) => stats.totalMerit >= 100,
  },
  {
    id: 'merit_1000',
    titleKey: 'achievement_merit_1000_title',
    descriptionKey: 'achievement_merit_1000_desc',
    icon: '✨',
    condition: (stats) => stats.totalMerit >= 1000,
  },
  // 单次禁食成就
  {
    id: 'fasting_first',
    titleKey: 'achievement_fasting_first_title',
    descriptionKey: 'achievement_fasting_first_desc',
    icon: '⏳',
    condition: (stats) => stats.totalSingleFastingSessions >= 1,
  },
  {
    id: 'fasting_10_sessions',
    titleKey: 'achievement_fasting_10_title',
    descriptionKey: 'achievement_fasting_10_desc',
    icon: '⏰',
    condition: (stats) => stats.totalSingleFastingSessions >= 10,
  },
  {
    id: 'fasting_100_sessions',
    titleKey: 'achievement_fasting_100_title',
    descriptionKey: 'achievement_fasting_100_desc',
    icon: '⏰⏰',
    condition: (stats) => stats.totalSingleFastingSessions >= 100,
  },
  {
    id: 'fasting_12h_session',
    titleKey: 'achievement_fasting_12h_title',
    descriptionKey: 'achievement_fasting_12h_desc',
    icon: '🏆',
    condition: (stats) => stats.totalSingleFastingMinutes >= 720, // 12小时
  },
  {
    id: 'fasting_1000_minutes',
    titleKey: 'achievement_fasting_1000min_title',
    descriptionKey: 'achievement_fasting_1000min_desc',
    icon: '⌛',
    condition: (stats) => stats.totalSingleFastingMinutes >= 1000,
  },
  {
    id: 'fasting_week_streak',
    titleKey: 'achievement_fasting_week_title',
    descriptionKey: 'achievement_fasting_week_desc',
    icon: '🔥',
    condition: (stats) => stats.currentSingleFastingStreak >= 7,
  },
];

// 食物卡路里参考数据
export const CALORIE_REFERENCES = {
  // 主食类
  '米饭（一碗）': 200,
  '面条（一碗）': 250,
  '馒头（一个）': 180,
  '面包（一片）': 80,
  '燕麦粥（一碗）': 150,

  // 蛋白质类
  '鸡蛋（一个）': 70,
  '鸡胸肉（100g）': 165,
  '牛肉（100g）': 250,
  '猪肉（100g）': 240,
  '鱼（100g）': 140,
  '豆腐（100g）': 76,

  // 蔬菜类
  '西兰花（100g）': 34,
  '菠菜（100g）': 23,
  '胡萝卜（100g）': 41,
  '黄瓜（一根）': 16,
  '西红柿（一个）': 18,

  // 水果类
  '苹果（一个）': 95,
  '香蕉（一根）': 105,
  '橙子（一个）': 62,
  '葡萄（一杯）': 62,
  '西瓜（一杯）': 46,

  // 饮料类
  '牛奶（一杯）': 150,
  '豆浆（一杯）': 100,
  '果汁（一杯）': 120,
  '可乐（罐）': 140,
  '水（杯）': 0,

  // 零食类
  '薯片（包）': 160,
  '巧克力（块）': 235,
  '饼干（块）': 50,
  '坚果（一把）': 170,
};

// Western & East-meets-West calorie references for English UI
export const CALORIE_REFERENCES_EN: Record<string, number> = {
  'Boiled Egg (1)': 70,
  'Grilled Chicken (100g)': 165,
  'Salmon Fillet (100g)': 208,
  'Tofu (100g)': 76,
  'Greek Yogurt (1 cup)': 130,
  'Oatmeal (1 bowl)': 150,
  'Avocado (half)': 120,
  'Steamed Rice (1 bowl)': 200,
  'Quinoa (1 cup)': 220,
  'Whole-Grain Toast (1 slice)': 80,
  'Mixed Greens Salad': 45,
  'Steamed Broccoli (100g)': 34,
  'Apple (1)': 95,
  'Banana (1)': 105,
  'Raw Almonds (handful)': 170,
  'Warm Broth (1 cup)': 40,
  'Black Coffee / Tea': 0,
};

// Spanish calorie references
export const CALORIE_REFERENCES_ES: Record<string, number> = {
  'Huevo cocido (1)': 70,
  'Pechuga de pollo (100g)': 165,
  'Salmón (100g)': 208,
  'Tofu (100g)': 76,
  'Yogur griego (1 taza)': 130,
  'Avena (1 tazón)': 150,
  'Aguacate (medio)': 120,
  'Arroz al vapor (1 tazón)': 200,
  'Quinoa (1 taza)': 220,
  'Pan integral (1 rebanada)': 80,
  'Ensalada verde': 45,
  'Manzana (1)': 95,
  'Almendras (un puñado)': 170,
  'Caldo tibio (1 taza)': 40,
  'Café negro / Té': 0,
};

// 默认设置
export const DEFAULT_SETTINGS = {
  reminderTime: '21:00', // 每天晚上9点提醒
  dailyCalorieGoal: 2000,
  enableNotifications: true,
  weightUnit: 'kg' as const,
  theme: 'auto' as const,
  language: 'zh' as const,
  fastingGoal: 'mindful_discipline' as const,
  fastingTier: 'classic' as const,
  traditionalMode: false,
  autoCloudSync: true,
  selectedPilgrimageRouteId: 'jiangnan-zen',
};

// 每天少吃晚饭节省的卡路里（约500卡）
export const DINNER_CALORIES = 500;

const CALORIE_REF_HANT_CHAR_MAP: Record<string, string> = {
  个: '個',
  乐: '樂',
  卜: '蔔',
  干: '乾',
  坚: '堅',
  块: '塊',
  头: '頭',
  条: '條',
  浆: '漿',
  兰: '蘭',
  苹: '蘋',
  萝: '蘿',
  饭: '飯',
  饮: '飲',
  饼: '餅',
  馒: '饅',
  面: '麵',
  鱼: '魚',
  鸡: '雞',
  麦: '麥',
};

const CALORIE_REF_HANT_REGEX = new RegExp(
  `[${Object.keys(CALORIE_REF_HANT_CHAR_MAP).join('')}]`,
  'g'
);

/**
 * Converts calorie reference food labels cleanly into Traditional Chinese.
 */
export function toZhHantCalorieRefText(text: string): string {
  if (!text) return '';
  return text.replace(CALORIE_REF_HANT_REGEX, (ch) => CALORIE_REF_HANT_CHAR_MAP[ch] ?? ch);
}
