import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { useUserId } from '../store';
import type {
  DailyMoodSummary,
  MonthlyMoodSummary,
  MoodLog,
  Task,
  TaskPriority,
  WeeklyMoodSummary,
} from '../types';

export const wellnessKeys = {
  moods: (userId: string | null) => ['wellness', 'moods', userId] as const,
  summaries: (userId: string | null, range: SummaryRange) => ['wellness', 'summaries', userId, range] as const,
  tasks: (userId: string | null) => ['wellness', 'tasks', userId] as const,
};

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export async function fetchRecentMoods(userId: string, limit = 30): Promise<MoodLog[]> {
  const { data, error } = await supabase
    .from('mood_logs')
    .select('*')
    .eq('user_id', userId)
    .order('logged_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export function useRecentMoods() {
  const userId = useUserId();
  return useQuery({
    queryKey: wellnessKeys.moods(userId),
    queryFn: () => fetchRecentMoods(userId!),
    enabled: !!userId,
  });
}

export function todaysMood(moods: MoodLog[] | undefined): MoodLog | null {
  const today = new Date().toDateString();
  return moods?.find((m) => new Date(m.logged_at ?? m.created_at ?? 0).toDateString() === today) ?? null;
}

export function useLogMood() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      primaryEmotion: string;
      secondaryEmotion: string;
      intensity: number;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('mood_logs')
        .insert({
          user_id: userId!,
          primary_emotion: input.primaryEmotion,
          secondary_emotion: input.secondaryEmotion,
          intensity: input.intensity,
          notes: input.notes?.trim() || null,
          logged_at: new Date().toISOString(),
        })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wellness'] }),
  });
}

// ---------------------------------------------------------------------------
// Summaries (kept current by a database trigger on mood_logs)
// ---------------------------------------------------------------------------
export type SummaryRange = 'week' | 'month' | 'year';

export type MoodSummaries =
  | { range: 'week' | 'month'; days: DailyMoodSummary[]; weeks: WeeklyMoodSummary[] }
  | { range: 'year'; months: MonthlyMoodSummary[] };

export function useMoodSummaries(range: SummaryRange) {
  const userId = useUserId();
  return useQuery({
    queryKey: wellnessKeys.summaries(userId, range),
    queryFn: async (): Promise<MoodSummaries> => {
      const now = new Date();
      if (range === 'year') {
        const { data, error } = await supabase
          .from('monthly_mood_summary')
          .select('*')
          .eq('user_id', userId!)
          .eq('year', now.getFullYear())
          .order('month', { ascending: true });
        if (error) throw error;
        return { range, months: data ?? [] };
      }

      const since = new Date(now);
      since.setDate(now.getDate() - (range === 'week' ? 6 : 29));
      const [days, weeks] = await Promise.all([
        supabase
          .from('daily_mood_summary')
          .select('*')
          .eq('user_id', userId!)
          .gte('summary_date', isoDate(since))
          .order('summary_date', { ascending: true }),
        supabase
          .from('weekly_mood_summary')
          .select('*')
          .eq('user_id', userId!)
          .gte('week_start', isoDate(new Date(since.getTime() - 6 * 86_400_000)))
          .order('week_start', { ascending: true }),
      ]);
      if (days.error) throw days.error;
      if (weeks.error) throw weeks.error;
      return { range, days: days.data ?? [], weeks: weeks.data ?? [] };
    },
    enabled: !!userId,
  });
}

// ---------------------------------------------------------------------------
// Focus Sort tasks
// ---------------------------------------------------------------------------
export function useTasks() {
  const userId = useUserId();
  return useQuery({
    queryKey: wellnessKeys.tasks(userId),
    queryFn: async (): Promise<Task[]> => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId!)
        .order('created_at', { ascending: true })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

function useTaskMutation<TVariables>(
  mutationFn: (userId: string, variables: TVariables) => Promise<unknown>,
  optimistic: (tasks: Task[], variables: TVariables) => Task[]
) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = wellnessKeys.tasks(userId);
  return useMutation({
    mutationFn: (variables: TVariables) => mutationFn(userId!, variables),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Task[]>(key);
      if (previous) queryClient.setQueryData(key, optimistic(previous, variables));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export const useAddTask = () =>
  useTaskMutation(
    async (userId, { text, priority }: { text: string; priority: TaskPriority }) => {
      const { error } = await supabase
        .from('tasks')
        .insert({ user_id: userId, text: text.trim(), priority, completed: false });
      if (error) throw error;
    },
    (tasks, { text, priority }) => [
      ...tasks,
      {
        id: `temp-${Date.now()}`,
        user_id: null,
        text: text.trim(),
        priority,
        completed: false,
        created_at: new Date().toISOString(),
        updated_at: null,
      },
    ]
  );

export const useUpdateTask = () =>
  useTaskMutation(
    async (_userId, { id, ...update }: { id: string; completed?: boolean; priority?: TaskPriority }) => {
      const { error } = await supabase.from('tasks').update(update).eq('id', id);
      if (error) throw error;
    },
    (tasks, { id, ...update }) => tasks.map((t) => (t.id === id ? { ...t, ...update } : t))
  );

export const useDeleteTask = () =>
  useTaskMutation(
    async (_userId, id: string) => {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
    },
    (tasks, id) => tasks.filter((t) => t.id !== id)
  );
