import { Audio } from 'expo-av';
import type { ScriptureId, ScriptureTrackId } from '../utils/meditationScriptures';
import {
  DEFAULT_SCRIPTURE_VOLUME,
  buildShuffledScriptureQueue,
} from '../utils/meditationScriptures';
import { getBundledScriptureAsset } from '../utils/meditationScriptureAssets';

const DUCK_MULTIPLIER = 0.28;

let activeScriptureSound: Audio.Sound | null = null;
let scripturePlaybackSeq = 0;
let baseVolume = DEFAULT_SCRIPTURE_VOLUME;
let isDucked = false;
let mixQueue: ScriptureTrackId[] = [];
let lastPlayedTrack: ScriptureTrackId | null = null;
let activeTrackListener: ((trackId: ScriptureTrackId | null) => void) | null = null;
let advancingMixTrack = false;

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
    sound.setOnPlaybackStatusUpdate(null);
  } catch {
    // Ignore listener detachment errors
  }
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

async function playNextMixTrack(seq: number): Promise<boolean> {
  if (seq !== scripturePlaybackSeq || advancingMixTrack) {
    return false;
  }
  advancingMixTrack = true;
  try {
    const previous = activeScriptureSound;
    activeScriptureSound = null;
    await unloadSoundSafely(previous);

    if (seq !== scripturePlaybackSeq) return false;

    if (mixQueue.length === 0) {
      mixQueue = buildShuffledScriptureQueue(lastPlayedTrack ?? undefined);
    }
    const nextTrack = mixQueue.shift();
    if (!nextTrack) return false;

    const asset = getBundledScriptureAsset(nextTrack);
    if (!asset) return false;

    lastPlayedTrack = nextTrack;
    const { sound } = await Audio.Sound.createAsync(asset, {
      shouldPlay: true,
      isLooping: false,
      volume: getEffectiveVolume(),
    });
    if (seq !== scripturePlaybackSeq) {
      await unloadSoundSafely(sound);
      return false;
    }

    activeScriptureSound = sound;
    activeTrackListener?.(nextTrack);

    let finishedHandled = false;
    sound.setOnPlaybackStatusUpdate((status) => {
      if (
        !finishedHandled &&
        status.isLoaded &&
        status.didJustFinish &&
        seq === scripturePlaybackSeq
      ) {
        finishedHandled = true;
        void playNextMixTrack(seq);
      }
    });
    return true;
  } catch {
    return false;
  } finally {
    advancingMixTrack = false;
  }
}

/**
 * Starts infinite playback of either a single scripture MP3 (isLooping: true) or
 * a seamlessly shuffled infinite loop across all 6 bundled scriptures ('all_mix').
 */
export async function startScripturePlayback(
  id: ScriptureId,
  volume?: number,
  onTrackChange?: (trackId: ScriptureTrackId | null) => void
): Promise<boolean> {
  if (typeof volume === 'number') {
    baseVolume = clampVolume(volume);
  }
  const seq = ++scripturePlaybackSeq;
  advancingMixTrack = false;
  mixQueue = [];
  activeTrackListener = onTrackChange ?? null;

  const previous = activeScriptureSound;
  activeScriptureSound = null;
  await unloadSoundSafely(previous);

  if (seq !== scripturePlaybackSeq || id === 'none') {
    onTrackChange?.(null);
    return false;
  }

  if (id === 'all_mix') {
    return playNextMixTrack(seq);
  }

  const asset = getBundledScriptureAsset(id);
  if (!asset) {
    onTrackChange?.(null);
    return false;
  }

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
    lastPlayedTrack = id;
    activeScriptureSound = sound;
    activeTrackListener?.(id);
    return true;
  } catch {
    activeTrackListener?.(null);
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
  advancingMixTrack = false;
  isDucked = false;
  mixQueue = [];
  const listener = activeTrackListener;
  activeTrackListener = null;
  listener?.(null);
  const previous = activeScriptureSound;
  activeScriptureSound = null;
  await unloadSoundSafely(previous);
}
