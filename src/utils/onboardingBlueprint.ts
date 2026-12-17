import type { FastingGoal, FastingTier, OnboardingChallenge } from '../types';
import { FASTING_TIERS } from './fastingRhythm';

export interface ChallengeMeta {
  id: OnboardingChallenge;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  descZh: string;
  descEn: string;
  descEs: string;
  strategyZh: string;
  strategyEn: string;
  strategyEs: string;
}

export const ONBOARDING_CHALLENGES: ChallengeMeta[] = [
  {
    id: 'late_cravings',
    icon: '🌙',
    titleZh: '晚间嘴馋 / 夜宵诱惑',
    titleEn: 'Late-Night Cravings',
    titleEs: 'Antojos Nocturnos',
    descZh: '晚上 8 点后最容易因为习惯或情绪想吃东西',
    descEn: 'Hardest window is after 8 PM due to habit or stress snacking',
    descEs: 'El momento más difícil llega tras las 20:00 por hábito o estrés',
    strategyZh: '第 1 周优先在止食前补足 30g 蛋白，并在欲念高峰前 15 分钟启用 3 分钟呼吸抗饿。',
    strategyEn: 'Week 1 anchors 30g pre-fast protein and triggers a 3-min Craving Rescue breath before peak hours.',
    strategyEs: 'Semana 1 asegura 30g de proteína previa y activa respiración de 3 min antes del pico nocturno.',
  },
  {
    id: 'afternoon_slump',
    icon: '🫠',
    titleZh: '下午昏沉 / 精力波动',
    titleEn: 'Afternoon Energy Dip',
    titleEs: 'Bajón de Energía Vespertino',
    descZh: '午后犯困注意力下降，容易靠甜食咖啡续命',
    descEn: 'Post-lunch fog or 3 PM crashes trigger sugary pick-me-ups',
    descEs: 'El sopor después de comer dispara ganas de café dulce o snacks',
    strategyZh: '午餐采用慢碳+高蛋白盘，减少精制糖飙升；第 2 周起午后清晰度将明显拉升。',
    strategyEn: 'Swap heavy refined lunch carbs for slow fuel so afternoon clarity rebounds by Week 2.',
    strategyEs: 'Cambia carbohidratos refinados por comida limpia para recuperar claridad en la Semana 2.',
  },
  {
    id: 'consistency',
    icon: '📆',
    titleZh: '三分钟热度 / 难以坚持',
    titleEn: 'Staying Consistent',
    titleEs: 'Mantener Constancia',
    descZh: '经常忙碌聚餐或出差一断就放弃整个计划',
    descEn: 'Social dinners or busy days often derail the whole streak',
    descEs: 'Cenas sociales o viajes suelen romper toda la racha semanal',
    strategyZh: '启用「5 天守戒 + 2 天宽松」与连胜豁免券，一次破戒不归零，28 天自然形成习惯。',
    strategyEn: 'Use a 5-on / 2-flex schedule plus Pause Passes so one social dinner never erases your progress.',
    strategyEs: 'Usa 5 días fijos y 2 flexibles con Pase de Pausa para que una cena no borre tu avance.',
  },
  {
    id: 'sleep_stress',
    icon: '🪷',
    titleZh: '晚睡焦虑 / 入睡困难',
    titleEn: 'Sleep & Evening Stress',
    titleEs: 'Sueño y Estrés Nocturno',
    descZh: '吃太晚胃胀难眠，压力大时总想靠吃东西解压',
    descEn: 'Late dinners disrupt deep sleep and stress drives comfort eating',
    descEs: 'Cenar tarde afecta el descanso y el estrés empuja a picar',
    strategyZh: '提前封斋让胃气在睡前彻底归位，搭配 5 分钟古刹晚钟静坐平稳皮质醇。',
    strategyEn: 'Earlier kitchen closure settles digestion before bed while 5-min chime breathing calms cortisol.',
    strategyEs: 'Cerrar cocina temprano calma la digestión y 5 min de meditación suavizan el estrés.',
  },
];

export interface AdaptationPoint {
  week: 1 | 2 | 3 | 4;
  labelZh: string;
  labelEn: string;
  labelEs: string;
  readinessPct: number;
  comfortPct: number;
}

export interface BlueprintTimeSlot {
  time: string;
  icon: string;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  detailZh: string;
  detailEn: string;
  detailEs: string;
}

