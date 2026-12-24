// Sends a push notification for a new announcement or event to its audience.
// Deploy: supabase functions deploy send-push
//
// Called by the database trigger (pg_net) and by the app right after posting,
// so it needs no user token. That is safe because it only ever sends a row
// that was created in the last few minutes and has not been sent yet: the
// push_sent_at claim below lets exactly one caller through.
//
// Optional secret: EXPO_ACCESS_TOKEN (if push security is enabled for the Expo project).

import { createClient } from 'jsr:@supabase/supabase-js@2';

type ItemType = 'announcements' | 'events' | 'messages';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_BATCH_SIZE = 100;
const CLAIM_WINDOW_MINUTES = 15;

const PREFERENCE_COLUMN: Record<Exclude<ItemType, 'messages'>, 'notify_announcements' | 'notify_events'> = {
  announcements: 'notify_announcements',
  events: 'notify_events',
};

interface Item {
  id: string;
  school_id: string;
  created_by: string | null;
  title: string;
  target_audience: 'all' | 'campus' | 'residence_hall' | 'floor' | 'group' | null;
  target_campus_id: string | null;
  target_residence_hall_id: string | null;
  target_floor?: number | null;
  content?: string;
  description?: string | null;
  location_text?: string | null;
  starts_at?: string;
  group_id?: string | null;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  details?: { error?: string };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

function inQuietHours(now: Date, timeZone: string, start: string, end: string): boolean {
  const parts = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0');
  const mins = hour * 60 + minute;
  const [startHour, startMinute] = start.slice(0, 5).split(':').map(Number);
  const [endHour, endMinute] = end.slice(0, 5).split(':').map(Number);
  const startM = startHour * 60 + startMinute;
  const endM = endHour * 60 + endMinute;
  if (startM === endM) return false;
  if (startM < endM) return mins >= startM && mins < endM;
  return mins >= startM || mins < endM;
}

async function sendGroupMessagePush(
  admin: ReturnType<typeof createClient>,
  id: string
): Promise<Response> {
  const cutoff = new Date(Date.now() - CLAIM_WINDOW_MINUTES * 60_000).toISOString();
  const { data: claimed, error: claimError } = await admin
    .from('group_chats')
    .update({ push_sent_at: new Date().toISOString() })
    .eq('id', id)
    .is('push_sent_at', null)
    .gte('created_at', cutoff)
    .select('id, group_id, user_id, message')
    .maybeSingle();
  if (claimError) return json({ error: 'Could not claim item' }, 500);
  if (!claimed?.group_id) return json({ sent: 0, skipped: 'already sent, too old, or not found' });

  const { data: group, error: groupError } = await admin
    .from('study_groups')
    .select('id, name, school_id')
    .eq('id', claimed.group_id)
    .maybeSingle();
  if (groupError || !group) return json({ error: 'Could not load group' }, 500);

  const { data: members, error: memberError } = await admin
    .from('group_members')
    .select('user_id')
    .eq('group_id', group.id);
  if (memberError) return json({ error: 'Could not load group members' }, 500);
  const memberIds = (members ?? []).map((member) => member.user_id).filter((userId) => userId && userId !== claimed.user_id);
  if (!memberIds.length) return json({ sent: 0 });

  const { data: school } = await admin
    .from('schools')
    .select('timezone, quiet_hours_start, quiet_hours_end')
    .eq('id', group.school_id)
    .maybeSingle();
  const quiet =
    school?.quiet_hours_start &&
    school?.quiet_hours_end &&
    inQuietHours(new Date(), school.timezone || 'America/New_York', school.quiet_hours_start, school.quiet_hours_end);

  const optedOut = new Set<string>();
  const allowDuringQuiet = new Set<string>();
  for (let i = 0; i < memberIds.length; i += 500) {
    const slice = memberIds.slice(i, i + 500);
    const { data, error } = await admin
      .from('user_preferences')
      .select('user_id, notify_group_messages, mute_chat_quiet_hours')
      .in('user_id', slice);
    if (error) return json({ error: 'Could not load preferences' }, 500);
    data?.forEach((pref) => {
      if (pref.notify_group_messages === false) optedOut.add(pref.user_id);
      if (pref.mute_chat_quiet_hours === false) allowDuringQuiet.add(pref.user_id);
    });
  }
  const recipients = memberIds.filter((userId) => {
    if (optedOut.has(userId)) return false;
    if (quiet && !allowDuringQuiet.has(userId)) return false;
    return true;
  });
  if (!recipients.length) return json({ sent: 0 });

  const { data: tokens, error: tokenError } = await admin
    .from('user_push_tokens')
    .select('push_token, user_id')
    .in('user_id', recipients)
    .limit(20_000);
  if (tokenError) return json({ error: 'Could not load recipients' }, 500);
  const pushTokens = [
    ...new Set((tokens ?? []).map((row) => row.push_token)),
  ].filter((token) => token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['));
  if (!pushTokens.length) return json({ sent: 0 });

  const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
  const expoToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  if (expoToken) headers.Authorization = `Bearer ${expoToken}`;
  const title = truncate(group.name || 'Group chat', 80);
  const body = truncate(claimed.message ?? 'New message', 180);
  const data = { screen: 'GroupChat', type: 'messages', id: group.id, groupName: group.name };

  let sent = 0;
  const invalidTokens: string[] = [];
  for (let i = 0; i < pushTokens.length; i += EXPO_BATCH_SIZE) {
    const batch = pushTokens.slice(i, i + EXPO_BATCH_SIZE);
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(batch.map((to) => ({ to, title, body, data, sound: 'default' }))),
      });
      if (!res.ok) continue;
      const { data: tickets } = (await res.json()) as { data: ExpoTicket[] };
      tickets.forEach((ticket, index) => {
        if (ticket.status === 'ok') sent += 1;
        else if (ticket.details?.error === 'DeviceNotRegistered') invalidTokens.push(batch[index]);
      });
    } catch (error) {
      console.error('expo push request failed', error instanceof Error ? error.message : error);
    }
  }
  if (invalidTokens.length) {
    await admin.from('user_push_tokens').delete().in('push_token', invalidTokens);
  }
  return json({ sent, recipients: pushTokens.length });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let type: unknown;
  let id: unknown;
  try {
    ({ type, id } = await req.json());
  } catch {
    return json({ error: 'Invalid body' }, 400);
  }
  if (
    (type !== 'announcements' && type !== 'events' && type !== 'messages') ||
    typeof id !== 'string' ||
    !/^[0-9a-f-]{36}$/i.test(id)
  ) {
    return json({ error: 'Invalid body' }, 400);
  }
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  if (type === 'messages') return sendGroupMessagePush(admin, id);
  const itemType = type as Exclude<ItemType, 'messages'>;

