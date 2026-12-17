import type { Language } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';
import type { PracticeRecord } from '../types';
import {
  addLocalDays,
  getLocalDateString,
  isChineseLanguage,
  isTraditionalChineseLanguage,
} from './date';
import {
  computeAverageMeditationMinutes,
  formatMeditationDurationParts,
} from './meditationShareFormat';
import {
  getScriptureMeta,
  getScriptureShortLabel,
  isValidScriptureId,
} from './meditationScriptures';

export type MeditationTypeKey =
  | 'cantongqi_alchemy'
  | 'ear_organ_perfect'
  | 'vitality_transmutation'
  | 'cross_leg'
  | 'single_leg'
  | 'standard';

export interface MeditationTypeMeta {
  icon: string;
  label: string;
  color: string;
}

export interface MeditationTypeBucket {
  key: MeditationTypeKey;
  icon: string;
  label: string;
  minutes: number;
  count: number;
  percentage: number;
  color: string;
}

export interface MeditationFrequencyPoint {
  date: string;
  shortLabel: string;
  minutes: number;
  sessions: number;
  isToday: boolean;
}

export interface MeditationItineraryItem {
  id: string;
  date: string;
  dateLabel: string;
  timeLabel: string;
  typeKey: MeditationTypeKey;
  typeIcon: string;
  typeLabel: string;
  typeColor: string;
  durationMinutes: number;
  durationCompact: string;
  scriptureLabel: string | null;
}

export interface MeditationAnalyticsSummary {
  totalMinutes: number;
  todayMinutes: number;
  sessionCount: number;
  longestSession: number;
  averageMinutes: number;
  currentStreakDays: number;
  activeDaysInWindow: number;
  windowDays: number;
  weeklyFrequency: number;
  peakDayMinutes: number;
  totalWindowMinutes: number;
  totalWindowSessions: number;
}

export interface MeditationAnalyticsSnapshot {
  summary: MeditationAnalyticsSummary;
  typeBreakdown: MeditationTypeBucket[];
  frequencySeries: MeditationFrequencyPoint[];
  recentItinerary: MeditationItineraryItem[];
}

export interface MeditationSmoothCurveCoord {
  x: number;
  y: number;
  minutes: number;
  sessions: number;
  shortLabel: string;
  isToday: boolean;
}

export interface MeditationSmoothCurvePaths {
  linePath: string;
  areaPath: string;
  baselineY: number;
  midY: number;
  coords: MeditationSmoothCurveCoord[];
}

export interface MeditationAnalyticsCopy {
  cardTitle: string;
  sharePill: string;
  window7: string;
  window14: string;
  totalLabel: string;
  todayLabel: string;
  streakLabel: string;
  streakUnit: string;
  sessionsLabel: string;
  longestPrefix: string;
  curveTitle: string;
  activeDaysFmt: (active: number, windowDays: number) => string;
  weeklyFreqFmt: (freq: number) => string;
  peakPrefix: string;
  typesTitle: string;
  itineraryTitle: string;
  emptyCurveHint: string;
  emptyTypesHint: string;
  emptyItineraryHint: string;
  sessionsUnit: string;
}

const SHICHEN_HAN_CHARS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

function getShichenName(hour: number, isZhHant: boolean): string {
  const safeHour = ((Math.floor(hour) % 24) + 24) % 24;
  const idx = Math.floor(((safeHour + 1) % 24) / 2);
  return `${SHICHEN_HAN_CHARS[idx]}${isZhHant ? '時' : '时'}`;
}

const safeNonNegInt = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0;

export function classifyMeditationRecord(rec: PracticeRecord): MeditationTypeKey {
  if (
    rec.mode === 'cantongqi_alchemy' ||
    rec.mode === 'ear_organ_perfect' ||
    rec.mode === 'vitality_transmutation'
  ) {
    return rec.mode;
  }
  if (rec.subtype === 'cross_leg') return 'cross_leg';
  if (rec.subtype === 'single_leg') return 'single_leg';
  return 'standard';
}

