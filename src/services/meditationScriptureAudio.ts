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

export const VOICE_GUIDE_SCRIPTURE_MIN_VOLUME = 0.05;
export const VOICE_GUIDE_MOKUGYO_DUCK_RATIO = 0.35;

const DUCK_MULTIPLIER = 0.28;
const MOKUGYO_RELATIVE_GAIN = 0.42;
const VOICE_RESUME_BREATH_MS = 350;
const VOICE_RAMP_STEPS = 5;
const VOICE_RAMP_STEP_MS = 80;

let activeScriptureSound: Audio.Sound | null = null;
let activeMokugyoSound: Audio.Sound | null = null;
let scripturePlaybackSeq = 0;
let mokugyoSeq = 0;
let baseVolume = DEFAULT_SCRIPTURE_VOLUME;
let isDucked = false;
let pausedForVoice = false;
let duckedForVoice = false;
let currentMokugyoTempo: MokugyoTempoId = DEFAULT_MOKUGYO_TEMPO;
let voiceResumeTimeout: ReturnType<typeof setTimeout> | null = null;
let voiceRampInterval: ReturnType<typeof setInterval> | null = null;
let mixQueue: ScriptureTrackId[] = [];
let lastPlayedTrack: ScriptureTrackId | null = null;
let activeTrackListener: ((trackId: ScriptureTrackId | null) => void) | null = null;
let advancingMixTrack = false;

function clearVoiceTimers(): void {
  if (voiceResumeTimeout) {
    clearTimeout(voiceResumeTimeout);
    voiceResumeTimeout = null;
  }
  if (voiceRampInterval) {
    clearInterval(voiceRampInterval);
    voiceRampInterval = null;
  }
}

function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return DEFAULT_SCRIPTURE_VOLUME;
  return Math.max(0.05, Math.min(1.0, volume));
}

function getEffectiveVolume(): number {
  if (duckedForVoice) {
    return Math.min(baseVolume, VOICE_GUIDE_SCRIPTURE_MIN_VOLUME);
  }
  return isDucked ? clampVolume(baseVolume * DUCK_MULTIPLIER) : baseVolume;
}

function getEffectiveMokugyoVolume(): number {
  const ratio = duckedForVoice
    ? VOICE_GUIDE_MOKUGYO_DUCK_RATIO
    : isDucked
    ? DUCK_MULTIPLIER
    : 1;
  return clampVolume(baseVolume * MOKUGYO_RELATIVE_GAIN * ratio);
}

async function applyCurrentVolumes(): Promise<void> {
  const sVol = getEffectiveVolume();
  const mVol = getEffectiveMokugyoVolume();
  await Promise.all([
    activeScriptureSound ? activeScriptureSound.setVolumeAsync(sVol).catch(() => {}) : Promise.resolve(),
    activeMokugyoSound ? activeMokugyoSound.setVolumeAsync(mVol).catch(() => {}) : Promise.resolve(),
  ]);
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
 * Starts synchronized infinite playback of pure-voice scripture (single track or
 * shuffled 'all_mix') alongside the decoupled adjustable wooden-fish rhythm loop.
 * - Stage 1 opening voice uses `startPausedForVoice: true` -> strict zero-overlap pause.
 * - Stages 2-4 live switches use `startDuckedForVoice: true` -> continuous playback at min floor.
 */
export async function startScripturePlayback(
  id: ScriptureId,
  volume?: number,
  onTrackChange?: (trackId: ScriptureTrackId | null) => void,
  options?: {
    startPausedForVoice?: boolean;
    startDuckedForVoice?: boolean;
    mokugyoTempo?: MokugyoTempoId;
  }
): Promise<boolean> {
  if (typeof volume === 'number') {
    baseVolume = clampVolume(volume);
  }
  if (options?.mokugyoTempo) {
    currentMokugyoTempo = options.mokugyoTempo;
  }
  clearVoiceTimers();
  pausedForVoice = Boolean(options?.startPausedForVoice);
  duckedForVoice = Boolean(options?.startDuckedForVoice);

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
  await applyCurrentVolumes();
}

/**
 * Stage 1 strict zero-overlap yield: pauses scripture chanting and mokugyo while
 * Stage 1 opening guidance speaks, then resumes cleanly after a brief breath pause.
 */
export async function setScripturePausedForVoice(paused: boolean): Promise<void> {
  clearVoiceTimers();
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
    void applyCurrentVolumes();
    if (activeScriptureSound) {
      void activeScriptureSound.playAsync().catch(() => {});
    }
    if (activeMokugyoSound && currentMokugyoTempo !== 'off') {
      void activeMokugyoSound.playAsync().catch(() => {});
    }
  }, VOICE_RESUME_BREATH_MS);
}

/**
 * Stages 2-4 continuous background yield: lowers scripture to minimum audible
 * floor (0.05) and softens mokugyo while keeping background audio continuously
 * playing, then smoothly ramps volume back up when the stage cue ends.
 */
export async function setScriptureDuckedForVoice(ducked: boolean): Promise<void> {
  clearVoiceTimers();
  duckedForVoice = ducked;

  if (ducked) {
    await applyCurrentVolumes();
    return;
  }

  const resumeSeq = scripturePlaybackSeq;
  const startScriptureVol = Math.min(baseVolume, VOICE_GUIDE_SCRIPTURE_MIN_VOLUME);
  const startMokugyoVol = clampVolume(
    baseVolume * MOKUGYO_RELATIVE_GAIN * VOICE_GUIDE_MOKUGYO_DUCK_RATIO
  );

  voiceResumeTimeout = setTimeout(() => {
    voiceResumeTimeout = null;
    if (pausedForVoice || duckedForVoice || resumeSeq !== scripturePlaybackSeq) {
      return;
    }

    const targetScriptureVol = getEffectiveVolume();
    const targetMokugyoVol = getEffectiveMokugyoVolume();
    let step = 0;

    voiceRampInterval = setInterval(() => {
      if (pausedForVoice || duckedForVoice || resumeSeq !== scripturePlaybackSeq) {
        clearVoiceTimers();
        return;
      }
      step += 1;
      const t = Math.min(1, step / VOICE_RAMP_STEPS);
      const nextScripture = startScriptureVol + (targetScriptureVol - startScriptureVol) * t;
      const nextMokugyo = startMokugyoVol + (targetMokugyoVol - startMokugyoVol) * t;

      if (activeScriptureSound) {
        void activeScriptureSound.setVolumeAsync(nextScripture).catch(() => {});
      }
      if (activeMokugyoSound && currentMokugyoTempo !== 'off') {
        void activeMokugyoSound.setVolumeAsync(nextMokugyo).catch(() => {});
      }

      if (step >= VOICE_RAMP_STEPS && voiceRampInterval) {
        clearInterval(voiceRampInterval);
        voiceRampInterval = null;
      }
    }, VOICE_RAMP_STEP_MS);
  }, VOICE_RESUME_BREATH_MS);
}

/**
 * Retained helper for optional volume attenuation when sharing focus.
 */
export async function setScriptureDucked(ducked: boolean): Promise<void> {
  if (isDucked === ducked) return;
  isDucked = ducked;
  await applyCurrentVolumes();
}

export async function stopScripturePlayback(): Promise<void> {
  clearVoiceTimers();
  pausedForVoice = false;
  duckedForVoice = false;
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
