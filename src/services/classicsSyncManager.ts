import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import {
  CLASSICS_950_CATALOG,
  getClassicCloudUrl,
  type ClassicCatalogEntry,
} from '../data/classics950Catalog';
import {
  isTrustedArchiveUrl,
  sanitizeRevokedIds,
  type DynamicClassicEntry,
} from '../utils/remoteClassicsValidator';
import { getDeviceNetworkType, type DeviceNetworkType } from './networkStatus';
import { isAcceptableAudioDownloadHeaders } from '../utils/audioDownloadGuard';

const CLASSICS_SYNC_DIR =
  Platform.OS === 'web' || !FileSystem.documentDirectory
    ? ''
    : `${FileSystem.documentDirectory}guowu_classics_950/`;

export type SyncStatusPhase =
  | 'idle'
  | 'syncing'
  | 'waiting_wifi'
  | 'offline'
  | 'paused'
  | 'completed';

export interface ClassicsSyncSnapshot {
  phase: SyncStatusPhase;
  networkType: DeviceNetworkType;
  bundledCount: number;
  bundledBytes: number;
  cloudTotal: number;
  cloudDownloaded: number;
  cloudBytes: number;
  currentTrackTitle?: string;
}

const downloadedCacheSet = new Set<string>();
const downloadedBytesMap = new Map<string, number>();
const inFlightClassicDownloads = new Map<string, Promise<string | null>>();
const inFlightClassicProgress = new Map<string, Set<(pct: number) => void>>();
const DOWNLOAD_TIMEOUT_MS = 25000;
let activeSyncGeneration = 0;

/**
 * Signals any in-flight background sync workers to stop promptly so overlapping
 * mount/resume calls cannot run duplicate download loops simultaneously.
 */
export function cancelActiveBackgroundClassicsSync(): void {
  activeSyncGeneration += 1;
}

async function ensureSyncDir(): Promise<void> {
  if (!CLASSICS_SYNC_DIR || Platform.OS === 'web') return;
  try {
    const info = await FileSystem.getInfoAsync(CLASSICS_SYNC_DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(CLASSICS_SYNC_DIR, { intermediates: true });
    }
  } catch {
    // Ignore directory races
  }
}

const safeBytes = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

export function getCloudClassicPath(filename: string): string {
  if (!CLASSICS_SYNC_DIR || !filename || filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return '';
  }
  return `${CLASSICS_SYNC_DIR}${filename}`;
}

export async function isCloudClassicDownloaded(filename: string): Promise<boolean> {
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR || !filename) return false;
  const fullPath = getCloudClassicPath(filename);
  if (!fullPath) return false;
  if (downloadedCacheSet.has(filename)) return true;
  try {
    const info = await FileSystem.getInfoAsync(fullPath);
    if (info.exists && typeof info.size === 'number' && info.size >= 30720) {
      downloadedCacheSet.add(filename);
      downloadedBytesMap.set(filename, info.size);
      return true;
    }
  } catch {
    // Ignore file info errors
  }
  return false;
}

export async function getCloudClassicLocalUri(filename: string): Promise<string | null> {
  if (await isCloudClassicDownloaded(filename)) {
    const fullPath = getCloudClassicPath(filename);
    return fullPath || null;
  }
  return null;
}

/**
 * Deletes cached offline `.m4a` files (and partial `.tmp` files) for any revoked classic IDs
 * so previously downloaded entries that are removed upstream are purged from the device automatically.
 */
export async function purgeRevokedOfflineClassics(
  revokedIds?: readonly string[]
): Promise<number> {
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) return 0;
  const ids = sanitizeRevokedIds(revokedIds);
  let deleted = 0;
  for (const id of ids) {
    const filename = `${id}.m4a`;
    const filePath = `${CLASSICS_SYNC_DIR}${filename}`;
    downloadedCacheSet.delete(filename);
    downloadedBytesMap.delete(filename);
    try {
      const info = await FileSystem.getInfoAsync(filePath);
      if (info.exists) {
        await FileSystem.deleteAsync(filePath, { idempotent: true });
        deleted += 1;
      }
      await FileSystem.deleteAsync(`${filePath}.tmp`, { idempotent: true });
    } catch {
      // Best-effort offline file cleanup
    }
  }
  return deleted;
}

/**
 * Single native readDirectoryAsync snapshot replacing 5,000+ per-file getInfoAsync bridge calls.
 */
export async function getDownloadedClassicFilenameSet(
  catalog: readonly DynamicClassicEntry[] = CLASSICS_950_CATALOG
): Promise<Set<string>> {
  const downloaded = new Set<string>();
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) return downloaded;
  try {
    await ensureSyncDir();
    const files = await FileSystem.readDirectoryAsync(CLASSICS_SYNC_DIR);
    const cloudByFilename = new Map<string, DynamicClassicEntry>();
    for (const item of catalog) {
      if (!item.bundled) cloudByFilename.set(item.filename, item);
    }
    for (const f of files) {
      if (!f || f.endsWith('.tmp')) continue;
      const entry = cloudByFilename.get(f);
      if (!entry) continue;
      downloaded.add(f);
      downloadedCacheSet.add(f);
      if (!downloadedBytesMap.has(f) && entry.bytes > 0) {
        downloadedBytesMap.set(f, entry.bytes);
      }
    }
  } catch {
    // Best-effort directory scan
  }
  return downloaded;
}

