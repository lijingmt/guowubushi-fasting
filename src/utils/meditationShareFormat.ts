import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';

const isHantLang = (lang: unknown): boolean => {
  const s = typeof lang === 'string' ? lang.trim() : '';
  return !/^zh[-_]hans\b/i.test(s) && (s === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(s));
};
const isZhLang = (lang: unknown): boolean => {
  const s = typeof lang === 'string' ? lang.trim() : '';
  return s === 'zh' || isHantLang(s) || /^zh(?:[-_]|$)/i.test(s);
};
const isEsLang = (lang: unknown): boolean => {
  const s = typeof lang === 'string' ? lang.trim() : '';
  return s === 'es' || /^es[-_]/i.test(s);
};

export interface FormattedMeditationDuration {
  totalMinutes: number;
  hours: number;
  minutes: number;
  hoursUnit: string;
  minutesUnit: string;
  shortMinutesUnit: string;
  compact: string;
}

export interface MeditationShareQuote {
  quote: string;
  source: string;
}

export interface MeditationShareCopy {
  modalTitle: string;
  brandTitle: string;
  heroLabel: string;
  todayPrefix: string;
  sessionsLabel: string;
  sessionsUnit: string;
  longestLabel: string;
  averageLabel: string;
  footerTagline: string;
  defaultSeal: string;
  shareBtn: string;
  sharingBtn: string;
  cancelBtn: string;
  shareDialogTitle: string;
  inlineCardTitle: string;
  inlineSharePill: string;
  inlineToday: string;
  inlineTotal: string;
  inlineSessions: string;
  inlineLongest: string;
  bottomShareCta: string;
}

/**
 * Formats meditation duration into structured parts and a unit-safe compact string
 * (prevents pairing "2h 15m" with a separate "分钟" label).
 */
export function formatMeditationDurationParts(
  totalMinutes: number,
  language: Language | string
): FormattedMeditationDuration {
  const safe =
    Number.isFinite(totalMinutes) && totalMinutes > 0
      ? Math.min(52_560_000, Math.round(totalMinutes))
      : 0;
  const safeLang = language || 'en';
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  const isZhHant = isHantLang(safeLang);
  const isZh = isZhLang(safeLang);

  const hoursUnit = isZhHant ? '小時' : isZh ? '小时' : tx(safeLang, 'h');
  const minutesUnit = isZhHant ? '分鐘' : isZh ? '分钟' : tx(safeLang, 'min');
  const shortMinutesUnit = isZh ? '分' : tx(safeLang, 'm');

  let compact: string;
  if (hours > 0 && minutes > 0) {
    compact = isZhHant
      ? `${hours}時${minutes}分`
      : isZh
      ? `${hours}时${minutes}分`
      : `${hours}${hoursUnit} ${minutes}${shortMinutesUnit}`;
  } else if (hours > 0) {
    compact = `${hours}${hoursUnit}`;
  } else {
    compact = isZh ? `${minutes}${minutesUnit}` : `${minutes} ${minutesUnit}`;
  }

  return {
    totalMinutes: safe,
    hours,
    minutes,
    hoursUnit,
    minutesUnit,
    shortMinutesUnit,
    compact,
  };
}

export function computeAverageMeditationMinutes(
  totalMinutes: number,
  sessionCount: number
): number {
  if (!Number.isFinite(totalMinutes) || !Number.isFinite(sessionCount)) return 0;
  const safeSessions = Math.floor(sessionCount);
  if (safeSessions <= 0 || totalMinutes <= 0) return 0;
  return Math.max(1, Math.round(totalMinutes / safeSessions));
}

function resolveTierIndex(totalMinutes: number): 0 | 1 | 2 | 3 {
  const safe = Number.isFinite(totalMinutes) && totalMinutes > 0 ? totalMinutes : 0;
  if (safe >= 1000) return 3;
  if (safe >= 300) return 2;
  if (safe >= 60) return 1;
  return 0;
}

export function getMeditationRankBadge(
  totalMinutes: number,
  language: Language | string
): string {
  const tier = resolveTierIndex(totalMinutes);
  if (isHantLang(language)) {
    return ['初入靜門', '調息漸穩', '止觀清澄', '定慧雙融'][tier];
  }
  if (isZhLang(language)) {
    return ['初入静门', '调息渐稳', '止观清澄', '定慧双融'][tier];
  }
  if (isEsLang(language)) {
    return ['Primer Quietud', 'Aliento Sereno', 'Mente Clara', 'Calma Profunda'][tier];
  }
  return tx(
    language,
    ['First Stillness', 'Steady Breath', 'Clear Insight', 'Deep Equanimity'][tier]
  );
}

