import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { NativeModules, Platform } from 'react-native';
import { getBundledMeditationVoiceAsset } from '../utils/meditationVoiceAssets';
import { evictCachedVoice, getCachedOrDownloadVoiceUri } from './audioAssetCache';
import { getActiveAudioChannel } from './audioCoordinator';
import {
  DEFAULT_GUIDED_VOICE_VOLUME,
  pickBestVoiceFromList,
} from '../utils/meditationVoiceScript';
import { isLocalFileUri } from '../utils/audioDownloadGuard';

function isAudioChannelPreempted(): boolean {
  const active = getActiveAudioChannel();
  return active !== null && active !== 'meditation';
}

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

async function resolveBestNeuralVoice(bcp47Locale: string): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  try {
    if (!cachedVoices || cachedVoices.length === 0) {
      const voices = await Speech.getAvailableVoicesAsync();
      if (Array.isArray(voices) && voices.length > 0) {
        cachedVoices = voices;
      }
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
      await existing.stopAsync().catch(() => {});
      await existing.unloadAsync().catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Prefetches any non-bundled (CDN-hosted dialect / regional / hourly) voice clips
 * into the permanent local disk cache with bounded concurrency (2 workers).
 */
export async function prefetchMeditationVoiceClips(
  items: Array<{ clipKey: string; language: string; clipUrl: string }>
): Promise<void> {
  if (Platform.OS === 'web' || !Array.isArray(items) || items.length === 0) return;
  const seenKeys = new Set<string>();
  const remoteQueue = items.filter((item) => {
    if (!item?.clipKey || !item?.language) return false;
    const dedupeKey = `${item.language}::${item.clipKey}`;
    if (seenKeys.has(dedupeKey)) return false;
    seenKeys.add(dedupeKey);
    return getBundledMeditationVoiceAsset(item.language, item.clipKey) === null;
  });
  if (remoteQueue.length === 0) return;

  const workers = Array.from({ length: Math.min(2, remoteQueue.length) }, async () => {
    while (remoteQueue.length > 0) {
      const next = remoteQueue.shift();
      if (!next) break;
      try {
        await getCachedOrDownloadVoiceUri(next.language, next.clipKey);
      } catch {
        // Non-blocking background prefetch
      }
    }
  });
  await Promise.all(workers);
}

async function stopVoiceOutputsOnly(): Promise<void> {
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
 * Stops any ongoing voice MP3 or TTS narration safely.
 */
export async function stopMeditationVoice(): Promise<void> {
  voicePlaybackSeq += 1;
  await stopVoiceOutputsOnly();
}

/**
 * Plays core bundled OpenAI AI voice MP3 OR on-demand cached CDN voice MP3
 * (`https://guowubushi.net/audio/voice/...`), falling back seamlessly to
 * soft offline native TTS if offline & uncached.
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
  const seq = ++voicePlaybackSeq;
  await stopVoiceOutputsOnly();
  if (seq !== voicePlaybackSeq || isAudioChannelPreempted()) return;

  let startFired = false;
  let doneFired = false;
  const safeOnStart = () => {
    if (startFired || seq !== voicePlaybackSeq) return;
    startFired = true;
    try { params.onStart?.(); } catch {}
  };
  const tryDoneOnce = (fn: () => void) => {
    if (doneFired || seq !== voicePlaybackSeq) return;
    doneFired = true;
    try { fn(); } catch {}
  };

  const vol =
    typeof params.volume === 'number' && Number.isFinite(params.volume)
      ? Math.max(0.08, Math.min(1, params.volume))
      : DEFAULT_GUIDED_VOICE_VOLUME;

  // 1. Resolve bundled offline core asset OR cached/downloaded CDN asset
  let soundSource: number | { uri: string } | null = null;
  if (Platform.OS !== 'web' && params.clipKey && params.language) {
    const bundledAsset = getBundledMeditationVoiceAsset(params.language, params.clipKey);
    if (bundledAsset != null) {
      soundSource = bundledAsset;
    } else {
      try {
        const cachedUri = await getCachedOrDownloadVoiceUri(params.language, params.clipKey);
        if (cachedUri) {
          soundSource = { uri: cachedUri };
        }
      } catch {
        // Fall through cleanly to offline TTS fallback
      }
    }
  } else if (Platform.OS === 'web' && params.clipKey && params.language) {
    try {
      const webUri = await getCachedOrDownloadVoiceUri(params.language, params.clipKey);
      if (webUri) {
        soundSource = { uri: webUri };
      }
    } catch {
      // Fall through cleanly to offline TTS fallback
    }
  }

  if (seq !== voicePlaybackSeq || isAudioChannelPreempted()) return;

  if (soundSource != null) {
    try {
      const { sound } = await Audio.Sound.createAsync(soundSource, { shouldPlay: true, volume: vol });
      if (seq !== voicePlaybackSeq || isAudioChannelPreempted()) {
        await sound.stopAsync().catch(() => {});
        await sound.unloadAsync().catch(() => {});
        return;
      }
      activeVoiceSound = sound;
      safeOnStart();
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.setOnPlaybackStatusUpdate(null);
          if (activeVoiceSound === sound) {
            activeVoiceSound = null;
          }
          void sound.unloadAsync().catch(() => {});
          tryDoneOnce(() => {
            if (seq === voicePlaybackSeq) params.onDone?.();
          });
        } else if (!status.isLoaded && status.error) {
          sound.setOnPlaybackStatusUpdate(null);
          if (activeVoiceSound === sound) {
            activeVoiceSound = null;
          }
          void sound.unloadAsync().catch(() => {});
          if (isLocalFileUri(soundSource) && params.language && params.clipKey) {
            void evictCachedVoice(params.language, params.clipKey);
          }
          tryDoneOnce(() => {
            if (seq === voicePlaybackSeq) params.onDone?.();
          });
        }
      });
      return;
    } catch {
      if (isLocalFileUri(soundSource) && params.language && params.clipKey) {
        void evictCachedVoice(params.language, params.clipKey);
      }
      await stopActiveVoiceAudio();
    }
  }

  if (seq !== voicePlaybackSeq || isAudioChannelPreempted()) return;
  if (!params.text || !params.text.trim()) {
    tryDoneOnce(() => {
      if (seq === voicePlaybackSeq) params.onDone?.();
    });
    return;
  }

  // 2. Fallback to native soft-volume TTS when completely offline and uncached
  const fallbackVol = Math.max(0.15, Math.min(0.85, vol * 0.92));
  if (Platform.OS !== 'web' && nativeSoftSpeech?.speak) {
    try {
      safeOnStart();
      const spoken = await nativeSoftSpeech.speak(
        params.text,
        params.bcp47Locale,
        fallbackVol,
        0.86,
        0.98
      );
      if (seq !== voicePlaybackSeq || isAudioChannelPreempted()) return;
      if (spoken) {
        tryDoneOnce(() => {
          if (seq === voicePlaybackSeq) params.onDone?.();
        });
        return;
      }
    } catch {
      // Continue to expo-speech fallback without prematurely firing onDone
    }
  }

  if (seq !== voicePlaybackSeq || isAudioChannelPreempted()) return;

  try {
    const voice = await resolveBestNeuralVoice(params.bcp47Locale);
    if (seq !== voicePlaybackSeq || isAudioChannelPreempted()) return;
    safeOnStart();
    Speech.speak(params.text, {
      language: params.bcp47Locale,
      ...(voice ? { voice } : {}),
      rate: 0.8,
      pitch: 0.98,
      volume: fallbackVol,
      onDone: () => tryDoneOnce(() => {
        if (seq === voicePlaybackSeq) params.onDone?.();
      }),
      onStopped: () => tryDoneOnce(() => {
        if (seq === voicePlaybackSeq) params.onDone?.();
      }),
      onError: () => tryDoneOnce(() => {
        if (seq === voicePlaybackSeq) params.onDone?.();
      }),
    });
  } catch {
    tryDoneOnce(() => {
      if (seq === voicePlaybackSeq) params.onDone?.();
    });
  }
}
