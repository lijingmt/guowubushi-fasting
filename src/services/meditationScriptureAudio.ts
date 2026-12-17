import { Audio } from 'expo-av';
import type { Language } from '../i18n/translations';
import {
  normalizeIntlAudioLang,
  type IntlClassicTrack,
} from '../data/intlClassicsCatalog';
import {
  evictCachedIntlClassic,
  getOrDownloadIntlClassicUri,
  loadIntlClassicsForLanguage,
} from './intlClassicsSync';
import { isLocalFileUri } from '../utils/audioDownloadGuard';
import type {
  MokugyoTempoId,
  ScriptureId,
  ScripturePlaybackRate,
  ScriptureSleepTimerId,
  ScriptureTrackId,
} from '../utils/meditationScriptures';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  DEFAULT_MOKUGYO_TEMPO,
  DEFAULT_SCRIPTURE_PLAYBACK_RATE,
  DEFAULT_SCRIPTURE_VOLUME,
  buildShuffledScriptureQueue,
  getScriptureSleepTimerDurationMs,
  isValidScripturePlaybackRate,
  resolvePreferredMeditationScriptureIdForLanguage,
  stepScriptureTrack,
} from '../utils/meditationScriptures';
export { resolvePreferredMeditationScriptureIdForLanguage };
import {
  getBundledMokugyoTempoAsset,
  getBundledScriptureAsset,
} from '../utils/meditationScriptureAssets';
import { evictCachedScripture, getCachedOrDownloadScriptureUri } from './audioAssetCache';
import { getActiveAudioChannel } from './audioCoordinator';
import {
  advancePassTracker,
  createPassTracker,
  finalizePassTracker,
  type ScripturePassEvent,
  type ScripturePassTracker,
} from '../utils/scriptureListeningStats';
import type { LiturgyItem } from '../utils/scriptureLiturgy';

function isMeditationAudioPreempted(): boolean {
  const ch = getActiveAudioChannel();
  return ch !== null && ch !== 'meditation';
}

export const VOICE_GUIDE_SCRIPTURE_MIN_VOLUME = 0.05;
export const VOICE_GUIDE_MOKUGYO_DUCK_RATIO = 0.35;

const DUCK_MULTIPLIER = 0.28;
const MOKUGYO_RELATIVE_GAIN = 0.42;
const VOICE_RESUME_BREATH_MS = 350;
const VOICE_RAMP_STEPS = 5;
const VOICE_RAMP_STEP_MS = 80;
const FADE_IN_STEPS = 6;
const FADE_IN_STEP_MS = 140;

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
let fadeInInterval: ReturnType<typeof setInterval> | null = null;
let mixQueue: ScriptureTrackId[] = [];
let mixHistory: ScriptureTrackId[] = [];
let lastPlayedTrack: ScriptureTrackId | null = null;
let currentModeId: ScriptureId = 'none';
let currentActiveTrackId: ScriptureTrackId | null = null;
let activeTrackListener: ((trackId: ScriptureTrackId | null) => void) | null = null;
let activeProgressListener:
  | ((evt: {
      trackId: ScriptureTrackId;
      coveragePct: number;
      positionRatio: number;
      completedInPass: boolean;
    }) => void)
  | null = null;
let activePassCompleteListener: ((evt: ScripturePassEvent) => void) | null = null;
let activePassTracker: ScripturePassTracker | null = null;
let advancingMixTrack = false;
let currentPlaybackRate: ScripturePlaybackRate = DEFAULT_SCRIPTURE_PLAYBACK_RATE;
let currentScriptureLanguage: Language = 'zh';
const intlTrackMapCache = new Map<string, Map<string, IntlClassicTrack>>();
let liturgyQueue: Array<{ trackId: ScriptureTrackId; remainingPasses: number }> = [];

function safeInvoke<T>(fn: ((arg: T) => void) | null | undefined, arg: T): void {
  if (!fn) return;
  try { fn(arg); } catch {}
}

function safeCall(fn: (() => void) | null | undefined): void {
  if (!fn) return;
  try { fn(); } catch {}
}

export function setScriptureLanguage(language: Language): void {
  if (language !== currentScriptureLanguage) {
    mixQueue = [];
    mixHistory = [];
  }
  currentScriptureLanguage = language;
}

function isChineseLocale(language: Language): boolean {
  const raw = typeof language === 'string' ? language.trim() : '';
  return raw === 'zh' || raw === 'zh-Hant' || /^zh(?:[-_]|$)/i.test(raw);
}

