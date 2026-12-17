import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import type { CravingEvent, CravingTrigger } from '../types';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';
import { getChineseShichen } from './fastingRhythm';

export interface CravingTriggerMeta {
  id: CravingTrigger;
  icon: string;
  zh: string;
  en: string;
  es: string;
}

export const CRAVING_TRIGGERS: CravingTriggerMeta[] = [
  { id: 'physical', icon: '🍲', zh: '生理真饿', en: 'Physical', es: 'Física' },
  { id: 'stress', icon: '🌊', zh: '压力情绪', en: 'Stress', es: 'Estrés' },
  { id: 'habit', icon: '🌙', zh: '深夜习惯', en: 'Habit', es: 'Hábito' },
  { id: 'social', icon: '🥂', zh: '社交馋嘴', en: 'Social', es: 'Social' },
];

export interface ShichenTideBucket {
  shichenIndex: number;
  nameZh: string;
  nameEn: string;
  shortEn: string;
  range: string;
  count: number;
  survivedCount: number;
}

export interface CravingTideAnalysis {
  totalEvents: number;
  survivedCount: number;
  survivalRatePct: number;
  buckets: ShichenTideBucket[];
  peakBucket: ShichenTideBucket | null;
  peakSharePct: number;
  dominantTrigger: CravingTriggerMeta | null;
  insightZh: string;
  insightEn: string;
  insightEs: string;
}

const SHICHEN_SAMPLE_HOURS = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];

/**
 * Maps any logged CravingEvent[] onto the 12 traditional Chinese Shichen windows
 * to surface peak craving hours, dominant psychological triggers, and actionable prep tips.
 */
export function analyzeCravingTide(events: CravingEvent[]): CravingTideAnalysis {
  const buckets: ShichenTideBucket[] = SHICHEN_SAMPLE_HOURS.map((sampleHour) => {
    const sc = getChineseShichen(sampleHour);
    return {
      shichenIndex: sc.index,
      nameZh: sc.nameZh,
      nameEn: sc.nameEn,
      shortEn: sc.nameEn.split(' ')[0] || sc.nameEn,
      range: sc.range,
      count: 0,
      survivedCount: 0,
    };
  });

  const safeEvents = Array.isArray(events)
    ? events.filter((ev): ev is CravingEvent => Boolean(ev) && typeof ev === 'object')
    : [];

  if (safeEvents.length === 0) {
    return {
      totalEvents: 0,
      survivedCount: 0,
      survivalRatePct: 0,
      buckets,
      peakBucket: null,
      peakSharePct: 0,
      dominantTrigger: null,
      insightZh: '在首页「抗饿冲浪」中顺手标记触发原因后，这里会自动绘出你的十二时辰欲念潮汐。',
      insightEn: 'Tag what sparked your craving in Craving Rescue to map your 12-Shichen craving tide.',
      insightEs: 'Etiqueta la causa en Rescate de Antojo para ver tu marea circadiana de 12 tramos.',
    };
  }

  const triggerCounts: Record<CravingTrigger, number> = {
    physical: 0,
    stress: 0,
    habit: 0,
    social: 0,
  };
  let survivedCount = 0;

  for (const ev of safeEvents) {
    const safeHour = Number.isFinite(ev.hour) ? ((Math.floor(ev.hour) % 24) + 24) % 24 : 20;
    const sc = getChineseShichen(safeHour);
    const idx =
      typeof ev.shichenIndex === 'number' &&
      Number.isInteger(ev.shichenIndex) &&
      ev.shichenIndex >= 0 &&
      ev.shichenIndex < 12
        ? ev.shichenIndex
        : sc.index;
    const bucket = buckets[idx];
    if (bucket) {
      bucket.count += 1;
      if (ev.survived) bucket.survivedCount += 1;
    }
    if (ev.survived) survivedCount += 1;
    if (typeof ev.trigger === 'string' && Object.prototype.hasOwnProperty.call(triggerCounts, ev.trigger)) {
      triggerCounts[ev.trigger] += 1;
    }
  }

  const totalEvents = safeEvents.length;
  const survivalRatePct = Math.round((survivedCount / totalEvents) * 100);

  let peakBucket: ShichenTideBucket | null = null;
  for (const b of buckets) {
    if (b.count > 0 && (!peakBucket || b.count > peakBucket.count)) {
      peakBucket = b;
    }
  }
  const peakSharePct = peakBucket ? Math.round((peakBucket.count / totalEvents) * 100) : 0;

  let topTriggerId: CravingTrigger | null = null;
  let topTriggerCount = 0;
  for (const [key, count] of Object.entries(triggerCounts) as Array<[CravingTrigger, number]>) {
    if (count > topTriggerCount) {
      topTriggerCount = count;
      topTriggerId = key;
    }
  }
  const dominantTrigger =
    CRAVING_TRIGGERS.find((t) => t.id === topTriggerId) || CRAVING_TRIGGERS[0];

  const peakLabelZh = peakBucket ? `${peakBucket.nameZh}（${peakBucket.range}）` : '';
  const peakLabelEn = peakBucket ? `${peakBucket.nameEn} (${peakBucket.range})` : '';

  return {
    totalEvents,
    survivedCount,
    survivalRatePct,
    buckets,
    peakBucket,
    peakSharePct,
    dominantTrigger,
    insightZh: peakBucket
      ? `${peakSharePct}% 的食欲波动集中在 ${peakLabelZh}，主要诱因为「${dominantTrigger.zh}」。建议提前 30 分钟泡杯温茶稳住心神。`
      : '继续记录抗饿冲浪，发现你的高峰时段。',
    insightEn: peakBucket
      ? `${peakSharePct}% of cravings peak during ${peakLabelEn} · Trigger: ${dominantTrigger.en}. Brew warm tea 30m ahead.`
      : 'Keep logging Craving Rescue sessions to spot your peak window.',
    insightEs: peakBucket
      ? `El ${peakSharePct}% de los antojos ocurren en ${peakLabelEn} · Causa: ${dominantTrigger.es}. Prepara té tibio 30 min antes.`
      : 'Sigue registrando para detectar tu franja pico.',
  };
}

