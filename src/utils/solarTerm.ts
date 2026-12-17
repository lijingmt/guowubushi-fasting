export interface SolarTermInfo {
  index: number;
  nameZh: string;
  nameEn: string;
  /** Approximate Gregorian month (1-12) and day (1-31) */
  month: number;
  day: number;
  tipZh: string;
  tipEn: string;
  quoteZh: string;
  quoteEn: string;
  seasonColor: string;
  sealText: string;
}

export const SOLAR_TERMS: SolarTermInfo[] = [
  { index: 0, nameZh: '小寒', nameEn: 'Minor Cold', month: 1, day: 5, tipZh: '冬藏温润，午后饮热白水护脾阳', tipEn: 'Stay warm inside; sip hot water after noon.', quoteZh: '心静自然温，节食神自宁。', quoteEn: 'Quiet mind warms the winter within.', seasonColor: '#3E6B89', sealText: '小寒安住' },
  { index: 1, nameZh: '大寒', nameEn: 'Major Cold', month: 1, day: 20, tipZh: '早卧晚起，晚间留白让胃腑安眠', tipEn: 'Rest early with a light evening stomach.', quoteZh: '藏锋于静，养气于微。', quoteEn: 'Store strength in stillness.', seasonColor: '#3E6B89', sealText: '大寒清修' },
  { index: 2, nameZh: '立春', nameEn: 'Start of Spring', month: 2, day: 4, tipZh: '阳气初升，饮食清简疏肝理气', tipEn: 'Keep meals light to welcome spring vitality.', quoteZh: '一念清明，万象更新。', quoteEn: 'One clear thought renews the season.', seasonColor: '#3B7A57', sealText: '立春生发' },
  { index: 3, nameZh: '雨水', nameEn: 'Rain Water', month: 2, day: 19, tipZh: '少酸甘润，午后淡茶去湿滞', tipEn: 'Gentle hydration sweeps away heaviness.', quoteZh: '润物无声，自律成诗。', quoteEn: 'Quiet consistency shapes each day.', seasonColor: '#3B7A57', sealText: '雨水润心' },
  { index: 4, nameZh: '惊蛰', nameEn: 'Awakening of Insects', month: 3, day: 5, tipZh: '生机初动，过午轻腹行步三十刻', tipEn: 'Take a mindful walk after a light afternoon.', quoteZh: '闻雷不惊，止食见明。', quoteEn: 'Unshaken clarity beyond distraction.', seasonColor: '#3B7A57', sealText: '惊蛰醒神' },
  { index: 5, nameZh: '春分', nameEn: 'Spring Equinox', month: 3, day: 20, tipZh: '昼夜均平，食饮亦宜中和有度', tipEn: 'Balance nourishment just as day meets night.', quoteZh: '不偏不倚，食止七分。', quoteEn: 'Moderation brings natural harmony.', seasonColor: '#265947', sealText: '春分中和' },
  { index: 6, nameZh: '清明', nameEn: 'Pure Brightness', month: 4, day: 5, tipZh: '天清地明，静坐十五分调匀呼吸', tipEn: 'Sit in stillness for 15 minutes of breath.', quoteZh: '腹空则气清，心澄则神明。', quoteEn: 'A light body clarifies the spirit.', seasonColor: '#265947', sealText: '清明无染' },
  { index: 7, nameZh: '谷雨', nameEn: 'Grain Rain', month: 4, day: 20, tipZh: '谷雨将夏，清饮食少油腻助健脾', tipEn: 'Light meals prevent late-spring sluggishness.', quoteZh: '少食一分浊，多得一分清。', quoteEn: 'Less excess makes room for clarity.', seasonColor: '#265947', sealText: '谷雨清欢' },
  { index: 8, nameZh: '立夏', nameEn: 'Start of Summer', month: 5, day: 5, tipZh: '立夏养心，午后淡饮莫贪冰饮甜食', tipEn: 'Nourish the heart; avoid late sugary drinks.', quoteZh: '心静即凉风，知足无暑气。', quoteEn: 'A calm heart cools the warmest day.', seasonColor: '#B93A32', sealText: '立夏养心' },
  { index: 9, nameZh: '小满', nameEn: 'Grain Buds', month: 5, day: 21, tipZh: '花未全开月未圆，饮食留有三分余地', tipEn: 'Leave gentle space rather than eating to fullness.', quoteZh: '小满者，不满之智慧也。', quoteEn: 'Sufficiency blooms just before excess.', seasonColor: '#C68B33', sealText: '小满有余' },
  { index: 10, nameZh: '芒种', nameEn: 'Grain in Ear', month: 6, day: 5, tipZh: '仲夏湿热，戒夜宵令夜间好眠', tipEn: 'Skip late snacks for restful summer nights.', quoteZh: '忙中守节律，闲处见真章。', quoteEn: 'Hold your rhythm even in busy days.', seasonColor: '#C68B33', sealText: '芒种守一' },
  { index: 11, nameZh: '夏至', nameEn: 'Summer Solstice', month: 6, day: 21, tipZh: '阳极阴生，正午静息以养元气', tipEn: 'Pause at noon to preserve vital energy.', quoteZh: '静以制躁，简以驭繁。', quoteEn: 'Stillness masters intensity.', seasonColor: '#B93A32', sealText: '夏至定心' },
  { index: 12, nameZh: '小暑', nameEn: 'Minor Heat', month: 7, day: 7, tipZh: '小暑莫烦，温水小口常饮防燥热', tipEn: 'Sip water steadily without heavy late meals.', quoteZh: '心定无烦暑，行简自清凉。', quoteEn: 'Simplicity brings cool composure.', seasonColor: '#B93A32', sealText: '小暑清凉' },
  { index: 13, nameZh: '大暑', nameEn: 'Major Heat', month: 7, day: 23, tipZh: '盛夏忌贪冷与晚食，清简最护肠胃', tipEn: 'Protect digestion with simple daytime meals.', quoteZh: '外热不入，内清自生。', quoteEn: 'Unbothered within despite the heat.', seasonColor: '#B93A32', sealText: '大暑澄怀' },
  { index: 14, nameZh: '立秋', nameEn: 'Start of Autumn', month: 8, day: 7, tipZh: '由夏入秋宜平缓减欲，勿急于贴秋膘', tipEn: 'Ease into autumn lightly without overeating.', quoteZh: '一叶知秋意，过午收放心。', quoteEn: 'First autumn breeze invites restraint.', seasonColor: '#C68B33', sealText: '立秋收敛' },
  { index: 15, nameZh: '处暑', nameEn: 'End of Heat', month: 8, day: 23, tipZh: '暑气渐收，夜间微凉助入深眠', tipEn: 'Enjoy crisp evenings with an empty, calm stomach.', quoteZh: '暑去神自爽，夜静梦亦安。', quoteEn: 'Cool nights reward an unburdened body.', seasonColor: '#C68B33', sealText: '处暑安神' },
  { index: 16, nameZh: '白露', nameEn: 'White Dew', month: 9, day: 7, tipZh: '秋燥初起，午后适量饮温水润燥', tipEn: 'Hydrate gently in afternoon as air turns crisp.', quoteZh: '露凝秋水白，心似明镜台。', quoteEn: 'Clear as morning dew on autumn leaves.', seasonColor: '#8A6D3B', sealText: '白露清澄' },
  { index: 17, nameZh: '秋分', nameEn: 'Autumn Equinox', month: 9, day: 23, tipZh: '平分秋色，保持稳态代谢与规律作息', tipEn: 'Steady rhythm anchors body and mind.', quoteZh: '心平无盈亏，节律自天成。', quoteEn: 'Equilibrium comes from daily cadence.', seasonColor: '#8A6D3B', sealText: '秋分平怀' },
  { index: 18, nameZh: '寒露', nameEn: 'Cold Dew', month: 10, day: 8, tipZh: '凉意加重，晨午食温热、晚间清心', tipEn: 'Favor warm daytime meals and quiet nights.', quoteZh: '寒露不惊心，行持见定力。', quoteEn: 'Quiet resolve endures the chill.', seasonColor: '#8A6D3B', sealText: '寒露笃行' },
  { index: 19, nameZh: '霜降', nameEn: 'Frost Descent', month: 10, day: 23, tipZh: '晚秋肃降，正是收敛杂念与口腹之时', tipEn: 'Late autumn favors letting go of excess cravings.', quoteZh: '霜降百草敛，自律见风骨。', quoteEn: 'Discipline shines brightest in stillness.', seasonColor: '#8A6D3B', sealText: '霜降素心' },
  { index: 20, nameZh: '立冬', nameEn: 'Start of Winter', month: 11, day: 7, tipZh: '冬季重藏，适度早食少晚食更养精力', tipEn: 'Early meals and rested nights conserve energy.', quoteZh: '冬藏不妄耗，清静养元真。', quoteEn: 'Conserve vitality in quiet winter stillness.', seasonColor: '#3E6B89', sealText: '立冬蓄元' },
  { index: 21, nameZh: '小雪', nameEn: 'Minor Snow', month: 11, day: 22, tipZh: '围炉可省欲，夜半肠胃空明最益深睡', tipEn: 'Gentle warmth and an empty night stomach bring deep rest.', quoteZh: '雪落无声处，心清万事轻。', quoteEn: 'Quiet snow softens every noisy thought.', seasonColor: '#3E6B89', sealText: '小雪见真' },
  { index: 22, nameZh: '大雪', nameEn: 'Major Snow', month: 12, day: 7, tipZh: '天寒宜静坐观息，切忌无意识宵夜', tipEn: 'Trade mindless winter snacking for warm breathwork.', quoteZh: '千山飞雪静，一念觉照明。', quoteEn: 'Inside stillness, awareness glows.', seasonColor: '#3E6B89', sealText: '大雪照心' },
  { index: 23, nameZh: '冬至', nameEn: 'Winter Solstice', month: 12, day: 21, tipZh: '一阳来复，以清净身心迎岁序新生', tipEn: 'Longest night returns light; begin anew with clarity.', quoteZh: '夜极一阳生，静定返本明。', quoteEn: 'In deepest night, light quietly turns.', seasonColor: '#265947', sealText: '冬至复明' },
];

