import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  planSmartNotifications,
  type SmartNotificationInput,
} from '../utils/smartNotificationPlanner';

function clampTriggerTime(hour: number, minute: number): { hour: number; minute: number } {
  return {
    hour: Number.isFinite(hour) ? Math.max(0, Math.min(23, Math.floor(hour))) : 12,
    minute: Number.isFinite(minute) ? Math.max(0, Math.min(59, Math.floor(minute))) : 0,
  };
}

/**
 * Syncs local Craving Guard and Streak Rescue notifications via expo-notifications.
 * Never prompts for permission unexpectedly; only schedules if permission is already granted.
 */
export async function syncSmartNotifications(input: SmartNotificationInput): Promise<void> {
  if (Platform.OS === 'web') return;

  const plan = planSmartNotifications(input);

  for (const id of plan.cancelIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // Ignore if notification ID was not scheduled
    }
  }

  if (plan.schedule.length === 0) return;

  try {
    const permissions = await Notifications.getPermissionsAsync();
    if (permissions.status !== 'granted') return;

    for (const item of plan.schedule) {
      try {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      } catch {
        // Ignore missing ID before re-scheduling
      }

      const { hour, minute } = clampTriggerTime(item.hour, item.minute);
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
        },
      });
    }
  } catch (error) {
    console.warn('syncSmartNotifications failed:', error);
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
  requestPermissionIfNeeded = false
): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  for (const slotId of SHICHEN_TODO_NOTIFICATION_SLOTS) {
    try {
      await Notifications.cancelScheduledNotificationAsync(`guowu_shichen_todo_${slotId}`);
    } catch {
      // Ignore unscheduled slot
    }
  }

  if (!enabled || items.length === 0) return false;

  try {
    let permissions = await Notifications.getPermissionsAsync();
    if (permissions.status !== 'granted' && requestPermissionIfNeeded) {
      permissions = await Notifications.requestPermissionsAsync();
    }
    if (permissions.status !== 'granted') return false;

    for (const item of items) {
      const identifier = `guowu_shichen_todo_${item.id}`;
      try {
        await Notifications.cancelScheduledNotificationAsync(identifier);
      } catch {
        // Ignore missing ID before re-scheduling
      }
      const { hour, minute } = clampTriggerTime(item.hour, item.minute);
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
        },
      });
    }
    return true;
  } catch (error) {
    console.warn('syncShichenTodoNotifications failed:', error);
    return false;
  }
}
