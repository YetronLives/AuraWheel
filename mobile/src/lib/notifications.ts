import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const easProjectId = (): string | undefined =>
  Constants.easConfig?.projectId ??
  (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId;

export async function notificationPermissionStatus(): Promise<Notifications.PermissionStatus> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// Returns the Expo push token, or null on simulators, without permission, or
// before the EAS project is configured.
export async function getExpoPushToken(): Promise<string | null> {
  if (!Device.isDevice) return null;
  if ((await notificationPermissionStatus()) !== 'granted') return null;

  const projectId = easProjectId();
  if (!projectId) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Campaura Notifications',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#a855f7',
    });
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

// Daily check-in reminders at each HH:mm, replacing any existing reminders.
export async function scheduleMoodReminders(times: string[], gentle = true): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const time of times) {
    const [hour, minute] = time.split(':').map(Number);
    if (Number.isNaN(hour) || Number.isNaN(minute)) continue;
    await Notifications.scheduleNotificationAsync({
      content: gentle
        ? {
            title: 'Time for a check-in 💜',
            body: 'How are you feeling? Take a moment to check in.',
            data: { screen: 'EmotionWheel' },
          }
        : {
            title: 'Check-in reminder',
            body: 'Log how you feel today.',
            data: { screen: 'EmotionWheel' },
          },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
  }
}

export const scheduleMoodReminder = (time: string, gentle = true) => scheduleMoodReminders([time], gentle);

export async function cancelReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
