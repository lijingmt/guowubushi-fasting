import { NativeModules, Platform } from 'react-native';
import type { WidgetSnapshot } from '../utils/widgetSnapshot';

interface GuowuWidgetBridgeNative {
  updateSnapshot(jsonString: string): Promise<boolean>;
  syncLiveActivity(
    active: boolean,
    mode: string,
    startTimeMs: number,
    endTimeMs: number,
    targetHours: number,
    stageTitleZh: string,
    stageTitleEn: string,
    shichenZh: string,
    shichenEn: string,
    language: string
  ): Promise<boolean>;
  syncListeningLiveActivity?(
    active: boolean,
    trackTitle: string,
    currentLine: string,
    nextLine: string,
    startTimeMs: number,
    endTimeMs: number,
    isPlaying: boolean,
    language: string
  ): Promise<boolean>;
  drainPendingWidgetActions?(): Promise<string[]>;
}

interface GuowuAndroidWidgetNative {
  updateSnapshot(jsonString: string): Promise<boolean>;
}

const nativeModule = NativeModules.GuowuWidgetBridge as GuowuWidgetBridgeNative | undefined;
const androidWidgetModule = NativeModules.GuowuAndroidWidget as GuowuAndroidWidgetNative | undefined;

const finiteOr = (val: unknown, fallback: number): number =>
  typeof val === 'number' && Number.isFinite(val) ? val : fallback;

const strOr = (val: unknown, fallback = ''): string => (typeof val === 'string' ? val : fallback);

export async function pushWidgetAndLiveActivitySnapshot(snapshot: WidgetSnapshot): Promise<void> {
  if (!snapshot || typeof snapshot !== 'object') return;
  if (Platform.OS === 'android') {
    if (!androidWidgetModule?.updateSnapshot) return;
    try {
      await androidWidgetModule.updateSnapshot(JSON.stringify(snapshot));
    } catch {
      // Non-fatal on Android devices without widgets pinned
    }
    return;
  }
  if (Platform.OS !== 'ios' || !nativeModule) return;
  try {
    await nativeModule.updateSnapshot(JSON.stringify(snapshot));
  } catch {
    // Non-fatal in simulator or unsupported targets
  }
  try {
    const isSingleFast = Boolean(snapshot.fastStartEpochMs && snapshot.fastEndEpochMs && snapshot.mode === 'fasting');
    const safeUpdatedAt = finiteOr(snapshot.updatedAt, Date.now());
    const safeTargetHours = Math.max(1, Math.min(168, finiteOr(snapshot.targetDurationHours, 16)));
    const safeStartMs = finiteOr(snapshot.fastStartEpochMs, safeUpdatedAt);
    const safeEndMs = Math.max(
      safeStartMs,
      finiteOr(snapshot.fastEndEpochMs, safeStartMs + safeTargetHours * 3600000)
    );
    await nativeModule.syncLiveActivity(
      isSingleFast,
      strOr(snapshot.mode, 'eating'),
      safeStartMs,
      safeEndMs,
      safeTargetHours,
      strOr(snapshot.stageTitleZh),
      strOr(snapshot.stageTitleEn),
      strOr(snapshot.shichenZh),
      strOr(snapshot.shichenEn),
      strOr(snapshot.language, 'zh')
    );
  } catch {
    // Ignore on iOS < 16.2 or when Live Activities are disabled by user
  }
}

export async function syncMeditationLiveActivity(params: {
  active: boolean;
  startTimeMs: number;
  endTimeMs: number;
  durationMinutes: number;
  stageTitleZh: string;
  stageTitleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  language: string;
}): Promise<void> {
  if (Platform.OS !== 'ios' || !nativeModule?.syncLiveActivity) return;
  try {
    const safeStart = finiteOr(params.startTimeMs, Date.now());
    const safeDurMin = Math.max(1, finiteOr(params.durationMinutes, 15));
    const safeEnd = Math.max(safeStart, finiteOr(params.endTimeMs, safeStart + safeDurMin * 60000));
    await nativeModule.syncLiveActivity(
      Boolean(params.active),
      'meditation',
      safeStart,
      safeEnd,
      safeDurMin / 60,
      strOr(params.stageTitleZh),
      strOr(params.stageTitleEn),
      strOr(params.subtitleZh),
      strOr(params.subtitleEn),
      strOr(params.language, 'zh')
    );
  } catch {
    // Ignore when Live Activities unavailable
  }
}

export async function syncListeningLiveActivity(params: {
  active: boolean;
  trackTitle: string;
  currentLine: string;
  nextLine: string;
  startTimeMs: number;
  endTimeMs: number;
  isPlaying: boolean;
  language: string;
}): Promise<void> {
  if (Platform.OS !== 'ios' || !nativeModule?.syncListeningLiveActivity) return;
  try {
    const safeStart = finiteOr(params.startTimeMs, Date.now());
    const safeEnd = Math.max(safeStart, finiteOr(params.endTimeMs, safeStart));
    await nativeModule.syncListeningLiveActivity(
      Boolean(params.active),
      strOr(params.trackTitle),
      strOr(params.currentLine),
      strOr(params.nextLine),
      safeStart,
      safeEnd,
      Boolean(params.isPlaying),
      strOr(params.language, 'zh')
    );
  } catch {
    // Ignore when Live Activities unavailable
  }
}

export async function drainPendingWidgetActions(): Promise<string[]> {
  if (Platform.OS !== 'ios' || !nativeModule?.drainPendingWidgetActions) return [];
  try {
    const actions = await nativeModule.drainPendingWidgetActions();
    return Array.isArray(actions)
      ? actions.filter((a): a is string => typeof a === 'string' && a.length > 0)
      : [];
  } catch {
    return [];
  }
}
