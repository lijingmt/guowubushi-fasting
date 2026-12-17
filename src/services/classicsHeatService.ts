import AsyncStorage from '@react-native-async-storage/async-storage';

const CLASSICS_HEAT_ENDPOINT = 'https://partykit.guowubushi.net/party/classics-heat-room';

const HEAT_CACHE_KEY = 'guowu_classics_heat_cache_v1';
const LOCAL_PLAYS_KEY = 'guowu_classics_local_plays_v1';
const VISITOR_ID_KEY = 'guowu_classics_visitor_id_v1';

export interface ClassicsHeatSnapshot {
  counts: Record<string, number>;
  todayCounts: Record<string, number>;
  totalPlays: number;
  todayTotalPlays: number;
}

function emptySnapshot(): ClassicsHeatSnapshot {
  return {
    counts: {},
    todayCounts: {},
    totalPlays: 0,
    todayTotalPlays: 0,
  };
}

export function formatHeatCount(count: number, isZh = true): string {
  if (!Number.isFinite(count) || count <= 0) return '';
  const n = Math.floor(count);
  if (!isZh) {
    if (n >= 1000) {
      return `${(n / 1000).toFixed(1)}k plays`;
    }
    return `${n} plays`;
  }
  if (n >= 10000) {
    return `${(n / 10000).toFixed(1)}万次听`;
  }
  return `${n}次听`;
}

async function getOrCreateVisitorId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    await AsyncStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return `v_anon_${Math.random().toString(36).slice(2, 8)}`;
  }
}

async function loadLocalMap(key: string): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function mergeMaxCounts(
  primary: Record<string, number>,
  secondary: Record<string, number>
): Record<string, number> {
  const merged: Record<string, number> = { ...primary };
  for (const [id, count] of Object.entries(secondary)) {
    if (count > (merged[id] || 0)) {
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
    let cachedCounts: Record<string, number> = {};
    let cachedTodayCounts: Record<string, number> = {};
    let todayTotalPlays = 0;
    if (cacheRaw) {
      const parsed = JSON.parse(cacheRaw) as Partial<ClassicsHeatSnapshot>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (parsed.counts && typeof parsed.counts === 'object' && !Array.isArray(parsed.counts)) {
          cachedCounts = parsed.counts;
        }
        if (parsed.todayCounts && typeof parsed.todayCounts === 'object' && !Array.isArray(parsed.todayCounts)) {
          cachedTodayCounts = parsed.todayCounts;
        }
        if (typeof parsed.todayTotalPlays === 'number' && Number.isFinite(parsed.todayTotalPlays)) {
          todayTotalPlays = parsed.todayTotalPlays;
        }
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
  const [localSnapshot, localPlays] = await Promise.all([
    loadCachedHeatSnapshot(),
    loadLocalMap(LOCAL_PLAYS_KEY),
  ]);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${CLASSICS_HEAT_ENDPOINT}?view=classics_heat`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) return localSnapshot;
    const json = (await res.json()) as Partial<ClassicsHeatSnapshot> & { status?: string };
    if (!json || typeof json !== 'object') return localSnapshot;

    const remoteCounts: Record<string, number> = {};
    if (json.counts && typeof json.counts === 'object') {
      for (const [id, val] of Object.entries(json.counts)) {
        if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
          remoteCounts[id] = Math.floor(val);
        }
      }
    }

    const remoteTodayCounts: Record<string, number> = {};
    if (json.todayCounts && typeof json.todayCounts === 'object') {
      for (const [id, val] of Object.entries(json.todayCounts)) {
        if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
          remoteTodayCounts[id] = Math.floor(val);
        }
      }
    }

    const mergedCounts = mergeMaxCounts(remoteCounts, localPlays);
    const merged: ClassicsHeatSnapshot = {
      counts: mergedCounts,
      todayCounts: remoteTodayCounts,
      totalPlays: Math.max(sumCounts(mergedCounts), Number(json.totalPlays) || 0),
      todayTotalPlays: Math.max(sumCounts(remoteTodayCounts), Number(json.todayTotalPlays) || 0),
    };
    void AsyncStorage.setItem(HEAT_CACHE_KEY, JSON.stringify(merged)).catch(() => {});
    return merged;
  } catch {
    return localSnapshot;
  } finally {
    clearTimeout(timer);
  }
}

export async function recordClassicPlayHeat(
  classicId: string
): Promise<{ plays: number; todayPlays: number }> {
  const localPlays = await loadLocalMap(LOCAL_PLAYS_KEY);
  const nextLocalCount = (localPlays[classicId] || 0) + 1;
  localPlays[classicId] = nextLocalCount;
  void AsyncStorage.setItem(LOCAL_PLAYS_KEY, JSON.stringify(localPlays)).catch(() => {});

  let plays = nextLocalCount;
  let todayPlays = 1;

  const visitorId = await getOrCreateVisitorId();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(CLASSICS_HEAT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'recordClassicPlay',
        classicId,
        visitorId,
      }),
      signal: controller.signal,
    });
    if (res.ok) {
      const json = (await res.json()) as { ok?: boolean; plays?: number; todayPlays?: number };
      if (json?.ok && typeof json.plays === 'number' && Number.isFinite(json.plays)) {
        plays = Math.max(nextLocalCount, Math.floor(json.plays));
        localPlays[classicId] = plays;
        void AsyncStorage.setItem(LOCAL_PLAYS_KEY, JSON.stringify(localPlays)).catch(() => {});
      }
      if (typeof json?.todayPlays === 'number' && Number.isFinite(json.todayPlays)) {
        todayPlays = Math.max(1, Math.floor(json.todayPlays));
      }
    }
  } catch {
    // Offline fallback already incremented localPlays optimistically
  } finally {
    clearTimeout(timer);
  }

  return { plays, todayPlays };
}
