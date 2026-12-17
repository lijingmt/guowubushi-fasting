import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { CLASSICS_950_CATALOG } from '../data/classics950Catalog';
import {
  isTrustedArchiveUrl,
  MASTER_REGISTRY_URLS,
  sanitizeRemoteTrack,
  sanitizeRevokedIds,
  type DynamicClassicEntry,
  type RemoteMasterRegistry,
  type RemoteRegistryVolume,
} from '../utils/remoteClassicsValidator';
import { purgeRevokedOfflineClassics } from './classicsSyncManager';
import { isAcceptableJsonResponseHeaders } from '../utils/audioDownloadGuard';

const REGISTRY_DIR =
  Platform.OS === 'web' || !FileSystem.documentDirectory
    ? ''
    : `${FileSystem.documentDirectory}guowu_classics_registry/`;

const INDEX_CACHE_FILE = 'master-index.json';

export interface LoadedRemoteClassics {
  tracks: DynamicClassicEntry[];
  texts: Record<string, string>;
  volumeCount: number;
  revokedIds: string[];
}

const BUILTIN_ID_SET = new Set<string>(CLASSICS_950_CATALOG.map((c) => c.id));
const FORBIDDEN_TEXT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

async function ensureRegistryDir(): Promise<void> {
  if (!REGISTRY_DIR || Platform.OS === 'web') return;
  try {
    const info = await FileSystem.getInfoAsync(REGISTRY_DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(REGISTRY_DIR, { intermediates: true });
    }
  } catch {
    // Ignore directory races
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T | null> {
  if (!isTrustedArchiveUrl(url)) return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(
      url,
      controller ? { method: 'GET', signal: controller.signal } : { method: 'GET' }
    );
    if (!res.ok || !isAcceptableJsonResponseHeaders(res.headers, 8 * 1024 * 1024)) return null;
    const json = (await res.json()) as T;
    return json;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchFromCandidates<T>(urls: string[]): Promise<T | null> {
  for (const url of urls) {
    if (!isTrustedArchiveUrl(url)) continue;
    const data = await fetchJsonWithTimeout<T>(url);
    if (data !== null) return data;
  }
  return null;
}

function safeTagFilename(tag: string): string {
  return tag.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'default';
}

async function readJsonFile<T>(filename: string): Promise<T | null> {
  if (!REGISTRY_DIR || Platform.OS === 'web') return null;
  try {
    const fullPath = `${REGISTRY_DIR}${filename}`;
    const info = await FileSystem.getInfoAsync(fullPath);
    if (!info.exists) return null;
    const raw = await FileSystem.readAsStringAsync(fullPath);
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeJsonFile(filename: string, data: unknown): Promise<void> {
  if (!REGISTRY_DIR || Platform.OS === 'web') return;
  const fullPath = `${REGISTRY_DIR}${filename}`;
  const tmpPath = `${fullPath}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  try {
    await ensureRegistryDir();
    await FileSystem.deleteAsync(tmpPath, { idempotent: true });
    await FileSystem.writeAsStringAsync(tmpPath, JSON.stringify(data));
    await FileSystem.deleteAsync(fullPath, { idempotent: true });
    await FileSystem.moveAsync({ from: tmpPath, to: fullPath });
  } catch {
    // Best-effort atomic cache write
  } finally {
    await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
  }
}

function collectVolumeManifestTracks(
  manifestJson: { tracks?: unknown[]; version?: string } | null,
  vol: RemoteRegistryVolume
): DynamicClassicEntry[] {
  if (!manifestJson || !Array.isArray(manifestJson.tracks)) return [];
  const out: DynamicClassicEntry[] = [];
  for (const raw of manifestJson.tracks) {
    const sanitized = sanitizeRemoteTrack(raw, vol.tag);
    if (!sanitized) continue;
    if (BUILTIN_ID_SET.has(sanitized.id)) continue;
    out.push(sanitized);
  }
  return out;
}

export async function loadCachedRemoteClassics(): Promise<LoadedRemoteClassics> {
  const cachedIndex = await readJsonFile<RemoteMasterRegistry>(INDEX_CACHE_FILE);
  const revokedIds = sanitizeRevokedIds(cachedIndex?.revokedIds);
  const revokedSet = new Set(revokedIds);
  await purgeRevokedOfflineClassics(revokedIds);

  if (!cachedIndex || !Array.isArray(cachedIndex.volumes)) {
    return { tracks: [], texts: Object.create(null), volumeCount: 0, revokedIds };
  }

  const tracks: DynamicClassicEntry[] = [];
  const texts: Record<string, string> = Object.create(null);
  const seen = new Set<string>();
  let volumeCount = 0;

  for (const vol of cachedIndex.volumes) {
    if (!vol?.tag) continue;
    const tagKey = safeTagFilename(vol.tag);
    const manifestJson = await readJsonFile<{ tracks?: unknown[]; version?: string }>(
      `manifest-${tagKey}.json`
    );
    const volTracks = collectVolumeManifestTracks(manifestJson, vol).filter(
      (t) => !revokedSet.has(t.id)
    );
    if (volTracks.length > 0) {
      volumeCount += 1;
      for (const t of volTracks) {
        if (!seen.has(t.id)) {
          seen.add(t.id);
          tracks.push(t);
        }
      }
      const volTexts = await readJsonFile<Record<string, unknown>>(`texts-${tagKey}.json`);
      if (volTexts && typeof volTexts === 'object' && !Array.isArray(volTexts)) {
        for (const [id, val] of Object.entries(volTexts)) {
          if (FORBIDDEN_TEXT_KEYS.has(id)) continue;
          if (!revokedSet.has(id) && typeof val === 'string' && val.trim().length >= 20) {
            texts[id] = val.trim();
          }
        }
      }
    }
  }

  return { tracks, texts, volumeCount, revokedIds };
}

let inFlightSyncPromise: Promise<LoadedRemoteClassics & { updated: boolean }> | null = null;

async function runSyncRemoteClassicsRegistry(): Promise<
  LoadedRemoteClassics & { updated: boolean }
> {
  const prevIndex = await readJsonFile<RemoteMasterRegistry>(INDEX_CACHE_FILE);
  const prevUpdatedMap = new Map<string, string>();
  if (prevIndex && Array.isArray(prevIndex.volumes)) {
    for (const v of prevIndex.volumes) {
      if (v?.tag) prevUpdatedMap.set(v.tag, v.updatedAt || '');
    }
  }

  const remoteIndex = await fetchFromCandidates<RemoteMasterRegistry>([...MASTER_REGISTRY_URLS]);
  if (!remoteIndex || !Array.isArray(remoteIndex.volumes)) {
    const cached = await loadCachedRemoteClassics();
    return { ...cached, updated: false };
  }

  const revokedIds = sanitizeRevokedIds(remoteIndex.revokedIds);
  const revokedSet = new Set(revokedIds);
  const deletedFiles = await purgeRevokedOfflineClassics(revokedIds);

  let anyUpdated = deletedFiles > 0;
  const nextTracks: DynamicClassicEntry[] = [];
  const nextTexts: Record<string, string> = Object.create(null);
  const seenIds = new Set<string>();
  let volumeCount = 0;
  const failedVolTags = new Set<string>();

  for (const vol of remoteIndex.volumes) {
    if (!vol || !vol.tag || !isTrustedArchiveUrl(vol.manifestUrl)) continue;
    const tagKey = safeTagFilename(vol.tag);
    const manifestFile = `manifest-${tagKey}.json`;
    const textsFile = `texts-${tagKey}.json`;

    const cachedManifest = await readJsonFile<{ tracks?: unknown[]; version?: string }>(manifestFile);
    const isStale = !cachedManifest || prevUpdatedMap.get(vol.tag) !== (vol.updatedAt || '');

    let manifestJson = cachedManifest;
    if (isStale) {
      const candidates = [
        vol.manifestUrl,
        ...(Array.isArray(vol.mirrorManifestUrls) ? vol.mirrorManifestUrls : []),
      ];
      const fetched = await fetchFromCandidates<{ tracks?: unknown[]; version?: string }>(candidates);
      if (fetched && Array.isArray(fetched.tracks)) {
        manifestJson = fetched;
        await writeJsonFile(manifestFile, fetched);
        anyUpdated = true;
      } else {
        failedVolTags.add(vol.tag);
      }
    }

    const volTracks = collectVolumeManifestTracks(manifestJson, vol).filter(
      (t) => !revokedSet.has(t.id)
    );
    if (volTracks.length > 0) {
      volumeCount += 1;
      for (const t of volTracks) {
        if (!seenIds.has(t.id)) {
          seenIds.add(t.id);
          nextTracks.push(t);
        }
      }

      if (vol.textsUrl && isTrustedArchiveUrl(vol.textsUrl)) {
        let volTexts = await readJsonFile<Record<string, unknown>>(textsFile);
        if (isStale || !volTexts) {
          const textCandidates = [
            vol.textsUrl,
            ...(Array.isArray(vol.mirrorTextsUrls) ? vol.mirrorTextsUrls : []),
          ];
          const fetchedTexts = await fetchFromCandidates<Record<string, unknown>>(textCandidates);
          if (fetchedTexts && typeof fetchedTexts === 'object' && !Array.isArray(fetchedTexts)) {
            volTexts = fetchedTexts;
            await writeJsonFile(textsFile, fetchedTexts);
            anyUpdated = true;
          } else {
            failedVolTags.add(vol.tag);
          }
        }
        if (volTexts && typeof volTexts === 'object' && !Array.isArray(volTexts)) {
          for (const [id, val] of Object.entries(volTexts)) {
            if (FORBIDDEN_TEXT_KEYS.has(id)) continue;
            if (!revokedSet.has(id) && typeof val === 'string' && val.trim().length >= 20) {
              nextTexts[id] = val.trim();
            }
          }
        }
      }
    }
  }

  const indexToPersist: RemoteMasterRegistry =
    failedVolTags.size === 0
      ? remoteIndex
      : {
          ...remoteIndex,
          volumes: remoteIndex.volumes.map((v) =>
            v?.tag && failedVolTags.has(v.tag)
              ? { ...v, updatedAt: prevUpdatedMap.get(v.tag) ?? '' }
              : v
          ),
        };
  await writeJsonFile(INDEX_CACHE_FILE, indexToPersist);
  return {
    tracks: nextTracks,
    texts: nextTexts,
    volumeCount,
    revokedIds,
    updated: anyUpdated,
  };
}

/**
 * Deduplicates simultaneous registry sync calls (e.g. App launch + Listening screen mount)
 * so only one network fetch and atomic cache write pass executes at a time.
 */
export async function syncRemoteClassicsRegistry(): Promise<
  LoadedRemoteClassics & { updated: boolean }
> {
  if (inFlightSyncPromise) return inFlightSyncPromise;
  inFlightSyncPromise = runSyncRemoteClassicsRegistry().finally(() => {
    inFlightSyncPromise = null;
  });
  return inFlightSyncPromise;
}
