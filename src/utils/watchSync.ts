import type { ActiveFastingState, FastingTier } from '../types';
import { getChineseShichen, getSundialRhythmState } from './fastingRhythm';

export interface WatchSyncSnapshot {
  updatedAt: number;
  mode: 'eating' | 'fasting';
  cutoffHour: number;
  fastStartEpochMs: number | null;
  fastEndEpochMs: number | null;
  targetDurationHours: number;
  stageTitleZh: string;
  stageTitleEn: string;
  shichenZh: string;
  shichenEn: string;
  currentStreak: number;
  hasCheckedToday: boolean;
  todayWaterMl: number;
  dailyWaterGoalMl: number;
  todayMeditationMinutes: number;
  todayCravingSurvivedCount: number;
  language: string;
  subscriptionTier: 'free' | 'lite' | 'pro';
}

export type WatchActionType =
  | 'start_fasting'
  | 'complete_fasting'
  | 'cancel_fasting'
  | 'daily_checkin'
  | 'add_water'
  | 'record_craving'
  | 'complete_meditation'
  | 'sync_request';

export interface WatchInboundAction {
  actionId: string;
  type: WatchActionType;
  timestamp: number;
  durationHours?: number;
  completed?: boolean;
  amountMl?: number;
  drinkType?: 'water' | 'tea' | 'coffee' | 'electrolyte';
  survived?: boolean;
  durationSec?: number;
  durationMinutes?: number;
  mode?: string;
  hour?: number;
  savedToHealthOnWatch?: boolean;
}

export interface WatchConnectionStatus {
  isSupported: boolean;
  isPaired: boolean;
  isWatchAppInstalled: boolean;
  isReachable: boolean;
}

export function buildWatchSyncSnapshot(params: {
  tier: FastingTier;
  cutoffHour?: number;
  activeFasting: ActiveFastingState | null;
  currentStreak: number;
  hasCheckedToday: boolean;
  todayWaterMl: number;
  dailyWaterGoalMl?: number;
  todayMeditationMinutes: number;
  todayCravingSurvivedCount: number;
  language?: string;
  subscriptionTier?: 'free' | 'lite' | 'pro';
  now?: Date;
}): WatchSyncSnapshot {
  const now = params.now || new Date();
  const rhythm = getSundialRhythmState(now, params.tier, params.activeFasting);
  const shichen = getChineseShichen(now.getHours());

  return {
    updatedAt: now.getTime(),
    mode: rhythm.mode,
    cutoffHour: params.cutoffHour ?? rhythm.tier.cutoffHour,
    fastStartEpochMs: params.activeFasting ? params.activeFasting.startTime : null,
    fastEndEpochMs: params.activeFasting ? params.activeFasting.endTime : null,
    targetDurationHours: params.activeFasting ? params.activeFasting.durationHours : 16,
    stageTitleZh: rhythm.stage.titleZh,
    stageTitleEn: rhythm.stage.titleEn,
    shichenZh: shichen.nameZh,
    shichenEn: shichen.nameEn,
    currentStreak: Math.max(0, Math.round(params.currentStreak)),
    hasCheckedToday: Boolean(params.hasCheckedToday),
    todayWaterMl: Math.max(0, Math.round(params.todayWaterMl)),
    dailyWaterGoalMl: Math.max(500, Math.round(params.dailyWaterGoalMl ?? 1800)),
    todayMeditationMinutes: Math.max(0, Math.round(params.todayMeditationMinutes)),
    todayCravingSurvivedCount: Math.max(0, Math.round(params.todayCravingSurvivedCount)),
    language: params.language || 'zh',
    subscriptionTier: params.subscriptionTier || 'free',
  };
}

export function parseWatchInboundAction(rawJson: string): WatchInboundAction | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<WatchInboundAction>;
    if (!parsed || typeof parsed.type !== 'string') return null;
    return {
      actionId:
        typeof parsed.actionId === 'string' && parsed.actionId.length > 0
          ? parsed.actionId
          : `${parsed.type}_${parsed.timestamp || Date.now()}`,
      type: parsed.type as WatchActionType,
      timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
      durationHours: typeof parsed.durationHours === 'number' ? parsed.durationHours : undefined,
      completed: typeof parsed.completed === 'boolean' ? parsed.completed : undefined,
      amountMl: typeof parsed.amountMl === 'number' ? parsed.amountMl : undefined,
      drinkType: parsed.drinkType,
      survived: typeof parsed.survived === 'boolean' ? parsed.survived : undefined,
      durationSec: typeof parsed.durationSec === 'number' ? parsed.durationSec : undefined,
      durationMinutes: typeof parsed.durationMinutes === 'number' ? parsed.durationMinutes : undefined,
      mode: typeof parsed.mode === 'string' ? parsed.mode : undefined,
      hour: typeof parsed.hour === 'number' ? parsed.hour : undefined,
      savedToHealthOnWatch: typeof parsed.savedToHealthOnWatch === 'boolean' ? parsed.savedToHealthOnWatch : undefined,
    };
  } catch {
    return null;
  }
}

export function filterUnprocessedWatchActions(
  actions: readonly WatchInboundAction[],
  processedIds: Set<string>,
  maxHistory = 200
): WatchInboundAction[] {
  const fresh: WatchInboundAction[] = [];
  for (const action of actions) {
    if (processedIds.has(action.actionId)) continue;
    processedIds.add(action.actionId);
    fresh.push(action);
  }
  if (processedIds.size > maxHistory) {
    const trimmed = Array.from(processedIds).slice(-maxHistory);
    processedIds.clear();
    for (const id of trimmed) processedIds.add(id);
  }
  return fresh;
}
