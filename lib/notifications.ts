import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export interface Reminder {
  id: string;
  hour: number;
  minute: number;
  label: string;
  enabled: boolean;
  notificationId?: string;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function scheduleReminder(r: Reminder): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  const ok = await ensurePermission();
  if (!ok) return undefined;
  return Notifications.scheduleNotificationAsync({
    content: { title: 'OpenFitnessPal', body: r.label },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: r.hour,
      minute: r.minute,
    },
  });
}

export async function cancelReminder(notificationId?: string): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // already gone
  }
}