/**
 * Returns the active Chinese 24 Solar Term for a given local Date.
 */
export function getSolarTermInfo(date: Date = new Date()): SolarTermInfo {
  const safeDate =
    date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const mmdd = (safeDate.getMonth() + 1) * 100 + safeDate.getDate();
  let matched = SOLAR_TERMS[SOLAR_TERMS.length - 1];
  for (let i = 0; i < SOLAR_TERMS.length; i++) {
    const term = SOLAR_TERMS[i];
    if (term.month * 100 + term.day <= mmdd) {
      matched = term;
    }
  }
  return matched;
}

export interface SeasonalNutritionGuide {
  solarTerm: SolarTermInfo;
  seasonZh: string;
  seasonEn: string;
  mealCombosZh: string[];
  mealCombosEn: string[];
  refeedFirstBiteZh: string;
  refeedFirstBiteEn: string;
  afternoonDrinksZh: string[];
  afternoonDrinksEn: string[];
}

const SEASONAL_PROFILES = [
  {
    // Spring (terms 2..7)
    seasonZh: '春季疏泄 · 轻盈生发',
    seasonEn: 'Spring Renewal · Light Vitality',
    mealCombosZh: [
      '早餐：水煮蛋 2 个 + 全麦/杂粮馒头 + 时蔬，稳血糖不犯困',
      '午餐：香煎鸡胸/豆腐 + 藜麦糙米半碗 + 凉拌菠菜（高蛋白配高纤最抗饿）',
    ],
    mealCombosEn: [
      'Breakfast: 2 boiled eggs + whole-grain toast + sautéed greens for steady morning energy.',
      'Lunch: Grilled chicken or tofu + quinoa bowl + steamed greens (high protein + fiber).',
    ],
    refeedFirstBiteZh: '复食第一口：温热蔬菜清汤或半碗蒸蛋，慢嚼 10 分钟后再吃主食，不刺激清晨血糖。',
    refeedFirstBiteEn: 'First bite to break fast: Warm vegetable broth or steamed egg before grains.',
    afternoonDrinksZh: ['温白水', '茉莉淡绿茶', '陈皮水（无糖）', '美式黑咖啡'],
    afternoonDrinksEn: ['Warm water', 'Light jasmine green tea', 'Dried tangerine peel infusion', 'Black coffee'],
  },
  {
    // Summer (terms 8..13)
    seasonZh: '夏季清心 · 少油护脾',
    seasonEn: 'Summer Calm · Cool Hydration',
    mealCombosZh: [
      '早餐：无糖豆浆 + 鸡蛋卷饼 + 小份黄瓜番茄，清爽无负担',
      '午餐：清蒸鱼虾/毛豆豆腐 + 玉米紫薯 + 焯拌苦菊油麦菜',
    ],
    mealCombosEn: [
      'Breakfast: Unsweetened soy milk + egg wrap + cucumber & tomato salad.',
      'Lunch: Steamed fish or edamame tofu + sweet potato + crisp seasonal greens.',
    ],
    refeedFirstBiteZh: '复食第一口：先饮半杯常温温水或冬瓜海带清汤，避免冰饮冷食直接激惹空胃。',
    refeedFirstBiteEn: 'First bite: Room-temp water or light melon soup; avoid iced sugary drinks on an empty stomach.',
    afternoonDrinksZh: ['柠檬温水', '淡苦荞茶', '陈皮荷叶茶', '淡乌龙'],
    afternoonDrinksEn: ['Warm lemon water', 'Tartary buckwheat tea', 'Oolong tea', 'Sparkling water'],
  },
  {
    // Autumn (terms 14..19)
    seasonZh: '秋季润燥 · 收敛稳态',
    seasonEn: 'Autumn Moisture · Grounded Balance',
    mealCombosZh: [
      '早餐：银耳百合羹（无糖）+ 水煮蛋 + 一小把原味核桃，抗饿又润秋燥',
      '午餐：山药木耳炒瘦肉/香菇豆腐 + 杂粮饭 100g + 清炒西兰花',
    ],
    mealCombosEn: [
      'Breakfast: Warm oat-egg bowl + handful of raw walnuts for lasting satiety.',
      'Lunch: Yam & mushroom stir-fry with lean protein + brown rice + broccoli.',
    ],
    refeedFirstBiteZh: '复食第一口：小米山药粥米油或温豆腐汤，温和包裹胃黏膜，减少反酸不适。',
    refeedFirstBiteEn: 'First bite: Warm millet or yam congee broth to gently awaken digestion.',
    afternoonDrinksZh: ['温开水', '罗汉果淡淡茶', '熟普洱', '无糖红茶'],
    afternoonDrinksEn: ['Warm water', 'Ripe Pu-erh tea', 'Unsweetened black tea', 'Herbal pear infusion'],
  },
  {
    // Winter (terms 20..23, 0..1)
    seasonZh: '冬季温藏 · 饱腹御寒',
    seasonEn: 'Winter Nourish · Deep Warmth',
    mealCombosZh: [
      '早餐：牛奶燕麦鸡蛋粥 + 少许黑芝麻，晨起温热持久抗饿',
      '午餐：萝卜炖牛肉/豆腐白菜煲 + 红薯半个 + 蒜蓉油菜，蛋白足下午不冷不饿',
    ],
    mealCombosEn: [
      'Breakfast: Warm oatmeal cooked with egg & sesame for long morning fullness.',
      'Lunch: Radish beef or tofu cabbage stew + roasted sweet potato + greens.',
    ],
    refeedFirstBiteZh: '复食第一口：一杯温姜枣水（不加糖）或热萝卜蛋花汤，护住脾阳后再进干粮。',
    refeedFirstBiteEn: 'First bite: Warm ginger water or hot egg-drop radish soup before solid food.',
    afternoonDrinksZh: ['热水/温茶', '熟普/红茶', '无糖肉桂热美式', '干姜陈皮汤水'],
    afternoonDrinksEn: ['Hot water', 'Roasted barley or Pu-erh tea', 'Hot Americano', 'Ginger peel infusion'],
  },
];

