import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';

import { registerPushToken } from '../api/push';
import { reportError } from '../api/errors';
import { useUserId } from '../store';

type NotificationData = { screen?: string; groupId?: string; groupName?: string };

// Saves this device's push token after sign-in and opens the right screen when
// a notification is tapped.
export function useNotifications() {
  const navigation = useNavigation();
  const userId = useUserId();

  useEffect(() => {
    if (!userId) return;
    registerPushToken(userId).catch((error) => reportError(error, 'push-token'));
  }, [userId]);

  useEffect(() => {
    const open = (data: NotificationData | undefined) => {
      switch (data?.screen) {
        case 'EmotionWheel':
          navigation.navigate('EmotionWheel');
          break;
        case 'Events':
          navigation.navigate('Events');
          break;
        case 'Community':
          navigation.navigate('MainTabs', { screen: 'Community' });
          break;
        case 'GroupChat':
          if (data.groupId) {
            navigation.navigate('GroupChat', { groupId: data.groupId, groupName: data.groupName ?? 'Group' });
          }
          break;
      }
    };

    const subscription = Notifications.addNotificationResponseReceivedListener((response) =>
      open(response.notification.request.content.data as NotificationData)
    );
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last.notification.request.content.data as NotificationData);

    return () => subscription.remove();
  }, [navigation]);
}

export default useNotifications;
