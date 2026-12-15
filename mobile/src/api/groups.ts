import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from './supabase';
import { useCurrentUser } from './profile';
import { useUserId } from '../store';
import type { GroupMemberRole, GroupStatus, GroupType, StudyGroup } from '../types';

export interface GroupListItem extends StudyGroup {
  member_count: number;
  my_role: GroupMemberRole | null;
}

export const groupKeys = {
  all: ['groups'] as const,
  list: (schoolId: string | null) => ['groups', 'list', schoolId] as const,
};

// Approved groups at the user's school, plus their own requests (staff also see
// every pending request). Counts come from a function so membership stays private.
export function useGroups() {
  const userId = useUserId();
  const schoolId = useCurrentUser()?.school_id ?? null;
  return useQuery({
    queryKey: groupKeys.list(schoolId),
    queryFn: async (): Promise<GroupListItem[]> => {
      const { data: groups, error } = await supabase
        .from('study_groups')
        .select('*')
        .order('is_official', { ascending: false })
        .order('name')
        .limit(200);
      if (error) throw error;
      if (!groups?.length) return [];

      const [counts, mine] = await Promise.all([
        supabase.rpc('get_group_member_counts', { p_group_ids: groups.map((g) => g.id) }),
        supabase.from('group_members').select('group_id, role').eq('user_id', userId!),
      ]);
      if (counts.error) throw counts.error;
      if (mine.error) throw mine.error;

      const countById = new Map((counts.data ?? []).map((c) => [c.group_id, c.member_count]));
      const roleById = new Map((mine.data ?? []).map((m) => [m.group_id, m.role]));
      return groups.map((group) => ({
        ...group,
        member_count: countById.get(group.id) ?? 0,
        my_role: roleById.get(group.id) ?? null,
      }));
    },
    enabled: !!userId && !!schoolId,
  });
}

export const groupStatus = (group: StudyGroup): GroupStatus => group.status as GroupStatus;

function useMembershipMutation(join: boolean) {
  const userId = useUserId();
  const schoolId = useCurrentUser()?.school_id ?? null;
  const queryClient = useQueryClient();
  const key = groupKeys.list(schoolId);
  return useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = join
        ? await supabase.from('group_members').insert({ group_id: groupId, user_id: userId!, role: 'member' })
        : await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId!);
      if (error) throw error;
    },
    onMutate: async (groupId) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<GroupListItem[]>(key);
      queryClient.setQueryData<GroupListItem[]>(key, (groups) =>
        groups?.map((g) =>
          g.id === groupId
            ? {
                ...g,
                my_role: join ? 'member' : null,
                member_count: Math.max(0, g.member_count + (join ? 1 : -1)),
              }
            : g
        )
      );
      return { previous };
    },
    onError: (_error, _groupId, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: groupKeys.all }),
  });
}

export const useJoinGroup = () => useMembershipMutation(true);
export const useLeaveGroup = () => useMembershipMutation(false);

export interface NewGroup {
  name: string;
  description?: string;
  major?: string;
  location: string;
  groupType: GroupType;
  residenceHallId?: string | null;
  isOfficial?: boolean;
}

// Students' groups start as pending requests; staff-created groups are approved
// immediately. The database decides, not the client.
export function useCreateGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewGroup) => {
      const { data, error } = await supabase
        .from('study_groups')
        .insert({
          name: input.name.trim(),
          description: input.description?.trim() || null,
          major: input.major?.trim() || null,
          location: input.location.trim(),
          group_type: input.groupType,
          residence_hall_id: input.residenceHallId ?? null,
          is_official: input.isOfficial ?? false,
        })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKeys.all }),
  });
}

export function useReviewGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ groupId, status }: { groupId: string; status: Exclude<GroupStatus, 'pending'> }) => {
      const { error } = await supabase.from('study_groups').update({ status }).eq('id', groupId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKeys.all }),
  });
}

export function useDeleteGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = await supabase.from('study_groups').delete().eq('id', groupId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKeys.all }),
  });
}