async function loadNativeIntlMapForLang(language: Language): Promise<Map<string, IntlClassicTrack>> {
  if (isChineseLocale(language)) {
    return new Map();
  }
  const intlLang = normalizeIntlAudioLang(language);
  const cached = intlTrackMapCache.get(intlLang);
  if (cached && cached.size > 0) {
    return cached;
  }
  try {
    const loaded = await loadIntlClassicsForLanguage(intlLang);
    const map = new Map<string, IntlClassicTrack>();
    for (const track of loaded.tracks || []) {
      map.set(track.id, track);
    }
    if (map.size > 0) {
      intlTrackMapCache.set(intlLang, map);
    }
    return map;
  } catch {
    return new Map();
  }
}

export interface ScriptureTrackInfoEvent {
  trackId: ScriptureTrackId;
  durationSec: number;
  elapsedSec: number;
  isPlaying: boolean;
}

let activeTrackInfoListener: ((info: ScriptureTrackInfoEvent | null) => void) | null = null;
let lastTrackInfoTrack: ScriptureTrackId | null = null;
let lastTrackInfoPlaying: boolean | null = null;
let lastTrackInfoSentAtMs = 0;

export interface ScriptureSleepTimerState {
  mode: ScriptureSleepTimerId;
  remainingMs: number | null;
  active: boolean;
}

const SLEEP_FADE_WINDOW_MS = 8000;
let sleepTimerMode: ScriptureSleepTimerId = 'off';
let sleepDeadlineMs: number | null = null;
let sleepCheckInterval: ReturnType<typeof setInterval> | null = null;
let activeSleepTimerListener: ((state: ScriptureSleepTimerState) => void) | null = null;
let activeSleepAutoStopListener: (() => void) | null = null;

export function setScriptureProgressListener(
  listener:
    | ((evt: {
        trackId: ScriptureTrackId;
        coveragePct: number;
        positionRatio: number;
        completedInPass: boolean;
      }) => void)
    | null
): void {
  activeProgressListener = listener;
}

export function setScripturePassCompleteListener(
  listener: ((evt: ScripturePassEvent) => void) | null
): void {
  activePassCompleteListener = listener;
}

export function setScriptureTrackInfoListener(
  listener: ((info: ScriptureTrackInfoEvent | null) => void) | null
): void {
  activeTrackInfoListener = listener;
}

function maybeEmitTrackInfo(
  trackId: ScriptureTrackId,
  durationMs: number,
  positionMs: number,
  isPlaying: boolean,
  force = false
): void {
  const now = Date.now();
  if (
    !force &&
    lastTrackInfoTrack === trackId &&
    lastTrackInfoPlaying === isPlaying &&
    now - lastTrackInfoSentAtMs < 8000
  ) {
    return;
  }
  lastTrackInfoTrack = trackId;
  lastTrackInfoPlaying = isPlaying;
  lastTrackInfoSentAtMs = now;
  safeInvoke(activeTrackInfoListener, {
    trackId,
    durationSec: durationMs > 0 ? Math.round(durationMs / 1000) : 0,
    elapsedSec: positionMs > 0 ? Math.round(positionMs / 1000) : 0,
    isPlaying,
  });
}

export function setScriptureSleepTimerListener(
  listener: ((state: ScriptureSleepTimerState) => void) | null
): void {
  activeSleepTimerListener = listener;
}

export function setScriptureSleepTimerAutoStopListener(
  listener: (() => void) | null
): void {
  activeSleepAutoStopListener = listener;
}

function clearSleepTimerIntervalOnly(): void {
  if (sleepCheckInterval) {
    clearInterval(sleepCheckInterval);
    sleepCheckInterval = null;
  }
}

function emitSleepTimerState(): void {
  if (sleepTimerMode === 'off') {
    safeInvoke(activeSleepTimerListener, { mode: 'off', remainingMs: null, active: false });
    return;
  }
  if (sleepTimerMode === 'end_of_pass') {
    safeInvoke(activeSleepTimerListener, { mode: 'end_of_pass', remainingMs: null, active: true });
    return;
  }
  const remaining = sleepDeadlineMs ? Math.max(0, sleepDeadlineMs - Date.now()) : 0;
  safeInvoke(activeSleepTimerListener, { mode: sleepTimerMode, remainingMs: remaining, active: true });
}

function resetSleepTimerState(): void {
  clearSleepTimerIntervalOnly();
  sleepTimerMode = 'off';
  sleepDeadlineMs = null;
  emitSleepTimerState();
}

