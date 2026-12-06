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

export function getCloudClassicPath(filename: string): string {
  if (!CLASSICS_SYNC_DIR) return '';
  return `${CLASSICS_SYNC_DIR}${filename}`;
}

export async function isCloudClassicDownloaded(filename: string): Promise<boolean> {
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR || !filename) return false;
  if (downloadedCacheSet.has(filename)) return true;
  try {
    const info = await FileSystem.getInfoAsync(getCloudClassicPath(filename));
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
    return getCloudClassicPath(filename);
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

export async function getClassicsSyncSummary(
  catalog: readonly DynamicClassicEntry[] = CLASSICS_950_CATALOG
): Promise<{
  bundledCount: number;
  bundledBytes: number;
  cloudTotal: number;
  cloudDownloaded: number;
  cloudBytes: number;
}> {
  let bundledCount = 0;
  let bundledBytes = 0;
  let cloudTotal = 0;

  for (const item of catalog) {
    if (item.bundled) {
      bundledCount += 1;
      bundledBytes += item.bytes;
    } else {
      cloudTotal += 1;
    }
  }

  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) {
    return { bundledCount, bundledBytes, cloudTotal, cloudDownloaded: 0, cloudBytes: 0 };
  }

  try {
    await ensureSyncDir();
    const files = await FileSystem.readDirectoryAsync(CLASSICS_SYNC_DIR);
    const cloudSet = new Set(catalog.filter((c) => !c.bundled).map((c) => c.filename));
    let cloudDownloaded = 0;
    let cloudBytes = 0;
    for (const f of files) {
      if (!cloudSet.has(f)) continue;
      let sz = downloadedBytesMap.get(f);
      if (sz === undefined) {
        const info = await FileSystem.getInfoAsync(`${CLASSICS_SYNC_DIR}${f}`);
        if (info.exists && typeof info.size === 'number' && info.size >= 30720) {
          sz = info.size;
          downloadedBytesMap.set(f, sz);
          downloadedCacheSet.add(f);
        }
      }
      if (sz && sz >= 30720) {
        cloudDownloaded += 1;
        cloudBytes += sz;
      }
    }
    return { bundledCount, bundledBytes, cloudTotal, cloudDownloaded, cloudBytes };
  } catch {
    return { bundledCount, bundledBytes, cloudTotal, cloudDownloaded: 0, cloudBytes: 0 };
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

  await ensureSyncDir();
  const dest = getCloudClassicPath(item.filename);
  const tmp = `${dest}.tmp`;
  const candidateUrls = [
    getClassicCloudUrl(item),
    ...(item.mirrorUrls || []),
  ].filter((u, idx, arr) => isTrustedArchiveUrl(u) && arr.indexOf(u) === idx);

  try {
    onProgressPct?.(15);
    for (const url of candidateUrls) {
      try {
        await FileSystem.deleteAsync(tmp, { idempotent: true });
        const res = await FileSystem.downloadAsync(url, tmp);
        if (res.status >= 200 && res.status < 300) {
          const info = await FileSystem.getInfoAsync(tmp);
          if (info.exists && typeof info.size === 'number' && info.size >= 30720) {
            await FileSystem.deleteAsync(dest, { idempotent: true });
            await FileSystem.moveAsync({ from: tmp, to: dest });
            downloadedCacheSet.add(item.filename);
            downloadedBytesMap.set(item.filename, info.size);
            onProgressPct?.(100);
            return dest;
          }
        }
      } catch {
        // Try next permanent public mirror
      }
    }
  } catch {
    // Graceful network failure
  } finally {
    await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
  }
  return null;
}

export interface BackgroundSyncOptions {
  allowCellular: boolean;
  shouldAbort: () => boolean;
  onUpdate: (snapshot: ClassicsSyncSnapshot) => void;
  catalog?: readonly DynamicClassicEntry[];
}

/**
 * Resumable 2-worker background sync for the remaining cloud classics.
 * Defaults to Wi-Fi-only via native NWPathMonitor / ConnectivityManager so mobile data
 * is never consumed unless the user explicitly enables cellular sync.
 */
export async function startBackgroundClassicsSync({
  allowCellular,
  shouldAbort,
  onUpdate,
  catalog = CLASSICS_950_CATALOG,
}: BackgroundSyncOptions): Promise<void> {
  if (Platform.OS === 'web' || !CLASSICS_SYNC_DIR) return;

  const summary = await getClassicsSyncSummary(catalog);
  let networkType = await getDeviceNetworkType();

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
  const pending: ClassicCatalogEntry[] = [];
  for (const item of cloudItems) {
    if (!(await isCloudClassicDownloaded(item.filename))) {
      pending.push(item);
    }
  }

  if (pending.length === 0) {
    const doneSummary = await getClassicsSyncSummary(catalog);
    onUpdate({ phase: 'completed', networkType, ...doneSummary });
    return;
  }

  let processedSinceNetCheck = 0;
  let downloaded = summary.cloudDownloaded;
  let cloudBytes = summary.cloudBytes;
  let stopReason: SyncStatusPhase | null = null;

  const worker = async () => {
    while (pending.length > 0 && !stopReason) {
      if (shouldAbort()) {
        stopReason = 'paused';
        break;
      }
      if (processedSinceNetCheck > 0 && processedSinceNetCheck % 10 === 0) {
        networkType = await getDeviceNetworkType();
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
      if (uri) {
        downloaded += 1;
        cloudBytes += next.bytes;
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

  const finalSummary = await getClassicsSyncSummary(catalog);
  if (stopReason) {
    onUpdate({ phase: stopReason, networkType, ...finalSummary });
  } else if (finalSummary.cloudDownloaded >= finalSummary.cloudTotal) {
    onUpdate({ phase: 'completed', networkType, ...finalSummary });
  } else {
    onUpdate({ phase: 'paused', networkType, ...finalSummary });
  }
}

export async function clearSyncedCloudClassics(): Promise<void> {
  downloadedCacheSet.clear();
  downloadedBytesMap.clear();
  if (!CLASSICS_SYNC_DIR || Platform.OS === 'web') return;
  try {
    await FileSystem.deleteAsync(CLASSICS_SYNC_DIR, { idempotent: true });
  } catch {
    // Ignore errors
  }
}