export function getMeditationShareQuote(
  totalMinutes: number,
  language: Language | string
): MeditationShareQuote {
  const tier = resolveTierIndex(totalMinutes);
  if (isHantLang(language)) {
    const zhHantQuotes: MeditationShareQuote[] = [
      { quote: '一念靜心，萬緣放下。', source: '靜坐初階' },
      { quote: '行亦禪，坐亦禪，語默動靜體安然。', source: '永嘉證道歌' },
      { quote: '心定則氣和，氣和則神清。', source: '清靜修心錄' },
      { quote: '本來無一物，何處惹塵埃。', source: '六祖壇經' },
    ];
    return zhHantQuotes[tier];
  }
  if (isZhLang(language)) {
    const zhQuotes: MeditationShareQuote[] = [
      { quote: '一念静心，万缘放下。', source: '静坐初阶' },
      { quote: '行亦禅，坐亦禅，语默动静体安然。', source: '永嘉证道歌' },
      { quote: '心定则气和，气和则神清。', source: '清静修心录' },
      { quote: '本来无一物，何处惹尘埃。', source: '六祖坛经' },
    ];
    return zhQuotes[tier];
  }
  if (isEsLang(language)) {
    const esQuotes: MeditationShareQuote[] = [
      { quote: 'Un aliento sereno calma mil pensamientos.', source: 'Nota de Calma' },
      { quote: 'Caminando o sentado, la quietud habita en ti.', source: 'Verso Zen' },
      { quote: 'Cuando la mente se asienta, el aliento se aclara.', source: 'Nota Contemplativa' },
      { quote: 'Originalmente clara y serena, ¿dónde posaría el polvo?', source: 'Clásico Zen' },
    ];
    return esQuotes[tier];
  }
  const enQuotes: MeditationShareQuote[] = [
    { quote: tx(language, 'One quiet breath softens a thousand thoughts.'), source: tx(language, 'Stillness Note') },
    { quote: tx(language, 'Walking or sitting, quiet stillness abides within.'), source: tx(language, 'Zen Verse') },
    { quote: tx(language, 'When the mind settles, breath softens and clarity dawns.'), source: tx(language, 'Contemplative Note') },
    { quote: tx(language, 'Originally clear and still — where could dust alight?'), source: tx(language, 'Zen Classic') },
  ];
  return enQuotes[tier];
}

export function getMeditationShareCopy(language: Language | string): MeditationShareCopy {
  if (isHantLang(language)) {
    return {
      modalTitle: '靜坐禪錄 · 分享雅箋',
      brandTitle: '過午不食 · 靜坐禪錄',
      heroLabel: '累計靜坐修持',
      todayPrefix: '今日靜坐',
      sessionsLabel: '靜坐次數',
      sessionsUnit: '次',
      longestLabel: '最長單次',
      averageLabel: '場均靜坐',
      footerTagline: '少食知足 · 靜坐觀心',
      defaultSeal: '靜心',
      shareBtn: '📤 分享禪箋',
      sharingBtn: '生成雅箋中...',
      cancelBtn: '收起',
      shareDialogTitle: '分享靜坐禪錄',
      inlineCardTitle: '靜坐修持統計',
      inlineSharePill: '禪卡分享',
      inlineToday: '今日靜坐',
      inlineTotal: '累計靜坐',
      inlineSessions: '靜坐次數',
      inlineLongest: '最長',
      bottomShareCta: '生成我的靜坐禪卡',
    };
  }
  if (isZhLang(language)) {
    return {
      modalTitle: '静坐禅录 · 分享雅笺',
      brandTitle: '过午不食 · 静坐禅录',
      heroLabel: '累计静坐修持',
      todayPrefix: '今日静坐',
      sessionsLabel: '静坐次数',
      sessionsUnit: '次',
      longestLabel: '最长单次',
      averageLabel: '场均静坐',
      footerTagline: '少食知足 · 静坐观心',
      defaultSeal: '静心',
      shareBtn: '📤 分享禅笺',
      sharingBtn: '生成雅笺中...',
      cancelBtn: '收起',
      shareDialogTitle: '分享静坐禅录',
      inlineCardTitle: '静坐修持统计',
      inlineSharePill: '禅卡分享',
      inlineToday: '今日静坐',
      inlineTotal: '累计静坐',
      inlineSessions: '静坐次数',
      inlineLongest: '最长',
      bottomShareCta: '生成我的静坐禅卡',
    };
  }
  if (isEsLang(language)) {
    return {
      modalTitle: 'Registro Zen · Compartir',
      brandTitle: 'NoonFast · Registro Zen',
      heroLabel: 'Práctica Acumulada',
      todayPrefix: 'Hoy',
      sessionsLabel: 'Sesiones',
      sessionsUnit: 'sesiones',
      longestLabel: 'Más Larga',
      averageLabel: 'Promedio',
      footerTagline: 'Come Ligero · Quieta Mente',
      defaultSeal: 'PAZ',
      shareBtn: '📤 Compartir Tarjeta',
      sharingBtn: 'Preparando...',
      cancelBtn: 'Cerrar',
      shareDialogTitle: 'Compartir Meditación',
      inlineCardTitle: 'Análisis de Meditación',
      inlineSharePill: 'Tarjeta Zen',
      inlineToday: 'Hoy',
      inlineTotal: 'Total',
      inlineSessions: 'Sesiones',
      inlineLongest: 'Máx',
      bottomShareCta: 'Crear Tarjeta de Meditación',
    };
  }
  return {
    modalTitle: tx(language, 'Meditation Log · Share Card'),
    brandTitle: tx(language, 'NoonFast · Meditation Log'),
    heroLabel: tx(language, 'Cumulative Practice'),
    todayPrefix: tx(language, 'Today'),
    sessionsLabel: tx(language, 'Sessions'),
    sessionsUnit: tx(language, 'sits'),
    longestLabel: tx(language, 'Longest Sit'),
    averageLabel: tx(language, 'Avg / Sit'),
    footerTagline: tx(language, 'Eat Light · Sit Still'),
    defaultSeal: 'ZEN',
    shareBtn: tx(language, '📤 Share Zen Card'),
    sharingBtn: tx(language, 'Preparing Card...'),
    cancelBtn: tx(language, 'Close'),
    shareDialogTitle: tx(language, 'Share Meditation Card'),
    inlineCardTitle: tx(language, 'Meditation Analytics'),
    inlineSharePill: tx(language, 'Zen Card'),
    inlineToday: tx(language, 'Today'),
    inlineTotal: tx(language, 'Total'),
    inlineSessions: tx(language, 'Sessions'),
    inlineLongest: tx(language, 'Best'),
    bottomShareCta: tx(language, 'Create Meditation Zen Card'),
  };
}
