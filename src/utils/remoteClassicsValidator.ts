import type {
  ClassicCatalogEntry,
  ClassicPillarId,
  ClassicTrackSubType,
} from '../data/classics950Catalog';

export const TRUSTED_ARCHIVE_HOSTS = [
  'github.com',
  'raw.githubusercontent.com',
  'objects.githubusercontent.com',
  'cdn.jsdelivr.net',
  'archive.org',
  'huggingface.co',
  'zenodo.org',
] as const;

export const MASTER_REGISTRY_URLS = [
  'https://raw.githubusercontent.com/lijingmt/guowubushi-fasting/main/classics-registry/master-index.json',
  'https://cdn.jsdelivr.net/gh/lijingmt/guowubushi-fasting@main/classics-registry/master-index.json',
] as const;

export interface RemoteRegistryVolume {
  tag: string;
  titleZh: string;
  manifestUrl: string;
  textsUrl?: string;
  trackCount: number;
  updatedAt: string;
  mirrorManifestUrls?: string[];
  mirrorTextsUrls?: string[];
}

export interface RemoteMasterRegistry {
  schemaVersion: number;
  updatedAt: string;
  maintainer: string;
  copyrightPolicy: string;
  copyrightNoticeZh?: string;
  revokedIds?: string[];
  volumes: RemoteRegistryVolume[];
}

export const DEFAULT_REVOKED_CLASSIC_IDS: readonly string[] = [
  'bud_xuyun_kaishi',
  'bud3_chan_54',
  'bud3_jingtu_08',
  'bud3_pali_01',
  'bud3_pali_02',
  'bud3_pali_03',
  'bud3_pali_04',
  'bud3_pali_05',
  'bud3_pali_06',
  'bud3_pali_07',
  'bud3_pali_08',
  'bud3_pali_09',
  'bud3_pali_10',
  'bud3_pali_11',
  'bud3_pali_12',
  'bud3_chanhui_31',
  'bud3_chanhui_32',
  'bud3_chanhui_33',
  'bud3_chanhui_34',
  'bud3_chanhui_35',
  'bud3_chanhui_36',
  'bud3_chanhui_37',
  'bud3_chanhui_38',
  'bud3_chanhui_39',
  'bud3_chanhui_40',
];

export type DynamicClassicEntry = ClassicCatalogEntry & {
  mirrorUrls?: string[];
};

const VALID_PILLARS = new Set<ClassicPillarId>([
  'core',
  'buddhist',
  'daoist',
  'yijing',
  'confucian',
  'medical',
  'shijing_weijin',
  'tang_poetry',
  'song_guwen',
  'zen_night',
]);

const VALID_SUBTYPES = new Set<ClassicTrackSubType>([
  'scripture',
  'guide',
  'bedtime',
  'classic',
]);

const CLASSIC_ID_REGEX = /^[a-z][a-z0-9_]{2,48}$/;
const FORBIDDEN_CLASSIC_IDS = new Set(['__proto__', 'constructor', 'prototype']);
const RELEASE_TAG_REGEX = /^[a-zA-Z0-9._-]{1,64}$/;
const INVISIBLE_BIDI_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

function cleanMetadataText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(INVISIBLE_BIDI_RE, '').trim().slice(0, maxLen);
}

export function isTrustedArchiveUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;
    const host = parsed.hostname.toLowerCase();
    return TRUSTED_ARCHIVE_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

