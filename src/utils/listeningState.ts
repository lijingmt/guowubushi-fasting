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
  const next: Record<string, ClassicResumeEntry> = { ...map };
  if (!shouldPersistResumePosition(entry.positionMs, entry.durationMs)) {
    delete next[entry.id];
    return next;
  }
  next[entry.id] = {
    id: entry.id,
    positionMs: Math.floor(entry.positionMs),
    durationMs: Math.max(0, Math.floor(entry.durationMs || 0)),
    updatedAt: entry.updatedAt || Date.now(),
  };
  const entries = Object.values(next);
  if (entries.length > maxEntries) {
    entries.sort((a, b) => b.updatedAt - a.updatedAt);
    const trimmed: Record<string, ClassicResumeEntry> = {};
    for (const item of entries.slice(0, maxEntries)) {
      trimmed[item.id] = item;
    }
    return trimmed;
  }
  return next;
}

export function getLatestResumableEntry(
  map: Record<string, ClassicResumeEntry>
): ClassicResumeEntry | null {
  let latest: ClassicResumeEntry | null = null;
  for (const item of Object.values(map)) {
    if (!shouldPersistResumePosition(item.positionMs, item.durationMs)) continue;
    if (!latest || item.updatedAt > latest.updatedAt) {
      latest = item;
    }
  }
  return latest;
}

export function getResumePercent(entry: ClassicResumeEntry): number {
  if (!entry || entry.durationMs <= 0 || entry.positionMs <= 0) return 0;
  return Math.min(99, Math.max(1, Math.round((entry.positionMs / entry.durationMs) * 100)));
}

export function toggleFavoriteClassicId(list: string[], id: string): string[] {
  if (!id) return list;
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  return [id, ...list];
}

export function pushRecentClassicId(list: string[], id: string, maxEntries = 40): string[] {
  if (!id) return list;
  const filtered = list.filter((item) => item !== id);
  return [id, ...filtered].slice(0, maxEntries);
}

export function buildListeningPosterCopy(params: {
  titleZh: string;
  authorZh: string;
  verseText: string;
  plays: number;
  positionMs: number;
}): {
  headline: string;
  verse: string;
  metaLine: string;
  footerLine: string;
} {
  const cleanVerse = (params.verseText || '').trim() || params.titleZh;
  const sec = Math.max(0, Math.floor((params.positionMs || 0) / 1000));
  const mm = Math.floor(sec / 60);
  const ss = String(sec % 60).padStart(2, '0');
  const posPart = sec >= 5 ? ` · 已诵至 ${mm}:${ss}` : '';
  const playsPart =
    params.plays > 0 ? ` · 全站共听 ${params.plays} 次` : '';

  return {
    headline: params.titleZh,
    verse: cleanVerse.length > 120 ? `${cleanVerse.slice(0, 118)}…` : cleanVerse,
    metaLine: `${params.authorZh}${posPart}${playsPart}`,
    footerLine: '过午不食 · 1,200 集佛道儒医经典永久免费离线听 · guowubushi.net',
  };
}