const CRAVING_TIDE_HANT_CHAR_MAP: Record<string, string> = {
  习: '習',
  会: '會',
  冲: '衝',
  压: '壓',
  发: '發',
  后: '後',
  录: '錄',
  惯: '慣',
  时: '時',
  标: '標',
  欲: '慾',
  温: '溫',
  现: '現',
  稳: '穩',
  绘: '繪',
  继: '繼',
  绪: '緒',
  续: '續',
  触: '觸',
  议: '議',
  记: '記',
  诱: '誘',
  这: '這',
  里: '裡',
  钟: '鐘',
  页: '頁',
  顺: '順',
  饿: '餓',
  馋: '饞',
};

const CRAVING_TIDE_HANT_REGEX = new RegExp(`[${Object.keys(CRAVING_TIDE_HANT_CHAR_MAP).join('')}]`, 'g');

/**
 * Converts Craving Tide triggers and 12-Shichen craving insights to Traditional Chinese cleanly.
 */
export function toZhHantCravingTideText(text: string): string {
  if (!text) return '';
  return text.replace(CRAVING_TIDE_HANT_REGEX, (ch) => CRAVING_TIDE_HANT_CHAR_MAP[ch] ?? ch);
}

type CravingExtendedLocaleKey =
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

interface CravingTideLocaleBundle {
  triggers: Record<CravingTrigger, string>;
  emptyInsight: string;
  keepLoggingInsight: string;
  peakInsight: (peakSharePct: number, peakLabel: string, triggerLabel: string) => string;
}