export interface Blueprint28Day {
  challengeMeta: ChallengeMeta;
  tierSummaryZh: string;
  tierSummaryEn: string;
  tierSummaryEs: string;
  dailySchedule: BlueprintTimeSlot[];
  adaptationCurve: AdaptationPoint[];
  strategyZh: string;
  strategyEn: string;
  strategyEs: string;
  expectedOutcomeZh: string;
  expectedOutcomeEn: string;
  expectedOutcomeEs: string;
}

function formatHourClock(hour: number): string {
  const safeHour = Number.isFinite(hour) ? Math.round(hour) : 0;
  const safe = ((safeHour % 24) + 24) % 24;
  return `${String(safe).padStart(2, '0')}:00`;
}

/**
 * Generates an on-device personalized 28-day fasting adaptation blueprint from the user's
 * goal, tier rhythm, and biggest hurdle—free for every new user right inside Step 4.
 */
export function buildOnboardingBlueprint(params: {
  fastingGoal: FastingGoal;
  fastingTier: FastingTier;
  challenge?: OnboardingChallenge;
  traditionalMode?: boolean;
}): Blueprint28Day {
  const tierConfig =
    params?.fastingTier && Object.prototype.hasOwnProperty.call(FASTING_TIERS, params.fastingTier)
      ? FASTING_TIERS[params.fastingTier]
      : FASTING_TIERS.beginner;
  const challengeId: OnboardingChallenge = params?.challenge || 'late_cravings';
  const challengeMeta =
    ONBOARDING_CHALLENGES.find((item) => item.id === challengeId) || ONBOARDING_CHALLENGES[0];

  const cutoffClock = formatHourClock(tierConfig.cutoffHour);
  const openClock = formatHourClock((tierConfig.cutoffHour + tierConfig.fastingHours) % 24);
  const preFastSnackClock = formatHourClock((tierConfig.cutoffHour - 1 + 24) % 24);

  const curveOffset = challengeId === 'consistency' ? -4 : challengeId === 'sleep_stress' ? 2 : 0;
  const adaptationCurve: AdaptationPoint[] = [
    {
      week: 1,
      labelZh: '第1周·启程',
      labelEn: 'W1 Reset',
      labelEs: 'S1 Inicio',
      readinessPct: Math.max(38, 45 + curveOffset),
      comfortPct: 42,
    },
    {
      week: 2,
      labelZh: '第2周·减馋',
      labelEn: 'W2 Calm',
      labelEs: 'S2 Calma',
      readinessPct: Math.max(58, 66 + curveOffset),
      comfortPct: 68,
    },
    {
      week: 3,
      labelZh: '第3周·轻盈',
      labelEn: 'W3 Flow',
      labelEs: 'S3 Fluidez',
      readinessPct: Math.max(78, 84 + curveOffset),
      comfortPct: 85,
    },
    {
      week: 4,
      labelZh: '第4周·稳固',
      labelEn: 'W4 Habit',
      labelEs: 'S4 Hábito',
      readinessPct: 95,
      comfortPct: 94,
    },
  ];

  const dailySchedule: BlueprintTimeSlot[] = [
    {
      time: openClock,
      icon: '🥣',
      titleZh: '温和开斋复食',
      titleEn: 'Gentle Fast Break',
      titleEs: 'Apertura Suave',
      detailZh: '温水 + 高蛋白轻食唤醒肠胃',
      detailEn: 'Warm water plus lean protein breakfast',
      detailEs: 'Agua tibia y proteína ligera',
    },
    {
      time: preFastSnackClock,
      icon: '🐟',
      titleZh: '封斋前饱腹打底',
      titleEn: 'Pre-Fast Anchor Meal',
      titleEs: 'Comida de Anclaje',
      detailZh: '优质蛋白 + 粗粮，扛住晚间空腹',
      detailEn: 'Protein + fiber to steady evening blood sugar',
      detailEs: 'Proteína y fibra para estabilidad nocturna',
    },
    {
      time: cutoffClock,
      icon: '🧭',
      titleZh: `准时止食 (${tierConfig.ratio})`,
      titleEn: `Kitchen Closed (${tierConfig.fastingHours}h Fast)`,
      titleEs: `Cierre (${tierConfig.fastingHours}h Ayuno)`,
      detailZh: '开启计时，无糖温水/清茶润喉',
      detailEn: 'Start timer with water or unsweetened tea',
      detailEs: 'Inicia reloj con agua o té sin azúcar',
    },
    {
      time: '21:15',
      icon: '🪷',
      titleZh: '晚间静心收尾',
      titleEn: 'Evening Wind-Down',
      titleEs: 'Calma Nocturna',
      detailZh: '3 分钟呼吸引导 + 今日状态打卡',
      detailEn: '3-min breath wave plus quick check-in',
      detailEs: 'Respiración de 3 min y registro rápido',
    },
  ];

  const outcomeByGoal: Record<
    FastingGoal,
    { zh: string; en: string; es: string }
  > = {
    weight_loss: {
      zh: '28 天建立稳定燃脂窗口，晚间胀气与暴食显著下降',
      en: 'Steady 28-day fat-burn rhythm with noticeably fewer late-night binges',
      es: 'Ritmo estable de 28 días con menos antojos y mejor ligereza',
    },
    gut_sleep: {
      zh: '夜间脾胃彻底减负，晨起清醒度与深度睡眠同步提升',
      en: 'Restorative overnight gut rest driving deeper sleep and sharper mornings',
      es: 'Descanso digestivo nocturno con sueño profundo y mañanas más lúcidas',
    },
    mindful_discipline: {
      zh: '以温和节奏替代硬扛，在忙碌日程里养成可控秩序感',
      en: 'Replace willpower battles with calm, repeatable daily structure',
      es: 'Sustituye la fuerza de voluntad por estructura diaria serena',
    },
    traditional_practice: {
      zh: '顺应「朝食暮止」作息，夜卧安稳、清气自生',
      en: 'Align eating with daylight for deeper sleep and quiet daytime clarity',
      es: 'Alinea tus comidas con la luz del día para dormir mejor y sentir calma',
    },
  };

  const outcome =
    params?.fastingGoal && Object.prototype.hasOwnProperty.call(outcomeByGoal, params.fastingGoal)
      ? outcomeByGoal[params.fastingGoal]
      : outcomeByGoal.gut_sleep;

  return {
    challengeMeta,
    tierSummaryZh: `${cutoffClock} 止食 · ${tierConfig.fastingHours}h 净空`,
    tierSummaryEn: `${cutoffClock} Cutoff · ${tierConfig.fastingHours}h Fast`,
    tierSummaryEs: `Cierre ${cutoffClock} · ${tierConfig.fastingHours}h Ayuno`,
    dailySchedule,
    adaptationCurve,
    strategyZh: challengeMeta.strategyZh,
    strategyEn: challengeMeta.strategyEn,
    strategyEs: challengeMeta.strategyEs,
    expectedOutcomeZh: outcome.zh,
    expectedOutcomeEn: outcome.en,
    expectedOutcomeEs: outcome.es,
  };
}

