import type { Language } from '../i18n/translations';
import { isChineseLanguage, isTraditionalChineseLanguage } from './date';
import {
  ALL_SCRIPTURE_TRACK_IDS,
  getScriptureMeta,
  getScriptureShortLabel,
  type ScriptureTrackId,
  type ScriptureTradition,
} from './meditationScriptures';

/** Minimum proportion of a track that must be listened to in a pass to count as 1 full completion. */
export const SCRIPTURE_COMPLETION_THRESHOLD = 0.8;

export interface ScriptureTrackStat {
  trackId: ScriptureTrackId;
  completedCount: number;
  totalListenedSeconds: number;
  bestCoveragePct: number;
  lastCoveragePct: number;
  lastCompletedAt?: number;
  lastListenedAt?: number;
}

export type ScriptureListeningStatsMap = Partial<Record<ScriptureTrackId, ScriptureTrackStat>>;

export interface ScripturePassTracker {
  trackId: ScriptureTrackId;
  durationMs: number;
  listenedMs: number;
  lastPositionMs: number;
  creditedInCurrentPass: boolean;
}

export interface ScripturePassEvent {
  trackId: ScriptureTrackId;
  completed: boolean;
  coveragePct: number;
  listenedSeconds: number;
}

export interface ScriptureLeaderboardEntry {
  rank: number;
  trackId: ScriptureTrackId;
  tradition: ScriptureTradition;
  titleZh: string;
  label: string;
  completedCount: number;
  totalListenedMinutes: number;
  totalListenedSeconds: number;
  bestCoveragePct: number;
  lastCoveragePct: number;
  covered: boolean;
  lastCompletedAt?: number;
}

export interface ScriptureListeningSummary {
  totalClassics: number;
  coveredClassics: number;
  coveragePercent: number;
  buddhistCovered: number;
  buddhistTotal: number;
  daoistCovered: number;
  daoistTotal: number;
  totalCompletions: number;
  totalListenedMinutes: number;
  topTrack: ScriptureLeaderboardEntry | null;
  leaderboard: ScriptureLeaderboardEntry[];
}

export function createPassTracker(
  trackId: ScriptureTrackId,
  durationMs: number = 0
): ScripturePassTracker {
  return {
    trackId,
    durationMs: Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 0,
    listenedMs: 0,
    lastPositionMs: 0,
    creditedInCurrentPass: false,
  };
}

/**
 * Advances playback coverage for an active audio track without permitting seek-skipping
 * inflation: each status tick credits at most 2,500ms of continuous forward playback.
 */
export function advancePassTracker(
  tracker: ScripturePassTracker,
  sample: {
    positionMs: number;
    durationMs: number;
    isPlaying: boolean;
    didJustFinish?: boolean;
  }
): {
  tracker: ScripturePassTracker;
  passEvent: ScripturePassEvent | null;
  coveragePct: number;
} {
  const baseDuration = safeNonNeg(tracker?.durationMs);
  const prevLastPos = safeNonNeg(tracker?.lastPositionMs);
  const durationMs =
    Number.isFinite(sample.durationMs) && sample.durationMs > 0
      ? sample.durationMs
      : baseDuration;
  const pos = Number.isFinite(sample.positionMs) && sample.positionMs >= 0 ? sample.positionMs : 0;

  // Detect seamless loop wrap when Expo AV isLooping=true restarts near 0 after passing 70%
  const didWrapLoop =
    durationMs > 5000 &&
    prevLastPos > durationMs * 0.7 &&
    pos < durationMs * 0.25;

  let passEvent: ScripturePassEvent | null = null;
  let listenedMs = safeNonNeg(tracker?.listenedMs);
  let credited = Boolean(tracker?.creditedInCurrentPass);

  if ((didWrapLoop || sample.didJustFinish) && durationMs > 0) {
    const finalListened = sample.didJustFinish && pos >= prevLastPos
      ? listenedMs + Math.min(2500, Math.max(0, pos - prevLastPos))
      : listenedMs;
    const ratio = finalListened / durationMs;
    const pct = Math.min(100, Math.round(ratio * 100));
    passEvent = {
      trackId: tracker.trackId,
      completed: ratio >= SCRIPTURE_COMPLETION_THRESHOLD,
      coveragePct: pct,
      listenedSeconds: Math.round(finalListened / 1000),
    };
    listenedMs = sample.isPlaying ? Math.min(2500, pos) : 0;
    credited = false;
  } else if (sample.isPlaying) {
    const forwardDelta = pos - prevLastPos;
    if (forwardDelta > 0 && forwardDelta <= 2500) {
      listenedMs += forwardDelta;
    }
  }

  const coveragePct =
    durationMs > 0 ? Math.min(100, Math.round((listenedMs / durationMs) * 100)) : 0;

  return {
    tracker: {
      trackId: tracker.trackId,
      durationMs,
      listenedMs,
      lastPositionMs: pos,
      creditedInCurrentPass: credited || (durationMs > 0 && listenedMs / durationMs >= SCRIPTURE_COMPLETION_THRESHOLD),
    },
    passEvent,
    coveragePct,
  };
}

function safeNonNeg(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0;
}

function safePct(n: unknown): number {
  return Math.min(100, Math.round(safeNonNeg(n)));
}

/**
 * Flushes an interrupted/stopped listening pass. Only grants a completion credit
 * if the accumulated continuous listening coverage reached >= 80% of track duration.
 */
