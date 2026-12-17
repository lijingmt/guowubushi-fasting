import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import {
  INTL_CORE_CLASSICS_FALLBACK,
  INTL_RELEASE_BASE,
  getIntlClassicCloudUrl,
  type IntlClassicLanguage,
  type IntlClassicTrack,
} from '../data/intlClassicsCatalog';
import {
  isAcceptableAudioDownloadHeaders,
  isAcceptableJsonResponseHeaders,
} from '../utils/audioDownloadGuard';

const INTL_DIR =
  Platform.OS === 'web' || !FileSystem.documentDirectory
    ? ''
    : `${FileSystem.documentDirectory}guowu_classics_intl/`;

const FETCH_TIMEOUT_MS = 18_000;
const DOWNLOAD_TIMEOUT_MS = 25_000;
const TRUSTED_RELEASE_PREFIX = 'https://github.com/lijingmt/guowubushi-fasting/releases/download/';

function isSafeFilename(name: string): boolean {
  return Boolean(name) && !name.includes('/') && !name.includes('\\') && !name.includes('..');
}

function sanitizeIntlTracks(tracks: unknown): IntlClassicTrack[] {
  if (!Array.isArray(tracks)) return [];
  return tracks.filter(
    (t): t is IntlClassicTrack =>
      Boolean(t) &&
      typeof t === 'object' &&
      typeof (t as IntlClassicTrack).id === 'string' &&
      typeof (t as IntlClassicTrack).filename === 'string' &&
      isSafeFilename((t as IntlClassicTrack).filename) &&
      typeof (t as IntlClassicTrack).cloudUrl === 'string' &&
      (t as IntlClassicTrack).cloudUrl.startsWith(TRUSTED_RELEASE_PREFIX)
  );
}

export interface LoadedIntlClassics {
  lang: IntlClassicLanguage;
  tracks: IntlClassicTrack[];
  texts: Record<string, string>;
}

const inFlightManifestLoads = new Map<IntlClassicLanguage, Promise<LoadedIntlClassics>>();
const inFlightIntlDownloads = new Map<string, Promise<string | null>>();
const inFlightIntlProgress = new Map<string, Set<(pct: number) => void>>();
const cachedDownloadedIntlFiles = new Set<string>();
const refreshedIntlLangs = new Set<IntlClassicLanguage>();
const inFlightBgRefreshes = new Map<IntlClassicLanguage, Promise<void>>();

function isPlainStringMap(val: unknown): val is Record<string, string> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