const ONBOARDING_HANT_CHAR_MAP: Record<string, string> = {
  '与': '與', '东': '東', '个': '個', '为': '為', '习': '習', '优': '優', '养': '養', '净': '淨',
  '准': '準', '减': '減', '划': '劃', '刹': '剎', '动': '動', '压': '壓', '后': '後', '启': '啟', '唤': '喚',
  '坚': '堅', '复': '復', '导': '導', '将': '將', '并': '並', '应': '應', '开': '開', '归': '歸',
  '态': '態', '总': '總', '惯': '慣', '斋': '齋', '断': '斷', '无': '無', '时': '時', '显': '顯', '松': '鬆',
  '温': '溫', '点': '點', '热': '熱', '盘': '盤', '稳': '穩', '粮': '糧', '经': '經', '绪': '緒',
  '续': '續', '肠': '腸', '胀': '脹', '胜': '勝', '节': '節', '虑': '慮', '补': '補', '计': '計',
  '让': '讓', '诱': '誘', '负': '負', '质': '質', '轻': '輕', '连': '連', '里': '裡', '钟': '鐘',
  '间': '間', '难': '難', '静': '靜', '顺': '順', '飙': '飆', '饱': '飽', '饿': '餓', '馋': '饞',
};

/**
 * Converts 28-Day Onboarding Blueprint challenge titles, timeline slots,
 * strategies, and expected outcomes to Traditional Chinese cleanly.
 */
export function toZhHantOnboardingText(input: string): string {
  if (!input) return input;
  let out = '';
  for (const ch of input) {
    out += ONBOARDING_HANT_CHAR_MAP[ch] ?? ch;
  }
  return out;
}