  // Claim the row. Only one caller can flip push_sent_at from null.
  const cutoff = new Date(Date.now() - CLAIM_WINDOW_MINUTES * 60_000).toISOString();
  const { data: claimed, error: claimError } = await admin
    .from(itemType)
    .update({ push_sent_at: new Date().toISOString() })
    .eq('id', id)
    .is('push_sent_at', null)
    .gte('created_at', cutoff)
    .select('*')
    .maybeSingle();
  if (claimError) {
    console.error('claim failed', claimError.message);
    return json({ error: 'Could not claim item' }, 500);
  }
  if (!claimed) return json({ sent: 0, skipped: 'already sent, too old, or not found' });
  const item = claimed as Item;

  // Everyone with a device token in the item's audience, except the author.
  let recipients = admin
    .from('user_push_tokens')
    .select('push_token, user_id, users!inner(school_id, campus_id, residence_hall_id, floor)')
    .eq('users.school_id', item.school_id);

  switch (item.target_audience) {
    case 'campus':
      if (!item.target_campus_id) return json({ sent: 0, skipped: 'campus audience without a campus' });
      recipients = recipients.eq('users.campus_id', item.target_campus_id);
      break;
    case 'residence_hall':
      if (!item.target_residence_hall_id) return json({ sent: 0, skipped: 'hall audience without a hall' });
      recipients = recipients.eq('users.residence_hall_id', item.target_residence_hall_id);
      break;
    case 'floor':
      if (!item.target_residence_hall_id) return json({ sent: 0, skipped: 'hall audience without a hall' });
      recipients = recipients.eq('users.residence_hall_id', item.target_residence_hall_id);
      if (item.target_floor != null) recipients = recipients.eq('users.floor', item.target_floor);
      break;
    case 'group': {
      if (!item.group_id) return json({ sent: 0, skipped: 'group audience without a group' });
      const { data: members, error } = await admin.from('group_members').select('user_id').eq('group_id', item.group_id);
      if (error) return json({ error: 'Could not load group members' }, 500);
      const memberIds = (members ?? []).map((m) => m.user_id);
      if (!memberIds.length) return json({ sent: 0 });
      recipients = recipients.in('user_id', memberIds);
      break;
    }
  }
  if (item.created_by) recipients = recipients.neq('user_id', item.created_by);

