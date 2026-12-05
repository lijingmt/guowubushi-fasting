import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  getScriptureMeta,
  type ScriptureTrackId,
} from '../utils/meditationScriptures';
import {
  getBundledScriptureAsset,
  isScriptureBundled,
} from '../utils/meditationScriptureAssets';

export const AUDIO_CDN_BASE = 'https://guowubushi.net/audio';

const CACHE_ROOT =
  Platform.OS === 'web' || !FileSystem.documentDirectory
    ? ''
    : `${FileSystem.documentDirectory}guowu_audio_cache/`;

const VOICE_CACHE_DIR = CACHE_ROOT ? `${CACHE_ROOT}voice/` : '';
const SCRIPTURE_CACHE_DIR = CACHE_ROOT ? `${CACHE_ROOT}scriptures/` : '';
const GUIDE_CACHE_DIR = CACHE_ROOT ? `${CACHE_ROOT}guides/` : '';

const inFlightVoiceDownloads = new Map<string, Promise<string | null>>();
const inFlightScriptureDownloads = new Map<string, Promise<string | null>>();
const inFlightGuideDownloads = new Map<string, Promise<string | null>>();

export function getVoiceCdnUrl(language: string, clipKey: string): string {
  return `${AUDIO_CDN_BASE}/voice/${encodeURIComponent(language)}/${encodeURIComponent(clipKey)}.mp3`;
}

export function getScriptureCdnUrl(assetFile: string): string {
  return `${AUDIO_CDN_BASE}/scriptures/${encodeURIComponent(assetFile)}`;
}

export function getGuideCdnUrl(cdnFile: string): string {
  return `${AUDIO_CDN_BASE}/guides/${encodeURIComponent(cdnFile)}`;
}

async function ensureDir(dirUri: string): Promise<void> {
  if (!dirUri || Platform.OS === 'web') return;
  try {
    const info = await FileSystem.getInfoAsync(dirUri);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(dirUri, { intermediates: true });
    }
  } catch {
    // Ignore directory creation races
  }
}

function getLocalVoicePath(language: string, clipKey: string): string {
  if (!VOICE_CACHE_DIR) return '';
  return `${VOICE_CACHE_DIR}${language}/${clipKey}.mp3`;
}

function getLocalScripturePath(assetFile: string): string {
  if (!SCRIPTURE_CACHE_DIR) return '';
  return `${SCRIPTURE_CACHE_DIR}${assetFile}`;
}

export async function isScriptureCachedLocally(id: ScriptureTrackId): Promise<boolean> {
  if (isScriptureBundled(id)) return true;
  if (Platform.OS === 'web' || !SCRIPTURE_CACHE_DIR) return false;
  const meta = getScriptureMeta(id);
  if (!meta.assetFile) return false;
  try {
    const info = await FileSystem.getInfoAsync(getLocalScripturePath(meta.assetFile));
    return Boolean(info.exists && typeof info.size === 'number' && info.size > 10000);
  } catch {
    return false;
  }
}

export async function getCachedOrDownloadVoiceUri(
  language: string,
  clipKey: string
): Promise<string | null> {
  if (Platform.OS === 'web' || !VOICE_CACHE_DIR) {
    return getVoiceCdnUrl(language, clipKey);
  }

  const localPath = getLocalVoicePath(language, clipKey);
  try {
    const info = await FileSystem.getInfoAsync(localPath);
    if (info.exists && typeof info.size === 'number' && info.size > 1000) {
      return localPath;
    }
  } catch {
    // Proceed to download
  }

  const cacheKey = `${language}/${clipKey}`;
  const existingJob = inFlightVoiceDownloads.get(cacheKey);
  if (existingJob) return existingJob;

  const job = (async (): Promise<string | null> => {
    try {
      await ensureDir(`${VOICE_CACHE_DIR}${language}/`);
      const tmpPath = `${localPath}.tmp`;
      const result = await FileSystem.downloadAsync(
        getVoiceCdnUrl(language, clipKey),
        tmpPath
      );
      if (result.status >= 200 && result.status < 300) {
        const tmpInfo = await FileSystem.getInfoAsync(tmpPath);
        if (tmpInfo.exists && typeof tmpInfo.size === 'number' && tmpInfo.size > 1000) {
          await FileSystem.deleteAsync(localPath, { idempotent: true });
          await FileSystem.moveAsync({ from: tmpPath, to: localPath });
          return localPath;
        }
      }
      await FileSystem.deleteAsync(tmpPath, { idempotent: true });
      return null;
    } catch {
      return null;
    } finally {
      inFlightVoiceDownloads.delete(cacheKey);
    }
  })();

  inFlightVoiceDownloads.set(cacheKey, job);
  return job;
}

