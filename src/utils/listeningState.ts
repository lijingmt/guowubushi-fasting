export interface ClassicResumeEntry {
  id: string;
  positionMs: number;
  durationMs: number;
  updatedAt: number;
}

export type ZenAmbientMode =
  | 'none'
  | 'rain'
  | 'ocean'
  | 'birds'
  | 'insects'
  | 'wooden_fish'
  | 'temple_bell';

export interface ZenAmbientConfig {
  id: ZenAmbientMode;
  labelZh: string;
  shortIcon: string;
  kind: 'none' | 'loop' | 'pulse';
  volume: number;
  intervalMs?: number;
}

export const ZEN_AMBIENT_MODES: readonly ZenAmbientConfig[] = [
  { id: 'none', labelZh: '🔇 无', shortIcon: '🔇', kind: 'none', volume: 0 },
  { id: 'rain', labelZh: '🌧️ 微雨', shortIcon: '🌧️', kind: 'loop', volume: 0.22 },
  { id: 'ocean', labelZh: '🌊 潮汐', shortIcon: '🌊', kind: 'loop', volume: 0.22 },
  { id: 'birds', labelZh: '🐦 林鸟', shortIcon: '🐦', kind: 'loop', volume: 0.2 },
  { id: 'insects', labelZh: '🦗 夜虫', shortIcon: '🦗', kind: 'loop', volume: 0.2 },
  {
    id: 'wooden_fish',
    labelZh: '🪵 轻木鱼',
    shortIcon: '🪵',
    kind: 'pulse',
    volume: 0.18,
    intervalMs: 2200,
  },
  {
    id: 'temple_bell',
    labelZh: '🔔 远钟',
    shortIcon: '🔔',
    kind: 'pulse',
    volume: 0.22,
    intervalMs: 18000,
  },
] as const;

const isSafeKey = (id: unknown): id is string =>
  typeof id === 'string' &&
  id.length > 0 &&
  id !== '__proto__' &&
  id !== 'constructor' &&
  id !== 'prototype';

export function shouldPersistResumePosition(positionMs: number, durationMs: number): boolean {
  if (!Number.isFinite(positionMs) || positionMs < 5000) return false;
  if (Number.isFinite(durationMs) && durationMs > 0 && positionMs / durationMs >= 0.96) {
    return false;
  }
  return true;
}

export function upsertResumeMap(
  map: Record<string, ClassicResumeEntry>,
  entry: ClassicResumeEntry,
  maxEntries = 80
): Record<string, ClassicResumeEntry> {
  const safeMax = Number.isFinite(maxEntries) && maxEntries >= 1 ? Math.floor(maxEntries) : 80;
  const next: Record<string, ClassicResumeEntry> =
    map && typeof map === 'object' && !Array.isArray(map) ? { ...map } : {};
  if (!entry || !isSafeKey(entry.id)) return next;
  if (!shouldPersistResumePosition(entry.positionMs, entry.durationMs)) {
    delete next[entry.id];
    return next;
  }
  const safeDurationMs = Number.isFinite(entry.durationMs)
    ? Math.max(0, Math.floor(entry.durationMs))
    : 0;
  const safeUpdatedAt =
    Number.isFinite(entry.updatedAt) && entry.updatedAt > 0
      ? entry.updatedAt
      : Date.now();
  next[entry.id] = {
    id: entry.id,
    positionMs: Math.floor(entry.positionMs),
    durationMs: safeDurationMs,
    updatedAt: safeUpdatedAt,
  };
  const entries = Object.values(next);
  if (entries.length > safeMax) {
    entries.sort(
      (a, b) =>
        (Number.isFinite(b.updatedAt) ? b.updatedAt : 0) -
        (Number.isFinite(a.updatedAt) ? a.updatedAt : 0)
    );
    const trimmed: Record<string, ClassicResumeEntry> = {};
    for (const item of entries.slice(0, safeMax)) {
      if (item && isSafeKey(item.id)) trimmed[item.id] = item;
    }
    return trimmed;
  }
  return next;
}