const CRAVING_TIDE_COPY: Record<CravingExtendedLocaleKey, CravingTideLocaleBundle> = {
  ja: {
    triggers: {
      physical: 'からだの空腹',
      stress: 'ストレス・気分',
      habit: '夜ふかし習慣',
      social: '会食・つきあい',
    },
    emptyInsight: '「食欲SOS」で食べたくなったきっかけにタグを付けると、十二時辰ごとの食欲の波が見えてきます。',
    keepLoggingInsight: '「食欲SOS」の記録を続けると、食欲が高まりやすい時間帯が見えてきます。',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `食欲の波の ${pct}% が「${peakLabel}」に集中（主なきっかけ：${triggerLabel}）。30分ほど前に温かいお茶をいれて心を落ち着けましょう。`,
  },
  ko: {
    triggers: {
      physical: '신체적 배고픔',
      stress: '스트레스·감정',
      habit: '야식 습관',
      social: '모임·사교 식사',
    },
    emptyInsight: '홈 화면의 ‘공복 구조’에서 원인을 태그하면 12시진별 식욕의 흐름을 그래프로 볼 수 있어요.',
    keepLoggingInsight: '‘공복 구조’ 세션을 계속 기록하면 식욕이 몰리는 시간대를 찾을 수 있어요.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `식욕 파동의 ${pct}%가 ${peakLabel}에 집중됩니다 · 주된 원인: ${triggerLabel}. 30분 전에 따뜻한 차를 미리 준비해 보세요.`,
  },
  fr: {
    triggers: {
      physical: 'Faim physique',
      stress: 'Stress / Émotion',
      habit: 'Habitude tardive',
      social: 'Repas social',
    },
    emptyInsight: 'Indiquez ce qui a déclenché votre envie dans Calmer une Fringale pour cartographier votre marée circadienne.',
    keepLoggingInsight: 'Continuez à noter vos séances pour repérer votre créneau de pointe.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct} % des envies culminent durant ${peakLabel} · Déclencheur : ${triggerLabel}. Infusez un thé chaud 30 min avant.`,
  },
  de: {
    triggers: {
      physical: 'Echter Hunger',
      stress: 'Stress / Druck',
      habit: 'Abendgewohnheit',
      social: 'Geselligkeit',
    },
    emptyInsight: 'Markieren Sie im Heißhunger-Helfer den Auslöser, um Ihre 12-Shichen-Gelüstekurve sichtbar zu machen.',
    keepLoggingInsight: 'Notieren Sie weiter Ihre Impulse, um Ihr Spitzenfenster zu erkennen.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct} % des Heißhungers treten in ${peakLabel} auf · Auslöser: ${triggerLabel}. Kochen Sie 30 Min. vorher warmen Tee.`,
  },
  pt: {
    triggers: {
      physical: 'Fome física',
      stress: 'Estresse',
      habit: 'Hábito noturno',
      social: 'Convívio',
    },
    emptyInsight: 'Marque o gatilho do desejo no Resgate da Fome para mapear sua maré dos 12 Shichen.',
    keepLoggingInsight: 'Continue registrando suas sessões para identificar seu horário de pico.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct}% dos desejos atingem o pico em ${peakLabel} · Gatilho: ${triggerLabel}. Prepare um chá morno 30 min antes.`,
  },
  it: {
    triggers: {
      physical: 'Fame fisica',
      stress: 'Stress emotivo',
      habit: 'Abitudine serale',
      social: 'Socialità',
    },
    emptyInsight: 'Segna la causa della voglia in Soccorso Fame per tracciare la tua marea nei 12 Shichen.',
    keepLoggingInsight: 'Continua a registrare le sessioni per individuare la tua fascia di picco.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `Il ${pct}% delle voglie raggiunge il picco in ${peakLabel} · Causa: ${triggerLabel}. Prepara una tisana calda 30 min prima.`,
  },
  ru: {
    triggers: {
      physical: 'Физический голод',
      stress: 'Стресс и эмоции',
      habit: 'Поздняя привычка',
      social: 'Застолье и общение',
    },
    emptyInsight: 'Отмечайте причину тяги к еде в «Помощи при голоде», чтобы построить карту приливов по 12 стражам.',
    keepLoggingInsight: 'Продолжайте отмечать приступы тяги, чтобы выявить пиковые часы.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct}% тяги к еде приходится на ${peakLabel} · Причина: ${triggerLabel}. Заварите тёплый чай за 30 мин.`,
  },
  ar: {
    triggers: {
      physical: 'جوع جسدي',
      stress: 'توتر وانفعال',
      habit: 'عادة ليلية',
      social: 'لقاء اجتماعي',
    },
    emptyInsight: 'حدّد سبب الرغبة في الأكل داخل أداة تهدئة الجوع لرسم مدّ الشهية عبر الـ12 فترة زمنية.',
    keepLoggingInsight: 'واصل تسجيل نوبات الرغبة لاكتشاف وقت الذروة لديك.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `تتركز ${pct}% من الرغبات خلال ${peakLabel} · السبب: ${triggerLabel}. حضّر شاياً دافئاً قبلها بـ30 دقيقة.`,
  },
  hi: {
    triggers: {
      physical: 'शारीरिक भूख',
      stress: 'तनाव और भावना',
      habit: 'देर रात की आदत',
      social: 'सामाजिक संगति',
    },
    emptyInsight: '12 प्रहर की क्रेविंग तरंग देखने के लिए ‘क्रेविंग सहायता’ में कारण टैग करें।',
    keepLoggingInsight: 'अपना चरम समय पहचानने के लिए क्रेविंग सत्र दर्ज करते रहें।',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct}% क्रेविंग ${peakLabel} के दौरान चरम पर होती है · कारण: ${triggerLabel}। 30 मि पहले गुनगुनी चाय तैयार रखें।`,
  },
  th: {
    triggers: {
      physical: 'หิวทางกาย',
      stress: 'ความเครียด/อารมณ์',
      habit: 'ความเคยชินยามดึก',
      social: 'สังสรรค์กับเพื่อน',
    },
    emptyInsight: 'ติดแท็กสาเหตุในฟีเจอร์ช่วยรับมือความอยาก เพื่อวาดกราฟคลื่นความหิวตามยาม 12 ชั่วยาม',
    keepLoggingInsight: 'บันทึกต่อไปเรื่อยๆ เพื่อหาช่วงเวลาที่ความอยากพุ่งสูงสุดของคุณ',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct}% ของความอยากอาหารเกิดสูงสุดช่วง ${peakLabel} · สาเหตุหลัก: ${triggerLabel} ลองชงชาอุ่นๆ ล่วงหน้า 30 นาที`,
  },
  vi: {
    triggers: {
      physical: 'Đói sinh lý',
      stress: 'Căng thẳng cảm xúc',
      habit: 'Thói quen đêm khuya',
      social: 'Ăn uống giao lưu',
    },
    emptyInsight: 'Hãy gắn thẻ nguyên nhân trong mục Vượt cơn thèm để lập biểu đồ thủy triều 12 thời thần.',
    keepLoggingInsight: 'Tiếp tục ghi nhận các lần vượt cơn thèm để nhận diện khung giờ cao điểm.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct}% cơn thèm tập trung vào ${peakLabel} · Tác nhân: ${triggerLabel}. Hãy pha trà ấm trước 30 phút.`,
  },
  id: {
    triggers: {
      physical: 'Lapar fisik',
      stress: 'Stres',
      habit: 'Kebiasaan malam',
      social: 'Sosial',
    },
    emptyInsight: 'Tandai pemicu mengidam di Atasi Mengidam untuk memetakan pasang surut 12-Shichen Anda.',
    keepLoggingInsight: 'Terus catat sesi Atasi Mengidam untuk menemukan jam puncak Anda.',
    peakInsight: (pct, peakLabel, triggerLabel) =>
      `${pct}% mengidam memuncak saat ${peakLabel} · Pemicu: ${triggerLabel}. Seduh teh hangat 30 menit sebelumnya.`,
  },
};

