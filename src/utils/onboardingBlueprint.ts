import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import type { FastingGoal, FastingTier, OnboardingChallenge } from '../types';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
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
  fastingGoal?: FastingGoal;
  cutoffClock?: string;
  fastingHours?: number;
}

export interface LocalizedOnboardingBlueprint {
  tierSummary: string;
  adaptationCurve: Array<{
    week: 1 | 2 | 3 | 4;
    label: string;
    readinessPct: number;
    comfortPct: number;
  }>;
  dailySchedule: Array<{
    time: string;
    icon: string;
    title: string;
    detail: string;
  }>;
  strategy: string;
  expectedOutcome: string;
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

  const resolvedGoal: FastingGoal =
    params?.fastingGoal && Object.prototype.hasOwnProperty.call(outcomeByGoal, params.fastingGoal)
      ? params.fastingGoal
      : 'gut_sleep';
  const outcome = outcomeByGoal[resolvedGoal];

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
    fastingGoal: resolvedGoal,
    cutoffClock,
    fastingHours: tierConfig.fastingHours,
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

type BlueprintExtendedLocaleKey =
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

interface BlueprintDynamicCopyBundle {
  tierSummary: (cutoffClock: string, fastingHours: number) => string;
  kitchenClosedTitle: (fastingHours: number) => string;
  outcomes: Record<FastingGoal, string>;
  weekLabels?: [string, string, string, string];
  slotTitles?: [string, string, string];
  slotDetails?: [string, string, string, string];
  strategies?: Record<OnboardingChallenge, string>;
}

const BLUEPRINT_DYNAMIC_COPY: Record<BlueprintExtendedLocaleKey, BlueprintDynamicCopyBundle> = {
  ja: {
    tierSummary: (cutoffClock, fastingHours) => `${cutoffClock}で食事終了 · ${fastingHours}時間ファスティング`,
    kitchenClosedTitle: (fastingHours) => `食事の締め切り（${fastingHours}時間断食）`,
    outcomes: {
      weight_loss: '28日間で安定した脂肪燃焼リズムが定着し、夜間の食べ過ぎが大きく減ります',
      gut_sleep: '夜間に胃腸がしっかり休まり、深い睡眠とすっきりした目覚めにつながります',
      mindful_discipline: '意志力に頼らず、無理なく続けられる穏やかな毎日のリズムが整います',
      traditional_practice: '日の出とともに食べ日没で整えるリズムで、深い眠りと日中のおだやかな明晰さを育みます',
    },
  },
  ko: {
    tierSummary: (cutoffClock, fastingHours) => `${cutoffClock} 식사 마감 · ${fastingHours}시간 단식`,
    kitchenClosedTitle: (fastingHours) => `식사 종료 (${fastingHours}시간 단식)`,
    outcomes: {
      weight_loss: '28일 동안 안정적인 지방 연소 리듬을 다져 야식과 폭식을 뚜렷이 줄여 줍니다',
      gut_sleep: '밤사이 소화기가 온전히 쉬어 숙면과 상쾌한 아침 컨디션을 되찾아 줍니다',
      mindful_discipline: '억지 인내 대신 편안하고 꾸준히 이어가는 일상의 질서를 세워 줍니다',
      traditional_practice: '낮 시간 중심의 식사 리듬으로 깊은 밤 휴식과 맑은 낮 정신을 기릅니다',
    },
  },
  fr: {
    tierSummary: (cutoffClock, fastingHours) => `Clôture ${cutoffClock} · Jeûne ${fastingHours} h`,
    kitchenClosedTitle: (fastingHours) => `Cuisine fermée (jeûne de ${fastingHours} h)`,
    outcomes: {
      weight_loss: 'Un rythme stable sur 28 jours pour brûler les graisses et réduire les fringales du soir',
      gut_sleep: 'Repos digestif nocturne profond favorisant un meilleur sommeil et des matins plus clairs',
      mindful_discipline: 'Remplacez la lutte mentale par une structure quotidienne calme et durable',
      traditional_practice: 'Synchronisez les repas avec la lumière du jour pour un sommeil apaisé et l’esprit serein',
    },
  },
  de: {
    tierSummary: (cutoffClock, fastingHours) => `Essensende ${cutoffClock} · ${fastingHours} Std. Fasten`,
    kitchenClosedTitle: (fastingHours) => `Küche geschlossen (${fastingHours} Std. Fasten)`,
    outcomes: {
      weight_loss: 'Stabiler 28-Tage-Fettstoffwechsel mit spürbar weniger spätabendlichem Heißhunger',
      gut_sleep: 'Erholsame nächtliche Magenruhe für tieferen Schlaf und klarere Morgenstunden',
      mindful_discipline: 'Ersetzt reinen Willenskampf durch eine ruhige, verlässliche Tagesstruktur',
      traditional_practice: 'Einklang mit dem Tageslicht für erholsamen Schlaf und wache Gelassenheit',
    },
  },
  pt: {
    tierSummary: (cutoffClock, fastingHours) => `Corte às ${cutoffClock} · Jejum ${fastingHours}h`,
    kitchenClosedTitle: (fastingHours) => `Cozinha fechada (jejum de ${fastingHours}h)`,
    outcomes: {
      weight_loss: 'Ritmo estável de 28 dias com queima calórica contínua e menos excessos noturnos',
      gut_sleep: 'Descanso digestivo noturno restaurador para sono profundo e manhãs mais lúcidas',
      mindful_discipline: 'Troque o esforço de força de vontade por uma rotina diária serena e repetível',
      traditional_practice: 'Alinhe as refeições à luz do dia para noites tranquilas e clareza mental diurna',
    },
  },
  it: {
    tierSummary: (cutoffClock, fastingHours) => `Stop alle ${cutoffClock} · Digiuno ${fastingHours}h`,
    kitchenClosedTitle: (fastingHours) => `Cucina chiusa (digiuno di ${fastingHours}h)`,
    outcomes: {
      weight_loss: 'Ritmo costante in 28 giorni con netto calo degli attacchi di fame serali',
      gut_sleep: 'Riposo digestivo notturno rigenerante per un sonno profondo e risvegli lucidi',
      mindful_discipline: 'Sostituisci la forza di volontà con una struttura quotidiana calma e ripetibile',
      traditional_practice: 'Allinea i pasti alla luce del giorno per notti serene e mente limpida',
    },
  },
  ru: {
    tierSummary: (cutoffClock, fastingHours) => `Стоп в ${cutoffClock} · Пост ${fastingHours} ч`,
    kitchenClosedTitle: (fastingHours) => `Кухня закрыта (пост ${fastingHours} ч)`,
    outcomes: {
      weight_loss: 'Устойчивый 28-дневный ритм жиросжигания и заметно меньше поздних перекусов',
      gut_sleep: 'Полноценный ночной отдых пищеварения для глубокого сна и бодрого утра',
      mindful_discipline: 'Спокойный, повторяемый распорядок дня вместо изнуряющей борьбы с собой',
      traditional_practice: 'Согласуйте приёмы пищи со световым днём ради крепкого сна и ясности ума',
    },
  },
  ar: {
    tierSummary: (cutoffClock, fastingHours) => `توقف عند ${cutoffClock} · صيام ${fastingHours} ساعة`,
    kitchenClosedTitle: (fastingHours) => `إغلاق المطبخ (صيام ${fastingHours} ساعة)`,
    outcomes: {
      weight_loss: 'إيقاع ثابت لمدة 28 يوماً لحرق الدهون وتقليل الأكل العاطفي ليلاً بوضوح',
      gut_sleep: 'راحة هضمية ليلية عميقة تمنحك نوماً أهدأ وصباحاً أكثر صفاءً وتركيزاً',
      mindful_discipline: 'استبدل صراع الإرادة بنظام يومي هادئ يسهل الحفاظ عليه واستمراره',
      traditional_practice: 'مواءمة الوجبات مع ضوء النهار لنوم عميق وصفاء ذهني متزن طوال اليوم',
    },
  },
  hi: {
    tierSummary: (cutoffClock, fastingHours) => `${cutoffClock} भोजन विराम · ${fastingHours} घंटे उपवास`,
    kitchenClosedTitle: (fastingHours) => `रसोई विराम (${fastingHours} घंटे उपवास)`,
    outcomes: {
      weight_loss: '28 दिनों में स्थिर फैट-बर्न लय और देर रात अत्यधिक खाने में स्पष्ट कमी',
      gut_sleep: 'रात्रि में पाचन तंत्र को पूर्ण विश्राम, जिससे गहरी नींद व तरोताज़ा सुबह मिले',
      mindful_discipline: 'कठिन इच्छाशक्ति के बजाय शांत और सहज दैनिक अनुशासन का निर्माण',
      traditional_practice: 'दिन के उजाले संग भोजन का तालमेल — गहरी नींद और दिन में शांत स्पष्टता हेतु',
    },
  },
  th: {
    tierSummary: (cutoffClock, fastingHours) => `ปิดมื้อ ${cutoffClock} · งดอาหาร ${fastingHours} ชม.`,
    kitchenClosedTitle: (fastingHours) => `ปิดครัว (งดอาหาร ${fastingHours} ชม.)`,
    outcomes: {
      weight_loss: 'สร้างจังหวะเผาผลาญคงที่ใน 28 วัน ลดการกินจุบจิบยามค่ำคืนได้ชัดเจน',
      gut_sleep: 'พักระบบย่อยช่วงกลางคืนอย่างเต็มที่ ช่วยให้หลับลึกและตื่นเช้าอย่างสดใส',
      mindful_discipline: 'เปลี่ยนจากการฝืนใจเป็นกิจวัตรประจำวันที่สงบ ทำซ้ำได้จริงทุกวัน',
      traditional_practice: 'ปรับมื้ออาหารตามแสงตะวันเพื่อการนอนหลับลึกและจิตใจที่แจ่มใสตลอดวัน',
    },
  },
  vi: {
    tierSummary: (cutoffClock, fastingHours) => `Ngừng ăn ${cutoffClock} · Nhịn ${fastingHours} giờ`,
    kitchenClosedTitle: (fastingHours) => `Khóa bếp (Nhịn ${fastingHours} giờ)`,
    outcomes: {
      weight_loss: 'Nhịp đốt mỡ ổn định suốt 28 ngày, giảm rõ rệt cơn ăn bù lúc khuya',
      gut_sleep: 'Hệ tiêu hóa được nghỉ ngơi trọn vẹn ban đêm giúp ngủ sâu và sáng tỉnh táo',
      mindful_discipline: 'Thay thế sự gồng mình bằng nhịp sinh hoạt hằng ngày nhẹ nhàng, bền vững',
      traditional_practice: 'Thuận theo ánh sáng ban ngày cho giấc ngủ sâu và sự tĩnh tại minh mẫn',
    },
  },
  id: {
    tierSummary: (cutoffClock, fastingHours) => `Batas ${cutoffClock} · Puasa ${fastingHours}j`,
    kitchenClosedTitle: (fastingHours) => `Dapur Tutup (Puasa ${fastingHours}j)`,
    outcomes: {
      weight_loss: 'Ritme pembakaran lemak stabil 28 hari dengan penurunan nyata makan larut malam',
      gut_sleep: 'Istirahat cerna malam yang memulihkan untuk tidur lelap dan pagi lebih segar',
      mindful_discipline: 'Gantikan perang tekad dengan struktur harian yang tenang dan konsisten',
      traditional_practice: 'Selaraskan makan dengan cahaya siang untuk tidur nyenyak dan kejernihan batin',
    },
    weekLabels: ['M1 Mulai', 'M2 Tenang', 'M3 Mengalir', 'M4 Kebiasaan'],
    slotTitles: ['Buka Puasa Lembut', 'Makanan Penjangkar', 'Relaksasi Malam'],
    slotDetails: [
      'Air hangat dengan sarapan tinggi protein rendah lemak',
      'Protein + serat untuk menjaga kestabilan gula darah malam',
      'Mulai timer dengan air putih atau teh tawar hangat',
      'Gelombang napas 3 menit plus check-in singkat harian',
    ],
    strategies: {
      late_cravings:
        'Minggu 1 memastikan 30g protein sebelum puasa dan memicu napas 3 menit sebelum jam rawan mengidam.',
      afternoon_slump:
        'Ganti karbohidrat olahan siang dengan energi lambat agar kejernihan sore pulih di Minggu 2.',
      consistency:
        'Gunakan jadwal 5 hari tetap / 2 hari fleksibel plus Pause Pass agar satu jamuan tidak menghapus progres.',
      sleep_stress:
        'Menutup makan lebih awal menenangkan cerna sebelum tidur sementara lonceng 5 menit meredakan kortisol.',
    },
  },
};

export function localizeOnboardingBlueprint(
  blueprint: Blueprint28Day,
  language: Language | string
): LocalizedOnboardingBlueprint {
  if (isTraditionalChineseLanguage(language)) {
    return {
      tierSummary: toZhHantOnboardingText(blueprint.tierSummaryZh),
      adaptationCurve: blueprint.adaptationCurve.map((pt) => ({
        week: pt.week,
        label: toZhHantOnboardingText(pt.labelZh),
        readinessPct: pt.readinessPct,
        comfortPct: pt.comfortPct,
      })),
      dailySchedule: blueprint.dailySchedule.map((slot) => ({
        time: slot.time,
        icon: slot.icon,
        title: toZhHantOnboardingText(slot.titleZh),
        detail: toZhHantOnboardingText(slot.detailZh),
      })),
      strategy: toZhHantOnboardingText(blueprint.strategyZh),
      expectedOutcome: toZhHantOnboardingText(blueprint.expectedOutcomeZh),
    };
  }
  if (isChineseLanguage(language)) {
    return {
      tierSummary: blueprint.tierSummaryZh,
      adaptationCurve: blueprint.adaptationCurve.map((pt) => ({
        week: pt.week,
        label: pt.labelZh,
        readinessPct: pt.readinessPct,
        comfortPct: pt.comfortPct,
      })),
      dailySchedule: blueprint.dailySchedule.map((slot) => ({
        time: slot.time,
        icon: slot.icon,
        title: slot.titleZh,
        detail: slot.detailZh,
      })),
      strategy: blueprint.strategyZh,
      expectedOutcome: blueprint.expectedOutcomeZh,
    };
  }
  if (isSpanishLanguage(language)) {
    return {
      tierSummary: blueprint.tierSummaryEs,
      adaptationCurve: blueprint.adaptationCurve.map((pt) => ({
        week: pt.week,
        label: pt.labelEs,
        readinessPct: pt.readinessPct,
        comfortPct: pt.comfortPct,
      })),
      dailySchedule: blueprint.dailySchedule.map((slot) => ({
        time: slot.time,
        icon: slot.icon,
        title: slot.titleEs,
        detail: slot.detailEs,
      })),
      strategy: blueprint.strategyEs,
      expectedOutcome: blueprint.expectedOutcomeEs,
    };
  }

  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const extKey = base === 'in' ? 'id' : base;

  if (Object.prototype.hasOwnProperty.call(BLUEPRINT_DYNAMIC_COPY, extKey)) {
    const copy = BLUEPRINT_DYNAMIC_COPY[extKey as BlueprintExtendedLocaleKey];
    const cutoffClock = blueprint.cutoffClock || blueprint.dailySchedule[2]?.time || '18:00';
    const fastingHours = blueprint.fastingHours ?? 14;
    const goal: FastingGoal = blueprint.fastingGoal || 'gut_sleep';

    return {
      tierSummary: copy.tierSummary(cutoffClock, fastingHours),
      adaptationCurve: blueprint.adaptationCurve.map((pt, idx) => ({
        week: pt.week,
        label: copy.weekLabels ? copy.weekLabels[idx] ?? pt.labelEn : tx(language, pt.labelEn),
        readinessPct: pt.readinessPct,
        comfortPct: pt.comfortPct,
      })),
      dailySchedule: blueprint.dailySchedule.map((slot, idx) => {
        const titleIdx = idx < 2 ? idx : idx - 1;
        const resolvedTitle =
          idx === 2
            ? copy.kitchenClosedTitle(fastingHours)
            : copy.slotTitles
            ? copy.slotTitles[titleIdx] ?? slot.titleEn
            : tx(language, slot.titleEn);
        const resolvedDetail = copy.slotDetails
          ? copy.slotDetails[idx] ?? slot.detailEn
          : tx(language, slot.detailEn);
        return {
          time: slot.time,
          icon: slot.icon,
          title: resolvedTitle,
          detail: resolvedDetail,
        };
      }),
      strategy: copy.strategies
        ? copy.strategies[blueprint.challengeMeta.id]
        : tx(language, blueprint.strategyEn),
      expectedOutcome: copy.outcomes[goal],
    };
  }

  return {
    tierSummary: blueprint.tierSummaryEn,
    adaptationCurve: blueprint.adaptationCurve.map((pt) => ({
      week: pt.week,
      label: pt.labelEn,
      readinessPct: pt.readinessPct,
      comfortPct: pt.comfortPct,
    })),
    dailySchedule: blueprint.dailySchedule.map((slot) => ({
      time: slot.time,
      icon: slot.icon,
      title: slot.titleEn,
      detail: slot.detailEn,
    })),
    strategy: blueprint.strategyEn,
    expectedOutcome: blueprint.expectedOutcomeEn,
  };
}