export function computeClassicsSyncSummaryFromSet(
  catalog: readonly DynamicClassicEntry[],
  downloadedSet: ReadonlySet<string>
): {
  bundledCount: number;
  bundledBytes: number;
  cloudTotal: number;
  cloudDownloaded: number;
  cloudBytes: number;
} {
  let bundledCount = 0;
  let bundledBytes = 0;
  let cloudTotal = 0;
  let cloudDownloaded = 0;
  let cloudBytes = 0;

  for (const item of catalog) {
    if (item.bundled) {
      bundledCount += 1;
      bundledBytes += safeBytes(item.bytes);
    } else {
      cloudTotal += 1;
      if (downloadedSet.has(item.filename)) {
        cloudDownloaded += 1;
        cloudBytes += safeBytes(downloadedBytesMap.get(item.filename) ?? item.bytes);
      }
    }
  }
  return { bundledCount, bundledBytes, cloudTotal, cloudDownloaded, cloudBytes };
}

export async function getClassicsSyncSummary(
  catalog: readonly DynamicClassicEntry[] = CLASSICS_950_CATALOG
): Promise<{
  bundledCount: number;
  bundledBytes: number;
  cloudTotal: number;
  cloudDownloaded: number;
  cloudBytes: number;
}> {
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) {
    return computeClassicsSyncSummaryFromSet(catalog, new Set());
  }
  const downloadedSet = await getDownloadedClassicFilenameSet(catalog);
  return computeClassicsSyncSummaryFromSet(catalog, downloadedSet);
}

async function downloadWithTimeout(
  url: string,
  destPath: string,
  timeoutMs: number,
  onProgress?: (pct: number) => void
): Promise<FileSystem.FileSystemDownloadResult | null> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const resumable = FileSystem.createDownloadResumable(
    url,
    destPath,
    {},
    (progress) => {
      if (progress.totalBytesExpectedToWrite > 0 && onProgress) {
        const pct = Math.min(
          99,
          Math.max(
            15,
            Math.round((progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 100)
          )
        );
        onProgress(pct);
      }
    }
  );
  try {
    const timeoutPromise = new Promise<null>((resolve) => {
      timer = setTimeout(() => {
        void resumable.cancelAsync().catch(() => {});
        resolve(null);
      }, timeoutMs);
    });
    const activeDownload = resumable.downloadAsync();
    activeDownload.catch(() => {});
    const res = await Promise.race([activeDownload, timeoutPromise]);
    return res ?? null;
  } finally {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }
}

