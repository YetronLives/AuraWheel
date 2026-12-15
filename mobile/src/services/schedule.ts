import { supabase } from './supabase';
import { ClassSchedule } from '../types';

// ---------------------------------------------------------------------------
// Class schedule (personal, per-user). RLS limits rows to the owner.
// ---------------------------------------------------------------------------
export async function fetchClassSchedule(userId: string): Promise<ClassSchedule[]> {
  const { data, error } = await supabase
    .from('class_schedules')
    .select('*')
    .eq('user_id', userId)
    .order('start_time', { ascending: true });
  if (error) throw error;
  return (data as ClassSchedule[]) ?? [];
}

export async function createClass(
  cls: Omit<ClassSchedule, 'id'>
): Promise<ClassSchedule> {
  const { data, error } = await supabase
    .from('class_schedules')
    .insert(cls)
    .select()
    .single();
  if (error) throw error;
  return data as ClassSchedule;
}

export async function updateClass(
  id: string,
  updates: Partial<Omit<ClassSchedule, 'id' | 'user_id'>>
): Promise<ClassSchedule> {
  const { data, error } = await supabase
    .from('class_schedules')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as ClassSchedule;
}

export async function deleteClass(id: string): Promise<void> {
  const { error } = await supabase.from('class_schedules').delete().eq('id', id);
  if (error) throw error;
}
