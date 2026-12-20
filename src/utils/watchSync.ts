import type { ActiveFastingState, FastingTier } from '../types';
import { getChineseShichen, getSundialRhythmState, toZhHantFastingRhythmText } from './fastingRhythm';
import { isTraditionalChineseLanguage } from './date';
import { tx } from '../i18n/uiPhrasebook';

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

const VALID_WATCH_ACTION_TYPES = new Set<WatchActionType>([
  'start_fasting',
  'complete_fasting',
  'cancel_fasting',
  'daily_checkin',
  'add_water',
  'record_craving',
  'complete_meditation',
  'sync_request',
]);

const VALID_WATCH_DRINK_TYPES = new Set(['water', 'tea', 'coffee', 'electrolyte']);

const safeRound = (v: unknown, min = 0, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.round(v)) : fallback;

const finiteOpt = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;

const boundedOpt = (v: unknown, min: number, max: number): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined;

export function buildWatchSyncSnapshot(params: {
  tier: FastingTier;
  cutoffHour?: number;
  fastingHours?: number;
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
  const validCutoff =
    typeof params.cutoffHour === 'number' &&
    Number.isFinite(params.cutoffHour) &&
    params.cutoffHour >= 11 &&
    params.cutoffHour <= 21
      ? params.cutoffHour
      : null;
  const explicitFastHours =
    typeof params.fastingHours === 'number' &&
    Number.isFinite(params.fastingHours) &&
    params.fastingHours >= 12 &&
    params.fastingHours <= 23
      ? Math.round(params.fastingHours)
      : params.tier === 'omad'
      ? 23
      : undefined;
  const customWindow =
    validCutoff !== null
      ? {
          cutoffHour: validCutoff,
          fastingHours:
            explicitFastHours ?? Math.max(12, Math.min(23, 24 - Math.max(4, validCutoff - 7))),
        }
      : explicitFastHours !== undefined
      ? {
          cutoffHour: 13,
          fastingHours: explicitFastHours,
        }
      : undefined;
  const rhythm = getSundialRhythmState(now, params.tier, params.activeFasting, customWindow);
  const shichen = getChineseShichen(now.getHours());
  const lang = params.language || 'zh';
  const isHant = isTraditionalChineseLanguage(lang);

  return {
    updatedAt: now.getTime(),
    mode: rhythm.mode,
    cutoffHour: validCutoff !== null ? validCutoff : rhythm.tier.cutoffHour,
    fastStartEpochMs: finiteOpt(params.activeFasting?.startTime) ?? null,
    fastEndEpochMs: finiteOpt(params.activeFasting?.endTime) ?? null,
    targetDurationHours: params.activeFasting
      ? Math.min(168, safeRound(params.activeFasting.durationHours, 1, 16))
      : Math.min(48, safeRound(rhythm.tier.fastingHours, 12, 16)),
    stageTitleZh: isHant ? toZhHantFastingRhythmText(rhythm.stage.titleZh) : rhythm.stage.titleZh,
    stageTitleEn: tx(lang, rhythm.stage.titleEn),
    shichenZh: isHant ? toZhHantFastingRhythmText(shichen.nameZh) : shichen.nameZh,
    shichenEn: tx(lang, shichen.nameEn),
    currentStreak: safeRound(params.currentStreak, 0, 0),
    hasCheckedToday: Boolean(params.hasCheckedToday),
    todayWaterMl: safeRound(params.todayWaterMl, 0, 0),
    dailyWaterGoalMl: safeRound(params.dailyWaterGoalMl, 500, 1800),
    todayMeditationMinutes: safeRound(params.todayMeditationMinutes, 0, 0),
    todayCravingSurvivedCount: safeRound(params.todayCravingSurvivedCount, 0, 0),
    language: lang,
    subscriptionTier: params.subscriptionTier || 'free',
  };
}

export function parseWatchInboundAction(rawJson: string): WatchInboundAction | null {
  try {
    const rawParsed = JSON.parse(rawJson) as unknown;
    if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) return null;
    const parsed = rawParsed as Partial<WatchInboundAction>;
    if (typeof parsed.type !== 'string' || !VALID_WATCH_ACTION_TYPES.has(parsed.type as WatchActionType)) {
      return null;
    }
    const safeTimestamp = finiteOpt(parsed.timestamp) ?? Date.now();
    const trimmedActionId = typeof parsed.actionId === 'string' ? parsed.actionId.trim().slice(0, 128) : '';
    const trimmedMode = typeof parsed.mode === 'string' ? parsed.mode.trim().slice(0, 64) : '';
    return {
      actionId: trimmedActionId || `${parsed.type}_${safeTimestamp}`,
      type: parsed.type as WatchActionType,
      timestamp: safeTimestamp,
      durationHours: boundedOpt(parsed.durationHours, 1, 168),
      completed: typeof parsed.completed === 'boolean' ? parsed.completed : undefined,
      amountMl: boundedOpt(parsed.amountMl, 1, 5000),
      drinkType:
        typeof parsed.drinkType === 'string' && VALID_WATCH_DRINK_TYPES.has(parsed.drinkType)
          ? (parsed.drinkType as WatchInboundAction['drinkType'])
          : undefined,
      survived: typeof parsed.survived === 'boolean' ? parsed.survived : undefined,
      durationSec: boundedOpt(parsed.durationSec, 0, 86400),
      durationMinutes: boundedOpt(parsed.durationMinutes, 1, 720),
      mode: trimmedMode || undefined,
      hour:
        typeof parsed.hour === 'number' && Number.isFinite(parsed.hour)
          ? ((Math.floor(parsed.hour) % 24) + 24) % 24
          : undefined,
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
  if (!Array.isArray(actions)) return [];
  const safeMaxHistory = Number.isFinite(maxHistory) && maxHistory >= 1 ? Math.floor(maxHistory) : 200;
  const fresh: WatchInboundAction[] = [];
  for (const action of actions) {
    if (!action || typeof action.actionId !== 'string' || !action.actionId) continue;
    if (processedIds.has(action.actionId)) continue;
    processedIds.add(action.actionId);
    fresh.push(action);
  }
  if (processedIds.size > safeMaxHistory) {
    const trimmed = Array.from(processedIds).slice(-safeMaxHistory);
    processedIds.clear();
    for (const id of trimmed) processedIds.add(id);
  }
  return fresh;
}