export async function downloadSingleClassic(
  item: DynamicClassicEntry,
  onProgressPct?: (pct: number) => void
): Promise<string | null> {
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) {
    return getClassicCloudUrl(item);
  }
  const existing = await getCloudClassicLocalUri(item.filename);
  if (existing) {
    onProgressPct?.(100);
    return existing;
  }

  const dest = getCloudClassicPath(item.filename);
  if (!dest) return null;

  let listeners = inFlightClassicProgress.get(item.filename);
  if (!listeners) {
    listeners = new Set();
    inFlightClassicProgress.set(item.filename, listeners);
  }
  if (onProgressPct) {
    listeners.add(onProgressPct);
  }

  const existingDownload = inFlightClassicDownloads.get(item.filename);
  if (existingDownload) {
    return existingDownload;
  }

  const emitProgress = (pct: number) => {
    const active = inFlightClassicProgress.get(item.filename);
    if (!active) return;
    for (const cb of active) {
      try { cb(pct); } catch {}
    }
  };

  const tmp = `${dest}.tmp`;
  const candidateUrls = [
    getClassicCloudUrl(item),
    ...(item.mirrorUrls || []),
  ].filter((u, idx, arr) => isTrustedArchiveUrl(u) && arr.indexOf(u) === idx);

  const job = (async (): Promise<string | null> => {
    try {
      await ensureSyncDir();
      emitProgress(15);
      for (const url of candidateUrls) {
        try {
          await FileSystem.deleteAsync(tmp, { idempotent: true });
          const res = await downloadWithTimeout(url, tmp, DOWNLOAD_TIMEOUT_MS, emitProgress);
          if (res && res.status >= 200 && res.status < 300 && isAcceptableAudioDownloadHeaders(res.headers)) {
            const info = await FileSystem.getInfoAsync(tmp);
            if (info.exists && typeof info.size === 'number' && info.size >= 30720) {
              await FileSystem.deleteAsync(dest, { idempotent: true });
              await FileSystem.moveAsync({ from: tmp, to: dest });
              downloadedCacheSet.add(item.filename);
              downloadedBytesMap.set(item.filename, info.size);
              emitProgress(100);
              return dest;
            }
          }
        } catch {
          // Try next permanent public mirror
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
      inFlightClassicDownloads.delete(item.filename);
      inFlightClassicProgress.delete(item.filename);
    }
  })();

  inFlightClassicDownloads.set(item.filename, job);
  return job;
}

export interface BackgroundSyncOptions {
  allowCellular: boolean;
  shouldAbort: () => boolean;
  onUpdate: (snapshot: ClassicsSyncSnapshot) => void;
  catalog?: readonly DynamicClassicEntry[];
}

/**
 * Resumable 2-worker background sync for the remaining cloud classics.
 * Uses a monotonic generation lock and a single readDirectoryAsync snapshot so
 * neither overlapping mounts nor 5,000+ file scans can stall the iOS native bridge.
 */
export async function startBackgroundClassicsSync({
  allowCellular,
  shouldAbort,
  onUpdate,
  catalog = CLASSICS_950_CATALOG,
}: BackgroundSyncOptions): Promise<void> {
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) return;

  const myGen = ++activeSyncGeneration;
  const isSuperseded = () => myGen !== activeSyncGeneration || shouldAbort();

  const downloadedSet = await getDownloadedClassicFilenameSet(catalog);
  if (myGen !== activeSyncGeneration) return;

  const summary = computeClassicsSyncSummaryFromSet(catalog, downloadedSet);
  let networkType = await getDeviceNetworkType();
  if (myGen !== activeSyncGeneration) return;

  if (summary.cloudDownloaded >= summary.cloudTotal) {
    onUpdate({ phase: 'completed', networkType, ...summary });
    return;
  }

  if (networkType === 'none') {
    onUpdate({ phase: 'offline', networkType, ...summary });
    return;
  }

  if (networkType === 'cellular' && !allowCellular) {
    onUpdate({ phase: 'waiting_wifi', networkType, ...summary });
    return;
  }

  onUpdate({ phase: 'syncing', networkType, ...summary });

  const cloudItems = catalog.filter((c) => !c.bundled);
  const pending: DynamicClassicEntry[] = cloudItems.filter(
    (item) => !downloadedSet.has(item.filename)
  );

  if (pending.length === 0) {
    const doneSummary = computeClassicsSyncSummaryFromSet(catalog, downloadedSet);
    onUpdate({ phase: 'completed', networkType, ...doneSummary });
    return;
  }

  let processedSinceNetCheck = 0;
  let downloaded = summary.cloudDownloaded;
  let cloudBytes = summary.cloudBytes;
  let stopReason: SyncStatusPhase | null = null;

  const worker = async () => {
    while (pending.length > 0 && !stopReason) {
      if (isSuperseded()) {
        if (myGen === activeSyncGeneration) stopReason = 'paused';
        break;
      }
      if (processedSinceNetCheck > 0 && processedSinceNetCheck % 10 === 0) {
        networkType = await getDeviceNetworkType();
        if (myGen !== activeSyncGeneration) break;
        if (networkType === 'none') {
          stopReason = 'offline';
          break;
        }
        if (networkType === 'cellular' && !allowCellular) {
          stopReason = 'waiting_wifi';
          break;
        }
      }
      const next = pending.shift();
      if (!next) break;
      processedSinceNetCheck += 1;
      const uri = await downloadSingleClassic(next);
      if (myGen !== activeSyncGeneration) break;
      if (uri) {
        downloaded += 1;
        cloudBytes += safeBytes(next.bytes);
        onUpdate({
          phase: 'syncing',
          networkType,
          bundledCount: summary.bundledCount,
          bundledBytes: summary.bundledBytes,
          cloudTotal: summary.cloudTotal,
          cloudDownloaded: Math.min(summary.cloudTotal, downloaded),
          cloudBytes,
          currentTrackTitle: next.titleZh,
        });
      }
    }
  };

  await Promise.all([worker(), worker()]);

  if (myGen !== activeSyncGeneration) return;

  const finalSummary = await getClassicsSyncSummary(catalog);
  if (myGen !== activeSyncGeneration) return;

  if (stopReason) {
    onUpdate({ phase: stopReason, networkType, ...finalSummary });
  } else if (finalSummary.cloudDownloaded >= finalSummary.cloudTotal) {
    onUpdate({ phase: 'completed', networkType, ...finalSummary });
  } else {
    onUpdate({ phase: 'paused', networkType, ...finalSummary });
  }
}

export async function evictCachedCloudClassic(filename: string): Promise<void> {
  if (!filename) return;
  downloadedCacheSet.delete(filename);
  downloadedBytesMap.delete(filename);
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) return;
  const dest = getCloudClassicPath(filename);
  if (!dest) return;
  await Promise.all([
    FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {}),
    FileSystem.deleteAsync(`${dest}.tmp`, { idempotent: true }).catch(() => {}),
  ]);
}

export async function clearSyncedCloudClassics(): Promise<void> {
  cancelActiveBackgroundClassicsSync();
  downloadedCacheSet.clear();
  downloadedBytesMap.clear();
  if (!CLASSICS_SYNC_DIR || Platform.OS === 'web') return;
  try {
    await FileSystem.deleteAsync(CLASSICS_SYNC_DIR, { idempotent: true });
  } catch {
    // Ignore errors
  }
}
