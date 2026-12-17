import type {
  DailyCheckIn,
  LeaderboardEntry,
  PracticeCurveDayPoint,
  PracticeCurveMonthPoint,
  PracticeRecord,
  SharedStats,
} from '../types';
import { tx } from '../i18n/uiPhrasebook';
import { addLocalDays, getLocalDateString, isValidDateString } from './date';

export type PracticeCurveTimeframe = '30d' | 'journey';
export type PracticeCurveMetric = 'meditation' | 'fasting';

export interface PracticeCurvePlotPoint {
  key: string;
  shortLabel: string;
  fullLabel: string;
  value: number;
  meditationMinutes: number;
  fastingDone?: boolean;
  fastingDays?: number;
  isCurrent?: boolean;
}

export interface PracticeCurveRenderSeries {
  points: PracticeCurvePlotPoint[];
  hasRealCurve: boolean;
  isPeriodFallback: boolean;
  hasDailyCurve: boolean;
  hasMonthlyCurve: boolean;
  peakValue: number;
  activeCount: number;
  totalCount: number;
}

export interface BezierCurveCoord {
  x: number;
  y: number;
  value: number;
}

export interface BezierCurveGeometry {
  linePath: string;
  areaPath: string;
  baselineY: number;
  midY: number;
  coords: BezierCurveCoord[];
}

const VALID_MONTH_RE = /^\d{4}-(?:0[1-9]|1[0-2])$/;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function safeNonNegInt(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0;
}

function enumerateMonthsInclusive(startMonth: string, endMonth: string): string[] {
  if (!VALID_MONTH_RE.test(startMonth) || !VALID_MONTH_RE.test(endMonth)) {
    return [];
  }
  const [sy, sm] = startMonth.split('-').map(Number);
  const [ey, em] = endMonth.split('-').map(Number);
  if (sm < 1 || sm > 12 || em < 1 || em > 12) return [];
  let y = sy;
  let m = sm;
  const out: string[] = [];
  let guard = 0;
  while ((y < ey || (y === ey && m <= em)) && guard < 240) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    guard += 1;
  }
  return out;
}

/**
 * Builds compact daily (30-day) and monthly (up to 24-month continuous) practice
 * curve arrays from local check-in and meditation records for PartyKit sync & local preview.
 */
export function buildPractitionerCurvePayload(
  checkInRecords: DailyCheckIn[],
  practiceRecords: PracticeRecord[],
  today: string = getLocalDateString(),
): {
  dailyCurve: PracticeCurveDayPoint[];
  monthlyCurve: PracticeCurveMonthPoint[];
  practiceStartDate?: string;
} {
  const safeToday = isValidDateString(today) ? today : getLocalDateString();
  const safeCheckIns = Array.isArray(checkInRecords) ? checkInRecords : [];
  const safePractices = Array.isArray(practiceRecords) ? practiceRecords : [];
  const completedFastingByDate = new Set<string>();
  const medByDate = new Map<string, number>();

  const monthlyFastingMap = new Map<string, Set<string>>();
  const monthlyMedMap = new Map<string, number>();

  let earliestDate: string | undefined;
  const considerDate = (d: string) => {
    if (!isValidDateString(d) || d > safeToday) return;
    if (!earliestDate || d < earliestDate) {
      earliestDate = d;
    }
  };

  for (const rec of safeCheckIns) {
    if (!rec || !rec.completed || !isValidDateString(rec.date) || rec.date > safeToday) continue;
    completedFastingByDate.add(rec.date);
    considerDate(rec.date);
    const month = rec.date.slice(0, 7);
    let set = monthlyFastingMap.get(month);
    if (!set) {
      set = new Set<string>();
      monthlyFastingMap.set(month, set);
    }
    set.add(rec.date);
  }

  for (const rec of safePractices) {
    if (!rec || rec.type !== 'meditation' || !isValidDateString(rec.date) || rec.date > safeToday) continue;
    const mins = typeof rec.duration === 'number' && Number.isFinite(rec.duration) && rec.duration > 0
      ? Math.round(rec.duration)
      : 0;
    considerDate(rec.date);
    medByDate.set(rec.date, Math.min(1440, (medByDate.get(rec.date) || 0) + mins));
    const month = rec.date.slice(0, 7);
    monthlyMedMap.set(month, Math.min(44640, (monthlyMedMap.get(month) || 0) + mins));
  }

  const dailyCurve: PracticeCurveDayPoint[] = [];
  for (let offset = 29; offset >= 0; offset--) {
    const date = addLocalDays(safeToday, -offset);
    dailyCurve.push({
      date,
      fasting: completedFastingByDate.has(date) ? 1 : 0,
      meditation: Math.min(1440, Math.round(medByDate.get(date) || 0)),
    });
  }

  let monthlyCurve: PracticeCurveMonthPoint[] = [];
  if (earliestDate) {
    const startMonth = earliestDate.slice(0, 7);
    const endMonth = safeToday.slice(0, 7);
    const allMonths = enumerateMonthsInclusive(startMonth, endMonth).slice(-24);
    monthlyCurve = allMonths.map((month) => ({
      month,
      fastingDays: Math.min(31, monthlyFastingMap.get(month)?.size || 0),
      meditationMinutes: Math.min(44640, Math.round(monthlyMedMap.get(month) || 0)),
    }));
  }

  return {
    dailyCurve,
    monthlyCurve,
    practiceStartDate: earliestDate,
  };
}