export function sanitizeRemoteTrack(
  raw: unknown,
  fallbackTag: string
): DynamicClassicEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;

  const id = typeof r.id === 'string' ? r.id.trim() : '';
  if (!CLASSIC_ID_REGEX.test(id) || FORBIDDEN_CLASSIC_IDS.has(id)) return null;

  const pillar = (typeof r.pillar === 'string' ? r.pillar.trim() : '') as ClassicPillarId;
  if (!VALID_PILLARS.has(pillar)) return null;

  const subTypeRaw = (typeof r.subType === 'string' ? r.subType.trim() : 'classic') as ClassicTrackSubType;
  const subType: ClassicTrackSubType = VALID_SUBTYPES.has(subTypeRaw) ? subTypeRaw : 'classic';

  const titleZh = cleanMetadataText(r.titleZh, 120);
  if (!titleZh) return null;

  const titleEn = cleanMetadataText(r.titleEn, 160) || titleZh;
  const authorZh = cleanMetadataText(r.authorZh, 80) || '中华古典正典';
  const subtitleZh = cleanMetadataText(r.subtitleZh, 160) || authorZh;
  const subtitleEn = cleanMetadataText(r.subtitleEn, 180) || titleEn;

  const filename = typeof r.filename === 'string' ? r.filename.trim() : '';
  if (
    !filename.endsWith('.m4a') ||
    filename.includes('/') ||
    filename.includes('\\') ||
    filename.includes('..') ||
    /[\r\n\0?#%]/.test(filename)
  ) {
    return null;
  }

  const rawTag =
    typeof r.releaseTag === 'string' && r.releaseTag.trim()
      ? r.releaseTag.trim()
      : typeof fallbackTag === 'string'
      ? fallbackTag.trim()
      : '';
  if (!rawTag || !RELEASE_TAG_REGEX.test(rawTag) || rawTag.includes('..')) return null;
  const releaseTag = rawTag;

  const bytes = typeof r.bytes === 'number' && Number.isFinite(r.bytes) ? Math.floor(r.bytes) : 0;
  const durationSec =
    typeof r.durationSec === 'number' && Number.isFinite(r.durationSec)
      ? Math.floor(r.durationSec)
      : 0;
  if (bytes < 10240 || durationSec < 5) return null;

  const sha256 =
    typeof r.sha256 === 'string' && /^[0-9a-f]{64}$/i.test(r.sha256.trim())
      ? r.sha256.trim().toLowerCase()
      : '';

  const mirrorUrls = Array.isArray(r.mirrorUrls)
    ? r.mirrorUrls
        .filter((u): u is string => typeof u === 'string' && isTrustedArchiveUrl(u))
        .map((u) => u.trim())
    : undefined;

  return {
    id,
    pillar,
    subType,
    titleZh,
    titleEn,
    authorZh,
    subtitleZh,
    subtitleEn,
    filename,
    releaseTag,
    bytes,
    durationSec,
    sha256,
    bundled: false,
    isFreeForever: true,
    ...(mirrorUrls && mirrorUrls.length > 0 ? { mirrorUrls } : {}),
  };
}

export function sanitizeRevokedIds(raw?: unknown): string[] {
  const seen = new Set<string>(DEFAULT_REVOKED_CLASSIC_IDS);
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry !== 'string') continue;
      const trimmed = entry.trim();
      if (CLASSIC_ID_REGEX.test(trimmed) && !FORBIDDEN_CLASSIC_IDS.has(trimmed)) {
        seen.add(trimmed);
      }
    }
  }
  return Array.from(seen);
}

export function mergeDynamicClassics(
  builtIn: readonly ClassicCatalogEntry[],
  remote: readonly DynamicClassicEntry[],
  revokedIds?: readonly string[]
): DynamicClassicEntry[] {
  const safeBuiltIn = Array.isArray(builtIn) ? builtIn : [];
  const safeRemote = Array.isArray(remote) ? remote : [];
  const revokedSet = new Set(sanitizeRevokedIds(revokedIds));
  const seen = new Set<string>();
  const out: DynamicClassicEntry[] = [];
  for (const item of safeBuiltIn) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      FORBIDDEN_CLASSIC_IDS.has(item.id) ||
      revokedSet.has(item.id) ||
      seen.has(item.id)
    ) {
      continue;
    }
    seen.add(item.id);
    out.push(item);
  }
  for (const item of safeRemote) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      FORBIDDEN_CLASSIC_IDS.has(item.id) ||
      revokedSet.has(item.id) ||
      seen.has(item.id)
    ) {
      continue;
    }
    seen.add(item.id);
    out.push({
      ...item,
      bundled: false,
      isFreeForever: true,
    });
  }
  return out;
}
