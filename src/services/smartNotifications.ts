import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { isChineseLanguage, isTraditionalChineseLanguage } from '../utils/date';
import {
  planSmartNotifications,
  type SmartNotificationInput,
} from '../utils/smartNotificationPlanner';

export const ANDROID_REMINDER_CHANNEL_ID = 'guowu_reminders';
let configuredAndroidChannelName: string | null = null;

const ANDROID_CHANNEL_NAMES: Record<string, string> = {
  'zh-hant': '過午不食提醒',
  zh: '过午不食提醒',
  en: 'NoonFast Reminders',
  es: 'Recordatorios de NoonFast',
  ja: 'NoonFast リマインダー',
  ko: 'NoonFast 알림',
  fr: 'Rappels NoonFast',
  de: 'NoonFast Erinnerungen',
  pt: 'Lembretes NoonFast',
  it: 'Promemoria NoonFast',
  ru: 'Напоминания NoonFast',
  ar: 'تذكيرات NoonFast',
  hi: 'NoonFast रिमाइंडर',
  th: 'การแจ้งเตือน NoonFast',
  vi: 'Nhắc nhở NoonFast',
  id: 'Pengingat NoonFast',
};

function resolveAndroidChannelName(language?: string): string {
  if (isTraditionalChineseLanguage(language)) return ANDROID_CHANNEL_NAMES['zh-hant'];
  if (isChineseLanguage(language)) return ANDROID_CHANNEL_NAMES.zh;
  const norm = typeof language === 'string' ? language.trim().toLowerCase().replace(/_/g, '-') : '';
  const base = norm.split('-')[0];
  if (base === 'in') return ANDROID_CHANNEL_NAMES.id;
  return ANDROID_CHANNEL_NAMES[base] ?? ANDROID_CHANNEL_NAMES.en;
}

export async function ensureAndroidNotificationChannel(
  language?: string
): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  const name = resolveAndroidChannelName(language);
  if (configuredAndroidChannelName !== name) {
    try {
      await Notifications.setNotificationChannelAsync(ANDROID_REMINDER_CHANNEL_ID, {
        name,
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 200, 150, 200],
        enableVibrate: true,
      });
      configuredAndroidChannelName = name;
    } catch {
      // Fall back cleanly if OS rejects channel update
    }
  }
  return ANDROID_REMINDER_CHANNEL_ID;
}

function clampTriggerTime(hour: number, minute: number): { hour: number; minute: number } {
  return {
    hour: Number.isFinite(hour) ? Math.max(0, Math.min(23, Math.floor(hour))) : 12,
    minute: Number.isFinite(minute) ? Math.max(0, Math.min(59, Math.floor(minute))) : 0,
  };
}

let smartNotifSeq = 0;
let shichenNotifSeq = 0;

/**
 * Syncs local Craving Guard and Streak Rescue notifications via expo-notifications.
 * Never prompts for permission unexpectedly; only schedules if permission is already granted.
 */
export async function syncSmartNotifications(input: SmartNotificationInput): Promise<void> {
  if (Platform.OS === 'web') return;
  const seq = ++smartNotifSeq;

  const plan = planSmartNotifications(input);

  for (const id of plan.cancelIds) {
    if (seq !== smartNotifSeq) return;
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // Ignore if notification ID was not scheduled
    }
  }

  if (seq !== smartNotifSeq || plan.schedule.length === 0) return;

  try {
    const permissions = await Notifications.getPermissionsAsync();
    if (seq !== smartNotifSeq || permissions.status !== 'granted') return;
    const channelId = await ensureAndroidNotificationChannel(input.language);
    if (seq !== smartNotifSeq) return;

    for (const item of plan.schedule) {
      if (seq !== smartNotifSeq) return;
      try {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      } catch {
        // Ignore missing ID before re-scheduling
      }
      if (seq !== smartNotifSeq) return;

      const { hour, minute } = clampTriggerTime(item.hour, item.minute);
      try {
        await Notifications.scheduleNotificationAsync({
          identifier: item.identifier,
          content: {
            title: item.title,
            body: item.body,
            sound: 'default',
            data: item.data,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            ...(channelId ? { channelId } : {}),
          },
        });
      } catch (slotErr) {
        if (__DEV__) {
          console.warn('syncSmartNotifications slot failed:', item.identifier, slotErr);
        }
        continue;
      }
      if (seq !== smartNotifSeq) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {});
        return;
      }
    }
  } catch (error) {
    if (__DEV__) {
      console.warn('syncSmartNotifications failed:', error);
    }
  }
}

const SHICHEN_TODO_NOTIFICATION_SLOTS = [
  'mao_chen',
  'wu_noon',
  'shen_water',
  'you_calm',
  'xu_winddown',
  'hai_sleep',
] as const;

export interface ShichenNotificationPayload {
  id: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
}

/**
 * Schedules daily 12-Shichen wellness to-do reminders. Cancels prior reminders first.
 * When requestPermissionIfNeeded is true (explicit user tap), prompts OS notification permission.
 */
export async function syncShichenTodoNotifications(
  items: readonly ShichenNotificationPayload[],
  enabled: boolean,
  requestPermissionIfNeeded = false,
  language?: string
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const seq = ++shichenNotifSeq;

  for (const slotId of SHICHEN_TODO_NOTIFICATION_SLOTS) {
    if (seq !== shichenNotifSeq) return false;
    try {
      await Notifications.cancelScheduledNotificationAsync(`guowu_shichen_todo_${slotId}`);
    } catch {
      // Ignore unscheduled slot
    }
  }

  if (seq !== shichenNotifSeq || !enabled || items.length === 0) return false;

  try {
    let permissions = await Notifications.getPermissionsAsync();
    if (seq !== shichenNotifSeq) return false;
    if (permissions.status !== 'granted' && requestPermissionIfNeeded) {
      permissions = await Notifications.requestPermissionsAsync();
    }
    if (seq !== shichenNotifSeq || permissions.status !== 'granted') return false;
    const channelId = await ensureAndroidNotificationChannel(language);
    if (seq !== shichenNotifSeq) return false;

    let scheduledCount = 0;
    for (const item of items) {
      if (seq !== shichenNotifSeq) return false;
      const identifier = `guowu_shichen_todo_${item.id}`;
      try {
        await Notifications.cancelScheduledNotificationAsync(identifier);
      } catch {
        // Ignore missing ID before re-scheduling
      }
      if (seq !== shichenNotifSeq) return false;
      const { hour, minute } = clampTriggerTime(item.hour, item.minute);
      try {
        await Notifications.scheduleNotificationAsync({
          identifier,
          content: {
            title: item.title,
            body: item.body,
            sound: 'default',
            data: { kind: 'shichen_todo', slotId: item.id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            ...(channelId ? { channelId } : {}),
          },
        });
        scheduledCount += 1;
      } catch (slotErr) {
        if (__DEV__) {
          console.warn('syncShichenTodoNotifications slot failed:', identifier, slotErr);
        }
        continue;
      }
      if (seq !== shichenNotifSeq) {
        await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => {});
        return false;
      }
    }
    return scheduledCount > 0;
  } catch (error) {
    if (__DEV__) {
      console.warn('syncShichenTodoNotifications failed:', error);
    }
    return false;
  }
}