/**
 * Resolves the plot series for PractitionerCurveChart:
 * - Uses true 30-day daily or up-to-24-month journey curve when SharedStats carries arrays.
 * - Falls back honestly to a 3-stage Week/Month/Year trajectory for legacy users on old app versions.
 */
export function buildPracticeCurveRenderSeries({
  entry,
  sharedStats,
  timeframe,
  metric,
  language,
}: {
  entry?: LeaderboardEntry | null;
  sharedStats?: SharedStats | null;
  timeframe: PracticeCurveTimeframe;
  metric: PracticeCurveMetric;
  language: string;
}): PracticeCurveRenderSeries {
  const rawLang = typeof language === 'string' ? language.trim() : '';
  const isHant = !/^zh[-_]hans\b/i.test(rawLang) && (rawLang === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(rawLang));
  const isZh = rawLang === 'zh' || isHant || /^zh(?:[-_]|$)/i.test(rawLang);

  const dailyMap = new Map<string, PracticeCurveDayPoint>();
  const rawDailyCurve = sharedStats?.dailyCurve;
  if (Array.isArray(rawDailyCurve)) {
    for (const d of rawDailyCurve) {
      if (!d || !isValidDateString(d.date)) continue;
      const prev = dailyMap.get(d.date);
      if (!prev) {
        dailyMap.set(d.date, {
          date: d.date,
          fasting: d.fasting === 1 ? 1 : 0,
          meditation: safeNonNegInt(d.meditation),
        });
      } else {
        dailyMap.set(d.date, {
          date: d.date,
          fasting: prev.fasting === 1 || d.fasting === 1 ? 1 : 0,
          meditation: Math.max(safeNonNegInt(prev.meditation), safeNonNegInt(d.meditation)),
        });
      }
    }
  }
  const daily = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  const monthlyMap = new Map<string, PracticeCurveMonthPoint>();
  const rawMonthlyCurve = sharedStats?.monthlyCurve;
  if (Array.isArray(rawMonthlyCurve)) {
    for (const m of rawMonthlyCurve) {
      if (!m || !VALID_MONTH_RE.test(m.month)) continue;
      const prev = monthlyMap.get(m.month);
      if (!prev) {
        monthlyMap.set(m.month, {
          month: m.month,
          fastingDays: safeNonNegInt(m.fastingDays),
          meditationMinutes: safeNonNegInt(m.meditationMinutes),
        });
      } else {
        monthlyMap.set(m.month, {
          month: m.month,
          fastingDays: Math.max(safeNonNegInt(prev.fastingDays), safeNonNegInt(m.fastingDays)),
          meditationMinutes: Math.max(
            safeNonNegInt(prev.meditationMinutes),
            safeNonNegInt(m.meditationMinutes)
          ),
        });
      }
    }
  }
  const monthly = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  const hasDailyCurve = daily.length > 0;
  const hasMonthlyCurve = monthly.length > 0;

  if (hasDailyCurve || hasMonthlyCurve) {
    const useDaily = timeframe === '30d' && hasDailyCurve ? true : !hasMonthlyCurve;

    if (useDaily && hasDailyCurve) {
      let runningFasting = 0;
      const points: PracticeCurvePlotPoint[] = daily.map((d, idx) => {
        const fastingDone = d.fasting === 1;
        if (fastingDone) runningFasting += 1;
        const medMins = safeNonNegInt(d.meditation);
        const mmDd = `${d.date.slice(5, 7)}/${d.date.slice(8, 10)}`;
        const isLast = idx === daily.length - 1;
        return {
          key: d.date,
          shortLabel: idx === 0 || idx === Math.floor(daily.length / 2) || isLast ? mmDd : '',
          fullLabel: d.date,
          value: metric === 'meditation' ? medMins : runningFasting,
          meditationMinutes: medMins,
          fastingDone,
          isCurrent: isLast,
        };
      });

      const activeCount = points.filter((p) =>
        metric === 'meditation' ? p.meditationMinutes > 0 : Boolean(p.fastingDone)
      ).length;
      const peakValue = points.reduce((m, p) => Math.max(m, p.value), 0);

      return {
        points,
        hasRealCurve: true,
        isPeriodFallback: false,
        hasDailyCurve,
        hasMonthlyCurve,
        peakValue,
        activeCount,
        totalCount: points.length,
      };
    }

    const points: PracticeCurvePlotPoint[] = monthly.map((m, idx) => {
      const fDays = safeNonNegInt(m.fastingDays);
      const medMins = safeNonNegInt(m.meditationMinutes);
      const isLast = idx === monthly.length - 1;
      const shortLabel = `${m.month.slice(2, 4)}/${m.month.slice(5, 7)}`;
      return {
        key: m.month,
        shortLabel,
        fullLabel: m.month,
        value: metric === 'meditation' ? medMins : fDays,
        meditationMinutes: medMins,
        fastingDays: fDays,
        isCurrent: isLast,
      };
    });

    const activeCount = points.filter((p) =>
      metric === 'meditation' ? p.meditationMinutes > 0 : (p.fastingDays || 0) > 0
    ).length;
    const peakValue = points.reduce((m, p) => Math.max(m, p.value), 0);

    return {
      points,
      hasRealCurve: true,
      isPeriodFallback: false,
      hasDailyCurve,
      hasMonthlyCurve,
      peakValue,
      activeCount,
      totalCount: points.length,
    };
  }

  // Honest 3-stage period trajectory fallback for legacy peers without uploaded daily/monthly arrays
  const weekMed = safeNonNegInt(entry?.meditationMinutesThisWeek);
  const weekFast = safeNonNegInt(entry?.fastingDaysThisWeek);
  const monthMed = safeNonNegInt(entry?.meditationMinutesThisMonth);
  const monthFast = safeNonNegInt(entry?.fastingDaysThisMonth);
  const yearMed = safeNonNegInt(entry?.meditationMinutesThisYear ?? sharedStats?.totalMeditationMinutes);
  const yearFast = safeNonNegInt(entry?.fastingDaysThisYear ?? sharedStats?.totalFastingDays);

  const weekVal = metric === 'fasting' ? weekFast : weekMed;
  const monthVal = metric === 'fasting' ? monthFast : monthMed;
  const yearVal = metric === 'fasting' ? yearFast : yearMed;

  const weekLabel = isHant ? '本週' : isZh ? '本周' : tx(language, 'This Week');
  const monthLabel = isZh ? '本月' : tx(language, 'This Month');
  const yearLabel = isZh ? '今年' : tx(language, 'This Year');

  const points: PracticeCurvePlotPoint[] = [
    {
      key: 'week',
      shortLabel: weekLabel,
      fullLabel: weekLabel,
      value: weekVal,
      meditationMinutes: weekMed,
      fastingDays: weekFast,
    },
    {
      key: 'month',
      shortLabel: monthLabel,
      fullLabel: monthLabel,
      value: monthVal,
      meditationMinutes: monthMed,
      fastingDays: monthFast,
    },
    {
      key: 'year',
      shortLabel: yearLabel,
      fullLabel: yearLabel,
      value: yearVal,
      meditationMinutes: yearMed,
      fastingDays: yearFast,
      isCurrent: true,
    },
  ];

  const peakValue = points.reduce((m, p) => Math.max(m, p.value), 0);
  const activeCount = points.filter((p) => p.value > 0).length;

  return {
    points,
    hasRealCurve: false,
    isPeriodFallback: true,
    hasDailyCurve: false,
    hasMonthlyCurve: false,
    peakValue,
    activeCount,
    totalCount: points.length,
  };
}

