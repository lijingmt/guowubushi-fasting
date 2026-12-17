import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAcceptableJsonResponseHeaders } from '../utils/audioDownloadGuard';

const CLASSICS_HEAT_ENDPOINT = 'https://partykit.guowubushi.net/party/classics-heat-room';

const HEAT_CACHE_KEY = 'guowu_classics_heat_cache_v1';
const LOCAL_PLAYS_KEY = 'guowu_classics_local_plays_v1';
const VISITOR_ID_KEY = 'guowu_classics_visitor_id_v1';
const FORBIDDEN_HEAT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface ClassicsHeatSnapshot {
  counts: Record<string, number>;
  todayCounts: Record<string, number>;
  totalPlays: number;
  todayTotalPlays: number;
}

function emptySnapshot(): ClassicsHeatSnapshot {
  return {
    counts: Object.create(null),
    todayCounts: Object.create(null),
    totalPlays: 0,
    todayTotalPlays: 0,
  };
}

export function formatHeatCount(count: number, isZh = true, isHant = false): string {
  if (!Number.isFinite(count) || count <= 0) return '';
  const n = Math.floor(count);
  if (!isZh) {
    if (n >= 1000) {
      return `${(n / 1000).toFixed(1)}k plays`;
    }
    return `${n} plays`;
  }
  if (n >= 10000) {
    return isHant ? `${(n / 10000).toFixed(1)}萬次聽` : `${(n / 10000).toFixed(1)}万次听`;
  }
  return isHant ? `${n}次聽` : `${n}次听`;
}

let inFlightVisitorIdPromise: Promise<string> | null = null;

async function getOrCreateVisitorId(): Promise<string> {
  if (inFlightVisitorIdPromise) return inFlightVisitorIdPromise;
  inFlightVisitorIdPromise = (async () => {
    try {
      const existing = await AsyncStorage.getItem(VISITOR_ID_KEY);
      if (existing && existing.length >= 6) return existing;
      const generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      await AsyncStorage.setItem(VISITOR_ID_KEY, generated);
      return generated;
    } catch {
      return `v_anon_${Math.random().toString(36).slice(2, 8)}`;
    }
  })().finally(() => {
    inFlightVisitorIdPromise = null;
  });
  return inFlightVisitorIdPromise;
}

function sanitizePositiveIntMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return Object.create(null);
  const out: Record<string, number> = Object.create(null);
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (FORBIDDEN_HEAT_KEYS.has(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = Math.floor(v);
    }
  }
  return out;
}

async function loadLocalMap(key: string): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return Object.create(null);
    return sanitizePositiveIntMap(JSON.parse(raw));
  } catch {
    return Object.create(null);
  }
}

let inFlightHeatFetch: Promise<ClassicsHeatSnapshot> | null = null;
let localPlayWriteChain: Promise<void> = Promise.resolve();

function incrementLocalPlaySerialized(classicId: string, minCount?: number): Promise<number> {
  const run = async (): Promise<number> => {
    if (!classicId || FORBIDDEN_HEAT_KEYS.has(classicId)) return 0;
    const localPlays = await loadLocalMap(LOCAL_PLAYS_KEY);
    const current = Object.prototype.hasOwnProperty.call(localPlays, classicId)
      ? localPlays[classicId]
      : 0;
    const nextCount = typeof minCount === 'number' && Number.isFinite(minCount)
      ? Math.max(current, Math.floor(minCount))
      : current + 1;
    if (nextCount !== current) {
      localPlays[classicId] = nextCount;
      await AsyncStorage.setItem(LOCAL_PLAYS_KEY, JSON.stringify(localPlays)).catch(() => {});
    }
    return nextCount;
  };
  const task = localPlayWriteChain.then(run, run);
  localPlayWriteChain = task.then(() => undefined, () => undefined);
  return task;
}

function mergeMaxCounts(
  primary: Record<string, number>,
  secondary: Record<string, number>
): Record<string, number> {
  const merged: Record<string, number> = Object.assign(Object.create(null), primary);
  for (const [id, count] of Object.entries(secondary)) {
    if (FORBIDDEN_HEAT_KEYS.has(id)) continue;
    const prev = Object.prototype.hasOwnProperty.call(merged, id) ? merged[id] : 0;
    if (count > prev) {
      merged[id] = count;
    }
  }
  return merged;
}

function sumCounts(counts: Record<string, number>): number {
  let total = 0;
  for (const n of Object.values(counts)) {
    if (Number.isFinite(n) && n > 0) total += Math.floor(n);
  }
  return total;
}

