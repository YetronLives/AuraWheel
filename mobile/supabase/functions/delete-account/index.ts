// Permanently deletes the caller's account (App Store guideline 5.1.1(v)).
// Deploy: supabase functions deploy delete-account
//
// Deleting the auth user cascades to public.users and every personal table
// (mood logs, schedules, tasks, RSVPs, memberships, push tokens, staff notes
// about them). Community content they posted (announcements, events, group
// messages) stays but is no longer linked to them.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const POSTER_BUCKET = 'event-posters';

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Sign in to delete your account.' }, 401);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: authError,
  } = await admin.auth.getUser(authHeader.slice('Bearer '.length));
  if (authError || !user) return json({ error: 'Sign in to delete your account.' }, 401);

  // Remove uploaded posters that no remaining event uses.
  const { data: files } = await admin.storage.from(POSTER_BUCKET).list(user.id, { limit: 1000 });
  if (files?.length) {
    const { data: events } = await admin.from('events').select('image_url').like('image_url', `%/${user.id}/%`);
    const inUse = new Set((events ?? []).map((e) => e.image_url?.split('/').pop()));
    const unused = files.filter((f) => !inUse.has(f.name)).map((f) => `${user.id}/${f.name}`);
    if (unused.length) {
      const { error } = await admin.storage.from(POSTER_BUCKET).remove(unused);
      if (error) console.error('poster cleanup failed', error.message);
    }
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error('delete user failed', error.message);
    return json({ error: "We couldn't delete your account. Please try again or contact support." }, 500);
  }

  return json({ ok: true }, 200);
});