/**
 * Generates smooth Catmull-Rom cubic Bezier SVG paths and coordinates clamped inside plot bounds.
 */
const round1 = (v: number): number => Math.round(v * 10) / 10;

export function buildBezierCurveGeometry(
  values: number[],
  width: number,
  height: number,
  padX = 14,
  padTop = 16,
  padBottom = 22,
  scaleMax?: number,
): BezierCurveGeometry {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 300;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 120;
  const safePadX = Number.isFinite(padX) && padX >= 0 ? Math.min(padX, safeWidth * 0.4) : 14;
  const safePadTop = Number.isFinite(padTop) && padTop >= 0 ? padTop : 16;
  const safePadBottom = Number.isFinite(padBottom) && padBottom >= 0 ? padBottom : 22;
  const baselineY = Math.max(safePadTop + 10, safeHeight - safePadBottom);
  const midY = (safePadTop + baselineY) / 2;

  const n = values ? values.length : 0;
  if (n === 0) {
    const px = round1(safePadX);
    const rx = round1(safeWidth - safePadX);
    const by = round1(baselineY);
    const linePath = `M ${px} ${by} L ${rx} ${by}`;
    const areaPath = `${linePath} L ${rx} ${by} L ${px} ${by} Z`;
    return { linePath, areaPath, baselineY, midY, coords: [] };
  }

  let maxVal = Math.max(1, scaleMax && Number.isFinite(scaleMax) ? scaleMax : 0);
  const safeValues = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const raw = values[i];
    const v = Number.isFinite(raw) && raw > 0 ? raw : 0;
    safeValues[i] = v;
    if (v > maxVal) maxVal = v;
  }

  const usableW = Math.max(10, safeWidth - safePadX * 2);
  const usableH = Math.max(10, baselineY - safePadTop);
  const invDenom = n === 1 ? 0 : 1 / (n - 1);
  const invMax = 1 / maxVal;

  const coords = new Array<BezierCurveCoord>(n);
  for (let idx = 0; idx < n; idx++) {
    const safeVal = safeValues[idx];
    const ratioX = n === 1 ? 0.5 : idx * invDenom;
    const x = safePadX + ratioX * usableW;
    const y = safeVal > 0 ? baselineY - (safeVal * invMax) * usableH : baselineY;
    coords[idx] = {
      x: round1(x),
      y: round1(y),
      value: safeVal,
    };
  }

  if (n === 1) {
    const pt = coords[0];
    const px = round1(safePadX);
    const rx = round1(safeWidth - safePadX);
    const by = round1(baselineY);
    const linePath = `M ${px} ${pt.y} L ${rx} ${pt.y}`;
    const areaPath = `${linePath} L ${rx} ${by} L ${px} ${by} Z`;
    return { linePath, areaPath, baselineY, midY, coords };
  }

  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = coords[i > 0 ? i - 1 : 0];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2 < n ? i + 2 : n - 1];

    const cp1x = round1(clamp(p1.x + (p2.x - p0.x) / 6, p1.x, p2.x));
    const cp1y = round1(clamp(p1.y + (p2.y - p0.y) / 6, safePadTop, baselineY));
    const cp2x = round1(clamp(p2.x - (p3.x - p1.x) / 6, p1.x, p2.x));
    const cp2y = round1(clamp(p2.y - (p3.y - p1.y) / 6, safePadTop, baselineY));

    linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  const first = coords[0];
  const last = coords[n - 1];
  const by = round1(baselineY);
  const areaPath = `${linePath} L ${last.x} ${by} L ${first.x} ${by} Z`;

  return { linePath, areaPath, baselineY, midY, coords };
}