export function getMeditationTypeMeta(
  key: MeditationTypeKey,
  language: Language | string = 'zh'
): MeditationTypeMeta {
  const isZhHant = isTraditionalChineseLanguage(language);
  const isZh = isChineseLanguage(language);

  switch (key) {
    case 'cantongqi_alchemy':
      return {
        icon: '☯️',
        label: isZhHant ? '參同契順時' : isZh ? '参同契顺时' : tx(language, 'Cantongqi'),
        color: '#9A6B2F',
      };
    case 'ear_organ_perfect':
      return {
        icon: '👂',
        label: isZhHant ? '耳根圓通' : isZh ? '耳根圆通' : tx(language, 'Ear-Organ'),
        color: '#2C6E76',
      };
    case 'vitality_transmutation':
      return {
        icon: '🌅',
        label: isZhHant ? '煉精化氣' : isZh ? '炼精化气' : tx(language, 'Vitality Sit'),
        color: '#B94A3E',
      };
    case 'cross_leg':
      return {
        icon: '🪷',
        label: isZhHant ? '雙盤靜坐' : isZh ? '双盘静坐' : tx(language, 'Full Lotus'),
        color: '#265947',
      };
    case 'single_leg':
      return {
        icon: '🌿',
        label: isZhHant ? '單盤靜坐' : isZh ? '单盘静坐' : tx(language, 'Half Lotus'),
        color: '#4A7C59',
      };
    case 'standard':
    default:
      return {
        icon: '🧘',
        label: isZhHant ? '靜坐觀息' : isZh ? '静坐观息' : tx(language, 'Mindful Sit'),
        color: '#3E6B5C',
      };
  }
}

function formatItineraryDateLabel(
  dateStr: string,
  todayStr: string,
  yesterdayStr: string,
  language: Language | string
): string {
  if (dateStr === todayStr) {
    if (isChineseLanguage(language)) return '今日';
    return tx(language, 'Today');
  }
  if (dateStr === yesterdayStr) {
    if (isChineseLanguage(language)) return '昨日';
    return tx(language, 'Yesterday');
  }
  return dateStr.length >= 10 ? `${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}` : dateStr;
}

function formatItineraryTimeLabel(timestamp: number, language: Language | string): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '--:--';
  const dt = new Date(timestamp);
  if (Number.isNaN(dt.getTime())) return '--:--';
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  if (isTraditionalChineseLanguage(language)) {
    return `${hh}:${mm} · ${getShichenName(dt.getHours(), true)}`;
  }
  if (isChineseLanguage(language)) {
    return `${hh}:${mm} · ${getShichenName(dt.getHours(), false)}`;
  }
  return `${hh}:${mm}`;
}

