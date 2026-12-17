import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import { isValidDateString } from '../utils/date';

const LOCAL_HEALTH_METRICS_KEY = '@guowu_local_health_metrics_v1';

const finiteNum = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

const finiteRound = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null;

const clampFinite = (v: unknown, min: number, max: number, round = false): number | null => {
  const n = round ? finiteRound(v) : finiteNum(v);
  if (n === null) return null;
  return Math.max(min, Math.min(max, n));
};

function sanitizeSleepByDate(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return Object.create(null);
  const out: Record<string, number> = Object.create(null);
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(k) &&
      isValidDateString(k) &&
      typeof v === 'number' &&
      Number.isFinite(v) &&
      v >= 0 &&
      v <= 24
    ) {
      out[k] = v;
    }
  }
  return out;
}

let inFlightAppleHealthSync: Promise<NativeHealthMetrics> | null = null;
let inFlightHealthConnectSync: Promise<NativeHealthMetrics> | null = null;

export interface NativeHealthMetrics {
  available: boolean;
  authorized: boolean;
  latestWeightKg: number | null;
  lastNightSleepHours: number | null;
  todaySteps: number | null;
  restingHeartRateBpm?: number | null;
  hrvMs?: number | null;
  activeCaloriesKcal?: number | null;
  bodyFatPct?: number | null;
  mindfulMinutes7d?: number | null;
  recentMenstrualFlowDetected?: boolean;
  source?: 'apple_health' | 'health_connect' | 'local_manual';
  sleepByDate: Record<string, number>;
  syncedAt: number;
}

interface GuowuHealthKitNative {
  isAvailable(): Promise<boolean>;
  requestAuthorization(): Promise<boolean>;
  syncLatestMetrics(): Promise<{
    latestWeightKg?: number | null;
    bodyFatPct?: number | null;
    lastNightSleepHours?: number | null;
    todaySteps?: number | null;
    activeCaloriesKcal?: number | null;
    restingHeartRateBpm?: number | null;
    hrvMs?: number | null;
    mindfulMinutes7d?: number | null;
    recentMenstrualFlowDetected?: boolean;
    sleepByDate?: Record<string, number>;
  }>;
  saveMindfulMinutes(startMs: number, endMs: number): Promise<boolean>;
  saveWeightKg?(weightKg: number, timestampMs: number): Promise<boolean>;
  saveWaterMl?(waterMl: number, timestampMs: number): Promise<boolean>;
}

interface GuowuHealthConnectNative {
  isAvailable(): Promise<boolean>;
  getStatus(): Promise<{ available: boolean; sdkInt: number; mode: string }>;
  openHealthConnect(): Promise<boolean>;
  syncLatestMetrics?(): Promise<{
    available?: boolean;
    authorized?: boolean;
    latestWeightKg?: number | null;
    lastNightSleepHours?: number | null;
    todaySteps?: number | null;
    restingHeartRateBpm?: number | null;
    hrvMs?: number | null;
    sleepByDate?: Record<string, number>;
  }>;
}

const androidHealthConnectModule = NativeModules.GuowuHealthConnect as
  | GuowuHealthConnectNative
  | undefined;

const nativeModule = NativeModules.GuowuHealthKit as GuowuHealthKitNative | undefined;

export async function isAppleHealthAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios' || !nativeModule?.isAvailable) return false;
  try {
    return await nativeModule.isAvailable();
  } catch {
    return false;
  }
}

export async function authorizeAppleHealth(): Promise<boolean> {
  if (Platform.OS !== 'ios' || !nativeModule?.requestAuthorization) return false;
  try {
    return await nativeModule.requestAuthorization();
  } catch {
    return false;
  }
}

