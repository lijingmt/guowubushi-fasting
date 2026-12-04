import { Audio } from 'expo-av';
import type { MokugyoTempoId, ScriptureId, ScriptureTrackId } from '../utils/meditationScriptures';
import {
  DEFAULT_MOKUGYO_TEMPO,
  DEFAULT_SCRIPTURE_VOLUME,
  buildShuffledScriptureQueue,
} from '../utils/meditationScriptures';
import {
  getBundledMokugyoTempoAsset,
  getBundledScriptureAsset,
} from '../utils/meditationScriptureAssets';

const DUCK_MULTIPLIER = 0.28;
const MOKUGYO_RELATIVE_GAIN = 0.42;
const VOICE_RESUME_BREATH_MS = 450;

let activeScriptureSound: Audio.Sound | null = null;
let activeMokugyoSound: Audio.Sound | null = null;
let scripturePlaybackSeq = 0;
let mokugyoSeq = 0;
let baseVolume = DEFAULT_SCRIPTURE_VOLUME;
let isDucked = false;
let pausedForVoice = false;
let currentMokugyoTempo: MokugyoTempoId = DEFAULT_MOKUGYO_TEMPO;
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

function getEffectiveMokugyoVolume(): number {
  return clampVolume(baseVolume * MOKUGYO_RELATIVE_GAIN * (isDucked ? DUCK_MULTIPLIER : 1));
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

async function syncMokugyoTrack(parentSeq: number): Promise<void> {
  const myMokugyoSeq = ++mokugyoSeq;
  const prevMokugyo = activeMokugyoSound;
  activeMokugyoSound = null;
  await unloadSoundSafely(prevMokugyo);

  if (
    parentSeq !== scripturePlaybackSeq ||
    myMokugyoSeq !== mokugyoSeq ||
    currentMokugyoTempo === 'off'
  ) {
    return;
  }

  const asset = getBundledMokugyoTempoAsset(currentMokugyoTempo);
  if (!asset) return;

  try {
    const { sound } = await Audio.Sound.createAsync(asset, {
      shouldPlay: !pausedForVoice,
      isLooping: true,
      volume: getEffectiveMokugyoVolume(),
    });
    if (parentSeq !== scripturePlaybackSeq || myMokugyoSeq !== mokugyoSeq) {
      await unloadSoundSafely(sound);
      return;
    }
    if (pausedForVoice) {
      await sound.pauseAsync().catch(() => {});
    }
    activeMokugyoSound = sound;
  } catch {
    // Ignore transient mokugyo loop load errors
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
 * Starts synchronized infinite playback of the pure-voice scripture track
 * (single track or shuffled 'all_mix') alongside the decoupled adjustable
 * wooden-fish rhythm loop.
 */
export async function startScripturePlayback(
  id: ScriptureId,
  volume?: number,
  onTrackChange?: (trackId: ScriptureTrackId | null) => void,
  options?: { startPausedForVoice?: boolean; mokugyoTempo?: MokugyoTempoId }
): Promise<boolean> {
  if (typeof volume === 'number') {
    baseVolume = clampVolume(volume);
  }
  if (options?.mokugyoTempo) {
    currentMokugyoTempo = options.mokugyoTempo;
  }
  clearVoiceResumeTimeout();
  pausedForVoice = Boolean(options?.startPausedForVoice);

  const seq = ++scripturePlaybackSeq;
  mokugyoSeq += 1;
  advancingMixTrack = false;
  mixQueue = [];
  activeTrackListener = onTrackChange ?? null;

  const prevVoice = activeScriptureSound;
  const prevMokugyo = activeMokugyoSound;
  activeScriptureSound = null;
  activeMokugyoSound = null;
  await Promise.all([unloadSoundSafely(prevVoice), unloadSoundSafely(prevMokugyo)]);

  if (seq !== scripturePlaybackSeq || id === 'none') {
    onTrackChange?.(null);
    return false;
  }

  let voiceStarted = false;
  if (id === 'all_mix') {
    voiceStarted = await playNextMixTrack(seq);
  } else {
    const asset = getBundledScriptureAsset(id);
    if (asset) {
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
        voiceStarted = true;
      } catch {
        activeTrackListener?.(null);
      }
    } else {
      onTrackChange?.(null);
    }
  }

  if (voiceStarted && seq === scripturePlaybackSeq) {
    void syncMokugyoTrack(seq);
  }
  return voiceStarted;
}

/**
 * Live-switches the wooden-fish rhythm tempo without interrupting scripture chanting.
 */
export async function setScriptureMokugyoTempo(tempo: MokugyoTempoId): Promise<void> {
  currentMokugyoTempo = tempo;
  if (activeScriptureSound) {
    await syncMokugyoTrack(scripturePlaybackSeq);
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
  if (activeMokugyoSound) {
    try {
      await activeMokugyoSound.setVolumeAsync(getEffectiveMokugyoVolume());
    } catch {
      // Ignore transient mokugyo volume errors
    }
  }
}

/**
 * Mutual-exclusion voice yield: pauses BOTH scripture voice AND mokugyo rhythm
 * immediately before guided voice/stage cues speak, and resumes cleanly after.
 */
export async function setScripturePausedForVoice(paused: boolean): Promise<void> {
  clearVoiceResumeTimeout();
  pausedForVoice = paused;

  if (paused) {
    await Promise.all([
      activeScriptureSound ? activeScriptureSound.pauseAsync().catch(() => {}) : Promise.resolve(),
      activeMokugyoSound ? activeMokugyoSound.pauseAsync().catch(() => {}) : Promise.resolve(),
    ]);
    return;
  }

  const resumeSeq = scripturePlaybackSeq;
  voiceResumeTimeout = setTimeout(() => {
    voiceResumeTimeout = null;
    if (pausedForVoice || resumeSeq !== scripturePlaybackSeq) {
      return;
    }
    if (activeScriptureSound) {
      void activeScriptureSound.playAsync().catch(() => {});
    }
    if (activeMokugyoSound && currentMokugyoTempo !== 'off') {
      void activeMokugyoSound.playAsync().catch(() => {});
    }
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
  if (activeMokugyoSound) {
    try {
      await activeMokugyoSound.setVolumeAsync(getEffectiveMokugyoVolume());
    } catch {
      // Ignore transient mokugyo ducking errors
    }
  }
}

export async function stopScripturePlayback(): Promise<void> {
  clearVoiceResumeTimeout();
  pausedForVoice = false;
  scripturePlaybackSeq += 1;
  mokugyoSeq += 1;
  advancingMixTrack = false;
  isDucked = false;
  mixQueue = [];
  const listener = activeTrackListener;
  activeTrackListener = null;
  listener?.(null);
  const prevVoice = activeScriptureSound;
  const prevMokugyo = activeMokugyoSound;
  activeScriptureSound = null;
  activeMokugyoSound = null;
  await Promise.all([unloadSoundSafely(prevVoice), unloadSoundSafely(prevMokugyo)]);
}
