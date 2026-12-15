import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';
import {
  ResidenceHall,
  CampusPlace,
  CampusResource,
  CampusEvent,
  EventRSVP,
  RsvpStatus,
  ResidentFlag,
  FlagStatus,
  RANote,
  User,
  Campus,
  Announcement,
} from '../types';

// ---------------------------------------------------------------------------
// Residence halls
// ---------------------------------------------------------------------------
export async function fetchResidenceHalls(campus?: Campus): Promise<ResidenceHall[]> {
  let query = supabase.from('residence_halls').select('*').order('name');
  if (campus) query = query.eq('campus', campus);
  const { data, error } = await query;
  if (error) throw error;
  return (data as ResidenceHall[]) ?? [];
}

// ---------------------------------------------------------------------------
// RA verification
// ---------------------------------------------------------------------------
type RedeemResult = { ok: true; user: User } | { ok: false; error: string };

function unwrapRedeem(data: unknown): User {
  const result = data as RedeemResult;
  if (!result.ok) throw new Error(result.error);
  return result.user;
}

export async function redeemRACode(code: string): Promise<User> {
  const { data, error } = await supabase.rpc('redeem_ra_code', { p_code: code.trim() });
  if (error) throw error;
  return unwrapRedeem(data);
}

// Resident enters an RA's personal referral code to link themselves to that RA.
export async function redeemResidentReferral(code: string): Promise<User> {
  const { data, error } = await supabase.rpc('redeem_resident_referral', {
    p_code: code.trim().toUpperCase(),
  });
  if (error) throw error;
  return unwrapRedeem(data);
}

// ---------------------------------------------------------------------------
// Campus places & resources (map)
// ---------------------------------------------------------------------------
export async function fetchCampusPlaces(campus?: Campus): Promise<CampusPlace[]> {
  let query = supabase
    .from('campus_places')
    .select('*')
    .eq('is_active', true)
    .order('name');
  if (campus) query = query.or(`campus.eq.${campus},campus.is.null`);
  const { data, error } = await query;
  if (error) throw error;
  return (data as CampusPlace[]) ?? [];
}

// Creates a new campus place (custom map pin). RLS restricts inserts to
// admins/RAs, so this will fail for regular students by design.
export async function createCampusPlace(
  place: Partial<CampusPlace> & { name: string }
): Promise<CampusPlace> {
  const { data, error } = await supabase
    .from('campus_places')
    .insert(place)
    .select()
    .single();
  if (error) throw error;
  return data as CampusPlace;
}

// ---------------------------------------------------------------------------
// Announcements feed (RLS scopes visibility by audience)
// ---------------------------------------------------------------------------
export async function fetchAnnouncements(limit = 20): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as Announcement[]) ?? [];
}

export async function fetchCampusResources(campus?: Campus): Promise<CampusResource[]> {
  let query = supabase.from('campus_resources').select('*').order('is_emergency', { ascending: false });
  if (campus) query = query.or(`campus.eq.${campus},campus.is.null`);
  const { data, error } = await query;
  if (error) throw error;
  return (data as CampusResource[]) ?? [];
}

// ---------------------------------------------------------------------------
// Events & RSVPs
// ---------------------------------------------------------------------------
export async function fetchUpcomingEvents(): Promise<CampusEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .gte('starts_at', new Date().toISOString())
    .order('starts_at', { ascending: true });
  if (error) throw error;
  return (data as CampusEvent[]) ?? [];
}

export async function fetchMyRSVPs(userId: string): Promise<EventRSVP[]> {
  const { data, error } = await supabase
    .from('event_rsvps')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  return (data as EventRSVP[]) ?? [];
}

export async function setRSVP(
  eventId: string,
  userId: string,
  status: RsvpStatus
): Promise<void> {
  const { error } = await supabase
    .from('event_rsvps')
    .upsert({ event_id: eventId, user_id: userId, status });
  if (error) throw error;
}

