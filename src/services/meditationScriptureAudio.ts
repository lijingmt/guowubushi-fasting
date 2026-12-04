import { Audio } from 'expo-av';
import type { ScriptureId } from '../utils/meditationScriptures';
import { DEFAULT_SCRIPTURE_VOLUME } from '../utils/meditationScriptures';
import { getBundledScriptureAsset } from '../utils/meditationScriptureAssets';

const DUCK_MULTIPLIER = 0.28;

let activeScriptureSound: Audio.Sound | null = null;
let scripturePlaybackSeq = 0;
let baseVolume = DEFAULT_SCRIPTURE_VOLUME;
let isDucked = false;

function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return DEFAULT_SCRIPTURE_VOLUME;
  return Math.max(0.05, Math.min(1.0, volume));
}

function getEffectiveVolume(): number {
  return isDucked ? clampVolume(baseVolume * DUCK_MULTIPLIER) : baseVolume;
}

async function unloadSoundSafely(sound: Audio.Sound | null): Promise<void> {
  if (!sound) return;
  try {
    await sound.stopAsync();
  } catch {
    // Ignore stop errors when sound already ended or unloaded
  }
  try {
    await sound.unloadAsync();
  } catch {
    // Ignore unload errors
  }
}

/**
 * Starts looping playback of the selected bundled scripture chanting MP3.
 * Returns true if playback started, or false if id is 'none' / failed.
 */
export async function startScripturePlayback(
  id: ScriptureId,
  volume?: number
): Promise<boolean> {
  if (typeof volume === 'number') {
    baseVolume = clampVolume(volume);
  }
  const seq = ++scripturePlaybackSeq;
  const previous = activeScriptureSound;
  activeScriptureSound = null;
  await unloadSoundSafely(previous);

  if (seq !== scripturePlaybackSeq || id === 'none') {
    return false;
  }

  const asset = getBundledScriptureAsset(id);
  if (!asset) return false;

  try {
    const { sound } = await Audio.Sound.createAsync(asset, {
      shouldPlay: true,
      isLooping: true,
      volume: getEffectiveVolume(),
    });
    if (seq !== scripturePlaybackSeq) {
      await unloadSoundSafely(sound);
      return false;
    }
    activeScriptureSound = sound;
    return true;
  } catch {
    return false;
  }
}

export async function setScriptureVolume(volume: number): Promise<void> {
  baseVolume = clampVolume(volume);
  if (activeScriptureSound) {
    try {
      await activeScriptureSound.setVolumeAsync(getEffectiveVolume());
    } catch {
      // Ignore transient audio state errors
    }
  }
}

/**
 * Temporarily lowers scripture volume while short voice outlines or cues speak.
 */
export async function setScriptureDucked(ducked: boolean): Promise<void> {
  if (isDucked === ducked) return;
  isDucked = ducked;
  if (activeScriptureSound) {
    try {
      await activeScriptureSound.setVolumeAsync(getEffectiveVolume());
    } catch {
      // Ignore transient audio state errors
    }
  }
}

export async function stopScripturePlayback(): Promise<void> {
  scripturePlaybackSeq += 1;
  isDucked = false;
  const previous = activeScriptureSound;
  activeScriptureSound = null;
  await unloadSoundSafely(previous);
}
