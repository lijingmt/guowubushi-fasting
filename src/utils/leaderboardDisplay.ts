import type { LeaderboardEntry } from '../types';
import type { Language } from '../i18n/translations';
import { tx } from '../i18n/uiPhrasebook';
import {
  isChineseLanguage,
  isSpanishLanguage,
  isTraditionalChineseLanguage,
} from './date';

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

export const CALLSIGN_PREFIX_ZH = [
  '松风', '竹影', '云水', '晨露', '青莲', '山月', '静澜', '明心',
  '清泉', '霜林', '听雨', '拂尘', '归云', '寒山', '素心', '微澜',
  '知止', '空谷', '秋水', '栖霞', '澄明', '幽篁', '白鹭', '沧浪',
  '碧落', '疏钟', '烟波', '霁月', '雪霁', '兰舟', '鹤鸣', '翠微',
] as const;

export const CALLSIGN_SUFFIX_ZH = [
  '行者', '居士', '道友', '散人', '禅客', '逸士', '隐者', '雅客',
  '真修', '守一', '忘机', '问津', '踏歌', '观海', '悟道', '茶侣',
  '琴客', '墨客', '诗侣', '游仙', '樵夫', '钓叟', '高士', '达者',
  '野客', '溪友', '石翁', '梅侣', '亭客', '轩主', '斋主', '阁主',
] as const;

const CALLSIGN_PREFIX_ZH_HANT = [
  '松風', '竹影', '雲水', '晨露', '青蓮', '山月', '靜瀾', '明心',
  '清泉', '霜林', '聽雨', '拂塵', '歸雲', '寒山', '素心', '微瀾',
  '知止', '空谷', '秋水', '棲霞', '澄明', '幽篁', '白鷺', '滄浪',
  '碧落', '疏鐘', '煙波', '霽月', '雪霽', '蘭舟', '鶴鳴', '翠微',
] as const;

const CALLSIGN_SUFFIX_ZH_HANT = [
  '行者', '居士', '道友', '散人', '禪客', '逸士', '隱者', '雅客',
  '真修', '守一', '忘機', '問津', '踏歌', '觀海', '悟道', '茶侶',
  '琴客', '墨客', '詩侶', '遊仙', '樵夫', '釣叟', '高士', '達者',
  '野客', '溪友', '石翁', '梅侶', '亭客', '軒主', '齋主', '閣主',
] as const;

export const CALLSIGN_ADJ_EN = [
  'Calm', 'Still', 'Lucid', 'Pine', 'Lotus', 'Bamboo', 'Morning', 'Autumn',
  'Mountain', 'Valley', 'River', 'Cloud', 'Misty', 'Gentle', 'Quiet', 'Serene',
  'Azure', 'Pure', 'Amber', 'Jade', 'Silver', 'Willow', 'Cedar', 'Frost',
  'Moonlit', 'Golden', 'Dawn', 'Dusk', 'Hollow', 'Hidden', 'Noble', 'Peaceful',
] as const;

export const CALLSIGN_NOUN_EN = [
  'Walker', 'Sage', 'Seeker', 'Monk', 'Hermit', 'Guest', 'Listener', 'Pilgrim',
  'Scholar', 'Traveler', 'Keeper', 'Watcher', 'Poet', 'Breeze', 'Stream', 'Lantern',
  'Bell', 'Harbor', 'Grove', 'Peak', 'Shore', 'Path', 'Spring', 'Mirror',
  'Crane', 'Reed', 'Pebble', 'Orchid', 'Plum', 'Cloudlet', 'Courtyard', 'Pavilion',
] as const;

const NOUN_FIRST_LANGS = new Set<string>(['es', 'fr', 'pt', 'it', 'ar', 'vi', 'th']);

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