function resolveCravingExtendedLocale(
  language: Language | string
): CravingExtendedLocaleKey | null {
  const base = String(language || 'en')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  const normalized = base === 'in' ? 'id' : base;
  return Object.prototype.hasOwnProperty.call(CRAVING_TIDE_COPY, normalized)
    ? (normalized as CravingExtendedLocaleKey)
    : null;
}

export function localizeCravingTrigger(
  trigger: CravingTriggerMeta | CravingTrigger,
  language: Language | string
): string {
  const meta =
    typeof trigger === 'string'
      ? CRAVING_TRIGGERS.find((t) => t.id === trigger) || CRAVING_TRIGGERS[0]
      : trigger;
  if (isTraditionalChineseLanguage(language)) return toZhHantCravingTideText(meta.zh);
  if (isChineseLanguage(language)) return meta.zh;
  if (isSpanishLanguage(language)) return meta.es;
  const ext = resolveCravingExtendedLocale(language);
  if (ext) return CRAVING_TIDE_COPY[ext].triggers[meta.id];
  return meta.en;
}

export function localizeCravingTideInsight(
  analysis: CravingTideAnalysis,
  language: Language | string
): string {
  if (isTraditionalChineseLanguage(language)) {
    return toZhHantCravingTideText(analysis.insightZh);
  }
  if (isChineseLanguage(language)) {
    return analysis.insightZh;
  }
  if (isSpanishLanguage(language)) {
    return analysis.insightEs;
  }
  const ext = resolveCravingExtendedLocale(language);
  if (!ext) return analysis.insightEn;
  const copy = CRAVING_TIDE_COPY[ext];
  if (analysis.totalEvents === 0) return copy.emptyInsight;
  if (!analysis.peakBucket) return copy.keepLoggingInsight;
  const bucketName =
    ext === 'id' ? analysis.peakBucket.nameEn : tx(language, analysis.peakBucket.nameEn);
  const peakLabel = `${bucketName} (${analysis.peakBucket.range})`;
  const triggerLabel = analysis.dominantTrigger
    ? copy.triggers[analysis.dominantTrigger.id]
    : copy.triggers.physical;
  return copy.peakInsight(analysis.peakSharePct, peakLabel, triggerLabel);
}