  const { data: tokens, error: tokenError } = await recipients.limit(20_000);
  if (tokenError) {
    console.error('recipient query failed', tokenError.message);
    return json({ error: 'Could not load recipients' }, 500);
  }
  if (!tokens?.length) return json({ sent: 0 });

  // People without a preferences row get the default (on).
  const userIds = [...new Set(tokens.map((t) => t.user_id))];
  const optedOut = new Set<string>();
  for (let i = 0; i < userIds.length; i += 500) {
    const { data, error } = await admin
      .from('user_preferences')
      .select('user_id')
      .in('user_id', userIds.slice(i, i + 500))
      .eq(PREFERENCE_COLUMN[itemType], false);
    if (error) return json({ error: 'Could not load preferences' }, 500);
    data?.forEach((p) => optedOut.add(p.user_id));
  }
  const pushTokens = [
    ...new Set(tokens.filter((t) => !optedOut.has(t.user_id)).map((t) => t.push_token)),
  ].filter((t) => t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken['));
  if (!pushTokens.length) return json({ sent: 0 });

  let title: string;
  let body: string;
  if (itemType === 'announcements') {
    title = truncate(item.title, 80);
    body = truncate(item.content ?? '', 180);
  } else {
    const { data: school } = await admin.from('schools').select('timezone').eq('id', item.school_id).maybeSingle();
    const when = item.starts_at
      ? new Intl.DateTimeFormat('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          timeZone: school?.timezone || 'America/New_York',
        }).format(new Date(item.starts_at))
      : null;
    title = truncate(`New event: ${item.title}`, 80);
    body = [when, item.location_text].filter(Boolean).join(' · ') || truncate(item.description ?? '', 180);
  }
  const data = { screen: itemType === 'announcements' ? 'Community' : 'Events', type: itemType, id: item.id };

  const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
  const expoToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  if (expoToken) headers.Authorization = `Bearer ${expoToken}`;

  let sent = 0;
  const invalidTokens: string[] = [];
  for (let i = 0; i < pushTokens.length; i += EXPO_BATCH_SIZE) {
    const batch = pushTokens.slice(i, i + EXPO_BATCH_SIZE);
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(batch.map((to) => ({ to, title, body, data, sound: 'default' }))),
      });
      if (!res.ok) {
        console.error('expo push failed', res.status, await res.text());
        continue;
      }
      const { data: tickets } = (await res.json()) as { data: ExpoTicket[] };
      tickets.forEach((ticket, index) => {
        if (ticket.status === 'ok') sent += 1;
        else if (ticket.details?.error === 'DeviceNotRegistered') invalidTokens.push(batch[index]);
      });
    } catch (error) {
      console.error('expo push request failed', error instanceof Error ? error.message : error);
    }
  }

  if (invalidTokens.length) {
    const { error } = await admin.from('user_push_tokens').delete().in('push_token', invalidTokens);
    if (error) console.error('token cleanup failed', error.message);
  }

  return json({ sent, recipients: pushTokens.length });
});