function hashUserId32(input: string): number {
  const safe = typeof input === 'string' ? input : String(input ?? '');
  let h = 0x811c9dc5;
  for (let i = 0; i < safe.length; i++) {
    h ^= safe.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Murmur3 32-bit finalizer for strong bit avalanche across both halves
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Extract the high-entropy random tail from userId instead of the timestamp prefix,
 * preventing users who registered around the same day/week from colliding on prefix.
 */
export function getUserShortTag(userId: string): string {
  const safe = typeof userId === 'string' ? userId : '';
  const cleaned = safe.replace(/[^a-zA-Z0-9]/g, '');
  if (!cleaned) return '0000';
  return cleaned.slice(-4).toUpperCase().padStart(4, '0');
}

export function getUserHashTag(userId: string): string {
  return hashUserId32(typeof userId === 'string' && userId ? userId : 'anon')
    .toString(36)
    .toUpperCase()
    .slice(0, 4)
    .padStart(4, '0');
}

/**
 * Map a userId to a deterministic, peaceful 1,024-space combinatorial callsign when no custom nickname is set.
 */
export function getDeterministicCallsign(userId: string, language: Language): string {
  const h = hashUserId32(typeof userId === 'string' && userId ? userId : 'anon');
  const pIdx = (h >>> 16) % CALLSIGN_PREFIX_ZH.length;
  const sIdx = (h & 0xffff) % CALLSIGN_SUFFIX_ZH.length;
  const rawLang = typeof language === 'string' ? language.trim() : '';
  if (!/^zh[-_]hans\b/i.test(rawLang) && (rawLang === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(rawLang))) {
    return `${CALLSIGN_PREFIX_ZH_HANT[pIdx]}${CALLSIGN_SUFFIX_ZH_HANT[sIdx]}`;
  }
  if (rawLang === 'zh' || /^zh(?:[-_]|$)/i.test(rawLang)) {
    return `${CALLSIGN_PREFIX_ZH[pIdx]}${CALLSIGN_SUFFIX_ZH[sIdx]}`;
  }
  const adjEn = CALLSIGN_ADJ_EN[pIdx];
  const nounEn = CALLSIGN_NOUN_EN[sIdx];
  const baseLang = rawLang.toLowerCase().replace(/_/g, '-').split('-')[0];
  if (baseLang === 'en') {
    return `${adjEn} ${nounEn}`;
  }
  const adjLoc = tx(language, adjEn);
  const nounLoc = tx(language, nounEn);
  if (baseLang === 'ja') {
    return `${adjLoc}・${nounLoc}`;
  }
  return NOUN_FIRST_LANGS.has(baseLang) ? `${nounLoc} ${adjLoc}` : `${adjLoc} ${nounLoc}`;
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
  'guest',
  'user',
  'default',
  'unknown',
  'null',
  'undefined',
  '访客',
  '訪客',
  '游客',
  '遊客',
  '修行人',
  '修行者',
  '道友',
  '同修',
  '无名',
  '無名',
  '未知',
  '用户',
  '用戶',
  'anónimo',
  'anonimo',
  'anonyme',
  'anonym',
  '匿名ユーザー',
  '익명',
  'no name',
  'none',
  '无名氏',
  '無名氏',
  '过午道友',
  '過午道友',
  '禅修者',
  '禪修者',
  '禅友',
  '禪友',
]);

export function stripInvisibleChars(raw: string | undefined | null): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g, '').trim();
}