function stopForAutoComplete(autoStop: (() => void) | null): void {
  const expectedSeq = scripturePlaybackSeq + 1;
  void stopScripturePlayback()
    .catch(() => {})
    .finally(() => {
      if (scripturePlaybackSeq === expectedSeq) {
        safeCall(autoStop);
      }
    });
}

export function setScriptureSleepTimer(mode: ScriptureSleepTimerId): void {
  clearSleepTimerIntervalOnly();
  sleepTimerMode = mode;

  if (mode === 'off') {
    sleepDeadlineMs = null;
    emitSleepTimerState();
    void applyCurrentVolumes();
    return;
  }

  if (mode === 'end_of_pass') {
    sleepDeadlineMs = null;
    emitSleepTimerState();
    void applyCurrentVolumes();
    return;
  }

  const durationMs = getScriptureSleepTimerDurationMs(mode);
  if (!durationMs) {
    resetSleepTimerState();
    return;
  }

  sleepDeadlineMs = Date.now() + durationMs;
  emitSleepTimerState();
  clearSleepTimerIntervalOnly();
  sleepCheckInterval = setInterval(() => {
    if (!sleepDeadlineMs || sleepTimerMode === 'off' || sleepTimerMode === 'end_of_pass') {
      clearSleepTimerIntervalOnly();
      return;
    }
    const remaining = sleepDeadlineMs - Date.now();
    if (remaining <= 0) {
      resetSleepTimerState();
      stopForAutoComplete(activeSleepAutoStopListener);
      return;
    }
    if (remaining <= SLEEP_FADE_WINDOW_MS && !pausedForVoice && activeScriptureSound) {
      const fadeRatio = Math.max(0.03, remaining / SLEEP_FADE_WINDOW_MS);
      const targetS = Math.max(0.02, getEffectiveVolume() * fadeRatio);
      const targetM = Math.max(0.01, getEffectiveMokugyoVolume() * fadeRatio);
      void activeScriptureSound.setVolumeAsync(targetS).catch(() => {});
      if (activeMokugyoSound && currentMokugyoTempo !== 'off') {
        void activeMokugyoSound.setVolumeAsync(targetM).catch(() => {});
      }
    }
    emitSleepTimerState();
  }, 1000);
}

export async function setScripturePlaybackRate(rate: ScripturePlaybackRate): Promise<void> {
  if (!isValidScripturePlaybackRate(rate)) return;
  currentPlaybackRate = rate;
  if (activeScriptureSound) {
    await activeScriptureSound.setRateAsync(rate, true).catch(() => {});
  }
}

function flushCurrentPassTracker(): void {
  const evt = finalizePassTracker(activePassTracker);
  activePassTracker = null;
  if (evt) {
    safeInvoke(activePassCompleteListener, evt);
  }
}

function attachCoverageMonitor(sound: Audio.Sound, trackId: ScriptureTrackId, seq: number): void {
  activePassTracker = createPassTracker(trackId, 0);
  maybeEmitTrackInfo(trackId, 0, 0, !pausedForVoice, true);
  void sound.setProgressUpdateIntervalAsync(1000).catch(() => {});
  sound.setOnPlaybackStatusUpdate((status) => {
    if (!status.isLoaded || seq !== scripturePlaybackSeq || !activePassTracker) {
      return;
    }
    const durMs = status.durationMillis ?? 0;
    const posMs = status.positionMillis ?? 0;
    const playing = Boolean(status.isPlaying);
    maybeEmitTrackInfo(trackId, durMs, posMs, playing);

    const { tracker, passEvent, coveragePct } = advancePassTracker(activePassTracker, {
      positionMs: posMs,
      durationMs: durMs,
      isPlaying: playing,
      didJustFinish: Boolean(status.didJustFinish),
    });
    activePassTracker = tracker;
    const positionRatio = durMs > 0 ? Math.max(0, Math.min(1, posMs / durMs)) : 0;
    safeInvoke(activeProgressListener, {
      trackId: tracker.trackId,
      coveragePct,
      positionRatio,
      completedInPass: tracker.creditedInCurrentPass,
    });
    if (passEvent) {
      safeInvoke(activePassCompleteListener, passEvent);
      if (liturgyQueue.length > 0) {
        liturgyQueue[0].remainingPasses -= 1;
        if (liturgyQueue[0].remainingPasses <= 0) {
          liturgyQueue.shift();
          const nextEntry = liturgyQueue[0];
          if (nextEntry) {
            void startScripturePlayback(
              nextEntry.trackId,
              baseVolume,
              activeTrackListener ?? undefined,
              {
                mokugyoTempo: currentMokugyoTempo,
                playbackRate: currentPlaybackRate,
                preserveLiturgyQueue: true,
                language: currentScriptureLanguage,
              }
            ).catch(() => {});
          } else {
            stopForAutoComplete(activeSleepAutoStopListener);
          }
          return;
        }
      }
      if (sleepTimerMode === 'end_of_pass') {
        activePassTracker = null;
        resetSleepTimerState();
        stopForAutoComplete(activeSleepAutoStopListener);
      }
    }
  });
}