export async function syncAppleHealthMetrics(): Promise<NativeHealthMetrics> {
  if (Platform.OS !== 'ios' || !nativeModule?.syncLatestMetrics) {
    return {
      available: false,
      authorized: false,
      latestWeightKg: null,
      lastNightSleepHours: null,
      todaySteps: null,
      sleepByDate: Object.create(null),
      syncedAt: Date.now(),
    };
  }
  if (inFlightAppleHealthSync) return inFlightAppleHealthSync;
  inFlightAppleHealthSync = (async (): Promise<NativeHealthMetrics> => {
    try {
      const ok = await authorizeAppleHealth();
      if (!ok) {
        return {
          available: true,
          authorized: false,
          latestWeightKg: null,
          lastNightSleepHours: null,
          todaySteps: null,
          sleepByDate: Object.create(null),
          syncedAt: Date.now(),
        };
      }
      const raw = await nativeModule.syncLatestMetrics();
      const metrics: NativeHealthMetrics = {
        available: true,
        authorized: true,
        latestWeightKg: clampFinite(raw?.latestWeightKg, 20, 350),
        bodyFatPct: clampFinite(raw?.bodyFatPct, 2, 75),
        lastNightSleepHours: clampFinite(raw?.lastNightSleepHours, 0, 24),
        todaySteps: clampFinite(raw?.todaySteps, 0, 200000, true),
        activeCaloriesKcal: clampFinite(raw?.activeCaloriesKcal, 0, 20000, true),
        restingHeartRateBpm: clampFinite(raw?.restingHeartRateBpm, 25, 220, true),
        hrvMs: clampFinite(raw?.hrvMs, 0, 500, true),
        mindfulMinutes7d: clampFinite(raw?.mindfulMinutes7d, 0, 10080, true),
        recentMenstrualFlowDetected: Boolean(raw?.recentMenstrualFlowDetected),
        source: 'apple_health',
        sleepByDate: sanitizeSleepByDate(raw?.sleepByDate),
        syncedAt: Date.now(),
      };
      await AsyncStorage.setItem(LOCAL_HEALTH_METRICS_KEY, JSON.stringify(metrics)).catch(() => {});
      return metrics;
    } catch {
      return {
        available: true,
        authorized: false,
        latestWeightKg: null,
        lastNightSleepHours: null,
        todaySteps: null,
        sleepByDate: Object.create(null),
        syncedAt: Date.now(),
      };
    }
  })().finally(() => {
    inFlightAppleHealthSync = null;
  });
  return inFlightAppleHealthSync;
}

