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

/**
 * Stops any ongoing opening outline or stage-transition narration safely.
 */
export async function stopMeditationVoice(): Promise<void> {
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
 * Speaks the localized meditation outline or stage cue with genuine soft volume (0.36..0.40)
 * using native AVSpeechSynthesizer (iOS) / TextToSpeech (Android) with best neural voice selection.
 */
export async function speakMeditationOutline(params: {
  text: string;
  bcp47Locale: string;
  volume?: number;
  onStart?: () => void;
  onDone?: () => void;
}): Promise<void> {
  await stopMeditationVoice();
  const vol = typeof params.volume === 'number' ? Math.max(0.08, Math.min(1, params.volume)) : 0.38;

  if (Platform.OS !== 'web' && nativeSoftSpeech?.speak) {
    try {
      params.onStart?.();
      await nativeSoftSpeech.speak(params.text, params.bcp47Locale, vol, 0.86, 0.96);
      return;
    } catch {
      // Fall back to expo-speech if native call fails
    } finally {
      params.onDone?.();
    }
  }

  const voice = await resolveBestNeuralVoice(params.bcp47Locale);
  Speech.speak(params.text, {
    language: params.bcp47Locale,
    ...(voice ? { voice } : {}),
    rate: Platform.OS === 'ios' ? 0.43 : 0.86,
    pitch: 0.96,
    volume: vol,
    useApplicationAudioSession: false,
    onStart: () => params.onStart?.(),
    onDone: () => params.onDone?.(),
    onStopped: () => params.onDone?.(),
    onError: () => params.onDone?.(),
  });
}
