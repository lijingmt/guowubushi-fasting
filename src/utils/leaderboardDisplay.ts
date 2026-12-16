import type { LeaderboardEntry } from '../types';
import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';

export interface LeaderboardDisplayRow {
  entry: LeaderboardEntry;
  rank: number;
  baseName: string;
  disambiguator: string | null;
  isUnnamed: boolean;
  avatarBg: string;
  avatarText: string;
  avatarInitial: string;
}

const CALLSIGNS_ZH = [
  '松风行者', '竹影居士', '云水行者', '晨露行者',
  '青莲居士', '山月行者', '静澜行者', '明心行者',
  '清泉居士', '霜林行者', '听雨行者', '拂尘居士',
  '归云行者', '寒山行者', '素心居士', '微澜行者',
  '知止行者', '观自在者', '空谷行者', '秋水居士',
  '净土行者', '守中行者', '栖霞居士', '澄明行者',
] as const;

const CALLSIGNS_ZH_HANT = [
  '松風行者', '竹影居士', '雲水行者', '晨露行者',
  '青蓮居士', '山月行者', '靜瀾行者', '明心行者',
  '清泉居士', '霜林行者', '聽雨行者', '拂塵居士',
  '歸雲行者', '寒山行者', '素心居士', '微瀾行者',
  '知止行者', '觀自在者', '空谷行者', '秋水居士',
  '淨土行者', '守中行者', '棲霞居士', '澄明行者',
] as const;

const CALLSIGNS_EN = [
  'Pine Wind', 'Bamboo Shade', 'Cloud Stream', 'Morning Dew',
  'Blue Lotus', 'Mountain Moon', 'Still Wave', 'Clear Mind',
  'Pure Spring', 'Frost Grove', 'Rain Listener', 'Quiet Path',
  'Returning Cloud', 'Cold Mountain', 'Simple Heart', 'Gentle Ripple',
  'Calm Harbor', 'Mindful Walker', 'Hollow Valley', 'Autumn Water',
  'Serene Lamp', 'Centered Soul', 'Evening Mist', 'Lucid Dawn',
] as const;

const EASTERN_AVATAR_PALETTE: ReadonlyArray<{ bgColor: string; textColor: string }> = [
  { bgColor: '#DDF0E4', textColor: '#1E5F3E' }, // Celadon
  { bgColor: '#FAECD8', textColor: '#8B4A14' }, // Warm amber
  { bgColor: '#F7E1E6', textColor: '#8D2B45' }, // Lotus rose
  { bgColor: '#E1E9F6', textColor: '#254C82' }, // Indigo mist
  { bgColor: '#E7EFE0', textColor: '#3C5F27' }, // Bamboo sage
  { bgColor: '#EDE3F5', textColor: '#58347A' }, // Dusk plum
  { bgColor: '#F4E4DC', textColor: '#863D22' }, // Terracotta
  { bgColor: '#E4ECEF', textColor: '#2E5361' }, // Slate tea
];

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Extract the high-entropy random tail from userId instead of the timestamp prefix,
 * preventing users who registered around the same day/week from colliding on prefix.
 */
export function getUserShortTag(userId: string): string {
  const cleaned = (userId || '').replace(/[^a-zA-Z0-9]/g, '');
  if (!cleaned) return '0000';
  return cleaned.slice(-4).toUpperCase().padStart(4, '0');
}

/**
 * Map a userId to a deterministic, peaceful callsign when no custom nickname is set.
 */
export function getDeterministicCallsign(userId: string, language: Language): string {
  const idx = fnv1aHash(userId || 'anon') % CALLSIGNS_EN.length;
  if (language === 'zh') {
    return CALLSIGNS_ZH[idx];
  }
  if (language === 'zh-Hant') {
    return CALLSIGNS_ZH_HANT[idx];
  }
  return tx(language, CALLSIGNS_EN[idx]);
}

const PLACEHOLDER_NICKNAMES = new Set([
  'anonymous',
  'anon',
  '匿名',
  '匿名修行者',
  '匿名道友',
  '匿名用户',
  '匿名用戶',
  'practitioner',
]);

/**
 * Returns true when a raw nickname is empty or an unpersonalized placeholder (e.g. "Anonymous").
 */
export function isPlaceholderNickname(raw: string | undefined | null): boolean {
  const trimmed = (raw || '').trim();
  return trimmed.length === 0 || PLACEHOLDER_NICKNAMES.has(trimmed.toLowerCase());
}

/**
 * Resolves a practitioner's display name: returns their custom nickname when meaningful,
 * or falls back to a deterministic peaceful 15-language callsign.
 */
export function resolvePractitionerName(
  nickname: string | undefined | null,
  userId: string,
  language: Language
): string {
  return isPlaceholderNickname(nickname)
    ? getDeterministicCallsign(userId, language)
    : (nickname || '').trim();
}

/**
 * Compute deterministic avatar badge colors and 1-character initial.
 */
export function getAvatarVisual(
  userId: string,
  displayName: string
): { bgColor: string; textColor: string; initial: string } {
  const paletteIdx = fnv1aHash(`avatar:${userId || displayName}`) % EASTERN_AVATAR_PALETTE.length;
  const palette = EASTERN_AVATAR_PALETTE[paletteIdx];
  const trimmed = (displayName || '').trim();
  const initial = trimmed ? Array.from(trimmed)[0].toUpperCase() : '禅';
  return {
    bgColor: palette.bgColor,
    textColor: palette.textColor,
    initial,
  };
}

/**
 * Deduplicate entries by userId, assign deterministic peaceful callsigns to unnamed users,
 * and append a subtle #XXXX random-tail disambiguator ONLY when two entries share the same name.
 */
export function buildLeaderboardDisplayRows(
  entries: LeaderboardEntry[],
  language: Language
): LeaderboardDisplayRow[] {
  const seenUserIds = new Set<string>();
  const uniqueEntries: LeaderboardEntry[] = [];
  for (const entry of entries) {
    if (!entry || !entry.userId || seenUserIds.has(entry.userId)) continue;
    seenUserIds.add(entry.userId);
    uniqueEntries.push(entry);
  }

  const resolved = uniqueEntries.map((entry, idx) => {
    const isUnnamed = isPlaceholderNickname(entry.nickname);
    const baseName = resolvePractitionerName(entry.nickname, entry.userId, language);
    return {
      entry,
      rank: entry.rank || idx + 1,
      baseName,
      isUnnamed,
    };
  });

  const nameCounts = new Map<string, number>();
  for (const item of resolved) {
    const norm = item.baseName.toLowerCase();
    nameCounts.set(norm, (nameCounts.get(norm) || 0) + 1);
  }

  return resolved.map((item) => {
    const isDuplicate = (nameCounts.get(item.baseName.toLowerCase()) || 0) > 1;
    const disambiguator = isDuplicate ? `#${getUserShortTag(item.entry.userId)}` : null;
    const visual = getAvatarVisual(item.entry.userId, item.baseName);
    return {
      entry: item.entry,
      rank: item.rank,
      baseName: item.baseName,
      disambiguator,
      isUnnamed: item.isUnnamed,
      avatarBg: visual.bgColor,
      avatarText: visual.textColor,
      avatarInitial: visual.initial,
    };
  });
}