export type HungerRescueModeId = 'zen2m' | 'wave15m';

type CravingFullLocaleKey = 'zh' | 'zh-Hant' | 'en' | 'es' | CravingExtendedLocaleKey;

export const HUNGER_RESCUE_MODE_I18N: Record<
  CravingFullLocaleKey,
  Record<HungerRescueModeId, string>
> = {
  zh: { zen2m: '⚡ 2分钟·化饿为禅速渡', wave15m: '🕯 15分钟·深渡抗饿波' },
  'zh-Hant': { zen2m: '⚡ 2分鐘·化餓為禪速渡', wave15m: '🕯 15分鐘·深渡抗餓波' },
  en: { zen2m: '⚡ 2m Zen Alchemist', wave15m: '🕯 15m Deep Wave' },
  es: { zen2m: '⚡ 2m Alquimia Zen', wave15m: '🕯 15m Ola Profunda' },
  ja: { zen2m: '⚡ 2分・空腹リセット', wave15m: '🕯 15分・深い波に乗る' },
  ko: { zen2m: '⚡ 2분·선 호흡 전환', wave15m: '🕯 15분·깊은 파도 타기' },
  fr: { zen2m: '⚡ 2m Calme Express', wave15m: '🕯 15m Vague Profonde' },
  de: { zen2m: '⚡ 2m Zen-Fokus', wave15m: '🕯 15m Tiefe Welle' },
  pt: { zen2m: '⚡ 2m Alquimia Zen', wave15m: '🕯 15m Onda Profunda' },
  it: { zen2m: '⚡ 2m Alchimia Zen', wave15m: '🕯 15m Onda Profonda' },
  ru: { zen2m: '⚡ 2м Дзен-фокус', wave15m: '🕯 15м Глубокая волна' },
  ar: { zen2m: '⚡ دقيقتان·سكون فوري', wave15m: '🕯 15د·عبور الموجة' },
  hi: { zen2m: '⚡ 2मि·त्वरित शांत मन', wave15m: '🕯 15मि·गहरी तरंग' },
  th: { zen2m: '⚡ 2 นาที·สงบไว', wave15m: '🕯 15 นาที·ผ่านคลื่นหิว' },
  vi: { zen2m: '⚡ 2p Thiền Chuyển Hóa', wave15m: '🕯 15p Vượt Sóng Sâu' },
  id: { zen2m: '⚡ 2m Reset Zen', wave15m: '🕯 15m Gelombang Dalam' },
};

/**
 * Resolves a Hunger Rescue Modal mode tab label across all 16 locales.
 */
export function localizeHungerRescueMode(
  modeId: HungerRescueModeId,
  language?: string
): string {
  let loc: CravingFullLocaleKey = 'en';
  if (isTraditionalChineseLanguage(language)) loc = 'zh-Hant';
  else if (isChineseLanguage(language)) loc = 'zh';
  else if (isSpanishLanguage(language)) loc = 'es';
  else {
    const ext = resolveCravingExtendedLocale(language ?? 'en');
    if (ext) loc = ext;
  }
  const dict = HUNGER_RESCUE_MODE_I18N[loc] ?? HUNGER_RESCUE_MODE_I18N.en;
  return Object.prototype.hasOwnProperty.call(dict, modeId)
    ? dict[modeId]
    : HUNGER_RESCUE_MODE_I18N.en.zen2m;
}