const FORBIDDEN_TEXT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeTextMap(val: unknown): Record<string, string> {
  if (!isPlainStringMap(val)) return Object.create(null);
  const out: Record<string, string> = Object.create(null);
  for (const [k, v] of Object.entries(val)) {
    if (FORBIDDEN_TEXT_KEYS.has(k)) continue;
    if (typeof v === 'string' && v.trim().length > 0) {
      out[k] = v;
    }
  }
  return out;
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  const tmpPath = `${filePath}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  try {
    await FileSystem.deleteAsync(tmpPath, { idempotent: true });
    await FileSystem.writeAsStringAsync(tmpPath, JSON.stringify(data));
    await FileSystem.deleteAsync(filePath, { idempotent: true });
    await FileSystem.moveAsync({ from: tmpPath, to: filePath });
  } catch {
    // Best-effort atomic write
  } finally {
    await FileSystem.deleteAsync(tmpPath, { idempotent: true }).catch(() => {});
  }
}

async function readCachedIntlClassics(lang: IntlClassicLanguage): Promise<LoadedIntlClassics | null> {
  if (!INTL_DIR || Platform.OS === 'web') return null;
  const manifestCacheFile = `${INTL_DIR}manifest-${lang}.json`;
  const textsCacheFile = `${INTL_DIR}texts-${lang}.json`;
  try {
    const mRaw = await FileSystem.readAsStringAsync(manifestCacheFile);
    const mJson = JSON.parse(mRaw) as { tracks?: IntlClassicTrack[] };
    const cachedTracks = sanitizeIntlTracks(mJson?.tracks);
    if (cachedTracks.length === 0) return null;
    let tJson: Record<string, string> = Object.create(null);
    try {
      const parsedTexts: unknown = JSON.parse(await FileSystem.readAsStringAsync(textsCacheFile));
      tJson = sanitizeTextMap(parsedTexts);
    } catch {
      tJson = Object.create(null);
    }
    return { lang, tracks: cachedTracks, texts: tJson };
  } catch {
    return null;
  }
}

async function fetchAndCacheRemoteIntl(
  lang: IntlClassicLanguage,
  existingTexts?: Record<string, string>
): Promise<(LoadedIntlClassics & { textsFetched: boolean }) | null> {
  const [remoteManifest, remoteTexts] = await Promise.all([
    fetchJsonWithTimeout<{ tracks?: IntlClassicTrack[] }>(
      `${INTL_RELEASE_BASE}/intl-manifest-${lang}.json`
    ),
    fetchJsonWithTimeout<Record<string, string>>(
      `${INTL_RELEASE_BASE}/intl-texts-${lang}.json`
    ),
  ]);

  const cleanedTracks = sanitizeIntlTracks(remoteManifest?.tracks);
  if (cleanedTracks.length === 0) return null;

  const cleanedRemoteTexts = sanitizeTextMap(remoteTexts);
  const hasRemoteTexts = Object.keys(cleanedRemoteTexts).length > 0;
  const safeExisting = sanitizeTextMap(existingTexts);
  const mergedTexts: Record<string, string> = Object.assign(
    Object.create(null),
    safeExisting,
    hasRemoteTexts ? cleanedRemoteTexts : undefined
  );

  if (INTL_DIR && Platform.OS !== 'web') {
    const manifestCacheFile = `${INTL_DIR}manifest-${lang}.json`;
    const textsCacheFile = `${INTL_DIR}texts-${lang}.json`;
    await writeJsonAtomic(manifestCacheFile, { tracks: cleanedTracks });
    if (Object.keys(mergedTexts).length > 0) {
      await writeJsonAtomic(textsCacheFile, mergedTexts);
    }
  }
  return { lang, tracks: cleanedTracks, texts: mergedTexts, textsFetched: hasRemoteTexts };
}

async function ensureIntlDir(): Promise<void> {
  if (!INTL_DIR || Platform.OS === 'web') return;
  try {
    const info = await FileSystem.getInfoAsync(INTL_DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(INTL_DIR, { intermediates: true });
    }
  } catch {
    // Ignore directory creation race
  }
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  if (!url || !url.startsWith(TRUSTED_RELEASE_PREFIX)) return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok || !isAcceptableJsonResponseHeaders(res.headers, 8 * 1024 * 1024)) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function buildFallbackIntlClassics(lang: IntlClassicLanguage): LoadedIntlClassics {
  const texts: Record<string, string> = Object.create(null);
  const tracks: IntlClassicTrack[] = INTL_CORE_CLASSICS_FALLBACK.map((c) => {
    const filename = `${lang}_${c.id}.m4a`;
    texts[c.id] = c.textEn;
    return {
      id: c.id,
      lang,
      pillar: c.pillar,
      subType: c.subType,
      title: c.titleEn,
      author: c.authorEn,
      subtitle: c.subtitleEn,
      filename,
      bytes: 720_000,
      durationSec: c.durationSec,
      cloudUrl: getIntlClassicCloudUrl(lang, filename),
      isFreeForever: true,
    };
  });
  return { lang, tracks, texts };
}

export async function loadIntlClassicsForLanguage(
  lang: IntlClassicLanguage
): Promise<LoadedIntlClassics> {
  const existing = inFlightManifestLoads.get(lang);
  if (existing) return existing;

  const job = (async (): Promise<LoadedIntlClassics> => {
    await ensureIntlDir();

    // 1. Cache-first startup so meditation/listening opens immediately offline or on weak connections,
    // while refreshing remote manifest/texts once per session in the background.
    const cached = await readCachedIntlClassics(lang);
    if (cached) {
      if (!refreshedIntlLangs.has(lang) && !inFlightBgRefreshes.has(lang)) {
        const bgJob = fetchAndCacheRemoteIntl(lang, cached.texts)
          .then((res) => {
            if (res?.textsFetched) refreshedIntlLangs.add(lang);
          })
          .catch(() => {})
          .finally(() => {
            inFlightBgRefreshes.delete(lang);
          });
        inFlightBgRefreshes.set(lang, bgJob);
      }
      return cached;
    }

    // 2. Cold cache: fetch remote language-specific manifest & texts in parallel
    const remote = await fetchAndCacheRemoteIntl(lang);
    if (remote) {
      if (remote.textsFetched) {
        refreshedIntlLangs.add(lang);
      }
      return { lang: remote.lang, tracks: remote.tracks, texts: remote.texts };
    }

    // 3. Fallback to English release manifest if language manifest isn't published yet
    if (lang !== 'en') {
      const [enManifest, enTexts] = await Promise.all([
        fetchJsonWithTimeout<{ tracks?: IntlClassicTrack[] }>(
          `${INTL_RELEASE_BASE}/intl-manifest-en.json`
        ),
        fetchJsonWithTimeout<Record<string, string>>(
          `${INTL_RELEASE_BASE}/intl-texts-en.json`
        ),
      ]);
      const enTracks = sanitizeIntlTracks(enManifest?.tracks);
      if (enTracks.length > 0) {
        return {
          lang: 'en',
          tracks: enTracks,
          texts: sanitizeTextMap(enTexts),
        };
      }
    }

    return buildFallbackIntlClassics(lang);
  })().finally(() => {
    inFlightManifestLoads.delete(lang);
  });

  inFlightManifestLoads.set(lang, job);
  return job;
}

export async function getIntlDownloadedFilenameSet(): Promise<Set<string>> {
  const result = new Set<string>();
  if (Platform.OS === 'web' || !INTL_DIR) return result;
  try {
    await ensureIntlDir();
    const files = await FileSystem.readDirectoryAsync(INTL_DIR);
    for (const f of files) {
      if (f.endsWith('.m4a') && !f.endsWith('.tmp.m4a')) {
        result.add(f);
        cachedDownloadedIntlFiles.add(f);
      }
    }
  } catch {
    // Best effort
  }
  return result;
}

export async function getOrDownloadIntlClassicUri(
  track: IntlClassicTrack,
  onProgressPct?: (pct: number) => void
): Promise<string | null> {
  if (Platform.OS === 'web' || !INTL_DIR) {
    return track.cloudUrl;
  }
  if (!isSafeFilename(track.filename)) {
    return null;
  }
  await ensureIntlDir();
  const dest = `${INTL_DIR}${track.filename}`;
  const existingInfo = await FileSystem.getInfoAsync(dest).catch(() => null);
  const existingSize =
    existingInfo && existingInfo.exists && typeof existingInfo.size === 'number'
      ? existingInfo.size
      : null;
  const existingValid = existingSize !== null && existingSize >= 16384;
  // Remastered tracks report exact manifest byte size (fallback entries use sentinel 720_000).
  const hasStaleCachedSize =
    existingValid &&
    existingSize !== null &&
    Boolean(track.bytes && track.bytes !== 720_000 && Math.abs(existingSize - track.bytes) > 64);
  if (existingValid && !hasStaleCachedSize) {
    cachedDownloadedIntlFiles.add(track.filename);
    onProgressPct?.(100);
    return dest;
  }

  let listeners = inFlightIntlProgress.get(track.filename);
  if (!listeners) {
    listeners = new Set();
    inFlightIntlProgress.set(track.filename, listeners);
  }
  if (onProgressPct) {
    listeners.add(onProgressPct);
  }

  const existingDownload = inFlightIntlDownloads.get(track.filename);
  if (existingDownload) {
    return existingDownload;
  }

  const emitProgress = (pct: number) => {
    const active = inFlightIntlProgress.get(track.filename);
    if (!active) return;
    for (const cb of active) {
      try { cb(pct); } catch {}
    }
  };

  const tmp = `${dest}.tmp`;
  const candidates = [
    track.cloudUrl,
    `${INTL_RELEASE_BASE}/en_${track.id}.m4a`,
  ].filter(
    (u, idx, arr) =>
      typeof u === 'string' && u.startsWith(TRUSTED_RELEASE_PREFIX) && arr.indexOf(u) === idx
  );

  const downloadPromise = (async (): Promise<string | null> => {
    try {
      emitProgress(15);
      for (const url of candidates) {
        let timer: ReturnType<typeof setTimeout> | null = null;
        try {
          await FileSystem.deleteAsync(tmp, { idempotent: true });
          const resumable = FileSystem.createDownloadResumable(
            url,
            tmp,
            {},
            (progress) => {
              if (progress.totalBytesExpectedToWrite > 0) {
                const pct = Math.min(
                  99,
                  Math.max(
                    15,
                    Math.round((progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 100)
                  )
                );
                emitProgress(pct);
              }
            }
          );
          const timeoutPromise = new Promise<null>((resolve) => {
            timer = setTimeout(() => {
              void resumable.cancelAsync().catch(() => {});
              resolve(null);
            }, DOWNLOAD_TIMEOUT_MS);
          });
          const activeDownload = resumable.downloadAsync();
          activeDownload.catch(() => {});
          const res = await Promise.race([activeDownload, timeoutPromise]);
          if (res && res.status >= 200 && res.status < 300 && isAcceptableAudioDownloadHeaders(res.headers)) {
            const info = await FileSystem.getInfoAsync(tmp);
            if (info.exists && typeof info.size === 'number' && info.size >= 16384) {
              await FileSystem.deleteAsync(dest, { idempotent: true });
              await FileSystem.moveAsync({ from: tmp, to: dest });
              cachedDownloadedIntlFiles.add(track.filename);
              emitProgress(100);
              return dest;
            }
          }
        } catch {
          // Try fallback URL
        } finally {
          if (timer) {
            clearTimeout(timer);
            timer = null;
          }
        }
      }
      if (existingValid) {
        cachedDownloadedIntlFiles.add(track.filename);
        emitProgress(100);
        return dest;
      }
      return null;
    } finally {
      await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
      inFlightIntlDownloads.delete(track.filename);
      inFlightIntlProgress.delete(track.filename);
    }
  })();

  inFlightIntlDownloads.set(track.filename, downloadPromise);
  return downloadPromise;
}

export async function evictCachedIntlClassic(filename: string): Promise<void> {
  if (!filename) return;
  cachedDownloadedIntlFiles.delete(filename);
  if (Platform.OS === 'web' || !INTL_DIR || !isSafeFilename(filename)) return;
  const dest = `${INTL_DIR}${filename}`;
  await Promise.all([
    FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {}),
    FileSystem.deleteAsync(`${dest}.tmp`, { idempotent: true }).catch(() => {}),
  ]);
}

export async function shareIntlClassicAudio(track: IntlClassicTrack): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) return false;
    const localUri = await getOrDownloadIntlClassicUri(track);
    if (!localUri) return false;
    await Sharing.shareAsync(localUri, {
      mimeType: 'audio/mp4',
      dialogTitle: track.title,
    });
    return true;
  } catch {
    return false;
  }
}