export async function loadLocalHealthMetrics(): Promise<NativeHealthMetrics | null> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_HEALTH_METRICS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!(parsed && typeof parsed === 'object' && !Array.isArray(parsed))) return null;
    const obj = parsed as Partial<NativeHealthMetrics>;
    const validSource =
      obj.source === 'apple_health' || obj.source === 'health_connect' || obj.source === 'local_manual'
        ? obj.source
        : undefined;
    return {
      available: Boolean(obj.available),
      authorized: Boolean(obj.authorized),
      latestWeightKg: clampFinite(obj.latestWeightKg, 20, 350),
      bodyFatPct: clampFinite(obj.bodyFatPct, 2, 75),
      lastNightSleepHours: clampFinite(obj.lastNightSleepHours, 0, 24),
      todaySteps: clampFinite(obj.todaySteps, 0, 200000, true),
      activeCaloriesKcal: clampFinite(obj.activeCaloriesKcal, 0, 20000, true),
      restingHeartRateBpm: clampFinite(obj.restingHeartRateBpm, 25, 220, true),
      hrvMs: clampFinite(obj.hrvMs, 0, 500, true),
      mindfulMinutes7d: clampFinite(obj.mindfulMinutes7d, 0, 10080, true),
      recentMenstrualFlowDetected: Boolean(obj.recentMenstrualFlowDetected),
      ...(validSource ? { source: validSource } : {}),
      sleepByDate: sanitizeSleepByDate(obj.sleepByDate),
      syncedAt: typeof obj.syncedAt === 'number' && Number.isFinite(obj.syncedAt) ? obj.syncedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export async function saveManualLocalHealthMetrics(
  patch: Partial<
    Pick<
      NativeHealthMetrics,
      'lastNightSleepHours' | 'todaySteps' | 'restingHeartRateBpm' | 'hrvMs' | 'activeCaloriesKcal' | 'bodyFatPct'
    >
  >,
  existing?: NativeHealthMetrics | null
): Promise<NativeHealthMetrics> {
  const hasPatch = Boolean(patch && typeof patch === 'object');
  const next: NativeHealthMetrics = {
    available: existing?.available ?? Platform.OS === 'ios',
    authorized: existing?.authorized ?? false,
    latestWeightKg: existing?.latestWeightKg ?? null,
    sleepByDate: sanitizeSleepByDate(existing?.sleepByDate),
    lastNightSleepHours:
      hasPatch && patch.lastNightSleepHours !== undefined
        ? clampFinite(finiteNum(patch.lastNightSleepHours), 0, 24)
        : (existing?.lastNightSleepHours ?? null),
    todaySteps:
      hasPatch && patch.todaySteps !== undefined
        ? clampFinite(patch.todaySteps, 0, 200000, true)
        : (existing?.todaySteps ?? null),
    restingHeartRateBpm:
      hasPatch && patch.restingHeartRateBpm !== undefined
        ? clampFinite(patch.restingHeartRateBpm, 25, 220, true)
        : (existing?.restingHeartRateBpm ?? null),
    hrvMs:
      hasPatch && patch.hrvMs !== undefined
        ? clampFinite(patch.hrvMs, 0, 500, true)
        : (existing?.hrvMs ?? null),
    activeCaloriesKcal:
      hasPatch && patch.activeCaloriesKcal !== undefined
        ? clampFinite(patch.activeCaloriesKcal, 0, 20000, true)
        : (existing?.activeCaloriesKcal ?? null),
    bodyFatPct:
      hasPatch && patch.bodyFatPct !== undefined
        ? clampFinite(patch.bodyFatPct, 2, 75)
        : (existing?.bodyFatPct ?? null),
    mindfulMinutes7d: existing?.mindfulMinutes7d ?? null,
    recentMenstrualFlowDetected: existing?.recentMenstrualFlowDetected,
    source: 'local_manual',
    syncedAt: Date.now(),
  };
  await AsyncStorage.setItem(LOCAL_HEALTH_METRICS_KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function saveMindfulMinutesToAppleHealth(
  startMs: number,
  endMs: number
): Promise<boolean> {
  if (Platform.OS !== 'ios' || !nativeModule?.saveMindfulMinutes) return false;
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs || endMs - startMs > 24 * 3600_000) return false;
  try {
    return await nativeModule.saveMindfulMinutes(startMs, endMs);
  } catch {
    return false;
  }
}

export async function saveWeightToAppleHealth(
  weightKg: number,
  timestampMs: number = Date.now()
): Promise<boolean> {
  if (Platform.OS !== 'ios' || !nativeModule?.saveWeightKg) return false;
  if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 350) return false;
  const safeTs = Number.isFinite(timestampMs) && timestampMs > 0 ? timestampMs : Date.now();
  try {
    return await nativeModule.saveWeightKg(weightKg, safeTs);
  } catch {
    return false;
  }
}

export async function saveWaterToAppleHealth(
  waterMl: number,
  timestampMs: number = Date.now()
): Promise<boolean> {
  if (Platform.OS !== 'ios' || !nativeModule?.saveWaterMl) return false;
  if (!Number.isFinite(waterMl) || waterMl <= 0 || waterMl > 5000) return false;
  const safeTs = Number.isFinite(timestampMs) && timestampMs > 0 ? timestampMs : Date.now();
  try {
    return await nativeModule.saveWaterMl(waterMl, safeTs);
  } catch {
    return false;
  }
}

export async function getHealthConnectStatus(): Promise<{
  available: boolean;
  sdkInt: number;
  mode: string;
}> {
  if (Platform.OS !== 'android' || !androidHealthConnectModule?.getStatus) {
    return { available: false, sdkInt: 0, mode: 'unavailable' };
  }
  try {
    return await androidHealthConnectModule.getStatus();
  } catch {
    return { available: false, sdkInt: 0, mode: 'unavailable' };
  }
}

export async function openAndroidHealthConnect(): Promise<boolean> {
  if (Platform.OS !== 'android' || !androidHealthConnectModule?.openHealthConnect) return false;
  try {
    return await androidHealthConnectModule.openHealthConnect();
  } catch {
    return false;
  }
}

export async function syncAndroidHealthConnectMetrics(): Promise<NativeHealthMetrics> {
  const syncFn = androidHealthConnectModule?.syncLatestMetrics;
  if (Platform.OS !== 'android' || !syncFn) {
    return {
      available: false,
      authorized: false,
      latestWeightKg: null,
      lastNightSleepHours: null,
      todaySteps: null,
      sleepByDate: Object.create(null),
      syncedAt: Date.now(),
    };
  }
  if (inFlightHealthConnectSync) return inFlightHealthConnectSync;
  inFlightHealthConnectSync = (async (): Promise<NativeHealthMetrics> => {
    try {
      const raw = await syncFn();
      const metrics: NativeHealthMetrics = {
        available: Boolean(raw?.available),
        authorized: Boolean(raw?.authorized),
        latestWeightKg: clampFinite(raw?.latestWeightKg, 20, 350),
        lastNightSleepHours: clampFinite(raw?.lastNightSleepHours, 0, 24),
        todaySteps: clampFinite(raw?.todaySteps, 0, 200000, true),
        restingHeartRateBpm: clampFinite(raw?.restingHeartRateBpm, 25, 220, true),
        hrvMs: clampFinite(raw?.hrvMs, 0, 500, true),
        source: 'health_connect',
        sleepByDate: sanitizeSleepByDate(raw?.sleepByDate),
        syncedAt: Date.now(),
      };
      if (metrics.authorized) {
        await AsyncStorage.setItem(LOCAL_HEALTH_METRICS_KEY, JSON.stringify(metrics)).catch(() => {});
      }
      return metrics;
    } catch {
      return {
        available: true,
        authorized: false,
        latestWeightKg: null,
        lastNightSleepHours: null,
        todaySteps: null,
        sleepByDate: Object.create(null),
        syncedAt: Date.now(),
      };
    }
  })().finally(() => {
    inFlightHealthConnectSync = null;
  });
  return inFlightHealthConnectSync;
}