export async function cancelRSVP(eventId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('event_rsvps')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function createEvent(
  event: Partial<CampusEvent> & { title: string; starts_at: string; created_by: string }
): Promise<CampusEvent> {
  const { data, error } = await supabase.from('events').insert(event).select().single();
  if (error) throw error;
  return data as CampusEvent;
}

// Uploads a base64-encoded image to the event-posters bucket and returns its
// public URL. `base64` should be the raw base64 string (no data: prefix).
export async function uploadEventPoster(
  userId: string,
  base64: string,
  fileExt = 'jpg'
): Promise<string> {
  const path = `${userId}/${Date.now()}.${fileExt}`;
  const contentType = fileExt === 'png' ? 'image/png' : 'image/jpeg';
  const { error } = await supabase.storage
    .from('event-posters')
    .upload(path, decode(base64), { contentType, upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('event-posters').getPublicUrl(path);
  return data.publicUrl;
}

// ---------------------------------------------------------------------------
// RA monitor / keep-in-touch
// ---------------------------------------------------------------------------
export interface ResidentFlagWithResident extends ResidentFlag {
  resident?: User;
}

export async function fetchResidentFlags(
  status?: FlagStatus
): Promise<ResidentFlagWithResident[]> {
  let query = supabase
    .from('resident_flags')
    .select('*, resident:users!resident_flags_resident_id_fkey(id, name, email, residence_hall, floor, room_number)')
    .order('created_at', { ascending: false });
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  if (error) throw error;
  return (data as ResidentFlagWithResident[]) ?? [];
}

export async function updateFlagStatus(
  flagId: string,
  status: FlagStatus,
  raId?: string
): Promise<void> {
  const update: Record<string, unknown> = { status };
  if (raId) update.ra_id = raId;
  if (status === 'resolved') update.resolved_at = new Date().toISOString();
  const { error } = await supabase.from('resident_flags').update(update).eq('id', flagId);
  if (error) throw error;
}

// Residents visible to the current RA (scoped by RLS to residents linked to
// them via the RA's referral code, i.e. assigned_ra_id = the RA).
export async function fetchMyResidents(): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('id, name, email, role, school, campus, residence_hall, residence_hall_id, floor, room_number, assigned_ra_id, created_at, updated_at')
    .eq('role', 'student')
    .order('name');
  if (error) throw error;
  return (data as User[]) ?? [];
}

export async function fetchRANotes(residentId: string): Promise<RANote[]> {
  const { data, error } = await supabase
    .from('ra_notes')
    .select('*')
    .eq('resident_id', residentId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as RANote[]) ?? [];
}

export async function addRANote(
  residentId: string,
  raId: string,
  note: string
): Promise<RANote> {
  const { data, error } = await supabase
    .from('ra_notes')
    .insert({ resident_id: residentId, ra_id: raId, note })
    .select()
    .single();
  if (error) throw error;
  return data as RANote;
}

// ---------------------------------------------------------------------------
// RA stats (residents-only; RLS scopes every query to the RA's linked residents)
// ---------------------------------------------------------------------------
export interface ResidentMoodTrendPoint {
  date: string;
  avgScore: number | null;
  entries: number;
}

// Average daily mood score across the RA's linked residents over the last N days.
export async function fetchResidentMoodTrend(days = 14): Promise<ResidentMoodTrendPoint[]> {
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  const sinceDate = since.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from('daily_mood_summary')
    .select('summary_date, mood_score')
    .gte('summary_date', sinceDate)
    .order('summary_date', { ascending: true });
  if (error) throw error;

  const rows = (data as { summary_date: string; mood_score: number | null }[]) ?? [];
  const byDate = new Map<string, { sum: number; count: number }>();
  for (const row of rows) {
    if (row.mood_score == null) continue;
    const bucket = byDate.get(row.summary_date) ?? { sum: 0, count: 0 };
    bucket.sum += row.mood_score;
    bucket.count += 1;
    byDate.set(row.summary_date, bucket);
  }

  const points: ResidentMoodTrendPoint[] = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const bucket = byDate.get(key);
    points.push({
      date: key,
      avgScore: bucket ? Math.round(bucket.sum / bucket.count) : null,
      entries: bucket?.count ?? 0,
    });
  }
  return points;
}

export interface ResidentEngagement {
  residentCount: number;
  openAlerts: number;
  checkInsLast7d: number;
  topEmotions: { emotion: string; count: number }[];
}

// Engagement snapshot across the RA's linked residents.
export async function fetchResidentEngagement(): Promise<ResidentEngagement> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sinceIso = sevenDaysAgo.toISOString();

  const [residents, flags, logs] = await Promise.all([
    fetchMyResidents(),
    supabase.from('resident_flags').select('id').eq('status', 'open'),
    supabase
      .from('mood_logs')
      .select('primary_emotion, created_at')
      .gte('created_at', sinceIso),
  ]);

  if (flags.error) throw flags.error;
  if (logs.error) throw logs.error;

  const logRows = (logs.data as { primary_emotion: string | null }[]) ?? [];
  const emotionCounts = new Map<string, number>();
  for (const row of logRows) {
    if (!row.primary_emotion) continue;
    emotionCounts.set(row.primary_emotion, (emotionCounts.get(row.primary_emotion) ?? 0) + 1);
  }
  const topEmotions = Array.from(emotionCounts.entries())
    .map(([emotion, count]) => ({ emotion, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    residentCount: residents.length,
    openAlerts: (flags.data as { id: string }[] | null)?.length ?? 0,
    checkInsLast7d: logRows.length,
    topEmotions,
  };
}
