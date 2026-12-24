import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decode } from 'base64-arraybuffer';

import { supabase } from './supabase';
import { requestPushFanout } from './push';
import { useCurrentUser } from './profile';
import { useUserId } from '../store';
import type { CampusEvent, RsvpStatus, TablesInsert } from '../types';

export const eventKeys = {
  upcoming: (schoolId: string | null, limit: number) => ['events', 'upcoming', schoolId, limit] as const,
  myRsvps: (userId: string | null) => ['events', 'rsvps', userId] as const,
};

// Upcoming events the user can see (RLS applies the audience rules).
export function useUpcomingEvents(limit = 50) {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: eventKeys.upcoming(schoolId, limit),
    queryFn: async (): Promise<CampusEvent[]> => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .is('cancelled_at', null)
        .gte('starts_at', new Date().toISOString())
        .order('starts_at', { ascending: true })
        .limit(limit);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
  });
}

export function useMyRsvps() {
  const userId = useUserId();
  return useQuery({
    queryKey: eventKeys.myRsvps(userId),
    queryFn: async (): Promise<Record<string, RsvpStatus>> => {
      const { data, error } = await supabase
        .from('event_rsvps')
        .select('event_id, status')
        .eq('user_id', userId!);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.event_id, r.status]));
    },
    enabled: !!userId,
  });
}

// Setting the current status again clears the RSVP.
export function useToggleRsvp() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = eventKeys.myRsvps(userId);
  return useMutation({
    mutationFn: async ({ eventId, status }: { eventId: string; status: RsvpStatus }) => {
      const current = queryClient.getQueryData<Record<string, RsvpStatus>>(key)?.[eventId];
      if (current === status) {
        const { error } = await supabase
          .from('event_rsvps')
          .delete()
          .eq('event_id', eventId)
          .eq('user_id', userId!);
        if (error) throw error;
        return;
      }
      const { error } = await supabase
        .from('event_rsvps')
        .upsert({ event_id: eventId, user_id: userId!, status });
      if (error) throw error;
    },
    onMutate: async ({ eventId, status }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Record<string, RsvpStatus>>(key) ?? {};
      const next = { ...previous };
      if (previous[eventId] === status) delete next[eventId];
      else next[eventId] = status;
      queryClient.setQueryData(key, next);
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

async function uploadEventPoster(userId: string, base64: string, fileExt: 'jpg' | 'png'): Promise<string> {
  // Storage policy only allows uploads into the uploader's own folder.
  const path = `${userId}/${Date.now()}.${fileExt}`;
  const { error } = await supabase.storage
    .from('event-posters')
    .upload(path, decode(base64), { contentType: fileExt === 'png' ? 'image/png' : 'image/jpeg' });
  if (error) throw error;
  return supabase.storage.from('event-posters').getPublicUrl(path).data.publicUrl;
}

export type NewEvent = Omit<TablesInsert<'events'>, 'created_by' | 'school_id' | 'image_url'> & {
  poster?: { base64: string; ext: 'jpg' | 'png' } | null;
};

export function useCreateEvent() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ poster, ...event }: NewEvent) => {
      const image_url = poster ? await uploadEventPoster(userId!, poster.base64, poster.ext) : null;
      const { data, error } = await supabase
        .from('events')
        .insert({ ...event, image_url })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (event) => {
      requestPushFanout('events', event.id);
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useCancelEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('events').update({ cancelled_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; title: string; description: string | null; location_text: string | null }) => {
      const { error } = await supabase
        .from('events')
        .update({
          title: input.title.trim(),
          description: input.description,
          location_text: input.location_text,
        })
        .eq('id', input.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });
}
