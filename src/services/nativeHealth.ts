import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

const LOCAL_HEALTH_METRICS_KEY = '@guowu_local_health_metrics_v1';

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
      sleepByDate: {},
      syncedAt: Date.now(),
    };
  }
  try {
    const ok = await authorizeAppleHealth();
    if (!ok) {
      return {
        available: true,
        authorized: false,
        latestWeightKg: null,
        lastNightSleepHours: null,
        todaySteps: null,
        sleepByDate: {},
        syncedAt: Date.now(),
      };
    }
    const raw = await nativeModule.syncLatestMetrics();
    const metrics: NativeHealthMetrics = {
      available: true,
      authorized: true,
      latestWeightKg: typeof raw?.latestWeightKg === 'number' ? raw.latestWeightKg : null,
      bodyFatPct: typeof raw?.bodyFatPct === 'number' ? raw.bodyFatPct : null,
      lastNightSleepHours: typeof raw?.lastNightSleepHours === 'number' ? raw.lastNightSleepHours : null,
      todaySteps: typeof raw?.todaySteps === 'number' ? Math.round(raw.todaySteps) : null,
      activeCaloriesKcal: typeof raw?.activeCaloriesKcal === 'number' ? Math.round(raw.activeCaloriesKcal) : null,
      restingHeartRateBpm: typeof raw?.restingHeartRateBpm === 'number' ? Math.round(raw.restingHeartRateBpm) : null,
      hrvMs: typeof raw?.hrvMs === 'number' ? Math.round(raw.hrvMs) : null,
      mindfulMinutes7d: typeof raw?.mindfulMinutes7d === 'number' ? Math.round(raw.mindfulMinutes7d) : null,
      recentMenstrualFlowDetected: Boolean(raw?.recentMenstrualFlowDetected),
      source: 'apple_health',
      sleepByDate: raw?.sleepByDate && typeof raw.sleepByDate === 'object' ? raw.sleepByDate : {},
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
      sleepByDate: {},
      syncedAt: Date.now(),
    };
  }
}

export async function loadLocalHealthMetrics(): Promise<NativeHealthMetrics | null> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_HEALTH_METRICS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as NativeHealthMetrics) : null;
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
  const next: NativeHealthMetrics = {
    available: existing?.available ?? Platform.OS === 'ios',
    authorized: existing?.authorized ?? false,
    latestWeightKg: existing?.latestWeightKg ?? null,
    sleepByDate: existing?.sleepByDate ?? {},
    lastNightSleepHours: patch.lastNightSleepHours ?? existing?.lastNightSleepHours ?? null,
    todaySteps: patch.todaySteps ?? existing?.todaySteps ?? null,
    restingHeartRateBpm: patch.restingHeartRateBpm ?? existing?.restingHeartRateBpm ?? null,
    hrvMs: patch.hrvMs ?? existing?.hrvMs ?? null,
    activeCaloriesKcal: patch.activeCaloriesKcal ?? existing?.activeCaloriesKcal ?? null,
    bodyFatPct: patch.bodyFatPct ?? existing?.bodyFatPct ?? null,
    mindfulMinutes7d: existing?.mindfulMinutes7d ?? null,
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
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return false;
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
  try {
    return await nativeModule.saveWeightKg(weightKg, timestampMs);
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
  try {
    return await nativeModule.saveWaterMl(waterMl, timestampMs);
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
  if (Platform.OS !== 'android' || !androidHealthConnectModule?.syncLatestMetrics) {
    return {
      available: false,
      authorized: false,
      latestWeightKg: null,
      lastNightSleepHours: null,
      todaySteps: null,
      sleepByDate: {},
      syncedAt: Date.now(),
    };
  }
  try {
    const raw = await androidHealthConnectModule.syncLatestMetrics();
    const metrics: NativeHealthMetrics = {
      available: Boolean(raw?.available),
      authorized: Boolean(raw?.authorized),
      latestWeightKg: typeof raw?.latestWeightKg === 'number' ? raw.latestWeightKg : null,
      lastNightSleepHours: typeof raw?.lastNightSleepHours === 'number' ? raw.lastNightSleepHours : null,
      todaySteps: typeof raw?.todaySteps === 'number' ? Math.round(raw.todaySteps) : null,
      restingHeartRateBpm: typeof raw?.restingHeartRateBpm === 'number' ? Math.round(raw.restingHeartRateBpm) : null,
      hrvMs: typeof raw?.hrvMs === 'number' ? Math.round(raw.hrvMs) : null,
      source: 'health_connect',
      sleepByDate: raw?.sleepByDate && typeof raw.sleepByDate === 'object' ? raw.sleepByDate : {},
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
      sleepByDate: {},
      syncedAt: Date.now(),
    };
  }
}
