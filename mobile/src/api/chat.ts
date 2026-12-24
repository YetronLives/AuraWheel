import { useEffect } from 'react';
import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { supabase } from './supabase';
import { requestPushFanout } from './push';
import { useUserId } from '../store';
import type { GroupChatMessage } from '../types';

const PAGE_SIZE = 30;

export const chatKeys = {
  messages: (groupId: string) => ['chat', groupId] as const,
};

type MessagePages = InfiniteData<GroupChatMessage[], string | null>;

// Pages are newest first, which is what an inverted FlatList expects.
export function useGroupMessages(groupId: string) {
  return useInfiniteQuery({
    queryKey: chatKeys.messages(groupId),
    queryFn: async ({ pageParam }): Promise<GroupChatMessage[]> => {
      let query = supabase
        .from('group_chats')
        .select('*')
        .eq('group_id', groupId)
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
    staleTime: Infinity,
  });
}

function addNewestMessage(data: MessagePages | undefined, message: GroupChatMessage, replaceId?: string) {
  if (!data) return data;
  const exists = data.pages.some((page) => page.some((m) => m.id === message.id));
  const pages = data.pages.map((page) => page.filter((m) => m.id !== replaceId));
  if (!exists) pages[0] = [message, ...(pages[0] ?? [])];
  return { ...data, pages };
}

// New messages for this group arrive live while the chat is open.
export function useLiveGroupMessages(groupId: string) {
  const queryClient = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel(`group-chat-${groupId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'group_chats', filter: `group_id=eq.${groupId}` },
        (payload) => {
          queryClient.setQueryData<MessagePages>(chatKeys.messages(groupId), (data) =>
            addNewestMessage(data, payload.new as GroupChatMessage)
          );
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [groupId, queryClient]);
}

export function useSendMessage(groupId: string) {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = chatKeys.messages(groupId);
  return useMutation({
    mutationFn: async ({ text }: { text: string; tempId: string }) => {
      const { data, error } = await supabase
        .from('group_chats')
        .insert({ group_id: groupId, message: text.trim() })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onMutate: async ({ text, tempId }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const optimistic: GroupChatMessage = {
        id: tempId,
        group_id: groupId,
        user_id: userId,
        message: text.trim(),
        created_at: new Date().toISOString(),
        push_sent_at: null,
      };
      queryClient.setQueryData<MessagePages>(key, (data) => addNewestMessage(data, optimistic));
    },
    onSuccess: (message, { tempId }) => {
      queryClient.setQueryData<MessagePages>(key, (data) => addNewestMessage(data, message, tempId));
      requestPushFanout('messages', message.id);
    },
    onError: (_error, { tempId }) => {
      queryClient.setQueryData<MessagePages>(key, (data) =>
        data ? { ...data, pages: data.pages.map((page) => page.filter((m) => m.id !== tempId)) } : data
      );
    },
  });
}
