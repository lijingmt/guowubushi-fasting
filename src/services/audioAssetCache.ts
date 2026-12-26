import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Image, Platform } from 'react-native';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  getScriptureMeta,
  type ScriptureTrackId,
} from '../utils/meditationScriptures';
import {
  getBundledScriptureAsset,
  isScriptureBundled,
} from '../utils/meditationScriptureAssets';
import {
  buildResilientAudioUrls,
  type ClassicMirrorAudioKind,
} from '../data/audioMirrorManifest';
import {
  getBundledClassicForShare,
  getBundledGuideAsset,
} from '../data/bundledClassicsRequires';
import { getCloudClassicLocalUri } from './classicsSyncManager';
import { SCRIPTURE_AUDIO_GUIDES } from '../data/scriptureAudioGuides';
import { isAcceptableAudioDownloadHeaders } from '../utils/audioDownloadGuard';

export const AUDIO_CDN_BASE = 'https://guowubushi.net/audio';
export const VOICE_ASSET_CACHE_VERSION = 'v2';
let legacyVoiceCachePurged = false;
const MIRROR_DOWNLOAD_TIMEOUT_MS = 25_000;
const MIN_SCRIPTURE_CACHE_BYTES = 10_000;

async function downloadResumableWithTimeout(
  resumable: FileSystem.DownloadResumable,
  timeoutMs = MIRROR_DOWNLOAD_TIMEOUT_MS
): Promise<FileSystem.FileSystemDownloadResult | undefined> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const activeDownload = resumable.downloadAsync();
  activeDownload.catch(() => {});
  try {
    return await Promise.race([
      activeDownload,
      new Promise<undefined>((_, reject) => {
        timer = setTimeout(() => {
          void resumable.cancelAsync().catch(() => {});
          reject(new Error(`Audio mirror download timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const CACHE_ROOT =
  Platform.OS === 'web' || !FileSystem.documentDirectory
    ? ''
    : `${FileSystem.documentDirectory}guowu_audio_cache/`;

const VOICE_CACHE_DIR = CACHE_ROOT ? `${CACHE_ROOT}voice_v2/` : '';
const SCRIPTURE_CACHE_DIR = CACHE_ROOT ? `${CACHE_ROOT}scriptures/` : '';
const GUIDE_CACHE_DIR = CACHE_ROOT ? `${CACHE_ROOT}guides/` : '';

const inFlightVoiceDownloads = new Map<string, Promise<string | null>>();
const inFlightScriptureDownloads = new Map<string, Promise<string | null>>();
const inFlightGuideDownloads = new Map<string, Promise<string | null>>();
const scriptureProgressListeners = new Map<string, Set<(pct: number) => void>>();
const guideProgressListeners = new Map<string, Set<(pct: number) => void>>();

function isSafePathSegment(segment: string): boolean {
  return Boolean(segment) && !segment.includes('..') && !segment.includes('/') && !segment.includes('\\');
}

function notifyProgressListeners(
  map: Map<string, Set<(pct: number) => void>>,
  key: string,
  pct: number
): void {
  const listeners = map.get(key);
  if (!listeners) return;
  for (const cb of listeners) {
    try { cb(pct); } catch {}
  }
}

export function getVoiceCdnUrl(language: string, clipKey: string): string {
  return `${AUDIO_CDN_BASE}/voice/${encodeURIComponent(language)}/${encodeURIComponent(clipKey)}.mp3?v=${VOICE_ASSET_CACHE_VERSION}`;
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
  if (!VOICE_CACHE_DIR || !isSafePathSegment(language) || !isSafePathSegment(clipKey)) return '';
  return `${VOICE_CACHE_DIR}${language}/${clipKey}.mp3`;
}

function getLocalScripturePath(assetFile: string): string {
  if (!SCRIPTURE_CACHE_DIR || !isSafePathSegment(assetFile)) return '';
  return `${SCRIPTURE_CACHE_DIR}${assetFile}`;
}

export async function isScriptureCachedLocally(id: ScriptureTrackId): Promise<boolean> {
  if (isScriptureBundled(id)) return true;
  if (Platform.OS === 'web' || !SCRIPTURE_CACHE_DIR) return false;
  const meta = getScriptureMeta(id);
  if (!meta.assetFile) return false;
  const localPath = getLocalScripturePath(meta.assetFile);
  if (!localPath) return false;
  try {
    const info = await FileSystem.getInfoAsync(localPath);
    return Boolean(info.exists && typeof info.size === 'number' && info.size > MIN_SCRIPTURE_CACHE_BYTES);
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
  if (!legacyVoiceCachePurged && CACHE_ROOT) {
    legacyVoiceCachePurged = true;
    void FileSystem.deleteAsync(`${CACHE_ROOT}voice/`, { idempotent: true }).catch(() => {});
  }

  const localPath = getLocalVoicePath(language, clipKey);
  if (!localPath) return null;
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

  const tmpPath = `${localPath}.tmp`;
  const job = (async (): Promise<string | null> => {
    try {
      await ensureDir(`${VOICE_CACHE_DIR}${language}/`);
      await FileSystem.deleteAsync(tmpPath, { idempotent: true });
      const resumable = FileSystem.createDownloadResumable(getVoiceCdnUrl(language, clipKey), tmpPath);
      const result = await downloadResumableWithTimeout(resumable);
      if (result && result.status >= 200 && result.status < 300 && isAcceptableAudioDownloadHeaders(result.headers)) {
        const tmpInfo = await FileSystem.getInfoAsync(tmpPath);
        if (tmpInfo.exists && typeof tmpInfo.size === 'number' && tmpInfo.size > 1000) {
          await FileSystem.deleteAsync(localPath, { idempotent: true });
          await FileSystem.moveAsync({ from: tmpPath, to: localPath });
          return localPath;
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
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
  const assetFile = meta.assetFile;
  if (!assetFile) return null;

  if (Platform.OS === 'web' || !SCRIPTURE_CACHE_DIR) {
    return getScriptureCdnUrl(assetFile);
  }

  const localPath = getLocalScripturePath(assetFile);
  if (!localPath) return null;
  try {
    const info = await FileSystem.getInfoAsync(localPath);
    if (info.exists && typeof info.size === 'number' && info.size > MIN_SCRIPTURE_CACHE_BYTES) {
      onProgress?.(100);
      return localPath;
    }
  } catch {
    // Continue to download
  }

  let listeners = scriptureProgressListeners.get(id);
  if (!listeners) {
    listeners = new Set();
    scriptureProgressListeners.set(id, listeners);
  }
  if (onProgress) {
    listeners.add(onProgress);
  }

  const existingJob = inFlightScriptureDownloads.get(id);
  if (existingJob) return existingJob;

  const tmpPath = `${localPath}.tmp`;
  const job = (async (): Promise<string | null> => {
    try {
      await ensureDir(SCRIPTURE_CACHE_DIR);
      const mirrorUrls = buildResilientAudioUrls('scripture', assetFile);
      for (const url of mirrorUrls) {
        try {
          await FileSystem.deleteAsync(tmpPath, { idempotent: true });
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
                notifyProgressListeners(scriptureProgressListeners, id, pct);
              }
            }
          );
          const res = await downloadResumableWithTimeout(resumable);
          if (res && res.status >= 200 && res.status < 300 && isAcceptableAudioDownloadHeaders(res.headers)) {
            const tmpInfo = await FileSystem.getInfoAsync(tmpPath);
            if (tmpInfo.exists && typeof tmpInfo.size === 'number' && tmpInfo.size > MIN_SCRIPTURE_CACHE_BYTES) {
              await FileSystem.deleteAsync(localPath, { idempotent: true });
              await FileSystem.moveAsync({ from: tmpPath, to: localPath });
              notifyProgressListeners(scriptureProgressListeners, id, 100);
              return localPath;
            }
          }
        } catch {
          // Try next public mirror (GitHub Releases / Internet Archive)
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
      inFlightScriptureDownloads.delete(id);
      scriptureProgressListeners.delete(id);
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
  if (!isSafePathSegment(cdnFile)) return null;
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

  let listeners = guideProgressListeners.get(cdnFile);
  if (!listeners) {
    listeners = new Set();
    guideProgressListeners.set(cdnFile, listeners);
  }
  if (onProgress) {
    listeners.add(onProgress);
  }

  const existing = inFlightGuideDownloads.get(cdnFile);
  if (existing) return existing;

  const tmpPath = `${localPath}.tmp`;
  const job = (async (): Promise<string | null> => {
    try {
      await ensureDir(GUIDE_CACHE_DIR);
      const mirrorUrls = buildResilientAudioUrls('guide', cdnFile);
      for (const url of mirrorUrls) {
        try {
          await FileSystem.deleteAsync(tmpPath, { idempotent: true });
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
                notifyProgressListeners(guideProgressListeners, cdnFile, pct);
              }
            }
          );
          const res = await downloadResumableWithTimeout(resumable);
          if (res && res.status >= 200 && res.status < 300 && isAcceptableAudioDownloadHeaders(res.headers)) {
            const tmpInfo = await FileSystem.getInfoAsync(tmpPath);
            if (tmpInfo.exists && typeof tmpInfo.size === 'number' && tmpInfo.size > 20000) {
              await FileSystem.deleteAsync(localPath, { idempotent: true });
              await FileSystem.moveAsync({ from: tmpPath, to: localPath });
              notifyProgressListeners(guideProgressListeners, cdnFile, 100);
              return localPath;
            }
          }
        } catch {
          // Try next public mirror (GitHub Releases / Internet Archive)
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
      inFlightGuideDownloads.delete(cdnFile);
      guideProgressListeners.delete(cdnFile);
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
    try { onProgress?.(i, remoteTracks.length, id); } catch {}
    const uri = await getCachedOrDownloadScriptureUri(id);
    if (uri) downloaded += 1;
    try { onProgress?.(i + 1, remoteTracks.length, id); } catch {}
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

export async function downloadAllGuidesForOffline(
  onProgress?: (done: number, total: number, cdnFile: string) => void
): Promise<number> {
  let downloaded = 0;
  for (let i = 0; i < SCRIPTURE_AUDIO_GUIDES.length; i += 1) {
    const item = SCRIPTURE_AUDIO_GUIDES[i];
    try { onProgress?.(i, SCRIPTURE_AUDIO_GUIDES.length, item.cdnFile); } catch {}
    const uri = await getCachedOrDownloadGuideUri(item.cdnFile);
    if (uri) downloaded += 1;
    try { onProgress?.(i + 1, SCRIPTURE_AUDIO_GUIDES.length, item.cdnFile); } catch {}
  }
  return downloaded;
}

export async function isGuideCachedLocally(cdnFile: string): Promise<boolean> {
  if (cdnFile && getBundledGuideAsset(cdnFile) !== null) return true;
  if (!cdnFile || !isSafePathSegment(cdnFile) || Platform.OS === 'web' || !GUIDE_CACHE_DIR) return false;
  try {
    const info = await FileSystem.getInfoAsync(`${GUIDE_CACHE_DIR}${cdnFile}`);
    return Boolean(info.exists && typeof info.size === 'number' && info.size > 20000);
  } catch {
    return false;
  }
}

function sanitizeShareFilename(rawName: string): string {
  const cleaned = rawName.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'classic.m4a';
  if (cleaned.endsWith('.m4a') || cleaned.endsWith('.mp3')) return cleaned;
  return `${cleaned}.m4a`;
}

/**
 * 100% Zero-Network "Human P2P" Sharing for bundled HE-AAC v2 stereo .m4a assets:
 * extracts the bundled resource offline and passes it to AirDrop / WeChat / Files.
 */
export async function shareBundledOfflineClassic(
  assetModule: number,
  shareFileName: string,
  dialogTitle?: string
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) return false;

    let sourceUri: string | null = null;
    try {
      const resolved = Image.resolveAssetSource(assetModule);
      if (resolved?.uri && (resolved.uri.startsWith('file://') || resolved.uri.startsWith('/'))) {
        sourceUri = resolved.uri.startsWith('/') ? `file://${resolved.uri}` : resolved.uri;
      }
    } catch {
      // Fallback to expo-asset
    }

    if (!sourceUri) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const expoAssetMod = require('expo-asset');
        const asset = expoAssetMod?.Asset?.fromModule?.(assetModule);
        if (asset) {
          await asset.downloadAsync();
          sourceUri = asset.localUri || asset.uri || null;
        }
      } catch {
        // Ignore expo-asset fallback errors
      }
    }

    if (!sourceUri) return false;
    const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
    if (!baseDir) return false;
    const shareDir = `${baseDir}guowu_p2p_share/`;
    await ensureDir(shareDir);
    const safeName = sanitizeShareFilename(shareFileName);
    const destUri = `${shareDir}${safeName}`;
    await FileSystem.deleteAsync(destUri, { idempotent: true });
    await FileSystem.copyAsync({ from: sourceUri, to: destUri });

    const isMp3 = safeName.endsWith('.mp3');
    await Sharing.shareAsync(destUri, {
      mimeType: isMp3 ? 'audio/mpeg' : 'audio/mp4',
      dialogTitle: dialogTitle || safeName,
      UTI: isMp3 ? 'public.mp3' : 'public.mpeg-4-audio',
    });
    return true;
  } catch {
    return false;
  }
}

export async function getOfflineAudioFileUri(
  kind: ClassicMirrorAudioKind,
  filename: string
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const dir = kind === 'scripture' ? SCRIPTURE_CACHE_DIR : GUIDE_CACHE_DIR;
  if (!dir || !filename || !isSafePathSegment(filename)) return null;
  const localPath = `${dir}${filename}`;
  try {
    const info = await FileSystem.getInfoAsync(localPath);
    if (info.exists && typeof info.size === 'number' && info.size > 20000) {
      return localPath;
    }
  } catch {
    // Fallback to null
  }
  return null;
}

/**
 * Tier 4 "Human P2P" offline sharing:
 * 1) Zero-network directly from bundled HE-AAC v2 .m4a inside the binary;
 * 2) Zero-network from synced local 950/1200 classics storage;
 * 3) Fallback to downloading from public GitHub mirrors then sharing.
 */
export async function shareOfflineClassicAudio(
  kind: ClassicMirrorAudioKind,
  filename: string,
  bundledAsset?: number,
  shareFileName?: string
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (bundledAsset !== undefined) {
      const ok = await shareBundledOfflineClassic(
        bundledAsset,
        shareFileName || filename.replace(/\.mp3$/, '.m4a'),
        shareFileName || filename
      );
      if (ok) return true;
    }

    const bundledMatch = getBundledClassicForShare(filename);
    if (bundledMatch) {
      const ok = await shareBundledOfflineClassic(
        bundledMatch.asset,
        shareFileName || bundledMatch.shareFileName,
        shareFileName || bundledMatch.shareFileName
      );
      if (ok) return true;
    }

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) return false;

    const syncedUri = await getCloudClassicLocalUri(filename.replace(/\.mp3$/, '.m4a'));
    let uri = syncedUri || (await getOfflineAudioFileUri(kind, filename));
    if (!uri) {
      const targetDir = kind === 'scripture' ? SCRIPTURE_CACHE_DIR : GUIDE_CACHE_DIR;
      if (targetDir && isSafePathSegment(filename)) {
        await ensureDir(targetDir);
        const localPath = `${targetDir}${filename}`;
        const tmpPath = `${localPath}.share.${Date.now()}.tmp`;
        for (const url of buildResilientAudioUrls(kind, filename)) {
          try {
            await FileSystem.deleteAsync(tmpPath, { idempotent: true });
            const resumable = FileSystem.createDownloadResumable(url, tmpPath);
            const res = await downloadResumableWithTimeout(resumable);
            if (res && res.status >= 200 && res.status < 300 && isAcceptableAudioDownloadHeaders(res.headers)) {
              const info = await FileSystem.getInfoAsync(tmpPath);
              if (info.exists && typeof info.size === 'number' && info.size > 20000) {
                await FileSystem.deleteAsync(localPath, { idempotent: true });
                await FileSystem.moveAsync({ from: tmpPath, to: localPath });
                uri = localPath;
                break;
              }
            }
          } catch {
            // Try next public mirror
          }
        }
        await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
      }
    }
    if (!uri) return false;
    const isM4a = uri.endsWith('.m4a');
    const finalName = shareFileName || filename;
    await Sharing.shareAsync(uri, {
      mimeType: isM4a ? 'audio/mp4' : 'audio/mpeg',
      dialogTitle: finalName,
      UTI: isM4a ? 'public.mpeg-4-audio' : 'public.mp3',
    });
    return true;
  } catch {
    return false;
  }
}

export async function evictCachedVoice(language: string, clipKey: string): Promise<void> {
  if (Platform.OS === 'web' || !VOICE_CACHE_DIR) return;
  const localPath = getLocalVoicePath(language, clipKey);
  if (!localPath) return;
  await Promise.all([
    FileSystem.deleteAsync(localPath, { idempotent: true }).catch(() => {}),
    FileSystem.deleteAsync(`${localPath}.tmp`, { idempotent: true }).catch(() => {}),
  ]);
}

export async function evictCachedScripture(id: ScriptureTrackId): Promise<void> {
  if (Platform.OS === 'web' || !SCRIPTURE_CACHE_DIR) return;
  const meta = getScriptureMeta(id);
  if (!meta.assetFile) return;
  const localPath = getLocalScripturePath(meta.assetFile);
  if (!localPath) return;
  await Promise.all([
    FileSystem.deleteAsync(localPath, { idempotent: true }).catch(() => {}),
    FileSystem.deleteAsync(`${localPath}.tmp`, { idempotent: true }).catch(() => {}),
  ]);
}

export async function evictCachedGuide(cdnFile: string): Promise<void> {
  if (Platform.OS === 'web' || !GUIDE_CACHE_DIR || !isSafePathSegment(cdnFile)) return;
  const localPath = `${GUIDE_CACHE_DIR}${cdnFile}`;
  await Promise.all([
    FileSystem.deleteAsync(localPath, { idempotent: true }).catch(() => {}),
    FileSystem.deleteAsync(`${localPath}.tmp`, { idempotent: true }).catch(() => {}),
  ]);
}

export async function clearAudioCache(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (CACHE_ROOT) {
    try {
      await FileSystem.deleteAsync(CACHE_ROOT, { idempotent: true });
    } catch {
      // Ignore delete errors
    }
  }
  const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  if (baseDir) {
    try {
      await FileSystem.deleteAsync(`${baseDir}guowu_p2p_share/`, { idempotent: true });
    } catch {
      // Ignore delete errors
    }
  }
}
