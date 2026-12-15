import { useQuery } from '@tanstack/react-query';

import { supabase } from './supabase';
import { useCurrentUser } from './profile';
import type { Campus, ResidenceHall, School } from '../types';

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export const tenantKeys = {
  schools: ['tenant', 'schools'] as const,
  school: (id: string | null) => ['tenant', 'school', id] as const,
  campuses: (schoolId: string | null) => ['tenant', 'campuses', schoolId] as const,
  halls: (schoolId: string | null) => ['tenant', 'halls', schoolId] as const,
};

const TENANT_STALE_TIME = 60 * 60_000;

// Schools open for sign-up (readable before a school is chosen).
export function useSchools() {
  return useQuery({
    queryKey: tenantKeys.schools,
    queryFn: async (): Promise<School[]> => {
      const { data, error } = await supabase
        .from('schools')
        .select('*')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
    staleTime: TENANT_STALE_TIME,
  });
}

export function useMySchool() {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: tenantKeys.school(schoolId),
    queryFn: async (): Promise<School> => {
      const { data, error } = await supabase.from('schools').select('*').eq('id', schoolId!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
    staleTime: TENANT_STALE_TIME,
  });
}

export function useCampuses() {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: tenantKeys.campuses(schoolId),
    queryFn: async (): Promise<Campus[]> => {
      const { data, error } = await supabase
        .from('campuses')
        .select('*')
        .eq('school_id', schoolId!)
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
    staleTime: TENANT_STALE_TIME,
  });
}

// All halls at the user's school; filter by campus with hallsForCampus.
export function useResidenceHalls() {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: tenantKeys.halls(schoolId),
    queryFn: async (): Promise<ResidenceHall[]> => {
      const { data, error } = await supabase
        .from('residence_halls')
        .select('*')
        .eq('school_id', schoolId!)
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
    staleTime: TENANT_STALE_TIME,
  });
}

export const hallsForCampus = (halls: ResidenceHall[] | undefined, campusId: string | null) =>
  (halls ?? []).filter((hall) => !campusId || hall.campus_id === campusId);

export function campusRegion(campus: Campus | undefined | null): MapRegion | null {
  if (!campus || campus.latitude == null || campus.longitude == null) return null;
  return {
    latitude: campus.latitude,
    longitude: campus.longitude,
    latitudeDelta: campus.latitude_delta,
    longitudeDelta: campus.longitude_delta,
  };
}

// The campus to show by default: the user's own, else the school's first.
export function useDefaultCampus(): Campus | null {
  const campusId = useCurrentUser()?.campus_id ?? null;
  const { data: campuses } = useCampuses();
  if (!campuses?.length) return null;
  return campuses.find((c) => c.id === campusId) ?? campuses[0];
}
