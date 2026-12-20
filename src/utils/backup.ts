import type { BackupPayload, CravingEvent, DailyCheckIn, WellnessRecord } from '../types';
import { addLocalDays, getLocalDateString, isValidDateString } from './date';

export interface BackupSummary {
  checkIns: number;
  meals: number;
  weights: number;
  practices: number;
  fastingSessions: number;
  wellnessRecords: number;
  cravingEvents: number;
  sacredCheckIns: number;
}

export type BackupParseResult =
  | { ok: true; payload: BackupPayload; summary: BackupSummary }
  | { ok: false; error: string };

const FORBIDDEN_BACKUP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripProtoKeys<T>(value: T): T {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripProtoKeys(item)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_BACKUP_KEYS.has(k)) continue;
    clean[k] = stripProtoKeys(v);
  }
  return clean as T;
}

const sanitizeObjectArray = <T>(arr: unknown): T[] =>
  Array.isArray(arr)
    ? arr
        .filter((item): item is T => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
        .map((item) => stripProtoKeys(item))
    : [];

const sanitizeTypedArray = <T>(arr: T[] | undefined): T[] => sanitizeObjectArray<T>(arr);

/**
 * Serializes local user records into a portable versioned JSON backup string.
 */
export function serializeBackupPayload(
  data: BackupPayload['data'],
  appVersion: string = '1.0.82'
): string {
  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: Date.now(),
    appVersion,
    data,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Parses and strictly validates a JSON backup string before touching local storage.
 */
export function parseAndValidateBackupPayload(rawJson: string): BackupParseResult {
  if (!rawJson || typeof rawJson !== 'string' || !rawJson.trim()) {
    return { ok: false, error: 'Backup JSON is empty.' };
  }
  if (rawJson.length > 25_000_000) {
    return { ok: false, error: 'Backup JSON exceeds maximum supported size.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson.trim());
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  const candidate = parsed as Partial<BackupPayload>;
  if (candidate.schemaVersion !== 1) {
    return { ok: false, error: `Unsupported schemaVersion: ${String(candidate.schemaVersion)}` };
  }
  if (!candidate.data || typeof candidate.data !== 'object' || Array.isArray(candidate.data)) {
    return { ok: false, error: 'Missing valid data object in backup.' };
  }

  const d = candidate.data;
  const arrayFields: (keyof BackupPayload['data'])[] = [
    'checkInRecords',
    'mealRecords',
    'weightRecords',
    'waterRecords',
    'practiceRecords',
    'fastingSessions',
    'sacredSiteCheckIns',
    'wellnessRecords',
    'cravingEvents',
    'vitalityResetRecords',
  ];
  for (const field of arrayFields) {
    if (d[field] !== undefined && !Array.isArray(d[field])) {
      return { ok: false, error: `Invalid array field: ${field}` };
    }
  }

  const objectFields = ['settings', 'retentionState', 'scriptureListeningStats', 'stillMindState'] as const;
  for (const field of objectFields) {
    const val = d[field];
    if (val !== undefined && (!val || typeof val !== 'object' || Array.isArray(val))) {
      return { ok: false, error: `Invalid object field: ${field}` };
    }
  }

  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt:
      typeof candidate.exportedAt === 'number' && Number.isFinite(candidate.exportedAt) && candidate.exportedAt > 0
        ? candidate.exportedAt
        : Date.now(),
    appVersion: typeof candidate.appVersion === 'string' ? candidate.appVersion.slice(0, 32) : '1.0.82',
    data: {
      settings: d.settings ? stripProtoKeys(d.settings) : d.settings,
      checkInRecords: sanitizeTypedArray(d.checkInRecords),
      mealRecords: sanitizeTypedArray(d.mealRecords),
      weightRecords: sanitizeTypedArray(d.weightRecords),
      waterRecords: sanitizeTypedArray(d.waterRecords),
      practiceRecords: sanitizeTypedArray(d.practiceRecords),
      fastingSessions: sanitizeTypedArray(d.fastingSessions),
      retentionState: d.retentionState ? stripProtoKeys(d.retentionState) : d.retentionState,
      sacredSiteCheckIns: sanitizeTypedArray(d.sacredSiteCheckIns),
      wellnessRecords: sanitizeTypedArray(d.wellnessRecords),
      cravingEvents: sanitizeObjectArray<CravingEvent>(d.cravingEvents),
      hungerRescueCount:
        typeof d.hungerRescueCount === 'number' && Number.isFinite(d.hungerRescueCount)
          ? Math.max(0, Math.floor(d.hungerRescueCount))
          : 0,
      scriptureListeningStats: d.scriptureListeningStats
        ? stripProtoKeys(d.scriptureListeningStats)
        : d.scriptureListeningStats,
      vitalityResetRecords: sanitizeTypedArray(d.vitalityResetRecords),
      stillMindState: d.stillMindState ? stripProtoKeys(d.stillMindState) : d.stillMindState,
    },
  };

  const summary: BackupSummary = {
    checkIns: payload.data.checkInRecords?.length || 0,
    meals: payload.data.mealRecords?.length || 0,
    weights: payload.data.weightRecords?.length || 0,
    practices: payload.data.practiceRecords?.length || 0,
    fastingSessions: payload.data.fastingSessions?.length || 0,
    wellnessRecords: payload.data.wellnessRecords?.length || 0,
    cravingEvents: payload.data.cravingEvents?.length || 0,
    sacredCheckIns: payload.data.sacredSiteCheckIns?.length || 0,
  };

  return { ok: true, payload, summary };
}

export interface WellnessSummary {
  totalRecords: number;
  recent7DaysCount: number;
  windowDays: 7 | 30 | 90;
  windowCount: number;
  avgEnergy: number;
  avgHunger: number;
  avgMood: number;
  avgSleep: number;
  latestWaistCm: number | null;
  waistDeltaCm: number | null; // Positive means waist reduced (firstWaist - latestWaist)
  waistSeries: Array<{ date: string; waistCm: number }>;
  fastingDaySleepAvg: number | null;
  nonFastingDaySleepAvg: number | null;
  fastingDayEnergyAvg: number | null;
  nonFastingDayEnergyAvg: number | null;
}

const finiteAvgOrNull = (nums: number[]): number | null => {
  const valid = nums.filter((n) => typeof n === 'number' && Number.isFinite(n));
  return valid.length === 0 ? null : Number((valid.reduce((s, n) => s + n, 0) / valid.length).toFixed(1));
};

const avg = (nums: number[]): number => finiteAvgOrNull(nums) ?? 0;

/**
 * Computes 7/30/90-day wellness averages, waist delta & series, and fasting-day comparison.
 */
export function computeWellnessSummary(
  records: WellnessRecord[],
  checkIns: DailyCheckIn[],
  today: string = getLocalDateString(),
  windowDays: 7 | 30 | 90 = 7
): WellnessSummary {
  const safeToday = isValidDateString(today) ? today : getLocalDateString();
  const safeWindowDays: 7 | 30 | 90 = windowDays === 30 || windowDays === 90 ? windowDays : 7;
  const rawRecords = Array.isArray(records)
    ? records.filter(
        (r) =>
          Boolean(r) &&
          typeof r === 'object' &&
          isValidDateString(r.date) &&
          r.date <= safeToday
      )
    : [];
  const byDate = new Map<string, WellnessRecord>();
  for (const r of rawRecords) {
    const prev = byDate.get(r.date);
    const rTs = typeof r.timestamp === 'number' && Number.isFinite(r.timestamp) ? r.timestamp : 0;
    const prevTs = prev && typeof prev.timestamp === 'number' && Number.isFinite(prev.timestamp) ? prev.timestamp : 0;
    if (!prev || rTs >= prevTs) {
      byDate.set(r.date, r);
    }
  }
  const safeRecords = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const safeCheckIns = Array.isArray(checkIns)
    ? checkIns.filter((c) => Boolean(c) && typeof c === 'object' && typeof c.date === 'string')
    : [];

  if (safeRecords.length === 0) {
    return {
      totalRecords: 0,
      recent7DaysCount: 0,
      windowDays: safeWindowDays,
      windowCount: 0,
      avgEnergy: 0,
      avgHunger: 0,
      avgMood: 0,
      avgSleep: 0,
      latestWaistCm: null,
      waistDeltaCm: null,
      waistSeries: [],
      fastingDaySleepAvg: null,
      nonFastingDaySleepAvg: null,
      fastingDayEnergyAvg: null,
      nonFastingDayEnergyAvg: null,
    };
  }

  const cutoff7d = addLocalDays(safeToday, -6);
  const recent7 = safeRecords.filter((r) => r.date >= cutoff7d && r.date <= safeToday);
  const cutoffWindow = addLocalDays(safeToday, -(safeWindowDays - 1));
  const inWindow = safeRecords.filter((r) => r.date >= cutoffWindow && r.date <= safeToday);
  const sample = inWindow.length > 0 ? inWindow : safeRecords;

  const isValidWaistRecord = (r: WellnessRecord): r is WellnessRecord & { waistCm: number } =>
    typeof r.waistCm === 'number' && Number.isFinite(r.waistCm) && r.waistCm >= 30 && r.waistCm <= 250;
  const allWaistRecords = [...safeRecords]
    .filter(isValidWaistRecord)
    .sort((a, b) => a.date.localeCompare(b.date));
  const windowWaistRecords = [...sample]
    .filter(isValidWaistRecord)
    .sort((a, b) => a.date.localeCompare(b.date));
  const waistSeries = windowWaistRecords.map((r) => ({
    date: r.date,
    waistCm: Number(r.waistCm.toFixed(1)),
  }));
  const latestWaistCm =
    allWaistRecords.length > 0 ? Number(allWaistRecords[allWaistRecords.length - 1].waistCm.toFixed(1)) : null;
  const waistDeltaCm =
    allWaistRecords.length >= 2
      ? Number((allWaistRecords[0].waistCm - allWaistRecords[allWaistRecords.length - 1].waistCm).toFixed(1))
      : null;

  const completedDates = new Set(safeCheckIns.filter((c) => c.completed).map((c) => c.date));
  const fastingWellness = safeRecords.filter((r) => completedDates.has(r.date));
  const nonFastingWellness = safeRecords.filter((r) => !completedDates.has(r.date));

  return {
    totalRecords: safeRecords.length,
    recent7DaysCount: recent7.length,
    windowDays: safeWindowDays,
    windowCount: inWindow.length,
    avgEnergy: avg(sample.map((r) => r.energy)),
    avgHunger: avg(sample.map((r) => r.hunger)),
    avgMood: avg(sample.map((r) => r.mood)),
    avgSleep: avg(sample.map((r) => r.sleep)),
    latestWaistCm,
    waistDeltaCm,
    waistSeries,
    fastingDaySleepAvg: fastingWellness.length > 0 ? finiteAvgOrNull(fastingWellness.map((r) => r.sleep)) : null,
    nonFastingDaySleepAvg: nonFastingWellness.length > 0 ? finiteAvgOrNull(nonFastingWellness.map((r) => r.sleep)) : null,
    fastingDayEnergyAvg: fastingWellness.length > 0 ? finiteAvgOrNull(fastingWellness.map((r) => r.energy)) : null,
    nonFastingDayEnergyAvg: nonFastingWellness.length > 0 ? finiteAvgOrNull(nonFastingWellness.map((r) => r.energy)) : null,
  };
}