/**
 * Returns seasonal fasting meal & gentle refeeding recommendations aligned with the active Solar Term.
 */
export function getSeasonalNutritionGuide(date: Date = new Date()): SeasonalNutritionGuide {
  const solarTerm = getSolarTermInfo(date);
  let profileIdx = 3; // Winter default (0,1,20,21,22,23)
  if (solarTerm.index >= 2 && solarTerm.index <= 7) profileIdx = 0;
  else if (solarTerm.index >= 8 && solarTerm.index <= 13) profileIdx = 1;
  else if (solarTerm.index >= 14 && solarTerm.index <= 19) profileIdx = 2;

  return {
    solarTerm,
    ...SEASONAL_PROFILES[profileIdx],
  };
}

const SOLAR_TERM_HANT_CHAR_MAP: Record<string, string> = {
  '万': '萬', '与': '與', '个': '個', '乌': '烏', '亏': '虧', '于': '於', '余': '餘', '兰': '蘭',
  '养': '養', '内': '內', '减': '減', '凉': '涼', '净': '淨', '动': '動', '卧': '臥', '发': '發',
  '叶': '葉', '后': '後', '围': '圍', '圆': '圓', '声': '聲', '处': '處', '复': '復', '头': '頭',
  '姜': '薑', '宁': '寧', '岁': '歲', '带': '帶', '干': '乾', '开': '開', '怀': '懷', '态': '態',
  '惊': '驚', '护': '護', '敛': '斂', '时': '時', '昼': '晝', '杂': '雜', '来': '來', '极': '極',
  '枣': '棗', '柠': '檸', '欢': '歡', '汉': '漢', '汤': '湯', '润': '潤', '渐': '漸', '温': '溫',
  '湿': '濕', '滞': '滯', '满': '滿', '炖': '燉', '烦': '煩', '热': '熱', '种': '種', '稳': '穩',
  '笃': '篤', '简': '簡', '粮': '糧', '红': '紅', '纤': '纖', '绿': '綠', '缓': '緩', '罗': '羅',
  '肃': '肅', '肠': '腸', '腻': '膩', '荞': '蕎', '药': '藥', '萝': '蘿', '虾': '蝦', '蛰': '蟄',
  '见': '見', '观': '觀', '规': '規', '觉': '覺', '让': '讓', '许': '許', '识': '識', '诗': '詩',
  '调': '調', '谢': '謝', '谷': '穀', '负': '負', '贪': '貪', '贴': '貼', '轻': '輕', '过': '過',
  '进': '進', '适': '適', '钟': '鐘', '银': '銀', '锋': '鋒', '镜': '鏡', '闲': '閒', '间': '間',
  '闻': '聞', '阳': '陽', '阴': '陰', '陈': '陳', '静': '靜', '风': '風', '飞': '飛', '饭': '飯',
  '饮': '飲', '饱': '飽', '饼': '餅', '饿': '餓', '馒': '饅', '驭': '馭', '鱼': '魚', '鸡': '雞',
  '麦': '麥', '黄': '黃', '龙': '龍',
};

/**
 * Converts 24 Solar Term names, quotes, tips, seals, and seasonal fasting nutrition
 * copy into Traditional Chinese while preserving 明鏡台 and 冬藏.
 */
export function toZhHantSolarTermText(input: string): string {
  if (!input) return input;
  const text = input.includes('卷饼') ? input.split('卷饼').join('捲餅') : input;
  let out = '';
  for (const ch of text) {
    out += SOLAR_TERM_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}