function clearVoiceTimers(): void {
  if (voiceResumeTimeout) {
    clearTimeout(voiceResumeTimeout);
    voiceResumeTimeout = null;
  }
  if (voiceRampInterval) {
    clearInterval(voiceRampInterval);
    voiceRampInterval = null;
  }
  if (fadeInInterval) {
    clearInterval(fadeInInterval);
    fadeInInterval = null;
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

interface ResolvedScriptureSource {
  source: number | { uri: string };
  resolvedTrackId: ScriptureTrackId;
  cacheKind?: 'intl' | 'scripture';
  intlFilename?: string;
}

async function evictResolvedIfCorruptLocal(resolved: ResolvedScriptureSource): Promise<void> {
  if (!isLocalFileUri(resolved.source)) return;
  if (resolved.cacheKind === 'intl' && resolved.intlFilename) {
    await evictCachedIntlClassic(resolved.intlFilename);
  } else if (resolved.cacheKind === 'scripture') {
    await evictCachedScripture(resolved.resolvedTrackId);
  }
}

async function resolveScriptureSoundSource(
  trackId: ScriptureTrackId,
  onDownloadProgress?: (pct: number) => void,
  language: Language = currentScriptureLanguage
): Promise<ResolvedScriptureSource | null> {
  if (!isChineseLocale(language)) {
    const intlMap = await loadNativeIntlMapForLang(language);
    if (intlMap.size > 0) {
      const resolvedId = resolvePreferredMeditationScriptureIdForLanguage(
        trackId,
        new Set(intlMap.keys()),
        language
      );
      const matched =
        intlMap.get(resolvedId) ||
        intlMap.get('heart_sutra') ||
        intlMap.get('diamond_sutra') ||
        intlMap.get('daode_jing') ||
        Array.from(intlMap.values())[0];
      if (!matched) return null;
      const intlUri = await getOrDownloadIntlClassicUri(matched, onDownloadProgress);
      if (!intlUri) return null;
      const matchedTrackId = (
        ALL_SCRIPTURE_TRACK_IDS.includes(matched.id as ScriptureTrackId)
          ? matched.id
          : resolvedId !== 'none' && resolvedId !== 'all_mix'
          ? resolvedId
          : trackId
      ) as ScriptureTrackId;
      return {
        source: { uri: intlUri },
        resolvedTrackId: matchedTrackId,
        cacheKind: 'intl',
        intlFilename: matched.filename,
      };
    }
    return null;
  }
  const bundled = getBundledScriptureAsset(trackId);
  if (bundled != null) {
    return { source: bundled, resolvedTrackId: trackId };
  }
  const cachedUri = await getCachedOrDownloadScriptureUri(trackId, onDownloadProgress);
  return cachedUri ? { source: { uri: cachedUri }, resolvedTrackId: trackId, cacheKind: 'scripture' } : null;
}

function runGentleFadeIn(seq: number): void {
  if (fadeInInterval) {
    clearInterval(fadeInInterval);
    fadeInInterval = null;
  }
  if (pausedForVoice || duckedForVoice || seq !== scripturePlaybackSeq) return;

  let step = 0;

  fadeInInterval = setInterval(() => {
    if (pausedForVoice || duckedForVoice || seq !== scripturePlaybackSeq) {
      if (fadeInInterval) {
        clearInterval(fadeInInterval);
        fadeInInterval = null;
      }
      return;
    }
    step += 1;
    const t = Math.min(1, step / FADE_IN_STEPS);
    if (activeScriptureSound) {
      void activeScriptureSound.setVolumeAsync(getEffectiveVolume() * t).catch(() => {});
    }
    if (activeMokugyoSound && currentMokugyoTempo !== 'off') {
      void activeMokugyoSound.setVolumeAsync(getEffectiveMokugyoVolume() * t).catch(() => {});
    }
    if (step >= FADE_IN_STEPS && fadeInInterval) {
      clearInterval(fadeInInterval);
      fadeInInterval = null;
    }
  }, FADE_IN_STEP_MS);
}

async function unloadSoundSafely(sound: Audio.Sound | null, fadeOut = false): Promise<void> {
  if (!sound) return;
  try {
    sound.setOnPlaybackStatusUpdate(null);
  } catch {
    // Ignore listener detachment errors
  }
  if (fadeOut) {
    try {
      await sound.setVolumeAsync(0.03);
      await new Promise((r) => setTimeout(r, 120));
    } catch {
      // Ignore fade-out adjustment errors
    }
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
    currentMokugyoTempo === 'off' ||
    isMeditationAudioPreempted()
  ) {
    return;
  }

  const asset = getBundledMokugyoTempoAsset(currentMokugyoTempo);
  if (!asset) return;

  try {
    const { sound } = await Audio.Sound.createAsync(asset, {
      shouldPlay: !pausedForVoice,
      isLooping: true,
      volume: pausedForVoice ? 0 : getEffectiveMokugyoVolume(),
    });
    if (
      parentSeq !== scripturePlaybackSeq ||
      myMokugyoSeq !== mokugyoSeq ||
      isMeditationAudioPreempted()
    ) {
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

async function playNextMixTrack(
  seq: number,
  onDownloadProgress?: (pct: number) => void,
  forcedTrack?: ScriptureTrackId,
  recordHistory = true
): Promise<boolean> {
  if (seq !== scripturePlaybackSeq || advancingMixTrack) {
    return false;
  }
  advancingMixTrack = true;
  try {
    const previous = activeScriptureSound;
    activeScriptureSound = null;
    await unloadSoundSafely(previous);

    if (seq !== scripturePlaybackSeq) return false;

    if (recordHistory && lastPlayedTrack && !forcedTrack) {
      mixHistory.push(lastPlayedTrack);
      if (mixHistory.length > 30) mixHistory.shift();
    }

    const refillMixQueue = async () => {
      if (!isChineseLocale(currentScriptureLanguage)) {
        const intlMap = await loadNativeIntlMapForLang(currentScriptureLanguage);
        if (seq !== scripturePlaybackSeq) return;
        const nativeIds = ALL_SCRIPTURE_TRACK_IDS.filter((id) => intlMap.has(id));
        const pool = nativeIds.length > 0 ? nativeIds : [];
        if (pool.length > 1 && lastPlayedTrack) {
          mixQueue = pool.filter((id) => id !== lastPlayedTrack);
        } else {
          mixQueue = [...pool];
        }
        for (let i = mixQueue.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = mixQueue[i];
          mixQueue[i] = mixQueue[j];
          mixQueue[j] = tmp;
        }
      } else {
        mixQueue = buildShuffledScriptureQueue(lastPlayedTrack ?? undefined);
      }
    };

    let nextTrack = forcedTrack;
    let chosenResolved: ResolvedScriptureSource | null = null;
    if (forcedTrack) {
      const resolved = await resolveScriptureSoundSource(
        forcedTrack,
        onDownloadProgress,
        currentScriptureLanguage
      );
      if (!resolved || seq !== scripturePlaybackSeq) return false;
      nextTrack = resolved.resolvedTrackId;
      chosenResolved = resolved;
    } else {
      const maxAttempts = 3;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        if (seq !== scripturePlaybackSeq) return false;
        if (mixQueue.length === 0) {
          await refillMixQueue();
          if (seq !== scripturePlaybackSeq) return false;
        }
        const candidate = mixQueue.shift();
        if (!candidate) break;
        const resolved = await resolveScriptureSoundSource(
          candidate,
          onDownloadProgress,
          currentScriptureLanguage
        );
        if (seq !== scripturePlaybackSeq) return false;
        if (resolved) {
          nextTrack = resolved.resolvedTrackId;
          chosenResolved = resolved;
          break;
        }
      }
      if (!nextTrack || !chosenResolved) return false;
    }
    if (!nextTrack || !chosenResolved) return false;

    let sound: Audio.Sound;
    try {
      ({ sound } = await Audio.Sound.createAsync(chosenResolved.source, {
        shouldPlay: !pausedForVoice,
        isLooping: false,
        rate: currentPlaybackRate,
        shouldCorrectPitch: true,
        volume: pausedForVoice ? getEffectiveVolume() : getEffectiveVolume() * 0.2,
      }));
    } catch {
      await evictResolvedIfCorruptLocal(chosenResolved);
      return false;
    }
    if (seq !== scripturePlaybackSeq) {
      await unloadSoundSafely(sound);
      return false;
    }

    lastPlayedTrack = nextTrack;
    currentActiveTrackId = nextTrack;

    if (pausedForVoice) {
      await sound.pauseAsync().catch(() => {});
    }

    activeScriptureSound = sound;
    safeInvoke(activeTrackListener, nextTrack);
    maybeEmitTrackInfo(nextTrack, 0, 0, !pausedForVoice, true);
    if (!pausedForVoice) {
      runGentleFadeIn(seq);
    }

    activePassTracker = createPassTracker(nextTrack, 0);
    void sound.setProgressUpdateIntervalAsync(1000).catch(() => {});
    let finishedHandled = false;
    sound.setOnPlaybackStatusUpdate((status) => {
      if (!status.isLoaded || seq !== scripturePlaybackSeq) {
        return;
      }
      const durMs = status.durationMillis ?? 0;
      const posMs = status.positionMillis ?? 0;
      const playing = Boolean(status.isPlaying);
      maybeEmitTrackInfo(nextTrack, durMs, posMs, playing);

      if (activePassTracker && activePassTracker.trackId === nextTrack) {
        const { tracker, passEvent, coveragePct } = advancePassTracker(activePassTracker, {
          positionMs: posMs,
          durationMs: durMs,
          isPlaying: playing,
          didJustFinish: Boolean(status.didJustFinish),
        });
        activePassTracker = tracker;
        safeInvoke(activeProgressListener, {
          trackId: tracker.trackId,
          coveragePct,
          positionRatio: durMs > 0 ? Math.max(0, Math.min(1, posMs / durMs)) : 0,
          completedInPass: tracker.creditedInCurrentPass,
        });
        if (passEvent) {
          activePassTracker = null;
          safeInvoke(activePassCompleteListener, passEvent);
        }
      }
      if (
        !finishedHandled &&
        status.didJustFinish
      ) {
        finishedHandled = true;
        flushCurrentPassTracker();
        if (sleepTimerMode === 'end_of_pass') {
          resetSleepTimerState();
          stopForAutoComplete(activeSleepAutoStopListener);
          return;
        }
        void playNextMixTrack(seq, onDownloadProgress).catch(() => {});
      }
    });
    return true;
  } catch {
    return false;
  } finally {
    if (seq === scripturePlaybackSeq) {
      advancingMixTrack = false;
    }
  }
}

/**
 * Starts synchronized infinite playback of pure-voice scripture (bundled core or
 * permanently cached CDN track) alongside the decoupled adjustable wooden-fish loop,
 * with smooth audio fade-in / fade-out transitions.
 */
export async function startScripturePlayback(
  id: ScriptureId,
  volume?: number,
  onTrackChange?: (trackId: ScriptureTrackId | null) => void,
  options?: {
    startPausedForVoice?: boolean;
    startDuckedForVoice?: boolean;
    mokugyoTempo?: MokugyoTempoId;
    playbackRate?: ScripturePlaybackRate;
    onDownloadProgress?: (pct: number) => void;
    preserveLiturgyQueue?: boolean;
    language?: Language;
  }
): Promise<boolean> {
  if (options?.language) {
    setScriptureLanguage(options.language);
  }
  if (!options?.preserveLiturgyQueue) {
    liturgyQueue = [];
  }
  if (typeof volume === 'number') {
    baseVolume = clampVolume(volume);
  }
  if (options?.mokugyoTempo) {
    currentMokugyoTempo = options.mokugyoTempo;
  }
  if (isValidScripturePlaybackRate(options?.playbackRate)) {
    currentPlaybackRate = options.playbackRate;
  }
  clearVoiceTimers();
  pausedForVoice = Boolean(options?.startPausedForVoice);
  duckedForVoice = Boolean(options?.startDuckedForVoice);

  const seq = ++scripturePlaybackSeq;
  mokugyoSeq += 1;
  advancingMixTrack = false;
  mixQueue = [];
  if (id !== 'all_mix') {
    mixHistory = [];
  }
  currentModeId = id;
  activeTrackListener = onTrackChange ?? null;

  flushCurrentPassTracker();
  const prevVoice = activeScriptureSound;
  const prevMokugyo = activeMokugyoSound;
  activeScriptureSound = null;
  activeMokugyoSound = null;
  lastTrackInfoTrack = null;
  lastTrackInfoPlaying = null;
  await Promise.all([unloadSoundSafely(prevVoice), unloadSoundSafely(prevMokugyo)]);

  if (seq !== scripturePlaybackSeq) {
    return false;
  }
  if (id === 'none') {
    currentActiveTrackId = null;
    safeInvoke(onTrackChange, null);
    safeInvoke(activeTrackInfoListener, null);
    return false;
  }

  let voiceStarted = false;
  if (id === 'all_mix') {
    voiceStarted = await playNextMixTrack(seq, options?.onDownloadProgress);
  } else {
    const resolved = await resolveScriptureSoundSource(
      id,
      options?.onDownloadProgress,
      currentScriptureLanguage
    );
    if (resolved && seq === scripturePlaybackSeq) {
      const effectiveTrackId = resolved.resolvedTrackId;
      try {
        const { sound } = await Audio.Sound.createAsync(resolved.source, {
          shouldPlay: !pausedForVoice,
          isLooping: true,
          rate: currentPlaybackRate,
          shouldCorrectPitch: true,
          volume: pausedForVoice ? getEffectiveVolume() : getEffectiveVolume() * 0.2,
        });
        if (seq !== scripturePlaybackSeq) {
          await unloadSoundSafely(sound);
          return false;
        }
        if (pausedForVoice) {
          await sound.pauseAsync().catch(() => {});
        }
        lastPlayedTrack = effectiveTrackId;
        currentActiveTrackId = effectiveTrackId;
        activeScriptureSound = sound;
        safeInvoke(activeTrackListener, effectiveTrackId);
        attachCoverageMonitor(sound, effectiveTrackId, seq);
        voiceStarted = true;
        if (!pausedForVoice) {
          runGentleFadeIn(seq);
        }
      } catch {
        await evictResolvedIfCorruptLocal(resolved);
        if (seq === scripturePlaybackSeq) {
          currentActiveTrackId = null;
          safeInvoke(activeTrackListener, null);
          safeInvoke(activeTrackInfoListener, null);
        }
      }
    } else if (seq === scripturePlaybackSeq) {
      currentActiveTrackId = null;
      safeInvoke(onTrackChange, null);
      safeInvoke(activeTrackInfoListener, null);
    }
  }

  if (voiceStarted && seq === scripturePlaybackSeq) {
    void syncMokugyoTrack(seq).catch(() => {});
  }
  return voiceStarted;
}

/**
 * Switches cleanly to the next or previous classic without cancelling an active
 * sleep timer, flushing any >=80% listening credit first. Suitable for Lock Screen
 * / AirPods remote commands and in-session quick skip controls.
 */
export async function skipScriptureTrack(
  direction: 'next' | 'previous',
  onDownloadProgress?: (pct: number) => void
): Promise<ScriptureTrackId | null> {
  if (currentModeId === 'all_mix') {
    const seq = ++scripturePlaybackSeq;
    flushCurrentPassTracker();
    advancingMixTrack = false;
    if (direction === 'previous') {
      let prevTrack = mixHistory.pop();
      if (!prevTrack) {
        if (!isChineseLocale(currentScriptureLanguage)) {
          const intlMap = await loadNativeIntlMapForLang(currentScriptureLanguage);
          if (seq !== scripturePlaybackSeq) return null;
          const nativeIds = ALL_SCRIPTURE_TRACK_IDS.filter((id) => intlMap.has(id));
          if (nativeIds.length > 0) {
            const anchor = (currentActiveTrackId ?? 'heart_sutra') as ScriptureTrackId;
            const curIdx = nativeIds.indexOf(anchor);
            prevTrack =
              curIdx >= 0
                ? nativeIds[(curIdx - 1 + nativeIds.length) % nativeIds.length]
                : nativeIds[nativeIds.length - 1];
          }
        }
        if (!prevTrack) {
          prevTrack = stepScriptureTrack(currentActiveTrackId || 'amitabha_chant', 'previous');
        }
      }
      const ok = await playNextMixTrack(seq, onDownloadProgress, prevTrack, false);
      return ok ? (currentActiveTrackId ?? prevTrack) : null;
    }
    if (lastPlayedTrack) {
      mixHistory.push(lastPlayedTrack);
      if (mixHistory.length > 30) mixHistory.shift();
    }
    const ok = await playNextMixTrack(seq, onDownloadProgress, undefined, false);
    return ok ? currentActiveTrackId : null;
  }

  const startSeq = scripturePlaybackSeq;
  let nextId = stepScriptureTrack(
    currentActiveTrackId ?? currentModeId,
    direction,
    currentActiveTrackId
  );
  if (!isChineseLocale(currentScriptureLanguage)) {
    const intlMap = await loadNativeIntlMapForLang(currentScriptureLanguage);
    if (startSeq !== scripturePlaybackSeq) return null;
    const nativeIds = ALL_SCRIPTURE_TRACK_IDS.filter((id) => intlMap.has(id));
    if (nativeIds.length > 0) {
      const anchor = (currentActiveTrackId ?? currentModeId) as ScriptureTrackId;
      const curIdx = nativeIds.indexOf(anchor);
      if (curIdx >= 0) {
        const delta = direction === 'previous' ? -1 : 1;
        nextId = nativeIds[(curIdx + delta + nativeIds.length) % nativeIds.length];
      } else {
        nextId = nativeIds[0];
      }
    }
  }
  const started = await startScripturePlayback(
    nextId,
    baseVolume,
    activeTrackListener ?? undefined,
    {
      startPausedForVoice: pausedForVoice,
      startDuckedForVoice: duckedForVoice,
      mokugyoTempo: currentMokugyoTempo,
      playbackRate: currentPlaybackRate,
      onDownloadProgress,
      language: currentScriptureLanguage,
    }
  );
  return started ? (currentActiveTrackId ?? nextId) : null;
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
    if (pausedForVoice || resumeSeq !== scripturePlaybackSeq || isMeditationAudioPreempted()) {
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
 * Stages 2-3 continuous background yield: lowers scripture to minimum audible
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
    if (pausedForVoice || duckedForVoice || resumeSeq !== scripturePlaybackSeq || isMeditationAudioPreempted()) {
      return;
    }

    let step = 0;

    if (voiceRampInterval) {
      clearInterval(voiceRampInterval);
      voiceRampInterval = null;
    }
    voiceRampInterval = setInterval(() => {
      if (pausedForVoice || duckedForVoice || resumeSeq !== scripturePlaybackSeq || isMeditationAudioPreempted()) {
        clearVoiceTimers();
        return;
      }
      step += 1;
      const t = Math.min(1, step / VOICE_RAMP_STEPS);
      const targetScriptureVol = getEffectiveVolume();
      const targetMokugyoVol = getEffectiveMokugyoVolume();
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

export async function seekScriptureByRatio(ratio: number): Promise<void> {
  const targetSound = activeScriptureSound;
  if (!targetSound || !Number.isFinite(ratio)) return;
  const startSeq = scripturePlaybackSeq;
  try {
    const status = await targetSound.getStatusAsync();
    if (startSeq !== scripturePlaybackSeq || activeScriptureSound !== targetSound) return;
    if (!status.isLoaded || !status.durationMillis || status.durationMillis <= 0) return;
    const clamped = Math.max(0, Math.min(0.96, ratio));
    const targetMs = Math.round(status.durationMillis * clamped);
    await targetSound.setPositionAsync(targetMs);
  } catch {
    // Ignore transient seek failures
  }
}

export async function startLiturgyPlayback(
  items: readonly LiturgyItem[],
  volume?: number,
  onTrackChange?: (trackId: ScriptureTrackId | null) => void,
  options?: {
    mokugyoTempo?: MokugyoTempoId;
    playbackRate?: ScripturePlaybackRate;
    onDownloadProgress?: (pct: number) => void;
    language?: Language;
  }
): Promise<boolean> {
  if (!Array.isArray(items) || items.length === 0) return false;
  const validItems = items.filter(
    (item) => Boolean(item) && typeof item.trackId === 'string' && item.trackId.length > 0
  );
  if (validItems.length === 0) return false;
  liturgyQueue = validItems.map((item) => ({
    trackId: item.trackId,
    remainingPasses: Math.max(1, Number.isFinite(item.targetPasses) ? Math.round(item.targetPasses) : 1),
  }));
  return startScripturePlayback(
    liturgyQueue[0].trackId,
    volume,
    onTrackChange,
    {
      ...options,
      preserveLiturgyQueue: true,
    }
  );
}

export async function stopScripturePlayback(): Promise<void> {
  clearVoiceTimers();
  resetSleepTimerState();
  liturgyQueue = [];
  pausedForVoice = false;
  duckedForVoice = false;
  scripturePlaybackSeq += 1;
  mokugyoSeq += 1;
  advancingMixTrack = false;
  isDucked = false;
  currentModeId = 'none';
  currentActiveTrackId = null;
  lastTrackInfoTrack = null;
  lastTrackInfoPlaying = null;
  mixQueue = [];
  mixHistory = [];
  const listener = activeTrackListener;
  activeTrackListener = null;
  safeInvoke(listener, null);
  safeInvoke(activeTrackInfoListener, null);
  flushCurrentPassTracker();
  const prevVoice = activeScriptureSound;
  const prevMokugyo = activeMokugyoSound;
  activeScriptureSound = null;
  activeMokugyoSound = null;
  await Promise.all([unloadSoundSafely(prevVoice, true), unloadSoundSafely(prevMokugyo, true)]);
}
