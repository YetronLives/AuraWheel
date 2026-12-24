import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { AppError } from './errors';
import { useCurrentUser } from './profile';
import { useUserId } from '../store';
import type { RecognitionCategory } from '../types';

export const experienceKeys = {
  notes: (schoolId: string | null) => ['hall-notes', schoolId] as const,
  duty: (hallId: string | null) => ['on-duty', hallId] as const,
  posts: (hallId: string | null) => ['floor-posts', hallId] as const,
  quiet: (schoolId: string | null) => ['quiet-hours', schoolId] as const,
  quietNotes: (schoolId: string | null) => ['quiet-notes', schoolId] as const,
  matches: (hallOnly: boolean) => ['study-matches', hallOnly] as const,
  pending: (userId: string | null) => ['shoutouts', 'pending', userId] as const,
  mine: (userId: string | null) => ['shoutouts', 'mine', userId] as const,
};

export function formatClock(value: string): string {
  const [hour, minute] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hour || 0, minute || 0, 0, 0);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

const MOVE_IN_MS = 14 * 24 * 60 * 60 * 1000;

export function moveInOpen(hallSetAt: string | null | undefined, dismissedAt: string | null | undefined): boolean {
  if (!hallSetAt || dismissedAt) return false;
  return Date.now() - new Date(hallSetAt).getTime() < MOVE_IN_MS;
}

export function useHallNotes() {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: experienceKeys.notes(schoolId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hall_notes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
  });
}

export function useCreateHallNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { body: string; residenceHallId: string | null }) => {
      const { error } = await supabase.from('hall_notes').insert({
        body: input.body.trim(),
        residence_hall_id: input.residenceHallId,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['hall-notes'] }),
  });
}

export function useDeleteHallNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hall_notes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['hall-notes'] }),
  });
}

export function useOnDuty() {
  const hallId = useCurrentUser()?.residence_hall_id ?? null;
  return useQuery({
    queryKey: experienceKeys.duty(hallId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('on_duty_for_my_hall');
      if (error) throw error;
      return (data ?? []).map((row) => row.staff_name).filter(Boolean);
    },
    enabled: !!hallId,
  });
}

export function useFloorPosts() {
  const user = useCurrentUser();
  const schoolId = user?.school_id ?? null;
  return useQuery({
    queryKey: experienceKeys.posts(schoolId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('floor_posts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
  });
}

export function useCreateFloorPost() {
  const user = useCurrentUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { body: string; floorOnly: boolean }) => {
      if (!user?.residence_hall_id) throw new AppError('Set your residence hall first.');
      const { error } = await supabase.from('floor_posts').insert({
        body: input.body.trim(),
        residence_hall_id: user.residence_hall_id,
        floor: input.floorOnly ? user.floor : null,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['floor-posts'] }),
  });
}

export function useDeleteFloorPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('floor_posts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['floor-posts'] }),
  });
}

export function useReportFloorPost() {
  return useMutation({
    mutationFn: async (input: { postId: string; reason: string }) => {
      const { error } = await supabase.from('floor_post_reports').insert({
        post_id: input.postId,
        reason: input.reason,
      });
      if (error) throw error;
    },
  });
}

export function useBlockUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (blockedId: string) => {
      const { error } = await supabase.from('user_blocks').insert({ blocked_id: blockedId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['floor-posts'] });
      queryClient.invalidateQueries({ queryKey: ['study-matches'] });
    },
  });
}

export function useQuietHoursOpen() {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: experienceKeys.quiet(schoolId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('within_quiet_hours');
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });
}

export function useSendQuietNote() {
  const user = useCurrentUser();
  return useMutation({
    mutationFn: async (note: string) => {
      if (!user?.residence_hall_id) throw new AppError('This is for residents of a hall.');
      const { error } = await supabase.from('quiet_notes').insert({
        residence_hall_id: user.residence_hall_id,
        floor: user.floor,
        note: note.trim() || null,
      });
      if (error) throw new AppError('Quiet hours are not on right now, so this note was not sent.');
    },
  });
}

export function useQuietNotes() {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: experienceKeys.quietNotes(schoolId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quiet_notes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
  });
}

export function useStudyMatches(hallOnly: boolean) {
  return useQuery({
    queryKey: experienceKeys.matches(hallOnly),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('study_matches', { p_hall_only: hallOnly });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function usePendingShoutouts() {
  const userId = useUserId();
  return useQuery({
    queryKey: experienceKeys.pending(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('pending_shoutouts');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

export function useMyShoutouts() {
  const userId = useUserId();
  return useQuery({
    queryKey: experienceKeys.mine(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recognitions')
        .select('*')
        .eq('to_user', userId!)
        .not('accepted_at', 'is', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

export function useAcceptShoutout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('accept_shoutout', { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shoutouts'] }),
  });
}

export function useDeclineShoutout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('decline_shoutout', { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shoutouts'] }),
  });
}

export function useCreateShoutout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; name: string; message: string; category: RecognitionCategory }) => {
      const { error } = await supabase.rpc('create_shoutout', {
        p_email: input.email.trim(),
        p_name: input.name.trim(),
        p_message: input.message.trim(),
        p_category: input.category,
      });
      if (error) {
        const message = error.message ?? '';
        if (message.includes('No student') || message.includes('Only staff') || message.includes('Write a short')) {
          throw new AppError(message.replace(/^.*ERROR:\s*/, '').split('\n')[0]);
        }
        throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recognitions'] }),
  });
}
