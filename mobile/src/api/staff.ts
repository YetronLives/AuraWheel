import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { useUserId } from '../store';
import type {
  DutyShift,
  FlagSeverity,
  FlagStatus,
  MaintenancePriority,
  MaintenanceRequest,
  MaintenanceStatus,
  RANote,
  Recognition,
  RecognitionCategory,
  ResidentFlag,
  RoundsEntry,
  RoundsStatus,
  User,
} from '../types';

export const staffKeys = {
  all: ['staff'] as const,
  stats: ['staff', 'stats'] as const,
  trend: (days: number) => ['staff', 'trend', days] as const,
  residents: ['staff', 'residents'] as const,
  flags: (status: FlagStatus | 'all') => ['staff', 'flags', status] as const,
  notes: (residentId: string) => ['staff', 'notes', residentId] as const,
  shifts: (userId: string | null) => ['staff', 'shifts', userId] as const,
  rounds: (shiftId: string | null) => ['staff', 'rounds', shiftId] as const,
  maintenance: (status: MaintenanceStatus | 'all') => ['staff', 'maintenance', status] as const,
  recognitions: ['staff', 'recognitions'] as const,
};

// ---------------------------------------------------------------------------
// Dashboard numbers (computed in the database, scoped to the caller)
// ---------------------------------------------------------------------------
export interface StaffDashboardStats {
  resident_count: number;
  open_flags: number;
  check_ins_7d: number;
  active_residents_7d: number;
  top_emotions: { emotion: string; count: number }[];
  active_groups: number;
  pending_group_requests: number;
  upcoming_events: number;
  open_maintenance: number;
  announcements_7d: number;
}

export function useStaffDashboardStats(enabled = true) {
  return useQuery({
    queryKey: staffKeys.stats,
    queryFn: async (): Promise<StaffDashboardStats> => {
      const { data, error } = await supabase.rpc('get_staff_dashboard_stats');
      if (error) throw error;
      return data as unknown as StaffDashboardStats;
    },
    enabled,
  });
}

export interface MoodTrendPoint {
  day: string;
  avg_score: number | null;
  entries: number;
}

export function useResidentMoodTrend(days = 14) {
  return useQuery({
    queryKey: staffKeys.trend(days),
    queryFn: async (): Promise<MoodTrendPoint[]> => {
      const { data, error } = await supabase.rpc('get_resident_mood_trend', { p_days: days });
      if (error) throw error;
      return (data ?? []) as MoodTrendPoint[];
    },
  });
}

// ---------------------------------------------------------------------------
// Residents, concerns and notes
// ---------------------------------------------------------------------------
export type ResidentSummary = Pick<
  User,
  'id' | 'name' | 'email' | 'residence_hall' | 'residence_hall_id' | 'floor' | 'room_number' | 'assigned_ra_id'
>;

