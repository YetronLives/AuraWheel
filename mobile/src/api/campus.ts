import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { useCurrentUser } from './profile';
import type { CampusPlace, CampusResource, TablesInsert } from '../types';

export const campusKeys = {
  places: (schoolId: string | null, campusId: string | null) => ['campus', 'places', schoolId, campusId] as const,
  resources: (schoolId: string | null, campusId: string | null) =>
    ['campus', 'resources', schoolId, campusId] as const,
};

// Places on one campus, plus school-wide places with no campus.
export function useCampusPlaces(campusId: string | null) {
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: campusKeys.places(schoolId, campusId),
    queryFn: async (): Promise<CampusPlace[]> => {
      let query = supabase
        .from('campus_places')
        .select('*')
        .eq('is_active', true)
        .order('name')
        .limit(500);
      if (campusId) query = query.or(`campus_id.eq.${campusId},campus_id.is.null`);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
    staleTime: 10 * 60_000,
  });
}

export type NewCampusPlace = Omit<TablesInsert<'campus_places'>, 'school_id' | 'created_by'>;

// Staff only (enforced by RLS).
export function useCreateCampusPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (place: NewCampusPlace) => {
      const { data, error } = await supabase.from('campus_places').insert(place).select('*').single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campus', 'places'] }),
  });
}

// Support resources for the user's campus, emergencies first.
export function useCampusResources() {
  const user = useCurrentUser();
  const schoolId = user?.school_id ?? null;
  const campusId = user?.campus_id ?? null;
  return useQuery({
    queryKey: campusKeys.resources(schoolId, campusId),
    queryFn: async (): Promise<CampusResource[]> => {
      let query = supabase
        .from('campus_resources')
        .select('*')
        .order('is_emergency', { ascending: false })
        .order('title');
      if (campusId) query = query.or(`campus_id.eq.${campusId},campus_id.is.null`);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!schoolId,
    staleTime: 10 * 60_000,
  });
}
