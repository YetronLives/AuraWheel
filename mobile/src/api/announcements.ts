import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { requestPushFanout } from './push';
import { useCurrentUser } from './profile';
import { useUserId } from '../store';
import type { Announcement, TargetAudience } from '../types';

export const announcementKeys = {
  feed: (schoolId: string | null) => ['announcements', schoolId] as const,
};

const PAGE_SIZE = 10;

// Newest first, one page at a time. RLS limits rows to the reader's audience.
export function useAnnouncementsFeed() {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useInfiniteQuery({
    queryKey: announcementKeys.feed(schoolId),
    queryFn: async ({ pageParam }): Promise<Announcement[]> => {
      let query = supabase
        .from('announcements')
        .select('*')
        .is('cancelled_at', null)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);
      if (pageParam) query = query.lt('created_at', pageParam);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.length === PAGE_SIZE ? lastPage[lastPage.length - 1].created_at : undefined,
    enabled: !!schoolId,
  });
}

export interface NewAnnouncement {
  title: string;
  content: string;
  targetAudience: TargetAudience;
  targetCampusId?: string | null;
  targetResidenceHallId?: string | null;
  targetResidenceHallName?: string | null;
  targetFloor?: number | null;
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewAnnouncement) => {
      const { data, error } = await supabase
        .from('announcements')
        .insert({
          title: input.title.trim(),
          content: input.content.trim(),
          target_audience: input.targetAudience,
          target_campus_id: input.targetCampusId ?? null,
          target_residence_hall_id: input.targetResidenceHallId ?? null,
          target_residence_hall: input.targetResidenceHallName ?? null,
          target_floor: input.targetFloor ?? null,
        })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (announcement) => {
      requestPushFanout('announcements', announcement.id);
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
    },
  });
}

export function useUpdateAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; title: string; content: string }) => {
      const { error } = await supabase
        .from('announcements')
        .update({ title: input.title.trim(), content: input.content.trim() })
        .eq('id', input.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['announcements'] }),
  });
}

export function useCancelAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('announcements')
        .update({ cancelled_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['announcements'] }),
  });
}

export function useMyAnnouncements() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['announcements', 'mine', userId],
    queryFn: async (): Promise<Announcement[]> => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('created_by', userId!)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}
