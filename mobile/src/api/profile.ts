import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { AppError } from './errors';
import { useAppStore, useUserId } from '../store';
import type { PublicProfile, TablesUpdate, User, UserPreferences, UserRole } from '../types';

export const profileKeys = {
  me: (userId: string | null) => ['profile', userId] as const,
  preferences: (userId: string | null) => ['preferences', userId] as const,
  profiles: (ids: string[]) => ['profiles', [...ids].sort()] as const,
};

export async function fetchProfile(userId: string): Promise<User> {
  const { data, error } = await supabase.from('users').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
}

export function useProfile() {
  const userId = useUserId();
  return useQuery({
    queryKey: profileKeys.me(userId),
    queryFn: () => fetchProfile(userId!),
    enabled: !!userId,
    staleTime: 5 * 60_000,
  });
}

export function useCurrentUser(): User | null {
  return useProfile().data ?? null;
}

// Fields people may change about themselves. Role, school and RA links change
// only through the database functions below.
export type ProfileUpdate = Pick<
  TablesUpdate<'users'>,
  'name' | 'campus_id' | 'residence_hall_id' | 'residence_hall' | 'floor' | 'room_number' | 'onboarding_completed_at'
>;

export function useUpdateProfile() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (update: ProfileUpdate) => {
      const { data, error } = await supabase
        .from('users')
        .update(update)
        .eq('id', userId!)
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (user) => queryClient.setQueryData(profileKeys.me(user.id), user),
  });
}

// Stored on the server so onboarding is not repeated on a new device.
export function useCompleteOnboarding() {
  const update = useUpdateProfile();
  return {
    ...update,
    complete: () => update.mutateAsync({ onboarding_completed_at: new Date().toISOString() }),
  };
}

export function useSetMySchool() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (schoolId: string) => {
      const { data, error } = await supabase.rpc('set_my_school', { p_school_id: schoolId });
      if (error) throw error;
      return data as User;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(profileKeys.me(user.id), user);
      queryClient.invalidateQueries({ queryKey: ['tenant'] });
    },
  });
}

type RedeemResult = { ok: true; user: User } | { ok: false; error: string };

function unwrapRedeem(data: unknown): User {
  const result = data as RedeemResult;
  if (!result.ok) throw new AppError(result.error);
  return result.user;
}

// A resident enters their RA's personal code to link to that RA and hall.
export function useRedeemResidentReferral() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('redeem_resident_referral', {
        p_code: code.trim().toUpperCase(),
      });
      if (error) throw error;
      return unwrapRedeem(data);
    },
    onSuccess: (user) => queryClient.setQueryData(profileKeys.me(user.id), user),
  });
}

// Staff redeem a one-time invite code issued by their school.
export function useRedeemStaffInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('redeem_ra_code', { p_code: code.trim() });
      if (error) throw error;
      return unwrapRedeem(data);
    },
    onSuccess: (user) => {
      queryClient.setQueryData(profileKeys.me(user.id), user);
      queryClient.invalidateQueries();
    },
  });
}

// Names and roles for people at the caller's school (for chat, recognitions).
export function useProfiles(ids: (string | null | undefined)[]) {
  const unique = Array.from(new Set(ids.filter((id): id is string => !!id)));
  return useQuery({
    queryKey: profileKeys.profiles(unique),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_profiles', { p_ids: unique });
      if (error) throw error;
      return new Map<string, PublicProfile>((data ?? []).map((p) => [p.id, p]));
    },
    enabled: unique.length > 0,
    staleTime: 10 * 60_000,
  });
}

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------
const STAFF_ROLES: UserRole[] = ['admin', 'ra', 'ca', 'cc'];

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  ra: 'RA',
  ca: 'CA',
  cc: 'Community Coordinator',
  admin: 'Admin',
};

export function useRoles() {
  const user = useCurrentUser();
  const viewAsStudent = useAppStore((state) => state.viewAsStudent);
  const role: UserRole = user?.role ?? 'student';
  const isStaff = STAFF_ROLES.includes(role);
  return {
    role,
    roleLabel: ROLE_LABELS[role],
    isStaff,
    // Staff tools are shown unless a staff member is previewing as a student.
    isStaffView: isStaff && !viewAsStudent,
    isAdmin: role === 'admin',
    isRA: role === 'ra',
    isSupervisor: role === 'admin' || role === 'cc',
  };
}

// ---------------------------------------------------------------------------
// Preferences
// ---------------------------------------------------------------------------
export async function fetchPreferences(userId: string): Promise<UserPreferences | null> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function usePreferences() {
  const userId = useUserId();
  return useQuery({
    queryKey: profileKeys.preferences(userId),
    queryFn: () => fetchPreferences(userId!),
    enabled: !!userId,
  });
}

export type PreferencesUpdate = Partial<Omit<UserPreferences, 'user_id'>>;

export function useSavePreferences() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (update: PreferencesUpdate) => {
      const { data, error } = await supabase
        .from('user_preferences')
        .upsert({ ...update, user_id: userId! })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onMutate: async (update) => {
      const key = profileKeys.preferences(userId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<UserPreferences | null>(key);
      if (previous) queryClient.setQueryData(key, { ...previous, ...update });
      return { previous };
    },
    onError: (_error, _update, context) => {
      if (context?.previous) queryClient.setQueryData(profileKeys.preferences(userId), context.previous);
    },
    onSuccess: (prefs) => queryClient.setQueryData(profileKeys.preferences(userId), prefs),
  });
}