export function normalizeNicknameForCompare(raw: string | undefined | null): string {
  return stripInvisibleChars(raw).normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Returns true when a raw nickname is empty or an unpersonalized placeholder (e.g. "Anonymous").
 */
export function isPlaceholderNickname(raw: string | undefined | null): boolean {
  const norm = normalizeNicknameForCompare(raw);
  return norm.length === 0 || PLACEHOLDER_NICKNAMES.has(norm);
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
    : stripInvisibleChars(nickname);
}

/**
 * Compute deterministic avatar badge colors and 1-character initial.
 */
export function getAvatarVisual(
  userId: string,
  displayName: string
): { bgColor: string; textColor: string; initial: string } {
  const paletteIdx = hashUserId32(`avatar:${userId || displayName}`) % EASTERN_AVATAR_PALETTE.length;
  const palette = EASTERN_AVATAR_PALETTE[paletteIdx];
  const trimmed = stripInvisibleChars(displayName);
  const initial = trimmed ? Array.from(trimmed)[0].toUpperCase() : '✦';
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
  if (!Array.isArray(entries)) return [];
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
    const safeRank =
      typeof entry.rank === 'number' && Number.isFinite(entry.rank) && entry.rank >= 1
        ? Math.floor(entry.rank)
        : idx + 1;
    return {
      entry,
      rank: safeRank,
      baseName,
      isUnnamed,
    };
  });

  const nameCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  for (const item of resolved) {
    const norm = normalizeNicknameForCompare(item.baseName);
    nameCounts.set(norm, (nameCounts.get(norm) || 0) + 1);
    const shortTag = getUserShortTag(item.entry.userId);
    const tagKey = `${norm}::${shortTag}`;
    tagCounts.set(tagKey, (tagCounts.get(tagKey) || 0) + 1);
  }

  const assignedDisambiguators = new Set<string>();
  return resolved.map((item) => {
    const norm = normalizeNicknameForCompare(item.baseName);
    const isDuplicate = (nameCounts.get(norm) || 0) > 1;
    let disambiguator: string | null = null;
    if (isDuplicate) {
      const shortTag = getUserShortTag(item.entry.userId);
      const hasTagCollision = (tagCounts.get(`${norm}::${shortTag}`) || 0) > 1;
      const hashTag = getUserHashTag(item.entry.userId);
      let candidate = hasTagCollision ? `#${hashTag}` : `#${shortTag}`;
      if (assignedDisambiguators.has(`${norm}::${candidate}`)) {
        candidate = `#${hashTag}-${item.rank}`;
      }
      assignedDisambiguators.add(`${norm}::${candidate}`);
      disambiguator = candidate;
    }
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

/**
 * Returns up to 2 adjacent practitioner IDs (previous and next) that have not yet
 * had their SharedStats loaded or marked missing, excluding the current user.
 */
export function getAdjacentPractitionerPrefetchIds(
  rows: readonly LeaderboardDisplayRow[],
  currentIndex: number,
  selfUserId: string | null | undefined,
  loadedMap: Record<string, unknown>,
  notFoundMap: Record<string, boolean>,
): string[] {
  if (!Array.isArray(rows) || !Number.isInteger(currentIndex) || currentIndex < 0 || currentIndex >= rows.length) {
    return [];
  }
  const candidates = [currentIndex - 1, currentIndex + 1];
  const ids: string[] = [];
  for (const idx of candidates) {
    if (idx < 0 || idx >= rows.length) continue;
    const uid = rows[idx]?.entry?.userId;
    if (!uid || uid === selfUserId) continue;
    const hasLoaded = Boolean(loadedMap && Object.prototype.hasOwnProperty.call(loadedMap, uid) && loadedMap[uid]);
    const isNotFound = Boolean(notFoundMap && Object.prototype.hasOwnProperty.call(notFoundMap, uid) && notFoundMap[uid]);
    if (hasLoaded || isNotFound) continue;
    if (!ids.includes(uid)) ids.push(uid);
  }
  return ids;
}

export interface NicknameAvailabilityResult {
  status: 'empty' | 'placeholder' | 'taken' | 'available';
  takenByCount: number;
}

/**
 * Check whether a proposed nickname is blank, a generic placeholder, or already
 * used on the leaderboard by another practitioner (excluding myUserId).
 */
export function checkNicknameAvailability(
  rawName: string,
  myUserId: string,
  entries: ReadonlyArray<LeaderboardEntry>,
  language: Language,
): NicknameAvailabilityResult {
  const trimmed = stripInvisibleChars(rawName);
  if (!trimmed) {
    return { status: 'empty', takenByCount: 0 };
  }
  if (isPlaceholderNickname(trimmed)) {
    return { status: 'placeholder', takenByCount: 0 };
  }
  if (!Array.isArray(entries)) {
    return { status: 'available', takenByCount: 0 };
  }
  const target = normalizeNicknameForCompare(trimmed);
  const matchedUsers = new Set<string>();
  for (const entry of entries) {
    if (!entry?.userId || entry.userId === myUserId) continue;
    const resolved = normalizeNicknameForCompare(resolvePractitionerName(entry.nickname, entry.userId, language));
    const rawCustom = !isPlaceholderNickname(entry.nickname)
      ? normalizeNicknameForCompare(entry.nickname)
      : '';
    if (resolved === target || (rawCustom && rawCustom === target)) {
      matchedUsers.add(entry.userId);
    }
  }
  return matchedUsers.size > 0
    ? { status: 'taken', takenByCount: matchedUsers.size }
    : { status: 'available', takenByCount: 0 };
}

/**
 * Pick a serene callsign suggestion that does not collide with any existing name.
 */
export function pickUniqueCallsignSuggestion(
  existingNames: Iterable<string>,
  language: Language,
  seed?: number,
): string {
  const taken = new Set<string>();
  if (
    existingNames != null &&
    typeof (existingNames as { [Symbol.iterator]?: unknown })[Symbol.iterator] === 'function'
  ) {
    for (const name of existingNames) {
      const clean = normalizeNicknameForCompare(name);
      if (clean) taken.add(clean);
    }
  }
  const base =
    typeof seed === 'number' && Number.isFinite(seed)
      ? Math.abs(Math.floor(seed))
      : Date.now();
  for (let i = 0; i < 64; i++) {
    const candidate = getDeterministicCallsign(`suggest:${base + i * 7919}:${i}`, language);
    if (!taken.has(normalizeNicknameForCompare(candidate))) {
      return candidate;
    }
  }
  return getDeterministicCallsign(`suggest:${base}:fallback`, language);
}

type BuddyLampExtendedLocale =
  | 'zh'
  | 'zh-Hant'
  | 'en'
  | 'es'
  | 'ja'
  | 'ko'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'ru'
  | 'ar'
  | 'hi'
  | 'th'
  | 'vi'
  | 'id';

export const BUDDY_LAMP_BUTTON_I18N: Record<
  BuddyLampExtendedLocale,
  { light: string; lit: string }
> = {
  zh: { light: '点今日灯', lit: '已点灯' },
  'zh-Hant': { light: '點今日燈', lit: '已點燈' },
  en: { light: 'Light Lamp', lit: 'Lit' },
  es: { light: 'Encender', lit: 'Encendido' },
  ja: { light: '灯す', lit: '点灯ずみ' },
  ko: { light: '등 밝히기', lit: '점등됨' },
  fr: { light: 'Allumer', lit: 'Allumé' },
  de: { light: 'Entzünden', lit: 'Entzündet' },
  pt: { light: 'Acender', lit: 'Aceso' },
  it: { light: 'Accendi', lit: 'Acceso' },
  ru: { light: 'Зажечь', lit: 'Горит' },
  ar: { light: 'أضئ', lit: 'مضاء' },
  hi: { light: 'जलाएँ', lit: 'प्रज्वलित' },
  th: { light: 'จุดโคม', lit: 'จุดแล้ว' },
  vi: { light: 'Thắp đèn', lit: 'Đã thắp' },
  id: { light: 'Nyalakan', lit: 'Menyala' },
};

/**
 * Resolves the Buddy Pact daily lamp button labels (`light` and `lit`) across all 16 locales,
 * preventing single-word homograph collisions (such as "Light" -> "Lightweight").
 */
export function getBuddyLampButtonCopy(
  language?: Language | string
): { light: string; lit: string } {
  if (isTraditionalChineseLanguage(language)) return BUDDY_LAMP_BUTTON_I18N['zh-Hant'];
  if (isChineseLanguage(language)) return BUDDY_LAMP_BUTTON_I18N.zh;
  if (isSpanishLanguage(language)) return BUDDY_LAMP_BUTTON_I18N.es;
  const raw = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
  const base = raw.split('-')[0];
  const key = base === 'in' ? 'id' : base;
  if (Object.prototype.hasOwnProperty.call(BUDDY_LAMP_BUTTON_I18N, key)) {
    return BUDDY_LAMP_BUTTON_I18N[key as BuddyLampExtendedLocale];
  }
  return BUDDY_LAMP_BUTTON_I18N.en;
}
