import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import * as Speech from 'expo-speech';
import { NativeModules, Platform } from 'react-native';
import { pickBestVoiceFromList } from '../utils/meditationVoiceScript';

interface NativeSoftSpeechModule {
  speak: (
    text: string,
    locale: string,
    volume: number,
    rateMultiplier: number,
    pitch: number
  ) => Promise<boolean>;
  stop: () => Promise<boolean>;
}

const nativeSoftSpeech = NativeModules.GuowuSoftSpeech as NativeSoftSpeechModule | undefined;

let cachedVoices: Speech.Voice[] | null = null;
let activeVoiceSound: Audio.Sound | null = null;
let voicePlaybackSeq = 0;

function getCacheRootDir(): string | null {
  const base = FileSystem.cacheDirectory;
  if (!base) return null;
  return `${base}guowu_voice_v1`;
}

function getLocalClipPath(language: string, clipKey: string): string | null {
  const root = getCacheRootDir();
  if (!root) return null;
  const safeLang = language.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeKey = clipKey.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${root}/${safeLang}/${safeKey}.mp3`;
}

async function ensureCachedMp3(
  language: string,
  clipKey: string,
  clipUrl: string,
  timeoutMs = 5000
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const localPath = getLocalClipPath(language, clipKey);
  if (!localPath) return null;

  try {
    const info = await FileSystem.getInfoAsync(localPath);
    if (info.exists && typeof info.size === 'number' && info.size > 1500) {
      return localPath;
    }

    const dir = localPath.slice(0, localPath.lastIndexOf('/'));
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});

    const tempPath = `${localPath}.tmp`;
    await FileSystem.deleteAsync(tempPath, { idempotent: true }).catch(() => {});

    const downloadPromise = FileSystem.downloadAsync(clipUrl, tempPath);
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), timeoutMs)
    );
    const res = await Promise.race([downloadPromise, timeoutPromise]);
    if (!res || res.status !== 200) {
      await FileSystem.deleteAsync(tempPath, { idempotent: true }).catch(() => {});
      return null;
    }

    const tempInfo = await FileSystem.getInfoAsync(tempPath);
    if (!tempInfo.exists || (typeof tempInfo.size === 'number' && tempInfo.size <= 1500)) {
      await FileSystem.deleteAsync(tempPath, { idempotent: true }).catch(() => {});
      return null;
    }

    await FileSystem.moveAsync({ from: tempPath, to: localPath });
    return localPath;
  } catch {
    return null;
  }
}

async function resolveBestNeuralVoice(bcp47Locale: string): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  try {
    if (!cachedVoices) {
      cachedVoices = await Speech.getAvailableVoicesAsync();
    }
    return pickBestVoiceFromList(
      (cachedVoices || []).map((v) => ({
        identifier: v.identifier,
        name: v.name,
        language: v.language,
        quality: String(v.quality || ''),
      })),
      bcp47Locale
    );
  } catch {
    return undefined;
  }
}

async function stopActiveVoiceAudio(): Promise<void> {
  const existing = activeVoiceSound;
  activeVoiceSound = null;
  if (existing) {
    try {
      existing.setOnPlaybackStatusUpdate(null);
      await existing.stopAsync();
      await existing.unloadAsync();
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Background pre-caches stage 1..4 Neural AI voice MP3s on disk when a session begins
 * so transitions between meditation stages are instantaneous and offline-resilient.
 */
export async function prefetchMeditationVoiceClips(
  items: Array<{ clipKey: string; language: string; clipUrl: string }>
): Promise<void> {
  if (Platform.OS === 'web') return;
  for (const item of items) {
    try {
      await ensureCachedMp3(item.language, item.clipKey, item.clipUrl, 8000);
    } catch {
      // Ignore individual prefetch failure
    }
  }
}

/**
 * Stops any ongoing voice MP3 or TTS narration safely.
 */
export async function stopMeditationVoice(): Promise<void> {
  voicePlaybackSeq += 1;
  await stopActiveVoiceAudio();
  try {
    await nativeSoftSpeech?.stop?.();
  } catch {
    // Ignore native stop errors
  }
  try {
    await Speech.stop();
  } catch {
    // Ignore expo-speech stop errors
  }
}

/**
 * Plays studio-grade Neural AI meditation voice MP3 (cached on-device from CDN)
 * at a soft meditative volume, with automatic fallback to offline native soft TTS.
 */
export async function speakMeditationOutline(params: {
  text: string;
  bcp47Locale: string;
  clipKey?: string;
  language?: string;
  clipUrl?: string;
  volume?: number;
  onStart?: () => void;
  onDone?: () => void;
}): Promise<void> {
  await stopMeditationVoice();
  const seq = voicePlaybackSeq;
  const vol = typeof params.volume === 'number' ? Math.max(0.08, Math.min(1, params.volume)) : 0.44;

  // 1. Try cached / CDN Neural AI MP3 first for natural studio voice
  if (Platform.OS !== 'web' && params.clipKey && params.language && params.clipUrl) {
    const localUri = await ensureCachedMp3(params.language, params.clipKey, params.clipUrl, 4500);
    if (seq !== voicePlaybackSeq) return;

    if (localUri) {
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: localUri },
          { shouldPlay: true, volume: vol }
        );
        if (seq !== voicePlaybackSeq) {
          await sound.stopAsync().catch(() => {});
          await sound.unloadAsync().catch(() => {});
          return;
        }
        activeVoiceSound = sound;
        params.onStart?.();
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) {
            if (activeVoiceSound === sound) {
              activeVoiceSound = null;
            }
            void sound.unloadAsync().catch(() => {});
            params.onDone?.();
          }
        });
        return;
      } catch {
        await stopActiveVoiceAudio();
      }
    }
  }

  if (seq !== voicePlaybackSeq) return;

  // 2. Fallback to native soft-volume TTS when completely offline and uncached
  const fallbackVol = Math.max(0.08, Math.min(0.45, vol * 0.8));
  if (Platform.OS !== 'web' && nativeSoftSpeech?.speak) {
    try {
      params.onStart?.();
      await nativeSoftSpeech.speak(params.text, params.bcp47Locale, fallbackVol, 0.86, 0.96);
      return;
    } catch {
      // Continue to expo-speech fallback
    } finally {
      params.onDone?.();
    }
  }

  const voice = await resolveBestNeuralVoice(params.bcp47Locale);
  if (seq !== voicePlaybackSeq) return;

  Speech.speak(params.text, {
    language: params.bcp47Locale,
    ...(voice ? { voice } : {}),
    rate: Platform.OS === 'ios' ? 0.43 : 0.86,
    pitch: 0.96,
    volume: fallbackVol,
    useApplicationAudioSession: false,
    onStart: () => params.onStart?.(),
    onDone: () => params.onDone?.(),
    onStopped: () => params.onDone?.(),
    onError: () => params.onDone?.(),
  });
}
