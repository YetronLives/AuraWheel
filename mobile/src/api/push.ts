import { Platform } from 'react-native';

import { supabase } from './supabase';
import { onBeforeSignOut } from './auth';
import { reportError } from './errors';
import { cancelReminders, getExpoPushToken } from '../lib/notifications';

// Saves this device's push token for the signed-in user. Safe to call often.
export async function registerPushToken(userId: string): Promise<void> {
  const token = await getExpoPushToken();
  if (!token) return;
  const { error } = await supabase.from('user_push_tokens').upsert({
    user_id: userId,
    push_token: token,
    platform: Platform.OS,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

// The database also triggers this; send-push sends each item only once.
export function requestPushFanout(type: 'announcements' | 'events' | 'messages', id: string): void {
  supabase.functions
    .invoke('send-push', { body: { type, id } })
    .then(({ error }) => {
      if (error) reportError(error, 'send-push');
    })
    .catch((error) => reportError(error, 'send-push'));
}

onBeforeSignOut(async () => {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (userId) {
    await supabase.from('user_push_tokens').delete().eq('user_id', userId);
  }
  await cancelReminders();
});
