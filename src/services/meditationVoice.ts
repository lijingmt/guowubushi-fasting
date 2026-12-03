import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { pickBestVoiceFromList } from '../utils/meditationVoiceScript';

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
 * Stops any ongoing opening outline narration safely.
 */
export async function stopMeditationVoice(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors
  }
}

/**
 * Speaks the localized meditation opening outline using the highest-quality
 * on-device neural/enhanced voice available for the user's selected language.
 */
export async function speakMeditationOutline(params: {
  text: string;
  bcp47Locale: string;
  onStart?: () => void;
  onDone?: () => void;
}): Promise<void> {
  await stopMeditationVoice();
  const voice = await resolveBestNeuralVoice(params.bcp47Locale);

  Speech.speak(params.text, {
    language: params.bcp47Locale,
    ...(voice ? { voice } : {}),
    rate: Platform.OS === 'ios' ? 0.45 : 0.86,
    pitch: 0.96,
    volume: 0.85,
    useApplicationAudioSession: false,
    onStart: () => params.onStart?.(),
    onDone: () => params.onDone?.(),
    onStopped: () => params.onDone?.(),
    onError: () => params.onDone?.(),
  });
}