// RLS returns residents linked to an RA, or the whole school for supervisors.
export function useMyResidents() {
  return useQuery({
    queryKey: staffKeys.residents,
    queryFn: async (): Promise<ResidentSummary[]> => {
      const { data, error } = await supabase
        .from('users')
        .select('id, name, email, residence_hall, residence_hall_id, floor, room_number, assigned_ra_id')
        .eq('role', 'student')
        .order('name')
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export type FlagWithResident = ResidentFlag & {
  resident: Pick<User, 'id' | 'name' | 'residence_hall' | 'floor' | 'room_number'> | null;
};

export function useResidentFlags(status: FlagStatus | 'all' = 'all') {
  return useQuery({
    queryKey: staffKeys.flags(status),
    queryFn: async (): Promise<FlagWithResident[]> => {
      let query = supabase
        .from('resident_flags')
        .select('*, resident:users!resident_flags_resident_id_fkey(id, name, residence_hall, floor, room_number)')
        .order('created_at', { ascending: false })
        .limit(100);
      if (status !== 'all') query = query.eq('status', status);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as FlagWithResident[];
    },
  });
}

function useInvalidateStaff() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: staffKeys.all });
}

export function useUpdateFlagStatus() {
  const userId = useUserId();
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async ({ flagId, status }: { flagId: string; status: FlagStatus }) => {
      const { error } = await supabase
        .from('resident_flags')
        .update({
          status,
          ra_id: userId,
          resolved_at: status === 'resolved' ? new Date().toISOString() : null,
        })
        .eq('id', flagId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useCreateResidentFlag() {
  const userId = useUserId();
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async (flag: { residentId: string; severity: FlagSeverity; note?: string }) => {
      const { error } = await supabase.from('resident_flags').insert({
        resident_id: flag.residentId,
        ra_id: userId,
        severity: flag.severity,
        note: flag.note?.trim() || null,
        source: 'ra_observation',
        status: 'open',
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useRANotes(residentId: string | null) {
  return useQuery({
    queryKey: staffKeys.notes(residentId ?? ''),
    queryFn: async (): Promise<RANote[]> => {
      const { data, error } = await supabase
        .from('ra_notes')
        .select('*')
        .eq('resident_id', residentId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!residentId,
  });
}

export function useAddRANote() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ residentId, note }: { residentId: string; note: string }) => {
      const { error } = await supabase
        .from('ra_notes')
        .insert({ resident_id: residentId, ra_id: userId!, note: note.trim() });
      if (error) throw error;
    },
    onSuccess: (_data, { residentId }) =>
      queryClient.invalidateQueries({ queryKey: staffKeys.notes(residentId) }),
  });
}

// ---------------------------------------------------------------------------
// Duty shifts and rounds
// ---------------------------------------------------------------------------
export function useDutyShifts() {
  const userId = useUserId();
  return useQuery({
    queryKey: staffKeys.shifts(userId),
    queryFn: async (): Promise<DutyShift[]> => {
      const { data, error } = await supabase
        .from('duty_shifts')
        .select('*')
        .eq('staff_id', userId!)
        .order('scheduled_start', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

export const activeShift = (shifts: DutyShift[] | undefined) =>
  shifts?.find((s) => s.status === 'active') ?? null;

// Clock in to a scheduled shift, or start an unscheduled one now.
export function useStartDuty() {
  const userId = useUserId();
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async ({ shiftId, residenceHallId }: { shiftId?: string; residenceHallId?: string | null }) => {
      const now = new Date().toISOString();
      const { error } = shiftId
        ? await supabase.from('duty_shifts').update({ status: 'active', started_at: now }).eq('id', shiftId)
        : await supabase.from('duty_shifts').insert({
            staff_id: userId!,
            residence_hall_id: residenceHallId ?? null,
            status: 'active',
            started_at: now,
          });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useEndDuty() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async (shiftId: string) => {
      const { error } = await supabase
        .from('duty_shifts')
        .update({ status: 'completed', ended_at: new Date().toISOString() })
        .eq('id', shiftId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useRounds(shiftId: string | null) {
  const userId = useUserId();
  return useQuery({
    queryKey: staffKeys.rounds(shiftId),
    queryFn: async (): Promise<RoundsEntry[]> => {
      let query = supabase
        .from('rounds_log')
        .select('*')
        .eq('staff_id', userId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (shiftId) query = query.eq('duty_shift_id', shiftId);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

export function useAddRoundsEntry() {
  const userId = useUserId();
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async (entry: {
      shiftId?: string | null;
      locationText?: string;
      note?: string;
      status: RoundsStatus;
    }) => {
      const { error } = await supabase.from('rounds_log').insert({
        staff_id: userId!,
        duty_shift_id: entry.shiftId ?? null,
        location_text: entry.locationText?.trim() || null,
        note: entry.note?.trim() || null,
        status: entry.status,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Maintenance
// ---------------------------------------------------------------------------
export function useMaintenanceRequests(status: MaintenanceStatus | 'all' = 'all') {
  return useQuery({
    queryKey: staffKeys.maintenance(status),
    queryFn: async (): Promise<MaintenanceRequest[]> => {
      let query = supabase
        .from('maintenance_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (status !== 'all') query = query.eq('status', status);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateMaintenanceRequest() {
  const userId = useUserId();
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async (input: {
      title: string;
      description?: string;
      locationText?: string;
      category?: string;
      priority: MaintenancePriority;
      residenceHallId?: string | null;
    }) => {
      const { error } = await supabase.from('maintenance_requests').insert({
        reported_by: userId!,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        location_text: input.locationText?.trim() || null,
        category: input.category ?? null,
        priority: input.priority,
        residence_hall_id: input.residenceHallId ?? null,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useUpdateMaintenanceStatus() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: MaintenanceStatus }) => {
      const { error } = await supabase
        .from('maintenance_requests')
        .update({ status, resolved_at: status === 'resolved' ? new Date().toISOString() : null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Recognition
// ---------------------------------------------------------------------------
export function useRecognitions() {
  return useQuery({
    queryKey: staffKeys.recognitions,
    queryFn: async (): Promise<Recognition[]> => {
      const { data, error } = await supabase
        .from('recognitions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateRecognition() {
  const userId = useUserId();
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: async (input: {
      message: string;
      category: RecognitionCategory;
      toName?: string;
      toUserId?: string | null;
      isPublic: boolean;
    }) => {
      const { error } = await supabase.from('recognitions').insert({
        from_user: userId!,
        message: input.message.trim(),
        category: input.category,
        to_name: input.toName?.trim() || null,
        to_user: input.toUserId ?? null,
        is_public: input.isPublic,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}
