import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { useNavigation, CommonActions } from '@react-navigation/native';

import { NotificationService } from '../services/notifications';
import { useAuthStore } from '../store';

export function useNotifications() {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  useEffect(() => {
    // Register for push notifications when user is logged in
    if (user) {
      NotificationService.registerForPushNotifications().then((token) => {
        if (token) {
          NotificationService.savePushToken(user.id, token);
        }
      });
    }

    // Listen for notifications when app is foregrounded
    notificationListener.current = NotificationService.addNotificationReceivedListener(
      (notification) => {
        console.log('Notification received:', notification);
      }
    );

    // Listen for user tapping on notification
    responseListener.current = NotificationService.addNotificationResponseListener(
      (response) => {
        const data = response.notification.request.content.data;
        
        // Navigate based on notification data
        if (data?.screen) {
          const screenMap: Record<string, string> = {
            'emotion-wheel': 'MainTabs',
            'resources': 'MainTabs',
            'ai-chat': 'AIAssistant',
            'group-chat': 'StudyBuddies',
          };
          
          const screen = screenMap[data.screen as string];
          if (screen) {
            navigation.dispatch(CommonActions.navigate({ name: screen }));
          }
        }
      }
    );

    return () => {
      if (notificationListener.current) {
        NotificationService.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        NotificationService.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [user, navigation]);

  const scheduleMoodReminder = async (time: string, gentle: boolean) => {
    await NotificationService.cancelAllNotifications();
    return await NotificationService.scheduleMoodReminder(time, gentle);
  };

  const cancelReminders = async () => {
    await NotificationService.cancelAllNotifications();
  };

  return {
    scheduleMoodReminder,
    cancelReminders,
    sendLocalNotification: NotificationService.sendLocalNotification,
  };
}

export default useNotifications;
