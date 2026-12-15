import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { useUserId } from '../store';
import type { ClassSchedule, TablesInsert, TablesUpdate } from '../types';

export const scheduleKeys = {
  classes: (userId: string | null) => ['schedule', userId] as const,
};

export function useClassSchedule() {
  const userId = useUserId();
  return useQuery({
    queryKey: scheduleKeys.classes(userId),
    queryFn: async (): Promise<ClassSchedule[]> => {
      const { data, error } = await supabase
        .from('class_schedules')
        .select('*')
        .eq('user_id', userId!)
        .order('start_time', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

export type NewClass = Omit<TablesInsert<'class_schedules'>, 'id' | 'user_id' | 'created_at'>;

function useInvalidateSchedule() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: scheduleKeys.classes(userId) });
}

// The database generates ids; never send client-made ones.
export function useAddClasses() {
  const userId = useUserId();
  const invalidate = useInvalidateSchedule();
  return useMutation({
    mutationFn: async (classes: NewClass[]) => {
      if (!classes.length) return [];
      const { data, error } = await supabase
        .from('class_schedules')
        .insert(classes.map((cls) => ({ ...cls, user_id: userId! })))
        .select('*');
      if (error) throw error;
      return data ?? [];
    },
    onSuccess: invalidate,
  });
}

export function useUpdateClass() {
  const invalidate = useInvalidateSchedule();
  return useMutation({
    mutationFn: async ({ id, ...update }: TablesUpdate<'class_schedules'> & { id: string }) => {
      const { data, error } = await supabase
        .from('class_schedules')
        .update(update)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteClass() {
  const invalidate = useInvalidateSchedule();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('class_schedules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Classes meeting today, accepting full ("Monday") or short ("Mon") day names.
export function classesToday(classes: ClassSchedule[] | undefined, now = new Date()): ClassSchedule[] {
  const today = DAY_NAMES[now.getDay()].toLowerCase();
  return (classes ?? [])
    .filter((cls) => cls.days.some((day) => today.startsWith(day.toLowerCase().slice(0, 3))))
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
}
