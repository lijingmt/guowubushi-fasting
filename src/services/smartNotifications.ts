import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  planSmartNotifications,
  type SmartNotificationInput,
} from '../utils/smartNotificationPlanner';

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
          hour: item.hour,
          minute: item.minute,
        },
      });
    }
  } catch (error) {
    console.warn('syncSmartNotifications failed:', error);
  }
}