export async function getCachedOrDownloadScriptureUri(
  id: ScriptureTrackId,
  onProgress?: (pct: number) => void
): Promise<string | null> {
  if (getBundledScriptureAsset(id) !== null) {
    return null;
  }
  const meta = getScriptureMeta(id);
  if (!meta.assetFile) return null;

  if (Platform.OS === 'web' || !SCRIPTURE_CACHE_DIR) {
    return getScriptureCdnUrl(meta.assetFile);
  }

  const localPath = getLocalScripturePath(meta.assetFile);
  try {
    const info = await FileSystem.getInfoAsync(localPath);
    if (info.exists && typeof info.size === 'number' && info.size > 50000) {
      onProgress?.(100);
      return localPath;
    }
  } catch {
    // Continue to download
  }

  const existingJob = inFlightScriptureDownloads.get(id);
  if (existingJob) return existingJob;

  const job = (async (): Promise<string | null> => {
    try {
      await ensureDir(SCRIPTURE_CACHE_DIR);
      const tmpPath = `${localPath}.tmp`;
      await FileSystem.deleteAsync(tmpPath, { idempotent: true });
      const url = getScriptureCdnUrl(meta.assetFile!);
      const resumable = FileSystem.createDownloadResumable(
        url,
        tmpPath,
        {},
        (progress) => {
          if (progress.totalBytesExpectedToWrite > 0) {
            const pct = Math.min(
              99,
              Math.max(
                1,
                Math.round(
                  (progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 100
                )
              )
            );
            onProgress?.(pct);
          }
        }
      );
      const res = await resumable.downloadAsync();
      if (res && res.status >= 200 && res.status < 300) {
        const tmpInfo = await FileSystem.getInfoAsync(tmpPath);
        if (tmpInfo.exists && typeof tmpInfo.size === 'number' && tmpInfo.size > 50000) {
          await FileSystem.deleteAsync(localPath, { idempotent: true });
          await FileSystem.moveAsync({ from: tmpPath, to: localPath });
          onProgress?.(100);
          return localPath;
        }
      }
      await FileSystem.deleteAsync(tmpPath, { idempotent: true });
      return null;
    } catch {
      return null;
    } finally {
      inFlightScriptureDownloads.delete(id);
    }
  })();

  inFlightScriptureDownloads.set(id, job);
  return job;
}

export async function getCachedOrDownloadGuideUri(
  cdnFile: string,
  onProgress?: (pct: number) => void
): Promise<string | null> {
  if (!cdnFile) return null;
  if (Platform.OS === 'web' || !GUIDE_CACHE_DIR) {
    return getGuideCdnUrl(cdnFile);
  }
  const localPath = `${GUIDE_CACHE_DIR}${cdnFile}`;
  try {
    const info = await FileSystem.getInfoAsync(localPath);
    if (info.exists && typeof info.size === 'number' && info.size > 20000) {
      onProgress?.(100);
      return localPath;
    }
  } catch {
    // Proceed to download
  }

  const existing = inFlightGuideDownloads.get(cdnFile);
  if (existing) return existing;

  const job = (async (): Promise<string | null> => {
    try {
      await ensureDir(GUIDE_CACHE_DIR);
      const tmpPath = `${localPath}.tmp`;
      await FileSystem.deleteAsync(tmpPath, { idempotent: true });
      const resumable = FileSystem.createDownloadResumable(
        getGuideCdnUrl(cdnFile),
        tmpPath,
        {},
        (progress) => {
          if (progress.totalBytesExpectedToWrite > 0) {
            const pct = Math.min(
              99,
              Math.max(
                1,
                Math.round(
                  (progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 100
                )
              )
            );
            onProgress?.(pct);
          }
        }
      );
      const res = await resumable.downloadAsync();
      if (res && res.status >= 200 && res.status < 300) {
        const tmpInfo = await FileSystem.getInfoAsync(tmpPath);
        if (tmpInfo.exists && typeof tmpInfo.size === 'number' && tmpInfo.size > 20000) {
          await FileSystem.deleteAsync(localPath, { idempotent: true });
          await FileSystem.moveAsync({ from: tmpPath, to: localPath });
          onProgress?.(100);
          return localPath;
        }
      }
      await FileSystem.deleteAsync(tmpPath, { idempotent: true });
      return null;
    } catch {
      return null;
    } finally {
      inFlightGuideDownloads.delete(cdnFile);
    }
  })();

  inFlightGuideDownloads.set(cdnFile, job);
  return job;
}

export async function downloadAllScripturesForOffline(
  onProgress?: (done: number, total: number, trackId: ScriptureTrackId) => void
): Promise<number> {
  const remoteTracks = ALL_SCRIPTURE_TRACK_IDS.filter((id) => !isScriptureBundled(id));
  let downloaded = 0;
  for (let i = 0; i < remoteTracks.length; i += 1) {
    const id = remoteTracks[i];
    onProgress?.(i, remoteTracks.length, id);
    const uri = await getCachedOrDownloadScriptureUri(id);
    if (uri) downloaded += 1;
    onProgress?.(i + 1, remoteTracks.length, id);
  }
  return downloaded;
}

async function computeDirBytes(dirUri: string): Promise<number> {
  if (!dirUri || Platform.OS === 'web') return 0;
  try {
    const info = await FileSystem.getInfoAsync(dirUri);
    if (!info.exists || !info.isDirectory) return 0;
    const entries = await FileSystem.readDirectoryAsync(dirUri);
    let total = 0;
    for (const entry of entries) {
      const childUri = `${dirUri}${entry}`;
      const childInfo = await FileSystem.getInfoAsync(childUri);
      if (childInfo.exists) {
        if (childInfo.isDirectory) {
          total += await computeDirBytes(`${childUri}/`);
        } else if (typeof childInfo.size === 'number') {
          total += childInfo.size;
        }
      }
    }
    return total;
  } catch {
    return 0;
  }
}

export async function getAudioCacheStats(): Promise<{
  cachedScriptureIds: ScriptureTrackId[];
  totalBytes: number;
}> {
  const cachedScriptureIds: ScriptureTrackId[] = [];
  for (const id of ALL_SCRIPTURE_TRACK_IDS) {
    if (await isScriptureCachedLocally(id)) {
      cachedScriptureIds.push(id);
    }
  }
  const totalBytes = await computeDirBytes(CACHE_ROOT);
  return { cachedScriptureIds, totalBytes };
}

export async function clearAudioCache(): Promise<void> {
  if (!CACHE_ROOT || Platform.OS === 'web') return;
  try {
    await FileSystem.deleteAsync(CACHE_ROOT, { idempotent: true });
  } catch {
    // Ignore delete errors
  }
}
