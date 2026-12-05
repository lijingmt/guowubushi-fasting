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
  volumes: RemoteRegistryVolume[];
}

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

export function isTrustedArchiveUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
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
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const id = typeof r.id === 'string' ? r.id.trim() : '';
  if (!CLASSIC_ID_REGEX.test(id)) return null;

  const pillar = (typeof r.pillar === 'string' ? r.pillar.trim() : '') as ClassicPillarId;
  if (!VALID_PILLARS.has(pillar)) return null;

  const subTypeRaw = (typeof r.subType === 'string' ? r.subType.trim() : 'classic') as ClassicTrackSubType;
  const subType: ClassicTrackSubType = VALID_SUBTYPES.has(subTypeRaw) ? subTypeRaw : 'classic';

  const titleZh = typeof r.titleZh === 'string' ? r.titleZh.trim() : '';
  if (!titleZh) return null;

  const titleEn = typeof r.titleEn === 'string' && r.titleEn.trim() ? r.titleEn.trim() : titleZh;
  const authorZh = typeof r.authorZh === 'string' && r.authorZh.trim() ? r.authorZh.trim() : '中华古典正典';
  const subtitleZh = typeof r.subtitleZh === 'string' && r.subtitleZh.trim() ? r.subtitleZh.trim() : authorZh;
  const subtitleEn = typeof r.subtitleEn === 'string' && r.subtitleEn.trim() ? r.subtitleEn.trim() : titleEn;

  const filename = typeof r.filename === 'string' ? r.filename.trim() : '';
  if (!filename.endsWith('.m4a') || filename.includes('/') || filename.includes('..')) return null;

  const releaseTag =
    typeof r.releaseTag === 'string' && r.releaseTag.trim() ? r.releaseTag.trim() : fallbackTag;
  if (!releaseTag) return null;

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

export function mergeDynamicClassics(
  builtIn: readonly ClassicCatalogEntry[],
  remote: readonly DynamicClassicEntry[]
): DynamicClassicEntry[] {
  const seen = new Set<string>();
  const out: DynamicClassicEntry[] = [];
  for (const item of builtIn) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  for (const item of remote) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push({
      ...item,
      bundled: false,
      isFreeForever: true,
    });
  }
  return out;
}
