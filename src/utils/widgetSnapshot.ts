import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ActiveFastingState, FastingTier, ThemeSkinId } from '../types';
import { getChineseShichen, getSundialRhythmState, toZhHantFastingRhythmText } from './fastingRhythm';
import { getSolarTermInfo, toZhHantSolarTermText } from './solarTerm';
import { isTraditionalChineseLanguage } from './date';
import { pushWidgetAndLiveActivitySnapshot } from '../services/widgetBridge';
import { tx } from '../i18n/uiPhrasebook';

const WIDGET_SNAPSHOT_KEY = '@guowu_widget_snapshot';

export interface WidgetSnapshot {
  updatedAt: number;
  tier: FastingTier;
  mode: 'eating' | 'fasting';
  cutoffHour: number;
  countdownMinutes: number;
  fastingElapsedMinutes: number;
  stageId: string;
  stageTitleZh: string;
  stageTitleEn: string;
  shichenZh: string;
  shichenEn: string;
  solarTermZh: string;
  solarTermEn: string;
  solarTermSeal: string;
  solarTermQuoteZh: string;
  solarTermQuoteEn: string;
  fastStartEpochMs: number | null;
  fastEndEpochMs: number | null;
  targetDurationHours: number;
  currentStreak: number;
  hasCheckedToday: boolean;
  todayWaterMl?: number;
  dailyWaterGoalMl?: number;
  language: string;
  themeSkin: ThemeSkinId;
}

/**
 * Persists a lightweight snapshot and pushes it to iOS App Group UserDefaults + WidgetKit + Dynamic Island.
 */
export async function saveWidgetSnapshot(params: {
  tier: FastingTier;
  activeFasting: ActiveFastingState | null;
  currentStreak: number;
  hasCheckedToday: boolean;
  todayWaterMl?: number;
  dailyWaterGoalMl?: number;
  language?: string;
  themeSkin?: ThemeSkinId;
  customWindow?: { cutoffHour?: number; fastingHours?: number };
}): Promise<WidgetSnapshot> {
  const now = new Date();
  const state = getSundialRhythmState(now, params.tier, params.activeFasting, params.customWindow);
  const shichen = getChineseShichen(now.getHours());
  const solarTerm = getSolarTermInfo(now);

  const safeStreak =
    typeof params.currentStreak === 'number' && Number.isFinite(params.currentStreak)
      ? Math.max(0, Math.round(params.currentStreak))
      : 0;
  const safeWater =
    typeof params.todayWaterMl === 'number' && Number.isFinite(params.todayWaterMl)
      ? Math.max(0, Math.round(params.todayWaterMl))
      : undefined;
  const safeWaterGoal =
    typeof params.dailyWaterGoalMl === 'number' && Number.isFinite(params.dailyWaterGoalMl)
      ? Math.max(500, Math.round(params.dailyWaterGoalMl))
      : undefined;

  const lang = params.language || 'zh';
  const isHant = isTraditionalChineseLanguage(lang);

  const snapshot: WidgetSnapshot = {
    updatedAt: now.getTime(),
    tier: state.tier.id,
    mode: state.mode,
    cutoffHour: state.tier.cutoffHour,
    countdownMinutes: state.countdownMinutes,
    fastingElapsedMinutes: state.fastingElapsedMinutes,
    stageId: state.stage.id,
    stageTitleZh: isHant ? toZhHantFastingRhythmText(state.stage.titleZh) : state.stage.titleZh,
    stageTitleEn: tx(lang, state.stage.titleEn),
    shichenZh: isHant ? toZhHantFastingRhythmText(shichen.nameZh) : shichen.nameZh,
    shichenEn: tx(lang, shichen.nameEn),
    solarTermZh: isHant ? toZhHantSolarTermText(solarTerm.nameZh) : solarTerm.nameZh,
    solarTermEn: tx(lang, solarTerm.nameEn),
    solarTermSeal: isHant ? toZhHantSolarTermText(solarTerm.sealText) : solarTerm.sealText,
    solarTermQuoteZh: isHant ? toZhHantSolarTermText(solarTerm.quoteZh) : solarTerm.quoteZh,
    solarTermQuoteEn: tx(lang, solarTerm.quoteEn),
    fastStartEpochMs:
      params.activeFasting && Number.isFinite(params.activeFasting.startTime)
        ? params.activeFasting.startTime
        : null,
    fastEndEpochMs:
      params.activeFasting && Number.isFinite(params.activeFasting.endTime)
        ? params.activeFasting.endTime
        : null,
    targetDurationHours:
      params.activeFasting &&
      Number.isFinite(params.activeFasting.durationHours) &&
      params.activeFasting.durationHours > 0
        ? Math.max(1, Math.min(168, Math.round(params.activeFasting.durationHours)))
        : Math.max(
            12,
            Math.min(48, Math.round(Number.isFinite(state.tier.fastingHours) ? state.tier.fastingHours : 16))
          ),
    currentStreak: safeStreak,
    hasCheckedToday: Boolean(params.hasCheckedToday),
    todayWaterMl: safeWater,
    dailyWaterGoalMl: safeWaterGoal,
    language: lang,
    themeSkin: params.themeSkin || 'bamboo',
  };

  await AsyncStorage.setItem(WIDGET_SNAPSHOT_KEY, JSON.stringify(snapshot)).catch(() => {});
  void pushWidgetAndLiveActivitySnapshot(snapshot);
  return snapshot;
}

export async function getWidgetSnapshot(): Promise<WidgetSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as WidgetSnapshot)
      : null;
  } catch {
    return null;
  }
}