/**
 * Aligns a secondary practitioner's series values to match the primary practitioner's keys.
 * Returns [] if either series is empty or all aligned comparison values are 0.
 */
export function alignCompareCurveValues(
  primaryPoints: readonly PracticeCurvePlotPoint[],
  comparePoints: readonly PracticeCurvePlotPoint[],
): number[] {
  const n = Array.isArray(primaryPoints) ? primaryPoints.length : 0;
  const m = Array.isArray(comparePoints) ? comparePoints.length : 0;
  if (n === 0 || m === 0) {
    return [];
  }

  // Zero-Map fast path when primary and compare buckets share identical ordered keys (typical 30d/12w/12m charts)
  if (n === m) {
    const aligned = new Array<number>(n);
    let keysMatch = true;
    let hasPositive = false;
    for (let i = 0; i < n; i++) {
      const pPt = primaryPoints[i];
      const cPt = comparePoints[i];
      if (!pPt || !cPt || pPt.key !== cPt.key) {
        keysMatch = false;
        break;
      }
      const val = Number.isFinite(cPt.value) && cPt.value > 0 ? cPt.value : 0;
      if (val > 0) hasPositive = true;
      aligned[i] = val;
    }
    if (keysMatch) {
      return hasPositive ? aligned : [];
    }
  }

  const byKey = new Map<string, number>();
  for (let i = 0; i < m; i++) {
    const pt = comparePoints[i];
    if (!pt) continue;
    byKey.set(pt.key, Number.isFinite(pt.value) && pt.value > 0 ? pt.value : 0);
  }
  const aligned = new Array<number>(n);
  let hasPositive = false;
  for (let i = 0; i < n; i++) {
    const pt = primaryPoints[i];
    const val = pt ? byKey.get(pt.key) ?? 0 : 0;
    if (val > 0) hasPositive = true;
    aligned[i] = val;
  }
  return hasPositive ? aligned : [];
}