export function finalizePassTracker(
  tracker: ScripturePassTracker | null
): ScripturePassEvent | null {
  if (
    !tracker ||
    !Number.isFinite(tracker.durationMs) ||
    !Number.isFinite(tracker.listenedMs) ||
    tracker.durationMs <= 0 ||
    tracker.listenedMs <= 0
  ) {
    return null;
  }
  const ratio = tracker.listenedMs / tracker.durationMs;
  const coveragePct = Math.min(100, Math.round(ratio * 100));
  const listenedSeconds = Math.round(tracker.listenedMs / 1000);
  if (listenedSeconds < 3 && ratio < SCRIPTURE_COMPLETION_THRESHOLD) {
    return null;
  }
  return {
    trackId: tracker.trackId,
    completed: ratio >= SCRIPTURE_COMPLETION_THRESHOLD,
    coveragePct,
    listenedSeconds,
  };
}

export function applyScripturePassResult(
  prev: ScriptureListeningStatsMap,
  event: ScripturePassEvent,
  nowMs: number = Date.now()
): ScriptureListeningStatsMap {
  const safePrev = prev && typeof prev === 'object' && !Array.isArray(prev) ? prev : {};
  const trackIdKey: string | undefined = event?.trackId;
  if (
    !event ||
    typeof trackIdKey !== 'string' ||
    trackIdKey === '__proto__' ||
    trackIdKey === 'constructor' ||
    trackIdKey === 'prototype'
  ) {
    return safePrev;
  }
  const existing = Object.prototype.hasOwnProperty.call(safePrev, event.trackId)
    ? safePrev[event.trackId]
    : undefined;
  const baseStat = existing || {
    trackId: event.trackId,
    completedCount: 0,
    totalListenedSeconds: 0,
    bestCoveragePct: 0,
    lastCoveragePct: 0,
  };

  const completedIncrement = event.completed ? 1 : 0;
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const safeEventSeconds = Math.round(safeNonNeg(event.listenedSeconds));
  const safeEventPct = safePct(event.coveragePct);
  const prevLastCompleted =
    typeof baseStat.lastCompletedAt === 'number' && Number.isFinite(baseStat.lastCompletedAt)
      ? baseStat.lastCompletedAt
      : undefined;
  const nextStat: ScriptureTrackStat = {
    trackId: event.trackId,
    completedCount: safeNonNeg(baseStat.completedCount) + completedIncrement,
    totalListenedSeconds: safeNonNeg(baseStat.totalListenedSeconds) + safeEventSeconds,
    bestCoveragePct: Math.max(safePct(baseStat.bestCoveragePct), safeEventPct),
    lastCoveragePct: safeEventPct,
    lastListenedAt: safeNow,
    lastCompletedAt: event.completed ? safeNow : prevLastCompleted,
  };

  return {
    ...safePrev,
    [event.trackId]: nextStat,
  };
}

export function buildScriptureListeningSummary(
  statsMap: ScriptureListeningStatsMap | undefined | null,
  language: Language = 'zh'
): ScriptureListeningSummary {
  const safeMap = statsMap && typeof statsMap === 'object' && !Array.isArray(statsMap) ? statsMap : {};
  const isZhHant = isTraditionalChineseLanguage(language);
  const isZh = isChineseLanguage(language);

  const rawEntries = ALL_SCRIPTURE_TRACK_IDS.map((trackId) => {
    const meta = getScriptureMeta(trackId);
    const stat = safeMap[trackId];
    const completedCount = safeNonNeg(stat?.completedCount);
    const totalListenedSeconds = safeNonNeg(stat?.totalListenedSeconds);
    const bestCoveragePct = safePct(stat?.bestCoveragePct);
    const lastCoveragePct = safePct(stat?.lastCoveragePct);
    const tradition: ScriptureTradition = meta.tradition || 'buddhist';

    return {
      trackId,
      tradition,
      titleZh: isZhHant ? meta.titleZhHant : meta.titleZh,
      label: isZh
        ? isZhHant
          ? meta.shortZhHant
          : meta.shortZh
        : getScriptureShortLabel(meta, language),
      completedCount,
      totalListenedSeconds,
      totalListenedMinutes: Math.round(totalListenedSeconds / 60),
      bestCoveragePct,
      lastCoveragePct,
      covered: completedCount >= 1,
      lastCompletedAt: stat?.lastCompletedAt,
    };
  });

  rawEntries.sort((a, b) => {
    if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
    if (b.bestCoveragePct !== a.bestCoveragePct) return b.bestCoveragePct - a.bestCoveragePct;
    return b.totalListenedSeconds - a.totalListenedSeconds;
  });

  const leaderboard: ScriptureLeaderboardEntry[] = rawEntries.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  const coveredClassics = leaderboard.filter((e) => e.covered).length;
  const buddhistAll = leaderboard.filter((e) => e.tradition === 'buddhist');
  const daoistAll = leaderboard.filter((e) => e.tradition === 'daoist');
  const totalCompletions = leaderboard.reduce((sum, e) => sum + e.completedCount, 0);
  const totalListenedMinutes = Math.round(
    leaderboard.reduce((sum, e) => sum + e.totalListenedSeconds, 0) / 60
  );
  const topTrack =
    leaderboard.find((e) => e.completedCount > 0 || e.totalListenedSeconds > 0) || null;

  return {
    totalClassics: ALL_SCRIPTURE_TRACK_IDS.length,
    coveredClassics,
    coveragePercent:
      ALL_SCRIPTURE_TRACK_IDS.length > 0
        ? Math.round((coveredClassics / ALL_SCRIPTURE_TRACK_IDS.length) * 100)
        : 0,
    buddhistCovered: buddhistAll.filter((e) => e.covered).length,
    buddhistTotal: buddhistAll.length,
    daoistCovered: daoistAll.filter((e) => e.covered).length,
    daoistTotal: daoistAll.length,
    totalCompletions,
    totalListenedMinutes,
    topTrack,
    leaderboard,
  };
}
