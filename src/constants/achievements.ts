import { Achievement } from '../types';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from '../utils/date';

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

type CalorieRefExtendedLocaleKey =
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

const CALORIE_REFERENCES_I18N: Record<CalorieRefExtendedLocaleKey, Record<string, number>> = {
  ja: {
    'ゆで卵（1個）': 70,
    'グリル鶏むね肉（100g）': 165,
    '焼き鮭（100g）': 208,
    '冷ややっこ・豆腐（100g）': 76,
    'ギリシャヨーグルト（1杯）': 130,
    'オートミール（1椀）': 150,
    'アボカド（半分）': 120,
    '白ごはん（1膳）': 200,
    'キヌア（1杯）': 220,
    '全粒粉トースト（1枚）': 80,
    'グリーンサラダ': 45,
    'りんご（1個）': 95,
    '素焼きアーモンド（一握り）': 170,
    '温かいスープ（1杯）': 40,
    'ブラックコーヒー・お茶': 0,
  },
  ko: {
    '삶은 달걀 (1개)': 70,
    '구운 닭가슴살 (100g)': 165,
    '연어 필레 (100g)': 208,
    '두부 (100g)': 76,
    '그릭 요거트 (1컵)': 130,
    '오트밀 (1그릇)': 150,
    '아보카도 (반 개)': 120,
    '흰쌀밥 (1공기)': 200,
    '퀴노아 (1컵)': 220,
    '통밀 토스트 (1조각)': 80,
    '모둠 그린 샐러드': 45,
    '사과 (1개)': 95,
    '생아몬드 (한 줌)': 170,
    '따뜻한 맑은 국물 (1컵)': 40,
    '블랙 커피 / 차': 0,
  },
  fr: {
    'Œuf dur (1)': 70,
    'Poulet grillé (100g)': 165,
    'Filet de saumon (100g)': 208,
    'Tofu nature (100g)': 76,
    'Yaourt grec (1 bol)': 130,
    'Flocons d’avoine (1 bol)': 150,
    'Avocat (demi)': 120,
    'Riz vapeur (1 bol)': 200,
    'Quinoa cuit (1 tasse)': 220,
    'Pain complet grillé (1 tranche)': 80,
    'Salade verte mixte': 45,
    'Pomme (1)': 95,
    'Amandes crues (1 poignée)': 170,
    'Bouillon chaud (1 tasse)': 40,
    'Café noir / Thé nature': 0,
  },
  de: {
    'Gekochtes Ei (1)': 70,
    'Gegrilltes Hähnchen (100g)': 165,
    'Lachsfilet (100g)': 208,
    'Naturtofu (100g)': 76,
    'Griechischer Joghurt (1 Becher)': 130,
    'Haferflocken (1 Schale)': 150,
    'Avocado (halbe)': 120,
    'Gedämpfter Reis (1 Schale)': 200,
    'Quinoa gekocht (1 Tasse)': 220,
    'Vollkorntoast (1 Scheibe)': 80,
    'Gemischter grüner Salat': 45,
    'Apfel (1)': 95,
    'Rohe Mandeln (1 Handvoll)': 170,
    'Warme Brühe (1 Tasse)': 40,
    'Schwarzer Kaffee / Tee': 0,
  },
  pt: {
    'Ovo cozido (1)': 70,
    'Frango grelhado (100g)': 165,
    'Filé de salmão (100g)': 208,
    'Tofu firme (100g)': 76,
    'Iogurte grego (1 pote)': 130,
    'Mingau de aveia (1 tigela)': 150,
    'Abacate (metade)': 120,
    'Arroz no vapor (1 tigela)': 200,
    'Quinoa cozida (1 xícara)': 220,
    'Torrada integral (1 fatia)': 80,
    'Salada verde mista': 45,
    'Maçã (1)': 95,
    'Amêndoas cruas (1 punhado)': 170,
    'Caldo morno (1 xícara)': 40,
    'Café preto / Chá puro': 0,
  },
  it: {
    'Uovo sodo (1)': 70,
    'Petto di pollo ai ferri (100g)': 165,
    'Filetto di salmone (100g)': 208,
    'Tofu al naturale (100g)': 76,
    'Yogurt greco (1 tazza)': 130,
    'Porridge d’avena (1 ciotola)': 150,
    'Avocado (metà)': 120,
    'Riso al vapore (1 ciotola)': 200,
    'Quinoa cotta (1 tazza)': 220,
    'Pane integrale tostato (1 fetta)': 80,
    'Insalata verde mista': 45,
    'Mela (1)': 95,
    'Mandorle crude (1 manciata)': 170,
    'Brodo caldo (1 tazza)': 40,
    'Caffè nero / Tè': 0,
  },
  ru: {
    'Варёное яйцо (1 шт.)': 70,
    'Куриная грудка гриль (100 г)': 165,
    'Филе лосося (100 г)': 208,
    'Тофу (100 г)': 76,
    'Греческий йогурт (1 чашка)': 130,
    'Овсяная каша (1 пиала)': 150,
    'Авокадо (половина)': 120,
    'Отварной рис (1 пиала)': 200,
    'Киноа (1 чашка)': 220,
    'Цельнозерновой тост (1 ломтик)': 80,
    'Зелёный салат': 45,
    'Яблоко (1 шт.)': 95,
    'Сырой миндаль (горсть)': 170,
    'Тёплый бульон (1 чашка)': 40,
    'Чёрный кофе / Чай': 0,
  },
  ar: {
    'بيضة مسلوقة (1)': 70,
    'دجاج مشوي (100 غ)': 165,
    'فيليه سلمون (100 غ)': 208,
    'توفو طبيعي (100 غ)': 76,
    'زبادي يوناني (كوب)': 130,
    'شوفان دافئ (وعاء)': 150,
    'أفوكادو (نصف حبة)': 120,
    'أرز مطهو بالبخار (وعاء)': 200,
    'كينوا مطهوة (كوب)': 220,
    'توست حبوب كاملة (شريحة)': 80,
    'سلطة خضراء مشكلة': 45,
    'تفاحة (1)': 95,
    'لوز نيء (حفنة)': 170,
    'مرق دافئ (كوب)': 40,
    'قهوة سوداء / شاي': 0,
  },
  hi: {
    'उबला अंडा (1)': 70,
    'ग्रिल्ड चिकन (100g)': 165,
    'सैल्मन मछली (100g)': 208,
    'टोफू पनीर (100g)': 76,
    'ग्रीक दही (1 कप)': 130,
    'दलिया / ओटमील (1 कटोरी)': 150,
    'एवोकाडो (आधा)': 120,
    'उबला चावल (1 कटोरी)': 200,
    'क्विनोआ (1 कप)': 220,
    'साबुत अनाज टोस्ट (1 स्लाइस)': 80,
    'हरी सलाद (1 कटोरी)': 45,
    'सेब (1)': 95,
    'कच्चे बादाम (1 मुट्ठी)': 170,
    'गुनगुना शोरबा (1 कप)': 40,
    'ब्लैक कॉफ़ी / सादी चाय': 0,
  },
  th: {
    'ไข่ต้ม (1 ฟอง)': 70,
    'อกไก่ย่าง (100 กรัม)': 165,
    'ปลาแซลมอนย่าง (100 กรัม)': 208,
    'เต้าหู้นึ่ง (100 กรัม)': 76,
    'กรีกโยเกิร์ต (1 ถ้วย)': 130,
    'ข้าวโอ๊ตต้ม (1 ชาม)': 150,
    'อะโวคาโด (ครึ่งลูก)': 120,
    'ข้าวสวยหุงสุก (1 ถ้วย)': 200,
    'ควินัวหุงสุก (1 ถ้วย)': 220,
    'ขนมปังโฮลวีตปิ้ง (1 แผ่น)': 80,
    'สลัดผักใบเขียวรวม': 45,
    'แอปเปิล (1 ลูก)': 95,
    'อัลมอนด์ดิบ (1 กำมือ)': 170,
    'น้ำซุปอุ่น (1 ถ้วย)': 40,
    'กาแฟดำ / ชาไม่หวาน': 0,
  },
  vi: {
    'Trứng luộc (1 quả)': 70,
    'Ức gà nướng (100g)': 165,
    'Phi lê cá hồi (100g)': 208,
    'Đậu phụ hấp (100g)': 76,
    'Sữa chua Hy Lạp (1 cốc)': 130,
    'Cháo yến mạch (1 bát)': 150,
    'Quả bơ (nửa quả)': 120,
    'Cơm trắng hấp (1 bát)': 200,
    'Hạt diêm mạch (1 cốc)': 220,
    'Bánh mì nguyên cám (1 lát)': 80,
    'Salad rau xanh trộn': 45,
    'Táo (1 quả)': 95,
    'Hạnh nhân thô (1 nắm)': 170,
    'Nước dùng ấm (1 cốc)': 40,
    'Cà phê đen / Trà không đường': 0,
  },
  id: {
    'Telur rebus (1 butir)': 70,
    'Dada ayam panggang (100g)': 165,
    'Fillet salmon (100g)': 208,
    'Tahu kukus (100g)': 76,
    'Yogurt Yunani (1 cangkir)': 130,
    'Oatmeal hangat (1 mangkuk)': 150,
    'Alpukat (setengah buah)': 120,
    'Nasi putih kukus (1 mangkuk)': 200,
    'Quinoa matang (1 cangkir)': 220,
    'Roti gandum panggang (1 lembar)': 80,
    'Salad sayur hijau': 45,
    'Apel (1 buah)': 95,
    'Almond mentah (segenggam)': 170,
    'Kaldu hangat (1 cangkir)': 40,
    'Kopi hitam / Teh tawar': 0,
  },
};

export function getLocalizedCalorieReferences(language?: string): Record<string, number> {
  if (isTraditionalChineseLanguage(language)) {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(CALORIE_REFERENCES)) {
      out[toZhHantCalorieRefText(k)] = v;
    }
    return out;
  }
  if (isChineseLanguage(language)) {
    return CALORIE_REFERENCES;
  }
  if (isSpanishLanguage(language)) {
    return CALORIE_REFERENCES_ES;
  }
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const key = base === 'in' ? 'id' : base;
  if (Object.prototype.hasOwnProperty.call(CALORIE_REFERENCES_I18N, key)) {
    return CALORIE_REFERENCES_I18N[key as CalorieRefExtendedLocaleKey];
  }
  return CALORIE_REFERENCES_EN;
}