/**
 * Maps a touch X coordinate within a chart container onto the nearest curve point index.
 * Aligns with SVG horizontal padding ratio (default 12 / 292) and clamps safely to [0, pointCount - 1].
 */
export function resolveCurveScrubIndex(
  locationX: number,
  containerWidth: number,
  pointCount: number,
  paddingRatio = 12 / 292
): number {
  const safeCount = Number.isFinite(pointCount) ? Math.floor(pointCount) : 0;
  if (safeCount <= 0) return -1;
  if (safeCount === 1) return 0;
  if (!Number.isFinite(containerWidth) || containerWidth <= 0 || !Number.isFinite(locationX)) {
    return safeCount - 1;
  }
  const safePadRatio = Number.isFinite(paddingRatio) && paddingRatio >= 0 ? paddingRatio : 12 / 292;
  const padPx = Math.max(0, Math.min(containerWidth * 0.25, containerWidth * safePadRatio));
  const usableW = Math.max(1, containerWidth - padPx * 2);
  const ratio = Math.max(0, Math.min(1, (locationX - padPx) / usableW));
  return Math.round(ratio * (safeCount - 1));
}

export interface PracticeMomentum {
  trend: 'up' | 'steady' | 'down' | 'new' | 'none';
  recentTotal: number;
  priorTotal: number;
  deltaPct: number | null;
}

/**
 * Compares the last 7 daily curve points against the prior 7 days (days -14..-8)
 * to surface practice momentum without distortion from cumulative curves.
 */
export function computePracticeMomentum(
  points: PracticeCurvePlotPoint[],
  metric: PracticeCurveMetric
): PracticeMomentum {
  if (!Array.isArray(points) || points.length < 14) {
    return { trend: 'none', recentTotal: 0, priorTotal: 0, deltaPct: null };
  }
  const sumWindow = (slice: PracticeCurvePlotPoint[]) =>
    slice.reduce((acc, pt) => {
      if (!pt) return acc;
      if (metric === 'fasting') return acc + (pt.fastingDone ? 1 : 0);
      const mins = Number.isFinite(pt.meditationMinutes) && pt.meditationMinutes > 0 ? pt.meditationMinutes : 0;
      return acc + mins;
    }, 0);

  const priorTotal = sumWindow(points.slice(-14, -7));
  const recentTotal = sumWindow(points.slice(-7));

  if (recentTotal === 0 && priorTotal === 0) {
    return { trend: 'none', recentTotal: 0, priorTotal: 0, deltaPct: null };
  }
  if (priorTotal === 0 && recentTotal > 0) {
    return { trend: 'new', recentTotal, priorTotal, deltaPct: null };
  }
  const rawPct = Math.max(-99, Math.min(999, Math.round(((recentTotal - priorTotal) / priorTotal) * 100)));
  if (Math.abs(rawPct) <= 5) {
    return { trend: 'steady', recentTotal, priorTotal, deltaPct: rawPct };
  }
  return {
    trend: rawPct > 0 ? 'up' : 'down',
    recentTotal,
    priorTotal,
    deltaPct: rawPct,
  };
}