export function getLatestResumableEntry(
  map: Record<string, ClassicResumeEntry>
): ClassicResumeEntry | null {
  if (!map || typeof map !== 'object') return null;
  let latest: ClassicResumeEntry | null = null;
  for (const item of Object.values(map)) {
    if (!item) continue;
    if (!shouldPersistResumePosition(item.positionMs, item.durationMs)) continue;
    const itemTs = Number.isFinite(item.updatedAt) ? item.updatedAt : 0;
    const latestTs = latest && Number.isFinite(latest.updatedAt) ? latest.updatedAt : -1;
    if (!latest || itemTs > latestTs) {
      latest = item;
    }
  }
  return latest;
}

export function getResumePercent(entry: ClassicResumeEntry): number {
  if (
    !entry ||
    !Number.isFinite(entry.durationMs) ||
    !Number.isFinite(entry.positionMs) ||
    entry.durationMs <= 0 ||
    entry.positionMs <= 0
  ) {
    return 0;
  }
  return Math.min(99, Math.max(1, Math.round((entry.positionMs / entry.durationMs) * 100)));
}

export function toggleFavoriteClassicId(list: string[], id: string): string[] {
  const safeList = Array.isArray(list) ? list : [];
  if (typeof id !== 'string' || !id.trim()) return safeList;
  if (safeList.includes(id)) {
    return safeList.filter((item) => item !== id);
  }
  return [id, ...safeList];
}

export function pushRecentClassicId(list: string[], id: string, maxEntries = 40): string[] {
  const safeList = Array.isArray(list) ? list : [];
  if (typeof id !== 'string' || !id.trim()) return safeList;
  const safeMax = Number.isFinite(maxEntries) && maxEntries >= 1 ? Math.floor(maxEntries) : 40;
  const filtered = safeList.filter((item) => item !== id);
  return [id, ...filtered].slice(0, safeMax);
}

export function buildListeningPosterCopy(params: {
  titleZh: string;
  authorZh: string;
  verseText: string;
  plays: number;
  positionMs: number;
  isZh?: boolean;
  language?: string;
}): {
  headline: string;
  verse: string;
  metaLine: string;
  footerLine: string;
} {
  const langNorm =
    typeof params?.language === 'string'
      ? params.language.trim().toLowerCase().replace(/_/g, '-')
      : '';
  const isZh = langNorm
    ? langNorm === 'zh' || langNorm.startsWith('zh-')
    : params?.isZh !== false;
  const isHant =
    isZh &&
    (langNorm === 'zh-hant' ||
      langNorm.startsWith('zh-hant-') ||
      langNorm === 'zh-tw' ||
      langNorm.startsWith('zh-tw-') ||
      langNorm === 'zh-hk' ||
      langNorm.startsWith('zh-hk-') ||
      langNorm === 'zh-mo' ||
      langNorm.startsWith('zh-mo-'));
  const safeTitle = typeof params?.titleZh === 'string' ? params.titleZh : '';
  const safeAuthor = typeof params?.authorZh === 'string' ? params.authorZh : '';
  const safeVerseText = typeof params?.verseText === 'string' ? params.verseText : '';
  const cleanVerse = safeVerseText.trim() || safeTitle;
  const safePosMs = Number.isFinite(params?.positionMs) ? Math.max(0, params.positionMs) : 0;
  const safePlays = Number.isFinite(params?.plays) ? Math.max(0, Math.floor(params.plays)) : 0;
  const sec = Math.max(0, Math.floor(safePosMs / 1000));
  const mm = Math.floor(sec / 60);
  const ss = String(sec % 60).padStart(2, '0');
  const posPart =
    sec >= 5
      ? isHant
        ? ` · 已誦至 ${mm}:${ss}`
        : isZh
        ? ` · 已诵至 ${mm}:${ss}`
        : ` · ${mm}:${ss}`
      : '';
  const playsPart =
    safePlays > 0
      ? isHant
        ? ` · 全站共聽 ${safePlays} 次`
        : isZh
        ? ` · 全站共听 ${safePlays} 次`
        : ` · ${safePlays} plays`
      : '';

  return {
    headline: safeTitle,
    verse: cleanVerse.length > 120 ? `${cleanVerse.slice(0, 118)}…` : cleanVerse,
    metaLine: `${safeAuthor}${posPart}${playsPart}`,
    footerLine: isHant
      ? '過午不食 · 2,000 集佛道儒醫經典離線靜聽 · guowubushi.net'
      : isZh
      ? '过午不食 · 2,000 集佛道儒医经典离线静听 · guowubushi.net'
      : 'NoonFast · Calm circadian fasting & mindful eastern classics · guowubushi.net',
  };
}