async function loadCachedHeatSnapshot(): Promise<ClassicsHeatSnapshot> {
  try {
    const [cacheRaw, localPlays] = await Promise.all([
      AsyncStorage.getItem(HEAT_CACHE_KEY),
      loadLocalMap(LOCAL_PLAYS_KEY),
    ]);
    let cachedCounts: Record<string, number> = Object.create(null);
    let cachedTodayCounts: Record<string, number> = Object.create(null);
    let todayTotalPlays = 0;
    if (cacheRaw) {
      try {
        const parsed = JSON.parse(cacheRaw) as Partial<ClassicsHeatSnapshot>;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          cachedCounts = sanitizePositiveIntMap(parsed.counts);
          cachedTodayCounts = sanitizePositiveIntMap(parsed.todayCounts);
          if (typeof parsed.todayTotalPlays === 'number' && Number.isFinite(parsed.todayTotalPlays) && parsed.todayTotalPlays > 0) {
            todayTotalPlays = Math.floor(parsed.todayTotalPlays);
          }
        }
      } catch {
        // Ignore corrupted heat cache; localPlays still preserved below
      }
    }
    const counts = mergeMaxCounts(cachedCounts, localPlays);
    return {
      counts,
      todayCounts: cachedTodayCounts,
      totalPlays: sumCounts(counts),
      todayTotalPlays: Math.max(todayTotalPlays, sumCounts(cachedTodayCounts)),
    };
  } catch {
    return emptySnapshot();
  }
}

export async function fetchClassicsHeatSnapshot(): Promise<ClassicsHeatSnapshot> {
  if (inFlightHeatFetch) return inFlightHeatFetch;

  inFlightHeatFetch = (async () => {
    const [localSnapshot, localPlays] = await Promise.all([
      loadCachedHeatSnapshot(),
      loadLocalMap(LOCAL_PLAYS_KEY),
    ]);

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
    try {
      const res = await fetch(`${CLASSICS_HEAT_ENDPOINT}?view=classics_heat`, {
        method: 'GET',
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (!res.ok || !isAcceptableJsonResponseHeaders(res.headers, 2 * 1024 * 1024)) return localSnapshot;
      const json = (await res.json()) as Partial<ClassicsHeatSnapshot> & { status?: string };
      if (!json || typeof json !== 'object') return localSnapshot;

      const remoteCounts = sanitizePositiveIntMap(json.counts);
      const remoteTodayCounts = sanitizePositiveIntMap(json.todayCounts);

      const mergedCounts = mergeMaxCounts(remoteCounts, localPlays);
      const rawTotal = typeof json.totalPlays === 'number' && Number.isFinite(json.totalPlays) && json.totalPlays > 0 ? Math.floor(json.totalPlays) : 0;
      const rawToday = typeof json.todayTotalPlays === 'number' && Number.isFinite(json.todayTotalPlays) && json.todayTotalPlays > 0 ? Math.floor(json.todayTotalPlays) : 0;
      const merged: ClassicsHeatSnapshot = {
        counts: mergedCounts,
        todayCounts: remoteTodayCounts,
        totalPlays: Math.max(sumCounts(mergedCounts), rawTotal),
        todayTotalPlays: Math.max(sumCounts(remoteTodayCounts), rawToday),
      };
      void AsyncStorage.setItem(HEAT_CACHE_KEY, JSON.stringify(merged)).catch(() => {});
      return merged;
    } catch {
      return localSnapshot;
    } finally {
      if (timer) clearTimeout(timer);
    }
  })().finally(() => {
    inFlightHeatFetch = null;
  });

  return inFlightHeatFetch;
}

export async function recordClassicPlayHeat(
  classicId: string
): Promise<{ plays: number; todayPlays: number }> {
  const cleanId = String(classicId || '').trim();
  if (!cleanId || FORBIDDEN_HEAT_KEYS.has(cleanId)) return { plays: 0, todayPlays: 0 };

  const nextLocalCount = await incrementLocalPlaySerialized(cleanId);

  let plays = nextLocalCount;
  let todayPlays = 1;

  const visitorId = await getOrCreateVisitorId();
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
  try {
    const res = await fetch(CLASSICS_HEAT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'recordClassicPlay',
        classicId: cleanId,
        visitorId,
      }),
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (res.ok && isAcceptableJsonResponseHeaders(res.headers, 2 * 1024 * 1024)) {
      const json = (await res.json()) as { ok?: boolean; plays?: number; todayPlays?: number };
      if (json?.ok && typeof json.plays === 'number' && Number.isFinite(json.plays)) {
        const serverPlays = Math.floor(json.plays);
        if (serverPlays > nextLocalCount) {
          plays = await incrementLocalPlaySerialized(cleanId, serverPlays);
        }
      }
      if (typeof json?.todayPlays === 'number' && Number.isFinite(json.todayPlays)) {
        todayPlays = Math.max(1, Math.floor(json.todayPlays));
      }
    }
  } catch {
    // Offline fallback already incremented localPlays optimistically
  } finally {
    if (timer) clearTimeout(timer);
  }

  return { plays, todayPlays };
}
