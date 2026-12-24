import { supabase } from './supabase';
import { signOut } from './auth';
import { AppError } from './errors';

const EXPORT_ROW_LIMIT = 5000;

// Everything stored about the signed-in person, as readable JSON.
export async function exportMyData(userId: string): Promise<string> {
  const own = <T extends string>(table: T, column = 'user_id') =>
    supabase.from(table as never).select('*').eq(column, userId).limit(EXPORT_ROW_LIMIT);

  const [profile, preferences, moods, classes, tasks, rsvps, memberships, messages, chats, posts, quiet, blocks, shoutouts] = await Promise.all([
    supabase.from('users').select('*').eq('id', userId).single(),
    own('user_preferences'),
    own('mood_logs'),
    own('class_schedules'),
    own('tasks'),
    own('event_rsvps'),
    own('group_members'),
    own('group_chats'),
    own('ai_chat_sessions'),
    own('floor_posts', 'author_id'),
    own('quiet_notes', 'author_id'),
    own('user_blocks', 'blocker_id'),
    own('recognitions', 'to_user'),
  ]);

  const results = { profile, preferences, moods, classes, tasks, rsvps, memberships, messages, chats, posts, quiet, blocks, shoutouts };
  const failed = Object.values(results).find((r) => r.error);
  if (failed?.error) throw failed.error;

  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      profile: profile.data,
      preferences: preferences.data,
      mood_check_ins: moods.data,
      class_schedule: classes.data,
      focus_tasks: tasks.data,
      event_rsvps: rsvps.data,
      group_memberships: memberships.data,
      group_messages: messages.data,
      assistant_sessions: chats.data,
      floor_posts: posts.data,
      quiet_notes: quiet.data,
      blocks: blocks.data,
      shoutouts: shoutouts.data,
    },
    null,
    2
  );
}

export async function deleteAccount(): Promise<void> {
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>('delete-account', {
    method: 'POST',
  });
  if (error || !data?.ok) {
    throw new AppError(data?.error ?? "We couldn't delete your account. Check your connection and try again.");
  }
  await signOut();
}
