import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import { getSolarTermInfo, type SolarTermInfo } from './solarTerm';
import {
  formatClockHour,
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

export type FiveElement = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type LuminaryId = 'sun' | 'moon' | 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type WangXiangState = 'wang' | 'xiang' | 'xiu' | 'qiu' | 'si';
export type QiZhengCycleOrigin = 'sunrise_6' | 'midnight_0';

export interface LuminaryMeta {
  id: LuminaryId;
  glyph: string;
  shortZh: string;
  shortEn: string;
  nameZh: string;
  nameEn: string;
  element: FiveElement;
  organZh: string;
  organEn: string;
  color: string;
  breathCueZh: string;
  breathCueEn: string;
}

export const SEVEN_LUMINARIES: Record<LuminaryId, LuminaryMeta> = {
  sun: {
    id: 'sun',
    glyph: '日',
    shortZh: '太阳',
    shortEn: 'Sun',
    nameZh: '太阳真阳 · 日曜',
    nameEn: 'Sun · Yang Rhythm',
    element: 'fire',
    organZh: '督脉 · 心阳之火',
    organEn: 'Governing Vessel · Daytime Vitality',
    color: '#C84B31',
    breathCueZh: '面向光明挺直脊柱，吸气提神、呼气温通心肾（呼气宜舒缓）。',
    breathCueEn: 'Sit tall with bright posture; inhale clarity, exhale warmth smoothly.',
  },
  moon: {
    id: 'moon',
    glyph: '月',
    shortZh: '太阴',
    shortEn: 'Moon',
    nameZh: '太阴真阴 · 月曜',
    nameEn: 'Moon · Yin Rhythm',
    element: 'water',
    organZh: '任脉 · 津液藏精',
    organEn: 'Conception Vessel · Restorative Calm',
    color: '#3B6E8C',
    breathCueZh: '唇微闭、舌抵上腭，细匀绵长呼吸，涵养真阴津液。',
    breathCueEn: 'Soften your jaw, touch tongue lightly to palate, and breathe unhurriedly.',
  },
  wood: {
    id: 'wood',
    glyph: '木',
    shortZh: '岁星木',
    shortEn: 'Wood',
    nameZh: '东方岁星 · 木曜',
    nameEn: 'Jupiter · Wood Element',
    element: 'wood',
    organZh: '肝胆 · 疏泄条达',
    organEn: 'Liver & Gallbladder Flow (Qi Release)',
    color: '#2E7D5B',
    breathCueZh: '轻轻展肩舒肋，嘘字诀轻呼气（无声），疏通两肋郁结之气。',
    breathCueEn: 'Drop shoulders, open side ribs, and sigh gently to unwind tension.',
  },
  fire: {
    id: 'fire',
    glyph: '火',
    shortZh: '荧惑火',
    shortEn: 'Fire',
    nameZh: '南方荧惑 · 火曜',
    nameEn: 'Mars · Fire Element',
    element: 'fire',
    organZh: '心与小肠 · 君火明照',
    organEn: 'Heart & Small Intestine (Warm Focus)',
    color: '#B93A32',
    breathCueZh: '垂帘闭目收神，呵字诀微呼（心火降、肾水上济，心平无燥）。',
    breathCueEn: 'Soften gaze inward; steady, unhurried exhales quiet mental noise.',
  },
  earth: {
    id: 'earth',
    glyph: '土',
    shortZh: '镇星土',
    shortEn: 'Earth',
    nameZh: '中央镇星 · 土曜',
    nameEn: 'Saturn · Earth Element',
    element: 'earth',
    organZh: '脾胃 · 中焦运化',
    organEn: 'Spleen & Stomach Center (Grounding)',
    color: '#B57C2E',
    breathCueZh: '掌心叠放丹田（脐周），呼字诀腹式呼吸，厚培中焦脾胃正气。',
    breathCueEn: 'Rest warm palms below the navel; slow belly breaths anchor calm.',
  },
  metal: {
    id: 'metal',
    glyph: '金',
    shortZh: '太白金',
    shortEn: 'Metal',
    nameZh: '西方太白 · 金曜',
    nameEn: 'Venus · Metal Element',
    element: 'metal',
    organZh: '肺与大肠 · 肃降宣发',
    organEn: 'Lung & Large Intestine (Crisp Breath)',
    color: '#7B6D4E',
    breathCueZh: '鼻吸清气入肺、呬字诀徐徐呼出浊气，助气机清肃下行。',
    breathCueEn: 'Draw crisp air into the upper chest; let go cleanly on a long exhale.',
  },
  water: {
    id: 'water',
    glyph: '水',
    shortZh: '辰星水',
    shortEn: 'Water',
    nameZh: '北方辰星 · 水曜',
    nameEn: 'Mercury · Water Element',
    element: 'water',
    organZh: '肾与膀胱 · 封藏真元',
    organEn: 'Kidney & Bladder (Deep Reserves)',
    color: '#2C5364',
    breathCueZh: '轻意守腰眼（命门），吹字诀微柔长呼，温水小口缓饮以固肾气。',
    breathCueEn: 'Notice warmth in your lower back; sip warm water and breathe slowly.',
  },
};

/**
 * Classical 7-Luminary planetary hour sequence (slowest outer orb to fastest):
 * Saturn(Earth) -> Jupiter(Wood) -> Mars(Fire) -> Sun -> Venus(Metal) -> Mercury(Water) -> Moon.
 * Because 24 mod 7 = 3, stepping 24 hours seamlessly lands on the next weekday's ruler.
 */
export const CHALDEAN_ORDER: LuminaryId[] = [
  'earth',
  'wood',
  'fire',
  'sun',
  'metal',
  'water',
  'moon',
];

/** JS Date.getDay(): 0=Sun..6=Sat */
export const WEEKDAY_RULER: Record<number, LuminaryId> = {
  0: 'sun',
  1: 'moon',
  2: 'fire',
  3: 'water',
  4: 'wood',
  5: 'metal',
  6: 'earth',
};

export interface MeridianSlot {
  shichenZh: string;
  shichenEn: string;
  branchZh: string;
  organZh: string;
  organShortZh: string;
  organEn: string;
  organShortEn: string;
  element: FiveElement;
  hourRangeZh: string;
  hourRangeEn: string;
  qiFlowZh: string;
  qiFlowEn: string;
  fastingActionZh: string;
  fastingActionEn: string;
}

export const MERIDIAN_SLOTS: MeridianSlot[] = [
  {
    shichenZh: '子时',
    shichenEn: 'Zi (11 PM–1 AM)',
    branchZh: '子',
    organZh: '足少阳胆经',
    organShortZh: '胆经',
    organEn: 'Gallbladder Meridian',
    organShortEn: 'Gallbladder',
    element: 'wood',
    hourRangeZh: '23:00 - 01:00',
    hourRangeEn: '11 PM–1 AM',
    qiFlowZh: '一阳初生，胆气升发，阳气归根养胆汁清净。',
    qiFlowEn: 'Traditional transition hour when stillness helps early overnight renewal.',
    fastingActionZh: '子时前务必入睡，空腹安眠不耗肝胆真气。',
    fastingActionEn: 'Wind down before 11:00 PM on an empty, comfortable stomach.',
  },
  {
    shichenZh: '丑时',
    shichenEn: 'Chou (1–3 AM)',
    branchZh: '丑',
    organZh: '足厥阴肝经',
    organShortZh: '肝经',
    organEn: 'Liver Meridian',
    organShortEn: 'Liver',
    element: 'wood',
    hourRangeZh: '01:00 - 03:00',
    hourRangeEn: '1–3 AM',
    qiFlowZh: '人卧血归于肝，推陈出新、养血藏魂。',
    qiFlowEn: 'Deep sleep window associated in TCM with overnight restoration.',
    fastingActionZh: '深睡阶段，胃空无积滞最助肝血归元解乏。',
    fastingActionEn: 'Overnight fasting lets rest run unburdened by late-night digestion.',
  },
  {
    shichenZh: '寅时',
    shichenEn: 'Yin (3–5 AM)',
    branchZh: '寅',
    organZh: '手太阴肺经',
    organShortZh: '肺经',
    organEn: 'Lung Meridian',
    organShortEn: 'Lung',
    element: 'metal',
    hourRangeZh: '03:00 - 05:00',
    hourRangeEn: '3–5 AM',
    qiFlowZh: '肺朝百脉，宗气布散全身气血津液。',
    qiFlowEn: 'Quiet pre-dawn breath cycle preparing the body for the day ahead.',
    fastingActionZh: '深度休息或早起微伸展，感受呼吸深匀畅顺。',
    fastingActionEn: 'Keep resting deeply; early risers may practice slow breathing.',
  },
  {
    shichenZh: '卯时',
    shichenEn: 'Mao (5–7 AM)',
    branchZh: '卯',
    organZh: '手阳明大肠经',
    organShortZh: '大肠经',
    organEn: 'Large Intestine Meridian',
    organShortEn: 'Large Int.',
    element: 'metal',
    hourRangeZh: '05:00 - 07:00',
    hourRangeEn: '5–7 AM',
    qiFlowZh: '天门开而腑气通，排泄宿浊、迎来晨清。',
    qiFlowEn: 'Sunrise awakening hour paired in TCM with morning rhythm & clarity.',
    fastingActionZh: '晨起先饮一杯温开水 250ml，顺通腑气后再进早餐。',
    fastingActionEn: 'Drink 8 oz (250 ml) warm water upon waking to refresh hydration.',
  },
  {
    shichenZh: '辰时',
    shichenEn: 'Chen (7–9 AM)',
    branchZh: '辰',
    organZh: '足阳明胃经',
    organShortZh: '胃经',
    organEn: 'Stomach Meridian',
    organShortEn: 'Stomach',
    element: 'earth',
    hourRangeZh: '07:00 - 09:00',
    hourRangeEn: '7–9 AM',
    qiFlowZh: '阳明胃气最旺，腐熟水谷、受纳精微之时。',
    qiFlowEn: 'Classic morning nourishment window aligned with rising daylight.',
    fastingActionZh: '温和复食黄金期：高蛋白搭配温热粗粮，全天平稳。',
    fastingActionEn: 'Ideal window for a warm, protein-rich breakfast to break your fast.',
  },
  {
    shichenZh: '巳时',
    shichenEn: 'Si (9–11 AM)',
    branchZh: '巳',
    organZh: '足太阴脾经',
    organShortZh: '脾经',
    organEn: 'Spleen Meridian',
    organShortEn: 'Spleen',
    element: 'earth',
    hourRangeZh: '09:00 - 11:00',
    hourRangeEn: '9–11 AM',
    qiFlowZh: '脾主运化升清，将饮食精微上输心肺化生真气。',
    qiFlowEn: 'Peak late-morning window linked with steady focus and energy.',
    fastingActionZh: '精神饱满宜专注工作；少冰饮冷物免伤脾阳。',
    fastingActionEn: 'Great time for deep work; sip warm tea instead of iced sugary drinks.',
  },
  {
    shichenZh: '午时',
    shichenEn: 'Wu (11 AM–1 PM)',
    branchZh: '午',
    organZh: '手少阴心经',
    organShortZh: '心经',
    organEn: 'Heart Meridian',
    organShortEn: 'Heart',
    element: 'fire',
    hourRangeZh: '11:00 - 13:00',
    hourRangeEn: '11 AM–1 PM',
    qiFlowZh: '阳极阴生，心神当令，心肾相交之枢纽。',
    qiFlowEn: 'Solar noon crest — a calm midday pause before afternoon stillness.',
    fastingActionZh: '正午七八分饱即可，饭后闭目静养 15 分钟开启过午清修。',
    fastingActionEn: 'Eat 70–80% full at lunch, then pause calmly to start your post-noon fast.',
  },
  {
    shichenZh: '未时',
    shichenEn: 'Wei (1–3 PM)',
    branchZh: '未',
    organZh: '手太阳小肠经',
    organShortZh: '小肠经',
    organEn: 'Small Intestine Meridian',
    organShortEn: 'Small Int.',
    element: 'fire',
    hourRangeZh: '13:00 - 15:00',
    hourRangeEn: '1–3 PM',
    qiFlowZh: '分清泌浊，吸收水谷精微而通调水道。',
    qiFlowEn: 'Quiet afternoon sorting phase as active daytime digestion wraps up.',
    fastingActionZh: '进入午后止食区，可饮温水或淡茶帮助中焦消化。',
    fastingActionEn: 'Enter your clean fasting hours with plain water, herbal tea, or black coffee.',
  },
  {
    shichenZh: '申时',
    shichenEn: 'Shen (3–5 PM)',
    branchZh: '申',
    organZh: '足太阳膀胱经',
    organShortZh: '膀胱经',
    organEn: 'Bladder Meridian',
    organShortEn: 'Bladder',
    element: 'water',
    hourRangeZh: '15:00 - 17:00',
    hourRangeEn: '3–5 PM',
    qiFlowZh: '清阳上达头目，全身最长阳经气血充沛。',
    qiFlowEn: 'Late-afternoon hydration & stretch window for clear afternoon alertness.',
    fastingActionZh: '最宜主动喝水 +250ml，微饿时轻起身伸展舒背。',
    fastingActionEn: 'Drink 8 oz (250 ml) water and take a brief posture stretch.',
  },
  {
    shichenZh: '酉时',
    shichenEn: 'You (5–7 PM)',
    branchZh: '酉',
    organZh: '足少阴肾经',
    organShortZh: '肾经',
    organEn: 'Kidney Meridian',
    organShortEn: 'Kidney',
    element: 'water',
    hourRangeZh: '17:00 - 19:00',
    hourRangeEn: '5–7 PM',
    qiFlowZh: '肾藏先天真元，诸气收敛入藏之刻。',
    qiFlowEn: 'Dusk transition when energy turns inward and cravings may briefly peak.',
    fastingActionZh: '傍晚馋嘴波动易起，喝杯热白水配合 4-4-6 深呼吸平稳渡过。',
    fastingActionEn: 'Surf dinner-time urges with warm herbal tea and 4-4-6 breathing.',
  },
  {
    shichenZh: '戌时',
    shichenEn: 'Xu (7–9 PM)',
    branchZh: '戌',
    organZh: '手厥阴心包经',
    organShortZh: '心包经',
    organEn: 'Pericardium Meridian',
    organShortEn: 'Pericardium',
    element: 'fire',
    hourRangeZh: '19:00 - 21:00',
    hourRangeEn: '7–9 PM',
    qiFlowZh: '护卫心君、喜乐散忧，气血渐静准备入夜。',
    qiFlowEn: 'Evening unwinding hour suited for calm presence and light movement.',
    fastingActionZh: '极佳的晚间静坐打坐/听雨冥想时段，勿进夜宵扰心神。',
    fastingActionEn: 'Prime window for evening Zen meditation — skip late snacks for better sleep.',
  },
  {
    shichenZh: '亥时',
    shichenEn: 'Hai (9–11 PM)',
    branchZh: '亥',
    organZh: '手少阳三焦经',
    organShortZh: '三焦经',
    organEn: 'Triple Burner Meridian',
    organShortEn: 'San Jiao',
    element: 'fire',
    hourRangeZh: '21:00 - 23:00',
    hourRangeEn: '9–11 PM',
    qiFlowZh: '百脉通调、三焦休养，百神安舍准备入眠。',
    qiFlowEn: 'San Jiao harmony hour signaling the body to dim lights and rest.',
    fastingActionZh: '完成今日打卡与身心体感记录，安心入睡，让自噬与深眠同行。',
    fastingActionEn: 'Log your daily check-in & wellness reflection, then prepare for sleep.',
  },
];

const ELEMENT_LABELS: Record<FiveElement, { zh: string; en: string }> = {
  wood: { zh: '木', en: 'Wood' },
  fire: { zh: '火', en: 'Fire' },
  earth: { zh: '土', en: 'Earth' },
  metal: { zh: '金', en: 'Metal' },
  water: { zh: '水', en: 'Water' },
};

const SHENG_MAP: Record<FiveElement, FiveElement> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const KE_MAP: Record<FiveElement, FiveElement> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

export interface WangXiangStatus {
  state: WangXiangState;
  labelZh: string;
  labelEn: string;
  shortEn: string;
  color: string;
  guidanceZh: string;
  guidanceEn: string;
}

export function getSeasonalElement(date: Date = new Date()): {
  element: FiveElement;
  labelZh: string;
  labelEn: string;
  solarTerm: SolarTermInfo;
} {
  const safeDate =
    date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const solarTerm = getSolarTermInfo(safeDate);
  let element: FiveElement = 'water';
  let labelZh = '冬令水旺';
  let labelEn = 'Winter · Water';

  // End-of-season earth transitions: Major Cold (1), Grain Rain (7), Major Heat (13), Frost Descent (19)
  if (solarTerm.index === 1 || solarTerm.index === 7 || solarTerm.index === 13 || solarTerm.index === 19) {
    element = 'earth';
    labelZh = '季末土旺';
    labelEn = 'Seasonal Transition · Earth';
  } else if (solarTerm.index >= 2 && solarTerm.index <= 6) {
    element = 'wood';
    labelZh = '春令木旺';
    labelEn = 'Spring · Wood';
  } else if (solarTerm.index >= 8 && solarTerm.index <= 12) {
    element = 'fire';
    labelZh = '夏令火旺';
    labelEn = 'Summer · Fire';
  } else if (solarTerm.index >= 14 && solarTerm.index <= 18) {
    element = 'metal';
    labelZh = '秋令金旺';
    labelEn = 'Autumn · Metal';
  }

  return { element, labelZh, labelEn, solarTerm };
}

/**
 * Evaluates Five-Element seasonal prosperity (旺/相/休/囚/死) of a Luminary or Organ against the active season.
 */
export function getWangXiangStatus(target: FiveElement, season: FiveElement): WangXiangStatus {
  const safeTarget: FiveElement =
    typeof target === 'string' && Object.prototype.hasOwnProperty.call(ELEMENT_LABELS, target)
      ? target
      : 'earth';
  const safeSeason: FiveElement =
    typeof season === 'string' && Object.prototype.hasOwnProperty.call(ELEMENT_LABELS, season)
      ? season
      : 'earth';
  if (safeTarget === safeSeason) {
    return {
      state: 'wang',
      labelZh: '旺',
      labelEn: 'Peak (Wang)',
      shortEn: 'Peak',
      color: '#C84B31',
      guidanceZh: `${ELEMENT_LABELS[safeTarget].zh}气当令正旺，宜清简调达、切忌亢盛过劳`,
      guidanceEn: `${ELEMENT_LABELS[safeTarget].en} energy peaks cleanly; channel it with calm moderation`,
    };
  }
  if (SHENG_MAP[safeSeason] === safeTarget) {
    return {
      state: 'xiang',
      labelZh: '相',
      labelEn: 'Rising (Xiang)',
      shortEn: 'Rising',
      color: '#3B7A57',
      guidanceZh: `得天时相生而气充，最宜顺势吐纳导引、疏通真气`,
      guidanceEn: `Supported by the season; ideal for mindful breathwork & movement`,
    };
  }
  if (SHENG_MAP[safeTarget] === safeSeason) {
    return {
      state: 'xiu',
      labelZh: '休',
      labelEn: 'Resting (Xiu)',
      shortEn: 'Resting',
      color: '#3E6B89',
      guidanceZh: `生发之余宜休息生津，喝温水轻静养神为佳`,
      guidanceEn: `Nurturing phase; favor warm hydration and quiet rest`,
    };
  }
  if (KE_MAP[safeTarget] === safeSeason) {
    return {
      state: 'qiu',
      labelZh: '囚',
      labelEn: 'Contained (Qiu)',
      shortEn: 'Calm',
      color: '#B57C2E',
      guidanceZh: `气机略敛，守一静坐、莫贪生冷厚味耗散正气`,
      guidanceEn: `Energy turns gentle and inward; stay warm and keep meals simple`,
    };
  }
  return {
    state: 'si',
    labelZh: '死',
    labelEn: 'Quiet (Si)',
    shortEn: 'Still',
    color: '#6E7A73',
    guidanceZh: `藏静蓄元之时，减少消耗与躁动，安住调息养本`,
    guidanceEn: `Deeply recessed energy; conserve strength and prioritize calm`,
  };
}

export function getMeridianForHour(hour: number): MeridianSlot {
  const safeHour = Number.isFinite(hour) ? Math.floor(hour) : 0;
  const h = ((safeHour % 24) + 24) % 24;
  // 23,0 -> index 0 (Zi); 1,2 -> index 1 (Chou); ... ; 21,22 -> index 11 (Hai)
  const slotIndex = Math.floor(((h + 1) % 24) / 2);
  return MERIDIAN_SLOTS[slotIndex] || MERIDIAN_SLOTS[0];
}

export interface QiZhengHourSnapshot {
  hour: number;
  hourLabel: string;
  hourLabelEn: string;
  luminary: LuminaryMeta;
  wangXiang: WangXiangStatus;
  seasonElement: FiveElement;
  seasonLabelZh: string;
  seasonLabelEn: string;
  meridian: MeridianSlot;
  dayRuler: LuminaryMeta;
  resonanceZh: string;
  resonanceEn: string;
}

/**
 * Computes the Seven Luminaries planetary duty hour, seasonal prosperity (旺相休囚死),
 * and 12-Shichen meridian organ alignment for any timestamp.
 */
export function getQiZhengHourSnapshot(
  date: Date = new Date(),
  origin: QiZhengCycleOrigin = 'sunrise_6'
): QiZhengHourSnapshot {
  const safeDate =
    date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const hour = ((safeDate.getHours() % 24) + 24) % 24;
  const weekday = safeDate.getDay();

  let effectiveDay = weekday;
  let cycleStep = hour;
  if (origin === 'sunrise_6') {
    if (hour < 6) {
      effectiveDay = (weekday + 6) % 7;
      cycleStep = hour + 18;
    } else {
      effectiveDay = weekday;
      cycleStep = hour - 6;
    }
  }

  const dayRulerId = WEEKDAY_RULER[effectiveDay] || 'sun';
  const startIdx = CHALDEAN_ORDER.indexOf(dayRulerId);
  const safeStart = startIdx >= 0 ? startIdx : 0;
  const luminaryId = CHALDEAN_ORDER[(((safeStart + cycleStep) % 7) + 7) % 7];
  const luminary = SEVEN_LUMINARIES[luminaryId];

  const season = getSeasonalElement(safeDate);
  const wangXiang = getWangXiangStatus(luminary.element, season.element);
  const meridian = getMeridianForHour(hour);

  let resonanceZh = `${luminary.shortZh}值时通${meridian.organShortZh}：顺应自然作息，静心少念则气血自和。`;
  let resonanceEn = `${luminary.shortEn} aligns with ${meridian.organEn}: steady breath keeps qi balanced.`;

  if (luminary.element === meridian.element) {
    resonanceZh = `✨ 同气共振：${luminary.shortZh}与${meridian.organShortZh}同属${ELEMENT_LABELS[luminary.element].zh}行，此时调息最为得力。`;
    resonanceEn = `✨ Element Resonance: ${luminary.shortEn} & ${meridian.organEn} share ${ELEMENT_LABELS[luminary.element].en} energy.`;
  } else if (SHENG_MAP[luminary.element] === meridian.element) {
    resonanceZh = `🌱 相生濡养：${luminary.shortZh}（${ELEMENT_LABELS[luminary.element].zh}）生旺${meridian.organShortZh}（${ELEMENT_LABELS[meridian.element].zh}），宜舒缓吐纳导引。`;
    resonanceEn = `🌱 Supportive Flow: ${luminary.shortEn} nourishes ${meridian.organEn} cleanly.`;
  } else if (SHENG_MAP[meridian.element] === luminary.element) {
    resonanceZh = `💧 子母相应：${meridian.organShortZh}助${luminary.shortZh}流布，过午轻腹、多饮温水最养真气。`;
    resonanceEn = `💧 Gentle Flow: ${meridian.organEn} feeds ${luminary.shortEn}; stay hydrated and calm.`;
  } else if (KE_MAP[luminary.element] === meridian.element || KE_MAP[meridian.element] === luminary.element) {
    resonanceZh = `🪷 制约归平：星曜与经气相制，宜放慢节奏、深长呼气而不强行用事。`;
    resonanceEn = `🪷 Balancing Phase: slow down, breathe gently, and avoid overexertion.`;
  }

  return {
    hour,
    hourLabel: `${String(hour).padStart(2, '0')}:00`,
    hourLabelEn: formatClockHour(hour, false),
    luminary,
    wangXiang,
    seasonElement: season.element,
    seasonLabelZh: season.labelZh,
    seasonLabelEn: season.labelEn,
    meridian,
    dayRuler: SEVEN_LUMINARIES[dayRulerId],
    resonanceZh,
    resonanceEn,
  };
}

const QIZHENG_HANT_CHAR_MAP: Record<string, string> = {
  与: '與', 专: '專', 东: '東', 两: '兩', 为: '為', 乐: '樂', 于: '於', 伤: '傷', 体: '體', 余: '餘',
  养: '養', 净: '淨', 准: '準', 减: '減', 几: '幾', 则: '則', 务: '務', 动: '動', 劳: '勞', 势: '勢',
  区: '區', 卫: '衛', 压: '壓', 发: '發', 叠: '疊', 叶: '葉', 号: '號', 后: '後', 听: '聽', 启: '啟',
  嘘: '噓', 声: '聲', 备: '備', 复: '復', 头: '頭', 导: '導', 将: '將', 属: '屬', 岁: '歲', 帘: '簾',
  帮: '幫', 应: '應', 开: '開', 强: '強', 归: '歸', 当: '當', 录: '錄', 忧: '憂', 态: '態', 扰: '擾',
  护: '護', 敛: '斂', 旺: '旺', 时: '時', 极: '極', 枢: '樞', 条: '條', 来: '來', 气: '氣', 浊: '濁',
  济: '濟', 渡: '渡', 温: '溫', 滞: '滯', 满: '滿', 畅: '暢', 稳: '穩', 简: '簡', 粮: '糧', 约: '約',
  纳: '納', 纽: '紐', 细: '細', 经: '經', 结: '結', 绵: '綿', 缓: '緩', 肃: '肅', 肠: '腸', 肾: '腎',
  胆: '膽', 脉: '脈', 脐: '臍', 脏: '臟', 荧: '熒', 节: '節', 让: '讓', 记: '記', 诀: '訣', 诸: '諸',
  调: '調', 谷: '穀', 贪: '貪', 轻: '輕', 输: '輸', 达: '達', 过: '過', 运: '運', 进: '進', 郁: '鬱',
  镇: '鎮', 长: '長', 门: '門', 闭: '閉', 间: '間', 阳: '陽', 阴: '陰', 阶: '階', 陈: '陳', 静: '靜',
  顺: '順', 饭: '飯', 饮: '飲', 饱: '飽', 饿: '餓', 馋: '饞', 钟: '鐘',
};

/** Converts Simplified QiZheng & 12-Shichen meridian strings to Traditional Chinese while preserving 丑時 (never 醜) and 面向 (never 麵). */
export function toZhHantQiZhengText(input: string): string {
  if (typeof input !== 'string' || !input) return '';
  return input.replace(/[^\u0000-\u00ff]/g, (ch) => QIZHENG_HANT_CHAR_MAP[ch] ?? ch);
}

/**
 * Generates the complete 24-hour (00:00..23:00) Seven Luminaries + Meridian schedule for a given date.
 */
export function getQiZheng24HourSchedule(
  date: Date = new Date(),
  origin: QiZhengCycleOrigin = 'sunrise_6'
): QiZhengHourSnapshot[] {
  const safeDate =
    date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const year = safeDate.getFullYear();
  const month = safeDate.getMonth();
  const day = safeDate.getDate();
  return Array.from({ length: 24 }, (_, h) =>
    getQiZhengHourSnapshot(new Date(year, month, day, h, 0, 0), origin)
  );
}

type QiZhengLocaleKey =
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

interface QiZhengLocaleBundle {
  elements: Record<FiveElement, string>;
  seasons: Record<FiveElement, string>;
  wangGuidance: (el: string) => string;
  xiangGuidance: string;
  xiuGuidance: string;
  qiuGuidance: string;
  siGuidance: string;
  resonanceSame: (lum: string, organ: string, el: string) => string;
  resonanceNourish: (lum: string, organ: string) => string;
  resonanceGentle: (organ: string, lum: string) => string;
  resonanceBalance: string;
  resonanceDefault: (lum: string, organ: string) => string;
  luminaryShort?: Record<LuminaryId, string>;
  organNames?: Record<string, string>;
}

const QIZHENG_I18N: Record<QiZhengLocaleKey, QiZhengLocaleBundle> = {
  es: {
    elements: { wood: 'Madera', fire: 'Fuego', earth: 'Tierra', metal: 'Metal', water: 'Agua' },
    seasons: {
      wood: 'Primavera · Madera',
      fire: 'Verano · Fuego',
      earth: 'Transición · Tierra',
      metal: 'Otoño · Metal',
      water: 'Invierno · Agua',
    },
    wangGuidance: (el) => `La energía ${el} alcanza su plenitud; canalízala con calma y moderación.`,
    xiangGuidance: 'Fase apoyada por la estación: ideal para respiración consciente y movimiento suave.',
    xiuGuidance: 'Etapa de reposo nutritivo: prioriza hidratación tibia y descanso sereno.',
    qiuGuidance: 'Energía recogida hacia adentro: mantente abrigado y elige comidas sencillas.',
    siGuidance: 'Quietud profunda: conserva fuerzas y prioriza la serenidad.',
    resonanceSame: (lum, organ, el) => `✨ Resonancia Elemental: ${lum} y ${organ} comparten energía ${el}.`,
    resonanceNourish: (lum, organ) => `🌱 Flujo Nutritivo: ${lum} fortalece suavemente a ${organ}.`,
    resonanceGentle: (organ, lum) => `💧 Flujo Armónico: ${organ} nutre a ${lum}; hidrátate con calma.`,
    resonanceBalance: '🪷 Fase de Equilibrio: baja el ritmo, respira suave y evita excesos.',
    resonanceDefault: (lum, organ) => `${lum} acompaña a ${organ}: una respiración serena equilibra el qi.`,
  },
  ja: {
    elements: { wood: '木（もく）', fire: '火（か）', earth: '土（ど）', metal: '金（ごん）', water: '水（すい）' },
    seasons: {
      wood: '春の気 · 木',
      fire: '夏の気 · 火',
      earth: '土用の気 · 土',
      metal: '秋の気 · 金',
      water: '冬の気 · 水',
    },
    wangGuidance: (el) => `${el}の気が最も満ちる時。いきみ過ぎず、穏やかに調えましょう。`,
    xiangGuidance: '季節の後押しを受ける旺相の時間。ゆったりした呼吸と軽い運動に最適です。',
    xiuGuidance: '気を養い休める段階。温かい水分をとって静かに過ごしましょう。',
    qiuGuidance: '気が内へ収まる時間帯。冷えを避け、温かく控えめな食事が合います。',
    siGuidance: '静かに蓄える時。消耗を避けて深い休息と調息を心がけましょう。',
    resonanceSame: (lum, organ, el) => `✨ 同気共鳴：${lum}と${organ}が同じ「${el}」の気を響き合わせています。`,
    resonanceNourish: (lum, organ) => `🌱 相生のめぐり：${lum}の気が${organ}をやさしく養う時間帯です。`,
    resonanceGentle: (organ, lum) => `💧 おだやかな巡り：${organ}が${lum}を支えます。白湯を飲んで静かに保ちましょう。`,
    resonanceBalance: '🪷 調和の時間：ペースを落とし、ゆったり吐く息で心身を整えましょう。',
    resonanceDefault: (lum, organ) => `${lum}が${organ}と調和する時刻です。落ち着いた呼吸が気血を整えます。`,
  },
  ko: {
    elements: { wood: '나무(목)', fire: '불(화)', earth: '흙(토)', metal: '쇠(금)', water: '물(수)' },
    seasons: {
      wood: '봄기운 · 목',
      fire: '여름기운 · 화',
      earth: '환절기 · 토',
      metal: '가을기운 · 금',
      water: '겨울기운 · 수',
    },
    wangGuidance: (el) => `${el} 기운이 가장 왕성한 때입니다. 과하지 않게 차분히 다스리세요.`,
    xiangGuidance: '계절의 도움을 받는 시기입니다. 편안한 호흡과 가벼운 움직임에 알맞습니다.',
    xiuGuidance: '기운을 기르고 쉬어 가는 단계입니다. 따뜻한 물과 고요한 휴식을 권합니다.',
    qiuGuidance: '기운이 안으로 모이는 때입니다. 몸을 따뜻하게 하고 소박한 식사를 하세요.',
    siGuidance: '기운이 깊이 갈무리되는 시간입니다. 소모를 줄이고 평온을 우선하세요.',
    resonanceSame: (lum, organ, el) => `✨ 오행 공명: ${lum}과 ${organ}이 ${el} 기운을 함께 나눕니다.`,
    resonanceNourish: (lum, organ) => `🌱 상생 흐름: ${lum}이 ${organ}을 부드럽게 북돋워 줍니다.`,
    resonanceGentle: (organ, lum) => `💧 조화로운 순환: ${organ}이 ${lum}에 기운을 보태니 미온수로 안정을 유지하세요.`,
    resonanceBalance: '🪷 균형 단계: 속도를 늦추고 깊게 내쉬며 무리한 활동을 피하세요.',
    resonanceDefault: (lum, organ) => `${lum}과 ${organ}이 어우러지는 시간입니다. 고른 호흡이 기혈을 안정시킵니다.`,
  },
  fr: {
    elements: { wood: 'Bois', fire: 'Feu', earth: 'Terre', metal: 'Métal', water: 'Eau' },
    seasons: {
      wood: 'Printemps · Bois',
      fire: 'Été · Feu',
      earth: 'Intersaison · Terre',
      metal: 'Automne · Métal',
      water: 'Hiver · Eau',
    },
    wangGuidance: (el) => `L’énergie ${el} culmine nettement ; canalisez-la avec calme et modération.`,
    xiangGuidance: 'Phase soutenue par la saison : idéale pour la respiration consciente et le mouvement doux.',
    xiuGuidance: 'Phase de récupération : privilégiez l’eau tiède et un repos silencieux.',
    qiuGuidance: 'L’énergie se recentre : restez au chaud et gardez des repas simples.',
    siGuidance: 'Énergie profondément intériorisée : préservez vos forces et cultivez le calme.',
    resonanceSame: (lum, organ, el) => `✨ Résonance élémentaire : ${lum} et ${organ} partagent l’énergie ${el}.`,
    resonanceNourish: (lum, organ) => `🌱 Flux nourrissant : ${lum} soutient harmonieusement ${organ}.`,
    resonanceGentle: (organ, lum) => `💧 Flux doux : ${organ} alimente ${lum} ; restez bien hydraté et serein.`,
    resonanceBalance: '🪷 Phase d’équilibre : ralentissez, respirez doucement et évitez le surmenage.',
    resonanceDefault: (lum, organ) => `${lum} s’accorde avec ${organ} : un souffle posé équilibre le qi.`,
  },
  de: {
    elements: { wood: 'Holz', fire: 'Feuer', earth: 'Erde', metal: 'Metall', water: 'Wasser' },
    seasons: {
      wood: 'Frühling · Holz',
      fire: 'Sommer · Feuer',
      earth: 'Übergangszeit · Erde',
      metal: 'Herbst · Metall',
      water: 'Winter · Wasser',
    },
    wangGuidance: (el) => `Die ${el}-Energie erreicht ihren Höhepunkt; lenken Sie sie mit ruhigem Maß.`,
    xiangGuidance: 'Von der Jahreszeit gestützt: ideal für achtsames Atmen und sanfte Bewegung.',
    xiuGuidance: 'Regenerationsphase: bevorzugen Sie warmes Wasser und ruhige Erholung.',
    qiuGuidance: 'Energie zieht sich sanft zurück: bleiben Sie warm und essen Sie schlicht.',
    siGuidance: 'Tief ruhende Energie: Kräfte schonen und innere Stille pflegen.',
    resonanceSame: (lum, organ, el) => `✨ Element-Resonanz: ${lum} & ${organ} teilen die ${el}-Energie.`,
    resonanceNourish: (lum, organ) => `🌱 Nährender Fluss: ${lum} stärkt sanft ${organ}.`,
    resonanceGentle: (organ, lum) => `💧 Sanfter Fluss: ${organ} speist ${lum}; ruhig bleiben und trinken.`,
    resonanceBalance: '🪷 Ausgleichsphase: Tempo drosseln, sanft atmen und Überanstrengung meiden.',
    resonanceDefault: (lum, organ) => `${lum} verbindet sich mit ${organ}: ruhiges Atmen hält das Qi im Lot.`,
  },
  pt: {
    elements: { wood: 'Madeira', fire: 'Fogo', earth: 'Terra', metal: 'Metal', water: 'Água' },
    seasons: {
      wood: 'Primavera · Madeira',
      fire: 'Verão · Fogo',
      earth: 'Transição · Terra',
      metal: 'Outono · Metal',
      water: 'Inverno · Água',
    },
    wangGuidance: (el) => `A energia de ${el} atinge seu ápice; canalize-a com calma e moderação.`,
    xiangGuidance: 'Fase favorecida pela estação: ideal para respiração consciente e movimento leve.',
    xiuGuidance: 'Fase de recolhimento nutritivo: priorize hidratação morna e descanso sereno.',
    qiuGuidance: 'Energia voltada para dentro: mantenha-se aquecido e faça refeições simples.',
    siGuidance: 'Energia em repouso profundo: conserve o vigor e priorize a quietude.',
    resonanceSame: (lum, organ, el) => `✨ Ressonância Elemental: ${lum} e ${organ} compartilham a energia ${el}.`,
    resonanceNourish: (lum, organ) => `🌱 Fluxo Nutritivo: ${lum} fortalece ${organ} com suavidade.`,
    resonanceGentle: (organ, lum) => `💧 Fluxo Suave: ${organ} alimenta ${lum}; hidrate-se com serenidade.`,
    resonanceBalance: '🪷 Fase de Equilíbrio: desacelere, respire suave e evite excessos.',
    resonanceDefault: (lum, organ) => `${lum} alinha-se a ${organ}: a respiração estável equilibra o qi.`,
  },
  it: {
    elements: { wood: 'Legno', fire: 'Fuoco', earth: 'Terra', metal: 'Metallo', water: 'Acqua' },
    seasons: {
      wood: 'Primavera · Legno',
      fire: 'Estate · Fuoco',
      earth: 'Transizione · Terra',
      metal: 'Autunno · Metallo',
      water: 'Inverno · Acqua',
    },
    wangGuidance: (el) => `L’energia ${el} raggiunge il culmine; incanalala con calma e misura.`,
    xiangGuidance: 'Fase sostenuta dalla stagione: ideale per respiro consapevole e movimento dolce.',
    xiuGuidance: 'Fase rigenerante: prediligi idratazione tiepida e riposo silenzioso.',
    qiuGuidance: 'Energia rivolta all’interno: resta al caldo e scegli pasti semplici.',
    siGuidance: 'Energia in quiete profonda: risparmia le forze e coltiva la calma.',
    resonanceSame: (lum, organ, el) => `✨ Risonanza Elementale: ${lum} e ${organ} condividono l’energia ${el}.`,
    resonanceNourish: (lum, organ) => `🌱 Flusso Nutriente: ${lum} sostiene dolcemente ${organ}.`,
    resonanceGentle: (organ, lum) => `💧 Flusso Dolce: ${organ} alimenta ${lum}; idratati con calma.`,
    resonanceBalance: '🪷 Fase di Equilibrio: rallenta, respira dolcemente ed evita sforzi eccessivi.',
    resonanceDefault: (lum, organ) => `${lum} si armonizza con ${organ}: un respiro costante bilancia il qi.`,
  },
  ru: {
    elements: { wood: 'Дерево', fire: 'Огонь', earth: 'Земля', metal: 'Металл', water: 'Вода' },
    seasons: {
      wood: 'Весна · Дерево',
      fire: 'Лето · Огонь',
      earth: 'Межсезонье · Земля',
      metal: 'Осень · Металл',
      water: 'Зима · Вода',
    },
    wangGuidance: (el) => `Энергия стихии «${el}» на пике; направляйте её спокойно и умеренно.`,
    xiangGuidance: 'Фаза поддержки сезона: идеально для осознанного дыхания и плавного движения.',
    xiuGuidance: 'Восстановительный период: отдайте предпочтение тёплой воде и тихому отдыху.',
    qiuGuidance: 'Энергия обращается внутрь: берегите тепло и придерживайтесь простой пищи.',
    siGuidance: 'Глубокий покой: экономьте силы и сохраняйте внутреннее равновесие.',
    resonanceSame: (lum, organ, el) => `✨ Резонанс стихий: ${lum} и ${organ} объединяет стихия «${el}».`,
    resonanceNourish: (lum, organ) => `🌱 Питающий поток: ${lum} мягко укрепляет ${organ}.`,
    resonanceGentle: (organ, lum) => `💧 Мягкий обмен: ${organ} питает ${lum}; пейте тёплую воду и сохраняйте покой.`,
    resonanceBalance: '🪷 Фаза баланса: замедлите темп, дышите глубже и избегайте перегрузок.',
    resonanceDefault: (lum, organ) => `${lum} согласуется с ${organ}: ровное дыхание уравновешивает ци.`,
  },
  ar: {
    elements: { wood: 'الخشب', fire: 'النار', earth: 'الأرض', metal: 'المعدن', water: 'الماء' },
    seasons: {
      wood: 'الربيع · الخشب',
      fire: 'الصيف · النار',
      earth: 'التحول الموسمي · الأرض',
      metal: 'الخريف · المعدن',
      water: 'الشتاء · الماء',
    },
    wangGuidance: (el) => `تبلغ طاقة عنصر ${el} ذروتها الآن؛ وجّهها بهدوء واعتدال.`,
    xiangGuidance: 'مرحلة مدعومة بالموسم: مثالية للتنفس الواعي والحركة اللطيفة.',
    xiuGuidance: 'مرحلة استعادة وتغذية: احرص على الماء الدافئ والراحة الهادئة.',
    qiuGuidance: 'تتجه الطاقة نحو الداخل: حافظ على دفء جسمك وبساطة وجباتك.',
    siGuidance: 'طاقة ساكنة عميقة: وفّر جهدك واجعل الأولوية للهدوء والسكينة.',
    resonanceSame: (lum, organ, el) => `✨ تناغم العناصر: يشترك ${lum} و${organ} في طاقة ${el}.`,
    resonanceNourish: (lum, organ) => `🌱 تدفق مغذٍ: يمدّ ${lum} ${organ} بالحيوية واللطف.`,
    resonanceGentle: (organ, lum) => `💧 تدفق لطيف: يغذي ${organ} طاقة ${lum}؛ داوم على الترطيب والهدوء.`,
    resonanceBalance: '🪷 مرحلة التوازن: خفّف الإيقاع وتنفّس بعمق وتجنب الإجهاد.',
    resonanceDefault: (lum, organ) => `يتناغم ${lum} مع ${organ}: التنفس المتزن يحفظ توازن التشي.`,
  },
  hi: {
    elements: { wood: 'काष्ठ (वुड)', fire: 'अग्नि', earth: 'पृथ्वी', metal: 'धातु', water: 'जल' },
    seasons: {
      wood: 'वसंत · काष्ठ',
      fire: 'ग्रीष्म · अग्नि',
      earth: 'ऋतु संधि · पृथ्वी',
      metal: 'शरद · धातु',
      water: 'शिशिर · जल',
    },
    wangGuidance: (el) => `${el} तत्व की ऊर्जा शिखर पर है; इसे शांत और संतुलित ढंग से प्रवाहित करें।`,
    xiangGuidance: 'ऋतु द्वारा पोषित चरण: सजग प्राणायाम और सहज गति के लिए उत्तम समय।',
    xiuGuidance: 'पोषण व विश्राम की अवस्था: गुनगुने जल और शांत आराम को प्राथमिकता दें।',
    qiuGuidance: 'ऊर्जा भीतर सिमट रही है: शरीर को गर्म रखें और सादा भोजन चुनें।',
    siGuidance: 'गहन विश्रांति की अवस्था: ऊर्जा संचित रखें और मानसिक शांति को प्राथमिकता दें।',
    resonanceSame: (lum, organ, el) => `✨ तत्व अनुनाद: ${lum} और ${organ} दोनों में ${el} ऊर्जा समान है।`,
    resonanceNourish: (lum, organ) => `🌱 पोषक प्रवाह: ${lum} सौम्यता से ${organ} का पोषण करता है।`,
    resonanceGentle: (organ, lum) => `💧 सौम्य प्रवाह: ${organ}, ${lum} को ऊर्जा देता है; जल पिएँ और शांत रहें।`,
    resonanceBalance: '🪷 संतुलन चरण: गति धीमी करें, गहरा श्वास लें और अधिक श्रम से बचें।',
    resonanceDefault: (lum, organ) => `${lum} और ${organ} का लयबद्ध मेल: स्थिर श्वास से प्राण संतुलित रहता है।`,
  },
  th: {
    elements: { wood: 'ธาตุไม้', fire: 'ธาตุไฟ', earth: 'ธาตุดิน', metal: 'ธาตุทอง', water: 'ธาตุน้ำ' },
    seasons: {
      wood: 'ฤดูใบไม้ผลิ · ธาตุไม้',
      fire: 'ฤดูร้อน · ธาตุไฟ',
      earth: 'ช่วงเปลี่ยนฤดู · ธาตุดิน',
      metal: 'ฤดูใบไม้ร่วง · ธาตุทอง',
      water: 'ฤดูหนาว · ธาตุน้ำ',
    },
    wangGuidance: (el) => `พลัง${el}รุ่งเรืองเต็มที่ ควรประคองใช้อย่างสงบและพอดี ไม่หักโหม`,
    xiangGuidance: 'ระยะได้แรงเกื้อหนุนจากฤดูกาล เหมาะกับการฝึกหายใจมีสติและเคลื่อนไหวเบาๆ',
    xiuGuidance: 'ระยะพักฟื้นบำรุงพลัง ควรจิบน้ำอุ่นและพักผ่อนอย่างสงบ',
    qiuGuidance: 'พลังเริ่มสงบเข้าสู่ภายใน ควรรักษาความอบอุ่นและรับประทานอาหารเรียบง่าย',
    siGuidance: 'พลังสงบนิ่งลึกล้ำ ถนอมเรี่ยวแรงและให้ความสำคัญกับความสงบใจ',
    resonanceSame: (lum, organ, el) => `✨ พลังธาตุสอดคล้อง: ${lum} และ${organ}ร่วม${el}เดียวกันอย่างลงตัว`,
    resonanceNourish: (lum, organ) => `🌱 พลังเกื้อหนุน: ${lum}ช่วยบำรุง${organ}อย่างอ่อนโยน`,
    resonanceGentle: (organ, lum) => `💧 พลังหมุนเวียนละมุน: ${organ}หล่อเลี้ยง${lum} จิบน้ำอุ่นและตั้งจิตให้สงบ`,
    resonanceBalance: '🪷 ช่วงปรับสมดุล: ชะลอจังหวะ ผ่อนลมหายใจลึกๆ และเลี่ยงการใช้แรงเกินตัว',
    resonanceDefault: (lum, organ) => `${lum}สอดประสานกับ${organ}: ลมหายใจที่มั่นคงช่วยให้ชี่สมดุล`,
  },
  vi: {
    elements: { wood: 'Mộc', fire: 'Hỏa', earth: 'Thổ', metal: 'Kim', water: 'Thủy' },
    seasons: {
      wood: 'Mùa Xuân · Mộc',
      fire: 'Mùa Hạ · Hỏa',
      earth: 'Giao Mùa · Thổ',
      metal: 'Mùa Thu · Kim',
      water: 'Mùa Đông · Thủy',
    },
    wangGuidance: (el) => `Khí hành ${el} đang vượng cực; hãy điều hòa ôn tồn, tránh quá sức.`,
    xiangGuidance: 'Giai đoạn được tiết trời tương trợ: rất hợp hít thở chánh niệm và vận động nhẹ.',
    xiuGuidance: 'Giai đoạn tĩnh dưỡng hồi phục: ưu tiên nước ấm và nghỉ ngơi yên tĩnh.',
    qiuGuidance: 'Khí thu liễm vào trong: giữ ấm cơ thể và ăn uống thanh đạm.',
    siGuidance: 'Năng lượng ẩn tàng sâu lắng: giữ gìn nguyên khí và ưu tiên sự tĩnh tại.',
    resonanceSame: (lum, organ, el) => `✨ Cộng hưởng ngũ hành: ${lum} và ${organ} cùng mang khí ${el}.`,
    resonanceNourish: (lum, organ) => `🌱 Dòng tương sinh: ${lum} dịu dàng nuôi dưỡng ${organ}.`,
    resonanceGentle: (organ, lum) => `💧 Dòng điều hòa: ${organ} bổ trợ ${lum}; giữ đủ nước ấm và an tĩnh.`,
    resonanceBalance: '🪷 Nhịp cân bằng: chậm lại, thở sâu êm dịu và tránh lao lực.',
    resonanceDefault: (lum, organ) => `${lum} hòa nhịp cùng ${organ}: hơi thở đều giúp khí huyết cân bằng.`,
  },
  id: {
    elements: { wood: 'Kayu', fire: 'Api', earth: 'Tanah', metal: 'Logam', water: 'Air' },
    seasons: {
      wood: 'Musim Semi · Kayu',
      fire: 'Musim Panas · Api',
      earth: 'Peralihan Musim · Tanah',
      metal: 'Musim Gugur · Logam',
      water: 'Musim Dingin · Air',
    },
    wangGuidance: (el) => `Energi ${el} memuncak jernih; salurkan dengan tenang dan tidak berlebihan.`,
    xiangGuidance: 'Didukung musim: ideal untuk latihan napas sadar dan gerak lembut.',
    xiuGuidance: 'Fase pemulihan: utamakan hidrasi air hangat dan istirahat tenang.',
    qiuGuidance: 'Energi berbalik ke dalam: jaga kehangatan tubuh dan pilih makan sederhana.',
    siGuidance: 'Energi mengendap dalam keheningan: hemat tenaga dan utamakan ketenangan.',
    resonanceSame: (lum, organ, el) => `✨ Resonansi Unsur: ${lum} dan ${organ} berbagi energi ${el}.`,
    resonanceNourish: (lum, organ) => `🌱 Aliran Menyehatkan: ${lum} menutrisi ${organ} dengan lembut.`,
    resonanceGentle: (organ, lum) => `💧 Aliran Lembut: ${organ} menopang ${lum}; jaga hidrasi dan ketenangan.`,
    resonanceBalance: '🪷 Fase Keseimbangan: perlambat ritme, bernapas lembut, hindari kelelahan.',
    resonanceDefault: (lum, organ) => `${lum} selaras dengan ${organ}: napas teratur menyeimbangkan qi.`,
    luminaryShort: {
      sun: 'Matahari',
      moon: 'Bulan',
      wood: 'Jupiter (Kayu)',
      fire: 'Mars (Api)',
      earth: 'Saturnus (Tanah)',
      metal: 'Venus (Logam)',
      water: 'Merkurius (Air)',
    },
    organNames: {
      'Gallbladder Meridian': 'Meridian Kandung Empedu',
      'Liver Meridian': 'Meridian Hati',
      'Lung Meridian': 'Meridian Paru-paru',
      'Large Intestine Meridian': 'Meridian Usus Besar',
      'Stomach Meridian': 'Meridian Lambung',
      'Spleen Meridian': 'Meridian Limpa',
      'Heart Meridian': 'Meridian Jantung',
      'Small Intestine Meridian': 'Meridian Usus Kecil',
      'Bladder Meridian': 'Meridian Kandung Kemih',
      'Kidney Meridian': 'Meridian Ginjal',
      'Pericardium Meridian': 'Meridian Perikardium',
      'Triple Burner Meridian': 'Meridian Tri-Pemanas (San Jiao)',
    },
  },
};

function resolveQiZhengLocaleKey(language: Language | string): QiZhengLocaleKey | null {
  if (isSpanishLanguage(language)) return 'es';
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const normalized = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(QIZHENG_I18N, normalized)
    ? (normalized as QiZhengLocaleKey)
    : null;
}

const LUMINARY_ORDER: readonly LuminaryId[] = [
  'sun',
  'moon',
  'wood',
  'fire',
  'earth',
  'metal',
  'water',
] as const;

export const QIZHENG_LUMINARY_SHORT_I18N: Record<
  'en' | QiZhengLocaleKey,
  Record<LuminaryId, string>
> = {
  en: {
    sun: 'Sun',
    moon: 'Moon',
    wood: 'Wood',
    fire: 'Fire',
    earth: 'Earth',
    metal: 'Metal',
    water: 'Water',
  },
  es: {
    sun: 'Sol',
    moon: 'Luna',
    wood: 'Madera',
    fire: 'Fuego',
    earth: 'Tierra',
    metal: 'Metal',
    water: 'Agua',
  },
  ja: {
    sun: '太陽',
    moon: '太陰',
    wood: '木',
    fire: '火',
    earth: '土',
    metal: '金',
    water: '水',
  },
  ko: {
    sun: '태양',
    moon: '태음',
    wood: '목',
    fire: '화',
    earth: '토',
    metal: '금',
    water: '수',
  },
  fr: {
    sun: 'Soleil',
    moon: 'Lune',
    wood: 'Bois',
    fire: 'Feu',
    earth: 'Terre',
    metal: 'Métal',
    water: 'Eau',
  },
  de: {
    sun: 'Sonne',
    moon: 'Mond',
    wood: 'Holz',
    fire: 'Feuer',
    earth: 'Erde',
    metal: 'Metall',
    water: 'Wasser',
  },
  pt: {
    sun: 'Sol',
    moon: 'Lua',
    wood: 'Madeira',
    fire: 'Fogo',
    earth: 'Terra',
    metal: 'Metal',
    water: 'Água',
  },
  it: {
    sun: 'Sole',
    moon: 'Luna',
    wood: 'Legno',
    fire: 'Fuoco',
    earth: 'Terra',
    metal: 'Metallo',
    water: 'Acqua',
  },
  ru: {
    sun: 'Солнце',
    moon: 'Луна',
    wood: 'Дерево',
    fire: 'Огонь',
    earth: 'Земля',
    metal: 'Металл',
    water: 'Вода',
  },
  ar: {
    sun: 'الشمس',
    moon: 'القمر',
    wood: 'الخشب',
    fire: 'النار',
    earth: 'الأرض',
    metal: 'المعدن',
    water: 'الماء',
  },
  hi: {
    sun: 'सूर्य',
    moon: 'चंद्र',
    wood: 'काष्ठ',
    fire: 'अग्नि',
    earth: 'पृथ्वी',
    metal: 'धातु',
    water: 'जल',
  },
  th: {
    sun: 'อาทิตย์',
    moon: 'จันทร์',
    wood: 'ไม้',
    fire: 'ไฟ',
    earth: 'ดิน',
    metal: 'ทอง',
    water: 'น้ำ',
  },
  vi: {
    sun: 'Nhật',
    moon: 'Nguyệt',
    wood: 'Mộc',
    fire: 'Hỏa',
    earth: 'Thổ',
    metal: 'Kim',
    water: 'Thủy',
  },
  id: {
    sun: 'Matahari',
    moon: 'Bulan',
    wood: 'Kayu',
    fire: 'Api',
    earth: 'Tanah',
    metal: 'Logam',
    water: 'Air',
  },
};

/**
 * Localizes a QiZheng Seven-Luminary short label across all 16 locales without
 * falling back to UI phrasebook homographs such as Japanese "Water" -> "水分".
 */
export function localizeQiZhengLuminaryShort(
  luminary: LuminaryId | Pick<LuminaryMeta, 'id' | 'shortZh' | 'shortEn'>,
  language: Language | string
): string {
  const meta =
    typeof luminary === 'string'
      ? SEVEN_LUMINARIES[luminary] ?? SEVEN_LUMINARIES.sun
      : luminary;
  if (isTraditionalChineseLanguage(language)) {
    return toZhHantQiZhengText(meta.shortZh);
  }
  if (isChineseLanguage(language)) {
    return meta.shortZh;
  }
  const key = resolveQiZhengLocaleKey(language);
  if (key) {
    return QIZHENG_LUMINARY_SHORT_I18N[key][meta.id] ?? meta.shortEn;
  }
  return QIZHENG_LUMINARY_SHORT_I18N.en[meta.id] ?? meta.shortEn;
}

/**
 * Formats the 7-Luminary glyph legend strip (日 ... · 月 ... · ... · 水 ...)
 * for non-Chinese locales while avoiding phrasebook homographs.
 */
export function localizeQiZhengGlyphLegend(language: Language | string): string {
  return LUMINARY_ORDER.map((id) => {
    const meta = SEVEN_LUMINARIES[id];
    return `${meta.glyph} ${localizeQiZhengLuminaryShort(meta, language)}`;
  }).join(' · ');
}

export function localizeQiZhengSeasonLabel(
  snapshot: Pick<QiZhengHourSnapshot, 'seasonElement' | 'seasonLabelZh' | 'seasonLabelEn'>,
  language: Language | string
): string {
  if (isTraditionalChineseLanguage(language)) {
    return toZhHantQiZhengText(snapshot.seasonLabelZh);
  }
  if (isChineseLanguage(language)) {
    return snapshot.seasonLabelZh;
  }
  const key = resolveQiZhengLocaleKey(language);
  if (key) {
    return QIZHENG_I18N[key].seasons[snapshot.seasonElement] ?? snapshot.seasonLabelEn;
  }
  return snapshot.seasonLabelEn;
}

export function localizeQiZhengWangXiangGuidance(
  snapshot: Pick<QiZhengHourSnapshot, 'luminary' | 'wangXiang'>,
  language: Language | string
): string {
  if (isTraditionalChineseLanguage(language)) {
    return toZhHantQiZhengText(snapshot.wangXiang.guidanceZh);
  }
  if (isChineseLanguage(language)) {
    return snapshot.wangXiang.guidanceZh;
  }
  const key = resolveQiZhengLocaleKey(language);
  if (key) {
    const copy = QIZHENG_I18N[key];
    switch (snapshot.wangXiang.state) {
      case 'wang':
        return copy.wangGuidance(copy.elements[snapshot.luminary.element]);
      case 'xiang':
        return copy.xiangGuidance;
      case 'xiu':
        return copy.xiuGuidance;
      case 'qiu':
        return copy.qiuGuidance;
      case 'si':
      default:
        return copy.siGuidance;
    }
  }
  return snapshot.wangXiang.guidanceEn;
}

export function localizeQiZhengResonance(
  snapshot: Pick<QiZhengHourSnapshot, 'luminary' | 'meridian' | 'resonanceZh' | 'resonanceEn'>,
  language: Language | string
): string {
  if (isTraditionalChineseLanguage(language)) {
    return toZhHantQiZhengText(snapshot.resonanceZh);
  }
  if (isChineseLanguage(language)) {
    return snapshot.resonanceZh;
  }
  const key = resolveQiZhengLocaleKey(language);
  if (key) {
    const copy = QIZHENG_I18N[key];
    const lumLabel =
      copy.luminaryShort?.[snapshot.luminary.id] ??
      localizeQiZhengLuminaryShort(snapshot.luminary, language);
    const organLabel =
      copy.organNames?.[snapshot.meridian.organEn] ?? tx(language, snapshot.meridian.organEn);
    const lumEl = snapshot.luminary.element;
    const merEl = snapshot.meridian.element;
    if (lumEl === merEl) {
      return copy.resonanceSame(lumLabel, organLabel, copy.elements[lumEl]);
    }
    if (SHENG_MAP[lumEl] === merEl) {
      return copy.resonanceNourish(lumLabel, organLabel);
    }
    if (SHENG_MAP[merEl] === lumEl) {
      return copy.resonanceGentle(organLabel, lumLabel);
    }
    if (KE_MAP[lumEl] === merEl || KE_MAP[merEl] === lumEl) {
      return copy.resonanceBalance;
    }
    return copy.resonanceDefault(lumLabel, organLabel);
  }
  return snapshot.resonanceEn;
}
