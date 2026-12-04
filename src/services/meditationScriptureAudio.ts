import { Audio } from 'expo-av';
import type { ScriptureId, ScriptureTrackId } from '../utils/meditationScriptures';
import {
  DEFAULT_SCRIPTURE_VOLUME,
  buildShuffledScriptureQueue,
} from '../utils/meditationScriptures';
import { getBundledScriptureAsset } from '../utils/meditationScriptureAssets';

const DUCK_MULTIPLIER = 0.28;
const VOICE_RESUME_BREATH_MS = 450;

let activeScriptureSound: Audio.Sound | null = null;
let scripturePlaybackSeq = 0;
let baseVolume = DEFAULT_SCRIPTURE_VOLUME;
let isDucked = false;
let pausedForVoice = false;
let voiceResumeTimeout: ReturnType<typeof setTimeout> | null = null;
let mixQueue: ScriptureTrackId[] = [];
let lastPlayedTrack: ScriptureTrackId | null = null;
let activeTrackListener: ((trackId: ScriptureTrackId | null) => void) | null = null;
let advancingMixTrack = false;

function clearVoiceResumeTimeout(): void {
  if (voiceResumeTimeout) {
    clearTimeout(voiceResumeTimeout);
    voiceResumeTimeout = null;
  }
}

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
      shouldPlay: !pausedForVoice,
      isLooping: false,
      volume: getEffectiveVolume(),
    });
    if (seq !== scripturePlaybackSeq) {
      await unloadSoundSafely(sound);
      return false;
    }

    if (pausedForVoice) {
      await sound.pauseAsync().catch(() => {});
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
 * When startPausedForVoice is true, preloads silently so guided meditation voice
 * can finish without any audio overlap before resuming.
 */
export async function startScripturePlayback(
  id: ScriptureId,
  volume?: number,
  onTrackChange?: (trackId: ScriptureTrackId | null) => void,
  options?: { startPausedForVoice?: boolean }
): Promise<boolean> {
  if (typeof volume === 'number') {
    baseVolume = clampVolume(volume);
  }
  clearVoiceResumeTimeout();
  pausedForVoice = Boolean(options?.startPausedForVoice);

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
      shouldPlay: !pausedForVoice,
      isLooping: true,
      volume: getEffectiveVolume(),
    });
    if (seq !== scripturePlaybackSeq) {
      await unloadSoundSafely(sound);
      return false;
    }
    if (pausedForVoice) {
      await sound.pauseAsync().catch(() => {});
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
 * Mutual-exclusion voice yield: pauses scripture immediately before guided voice
 * speaks, and resumes after a calm breath gap once guided voice finishes.
 */
export async function setScripturePausedForVoice(paused: boolean): Promise<void> {
  clearVoiceResumeTimeout();
  pausedForVoice = paused;

  if (paused) {
    if (activeScriptureSound) {
      try {
        await activeScriptureSound.pauseAsync();
      } catch {
        // Ignore pause errors when unloaded
      }
    }
    return;
  }

  const resumeSeq = scripturePlaybackSeq;
  voiceResumeTimeout = setTimeout(() => {
    voiceResumeTimeout = null;
    if (pausedForVoice || resumeSeq !== scripturePlaybackSeq || !activeScriptureSound) {
      return;
    }
    void activeScriptureSound.playAsync().catch(() => {});
  }, VOICE_RESUME_BREATH_MS);
}

/**
 * Retained helper for optional volume attenuation when sharing focus.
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
  clearVoiceResumeTimeout();
  pausedForVoice = false;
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
