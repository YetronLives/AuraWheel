import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { requestPushFanout } from './push';
import { useCurrentUser } from './profile';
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