export function buildMeditationAnalytics(
  practiceRecords: PracticeRecord[],
  options?: {
    today?: string;
    windowDays?: 7 | 14 | 30;
    fallbackTotalMinutes?: number;
    fallbackSessionCount?: number;
    fallbackLongestSession?: number;
    language?: Language | string;
    maxItinerary?: number;
  }
): MeditationAnalyticsSnapshot {
  const language = options?.language || 'zh';
  const today = options?.today || getLocalDateString();
  const yesterday = addLocalDays(today, -1);
  const windowDays =
    typeof options?.windowDays === 'number' && Number.isFinite(options.windowDays) && options.windowDays >= 1
      ? Math.min(365, Math.floor(options.windowDays))
      : 14;
  const maxItinerary =
    typeof options?.maxItinerary === 'number' && Number.isFinite(options.maxItinerary)
      ? Math.max(0, Math.floor(options.maxItinerary))
      : 5;

  const safePracticeRecords = Array.isArray(practiceRecords) ? practiceRecords : [];
  const medRecords = safePracticeRecords.filter(
    (r) => Boolean(r) && r.type === 'meditation' && typeof r.date === 'string'
  );

  const dayMap = new Map<string, { minutes: number; sessions: number }>();
  const typeAccumulator = new Map<MeditationTypeKey, { minutes: number; count: number }>();

  let rawTotalMinutes = 0;
  let rawMaxSession = 0;

  for (const rec of medRecords) {
    const mins = typeof rec.duration === 'number' && Number.isFinite(rec.duration) && rec.duration > 0
      ? Math.round(rec.duration)
      : 0;
    rawTotalMinutes += mins;
    if (mins > rawMaxSession) rawMaxSession = mins;

    const existingDay = dayMap.get(rec.date) || { minutes: 0, sessions: 0 };
    existingDay.minutes += mins;
    existingDay.sessions += 1;
    dayMap.set(rec.date, existingDay);

    const typeKey = classifyMeditationRecord(rec);
    const existingType = typeAccumulator.get(typeKey) || { minutes: 0, count: 0 };
    existingType.minutes += mins;
    existingType.count += 1;
    typeAccumulator.set(typeKey, existingType);
  }

  const todayMinutes = dayMap.get(today)?.minutes || 0;
  const totalMinutes = Math.max(rawTotalMinutes, safeNonNegInt(options?.fallbackTotalMinutes));
  const sessionCount = Math.max(medRecords.length, safeNonNegInt(options?.fallbackSessionCount));
  const longestSession = Math.max(rawMaxSession, safeNonNegInt(options?.fallbackLongestSession));
  const averageMinutes = computeAverageMeditationMinutes(totalMinutes, sessionCount);

  // Consecutive meditation streak (count from today if active today, else from yesterday)
  let currentStreakDays = 0;
  let cursorDate = (dayMap.get(today)?.sessions || 0) > 0 ? today : yesterday;
  for (let i = 0; i < 3650; i++) {
    const entry = dayMap.get(cursorDate);
    if (!entry || entry.sessions <= 0) break;
    currentStreakDays += 1;
    const nextCursor = addLocalDays(cursorDate, -1);
    if (nextCursor === cursorDate) break;
    cursorDate = nextCursor;
  }

  // Frequency series ordered oldest -> today
  const frequencySeries: MeditationFrequencyPoint[] = [];
  let activeDaysInWindow = 0;
  let peakDayMinutes = 0;
  let totalWindowMinutes = 0;
  let totalWindowSessions = 0;

  for (let i = 0; i < windowDays; i++) {
    const date = addLocalDays(today, -(windowDays - 1 - i));
    const bucket = dayMap.get(date) || { minutes: 0, sessions: 0 };
    if (bucket.sessions > 0 || bucket.minutes > 0) activeDaysInWindow += 1;
    if (bucket.minutes > peakDayMinutes) peakDayMinutes = bucket.minutes;
    totalWindowMinutes += bucket.minutes;
    totalWindowSessions += bucket.sessions;

    frequencySeries.push({
      date,
      shortLabel: date === today
        ? formatItineraryDateLabel(date, today, yesterday, language)
        : date.slice(5).replace('-', '/'),
      minutes: bucket.minutes,
      sessions: bucket.sessions,
      isToday: date === today,
    });
  }

  const weeklyFrequency = Number(((totalWindowSessions / windowDays) * 7).toFixed(1));

  // Sorted meditation type breakdown with integer percentages summing to 100
  const rawBuckets = Array.from(typeAccumulator.entries())
    .map(([key, agg]) => {
      const meta = getMeditationTypeMeta(key, language);
      return {
        key,
        icon: meta.icon,
        label: meta.label,
        minutes: agg.minutes,
        count: agg.count,
        color: meta.color,
      };
    })
    .sort((a, b) => b.minutes - a.minutes || b.count - a.count);

  const totalBucketMinutes = rawBuckets.reduce((sum, b) => sum + b.minutes, 0);
  const totalBucketCount = rawBuckets.reduce((sum, b) => sum + b.count, 0);
  const denominator = totalBucketMinutes > 0 ? totalBucketMinutes : Math.max(1, totalBucketCount);

  const typeBreakdown: MeditationTypeBucket[] = rawBuckets.map((b) => {
    const numerator = totalBucketMinutes > 0 ? b.minutes : b.count;
    return {
      ...b,
      percentage: Math.round((numerator / denominator) * 100),
    };
  });

  if (typeBreakdown.length > 0) {
    const sumPct = typeBreakdown.reduce((s, b) => s + b.percentage, 0);
    if (sumPct !== 100) {
      typeBreakdown[0].percentage = Math.max(0, Math.min(100, typeBreakdown[0].percentage + (100 - sumPct)));
    }
  }

  // Recent concrete session itinerary (newest first)
  const safeLanguage = language as Language;
  const recentItinerary: MeditationItineraryItem[] = [...medRecords]
    .sort((a, b) => {
      const ta = Number.isFinite(a.timestamp) ? a.timestamp : 0;
      const tb = Number.isFinite(b.timestamp) ? b.timestamp : 0;
      return tb - ta;
    })
    .slice(0, maxItinerary)
    .map((rec) => {
      const typeKey = classifyMeditationRecord(rec);
      const meta = getMeditationTypeMeta(typeKey, language);
      const durationMinutes =
        typeof rec.duration === 'number' && Number.isFinite(rec.duration) && rec.duration > 0
          ? Math.round(rec.duration)
          : 0;
      const scriptureLabel =
        rec.scriptureId && rec.scriptureId !== 'none' && isValidScriptureId(rec.scriptureId)
          ? getScriptureShortLabel(getScriptureMeta(rec.scriptureId), safeLanguage)
          : null;

      return {
        id: rec.id,
        date: rec.date,
        dateLabel: formatItineraryDateLabel(rec.date, today, yesterday, language),
        timeLabel: formatItineraryTimeLabel(rec.timestamp, language),
        typeKey,
        typeIcon: meta.icon,
        typeLabel: meta.label,
        typeColor: meta.color,
        durationMinutes,
        durationCompact: formatMeditationDurationParts(durationMinutes, language).compact,
        scriptureLabel,
      };
    });

  return {
    summary: {
      totalMinutes,
      todayMinutes,
      sessionCount,
      longestSession,
      averageMinutes,
      currentStreakDays,
      activeDaysInWindow,
      windowDays,
      weeklyFrequency,
      peakDayMinutes,
      totalWindowMinutes,
      totalWindowSessions,
    },
    typeBreakdown,
    frequencySeries,
    recentItinerary,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : min;
}

/**
 * Generates clamped Catmull-Rom cubic Bezier line & area SVG paths for the frequency curve.
 */
export function buildSmoothCurvePaths(
  points: MeditationFrequencyPoint[],
  width: number,
  height: number,
  padX = 12,
  padTop = 14,
  padBottom = 22
): MeditationSmoothCurvePaths {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 300;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 120;
  const safePadX = Number.isFinite(padX) && padX >= 0 ? Math.min(padX, safeWidth * 0.4) : 12;
  const safePadTop = Number.isFinite(padTop) && padTop >= 0 ? padTop : 14;
  const safePadBottom = Number.isFinite(padBottom) && padBottom >= 0 ? padBottom : 22;
  const baselineY = Math.max(safePadTop + 10, safeHeight - safePadBottom);
  const midY = (safePadTop + baselineY) / 2;

  const safePoints = Array.isArray(points)
    ? points.filter((p): p is MeditationFrequencyPoint => Boolean(p) && typeof p === 'object')
    : [];

  if (safePoints.length === 0) {
    const linePath = `M ${safePadX.toFixed(1)} ${baselineY.toFixed(1)} L ${(safeWidth - safePadX).toFixed(1)} ${baselineY.toFixed(1)}`;
    const areaPath = `${linePath} L ${(safeWidth - safePadX).toFixed(1)} ${baselineY.toFixed(1)} L ${safePadX.toFixed(1)} ${baselineY.toFixed(1)} Z`;
    return { linePath, areaPath, baselineY, midY, coords: [] };
  }

  const safeMin = (m: unknown): number =>
    typeof m === 'number' && Number.isFinite(m) && m > 0 ? m : 0;
  const maxMinutes = safePoints.reduce((maxVal, p) => Math.max(maxVal, safeMin(p.minutes)), 1);
  const usableW = Math.max(10, safeWidth - safePadX * 2);
  const usableH = Math.max(10, baselineY - safePadTop);

  const coords: MeditationSmoothCurveCoord[] = safePoints.map((p, idx) => {
    const mins = safeMin(p.minutes);
    const ratioX = safePoints.length === 1 ? 0.5 : idx / (safePoints.length - 1);
    const x = safePadX + ratioX * usableW;
    const ratioY = mins > 0 ? mins / maxMinutes : 0;
    const y = baselineY - ratioY * usableH;
    return {
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      minutes: mins,
      sessions: p.sessions,
      shortLabel: p.shortLabel,
      isToday: p.isToday,
    };
  });

  if (coords.length === 1) {
    const pt = coords[0];
    const linePath = `M ${safePadX.toFixed(1)} ${pt.y.toFixed(1)} L ${(safeWidth - safePadX).toFixed(1)} ${pt.y.toFixed(1)}`;
    const areaPath = `${linePath} L ${(safeWidth - safePadX).toFixed(1)} ${baselineY.toFixed(1)} L ${safePadX.toFixed(1)} ${baselineY.toFixed(1)} Z`;
    return { linePath, areaPath, baselineY, midY, coords };
  }

  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = clamp(p1.x + (p2.x - p0.x) / 6, p1.x, p2.x);
    const cp1y = clamp(p1.y + (p2.y - p0.y) / 6, safePadTop, baselineY);
    const cp2x = clamp(p2.x - (p3.x - p1.x) / 6, p1.x, p2.x);
    const cp2y = clamp(p2.y - (p3.y - p1.y) / 6, safePadTop, baselineY);

    linePath += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;

  return { linePath, areaPath, baselineY, midY, coords };
}

export function getMeditationAnalyticsCopy(
  language: Language | string
): MeditationAnalyticsCopy {
  if (isTraditionalChineseLanguage(language)) {
    return {
      cardTitle: '靜坐分析與行程',
      sharePill: '分享禪卡',
      window7: '7日',
      window14: '14日',
      totalLabel: '累計靜坐',
      todayLabel: '今日靜坐',
      streakLabel: '連續靜坐',
      streakUnit: '天',
      sessionsLabel: '靜坐次數',
      longestPrefix: '最長',
      curveTitle: '靜坐頻率曲線',
      activeDaysFmt: (a, w) => `活躍 ${a}/${w} 天`,
      weeklyFreqFmt: (f) => `週均 ${f} 次`,
      peakPrefix: '峰值',
      typesTitle: '打坐類型分佈',
      itineraryTitle: '近期靜坐行程',
      emptyCurveHint: '完成首次靜坐後，此處將繪製專屬頻率與時長曲線',
      emptyTypesHint: '開始任一功法打坐，即可自動統計類型佔比',
      emptyItineraryHint: '暫無近期靜坐行程，隨時點擊上方「開始打坐」起修',
      sessionsUnit: '次',
    };
  }
  if (isChineseLanguage(language)) {
    return {
      cardTitle: '静坐分析与行程',
      sharePill: '分享禅卡',
      window7: '7日',
      window14: '14日',
      totalLabel: '累计静坐',
      todayLabel: '今日静坐',
      streakLabel: '连续静坐',
      streakUnit: '天',
      sessionsLabel: '静坐次数',
      longestPrefix: '最长',
      curveTitle: '静坐频率曲线',
      activeDaysFmt: (a, w) => `活跃 ${a}/${w} 天`,
      weeklyFreqFmt: (f) => `周均 ${f} 次`,
      peakPrefix: '峰值',
      typesTitle: '打坐类型分布',
      itineraryTitle: '近期静坐行程',
      emptyCurveHint: '完成首次静坐后，此处将绘制专属频率与时长曲线',
      emptyTypesHint: '开始任一功法打坐，即可自动统计类型占比',
      emptyItineraryHint: '暂无近期静坐行程，随时点击上方「开始打坐」起修',
      sessionsUnit: '次',
    };
  }
  return {
    cardTitle: tx(language, 'Meditation Analytics & Log'),
    sharePill: tx(language, 'Share Card'),
    window7: tx(language, '7D'),
    window14: tx(language, '14D'),
    totalLabel: tx(language, 'Cumulative'),
    todayLabel: tx(language, 'Today'),
    streakLabel: tx(language, 'Streak'),
    streakUnit: tx(language, 'd'),
    sessionsLabel: tx(language, 'Sessions'),
    longestPrefix: tx(language, 'Best'),
    curveTitle: tx(language, 'Frequency Curve'),
    activeDaysFmt: (a, w) => txf(language, '{0}/{1} active days', a, w),
    weeklyFreqFmt: (f) => txf(language, '{0}/wk', f),
    peakPrefix: tx(language, 'Peak'),
    typesTitle: tx(language, 'Meditation Types'),
    itineraryTitle: tx(language, 'Recent Session Log'),
    emptyCurveHint: tx(language, 'Complete your first sit to plot your daily meditation curve'),
    emptyTypesHint: tx(language, 'Your practice type breakdown will appear once you sit'),
    emptyItineraryHint: tx(language, 'No sessions logged yet — start a session above anytime'),
    sessionsUnit: tx(language, 'sits'),
  };
}
