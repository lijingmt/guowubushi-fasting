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

export async function pushWidgetAndLiveActivitySnapshot(snapshot: WidgetSnapshot): Promise<void> {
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
    await nativeModule.syncLiveActivity(
      isSingleFast,
      snapshot.mode,
      snapshot.fastStartEpochMs || snapshot.updatedAt,
      snapshot.fastEndEpochMs || snapshot.updatedAt + snapshot.targetDurationHours * 3600000,
      snapshot.targetDurationHours,
      snapshot.stageTitleZh,
      snapshot.stageTitleEn,
      snapshot.shichenZh,
      snapshot.shichenEn,
      snapshot.language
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
    await nativeModule.syncLiveActivity(
      params.active,
      'meditation',
      params.startTimeMs,
      params.endTimeMs,
      params.durationMinutes / 60,
      params.stageTitleZh,
      params.stageTitleEn,
      params.subtitleZh,
      params.subtitleEn,
      params.language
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
    await nativeModule.syncListeningLiveActivity(
      params.active,
      params.trackTitle,
      params.currentLine,
      params.nextLine,
      params.startTimeMs,
      params.endTimeMs,
      params.isPlaying,
      params.language
    );
  } catch {
    // Ignore when Live Activities unavailable
  }
}

export async function drainPendingWidgetActions(): Promise<string[]> {
  if (Platform.OS !== 'ios' || !nativeModule?.drainPendingWidgetActions) return [];
  try {
    const actions = await nativeModule.drainPendingWidgetActions();
    return Array.isArray(actions) ? actions : [];
  } catch {
    return [];
  }
}
