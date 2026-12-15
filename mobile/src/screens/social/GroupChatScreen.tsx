import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Send, Users } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, ScreenHeader, StateView } from '../../components';
import { useAppStore, useUserId } from '../../store';
import { useGroupMessages, useLiveGroupMessages, useSendMessage } from '../../api/chat';
import { useGroups } from '../../api/groups';
import { useProfiles } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, darkTheme, fontSize, fontWeight, gradients, lightTheme, spacing } from '../../constants';
import type { GroupChatMessage } from '../../types';
import type { RootScreenProps } from '../../navigation/types';

const formatTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';

const dayLabel = (iso: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
};

export function GroupChatScreen({ route }: RootScreenProps<'GroupChat'>) {
  const { groupId, groupName } = route.params;
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;
  const userId = useUserId();

  const messagesQuery = useGroupMessages(groupId);
  useLiveGroupMessages(groupId);
  const send = useSendMessage(groupId);
  const group = useGroups().data?.find((g) => g.id === groupId);

  const messages = useMemo(() => messagesQuery.data?.pages.flat() ?? [], [messagesQuery.data]);
  const senderIds = useMemo(
    () => [...new Set(messages.map((m) => m.user_id).filter((id): id is string => !!id && id !== userId))],
    [messages, userId]
  );
  const profiles = useProfiles(senderIds);

  const [inputText, setInputText] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);

  const handleSend = () => {
    const text = inputText.trim();
    if (!text) return;
    setInputText('');
    setSendError(null);
    send.mutate(
      { text, tempId: `temp-${Date.now()}` },
      {
        onError: (err) => {
          setInputText(text);
          setSendError(errorMessage(err));
        },
      }
    );
  };

  const renderMessage = ({ item, index }: { item: GroupChatMessage; index: number }) => {
    const isOwn = item.user_id === userId;
    // The list is inverted, so the next item is the previous message in time.
    const previous = messages[index + 1];
    const showDay = !previous || dayLabel(previous.created_at) !== dayLabel(item.created_at);
    const showName = !isOwn && (showDay || previous?.user_id !== item.user_id);
    const pending = item.id.startsWith('temp-');
    const name = item.user_id ? profiles.data?.get(item.user_id)?.name : null;

    return (
      <View>
        {showDay && <Text style={[styles.dayLabel, { color: theme.text.muted }]}>{dayLabel(item.created_at)}</Text>}
        <View style={[styles.messageWrapper, isOwn ? styles.ownWrapper : styles.otherWrapper]}>
          {showName && (
            <Text style={[styles.senderName, { color: theme.text.accent }]}>{name ?? 'Former member'}</Text>
          )}
          <View
            style={[
              styles.bubble,
              isOwn ? styles.ownBubble : styles.otherBubble,
              { backgroundColor: isOwn ? theme.text.accent : theme.background.card, opacity: pending ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.messageText, { color: isOwn ? colors.white : theme.text.primary }]}>{item.message}</Text>
            <Text style={[styles.messageTime, { color: isOwn ? 'rgba(255,255,255,0.7)' : theme.text.muted }]}>
              {pending ? 'Sending…' : formatTime(item.created_at)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader
          title={groupName}
          right={
            group ? (
              <View style={styles.memberCount} accessibilityLabel={`${group.member_count} members`}>
                <Users size={14} color={theme.text.secondary} />
                <Text style={[styles.memberText, { color: theme.text.secondary }]}>{group.member_count}</Text>
              </View>
            ) : undefined
          }
        />

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          {messagesQuery.isLoading ? (
            <StateView loading />
          ) : messagesQuery.isError ? (
            <StateView
              title="Couldn't load messages"
              message={errorMessage(messagesQuery.error)}
              actionLabel="Try again"
              onAction={() => messagesQuery.refetch()}
            />
          ) : (
            <FlatList
              inverted
              data={messages}
              keyExtractor={(m) => m.id}
              renderItem={renderMessage}
              contentContainerStyle={styles.messagesContent}
              onEndReached={() => {
                if (messagesQuery.hasNextPage && !messagesQuery.isFetchingNextPage) messagesQuery.fetchNextPage();
              }}
              onEndReachedThreshold={0.3}
              ListFooterComponent={
                messagesQuery.isFetchingNextPage ? <ActivityIndicator color={theme.text.accent} style={styles.olderSpinner} /> : undefined
              }
              ListEmptyComponent={
                <View style={styles.emptyWrapper}>
                  <Text style={[styles.emptyText, { color: theme.text.secondary }]}>No messages yet. Say hi!</Text>
                </View>
              }
              keyboardShouldPersistTaps="handled"
            />
          )}

          {!!sendError && <Text style={[styles.sendError, { color: colors.red[500] }]}>{sendError}</Text>}

          <View style={[styles.inputContainer, { backgroundColor: theme.background.card }]}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Message"
              placeholderTextColor={theme.input.placeholder}
              style={[styles.input, { color: theme.text.primary }]}
              multiline
              maxLength={2000}
              accessibilityLabel="Message"
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim()}
              style={{ opacity: inputText.trim() ? 1 : 0.5 }}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              accessibilityState={{ disabled: !inputText.trim() }}
            >
              <LinearGradient colors={accentGradient} style={styles.sendButton}>
                <Send size={18} color={colors.white} />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  memberCount: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  memberText: { fontSize: fontSize.sm },
  messagesContent: { padding: spacing.lg, flexGrow: 1 },
  dayLabel: { alignSelf: 'center', fontSize: fontSize.xs, marginVertical: spacing.md },
  messageWrapper: { maxWidth: '80%', marginBottom: spacing.sm },
  ownWrapper: { alignSelf: 'flex-end' },
  otherWrapper: { alignSelf: 'flex-start' },
  senderName: { fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs, marginLeft: spacing.sm },
  bubble: { padding: spacing.md, borderRadius: borderRadius.xl },
  ownBubble: { borderBottomRightRadius: borderRadius.sm },
  otherBubble: { borderBottomLeftRadius: borderRadius.sm },
  messageText: { fontSize: fontSize.base, lineHeight: 22 },
  messageTime: { fontSize: fontSize.xs, marginTop: spacing.xs, alignSelf: 'flex-end' },
  olderSpinner: { marginVertical: spacing.md },
  emptyWrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', transform: [{ scaleY: -1 }] },
  emptyText: { fontSize: fontSize.sm },
  sendError: { fontSize: fontSize.sm, textAlign: 'center', marginHorizontal: spacing.lg },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    margin: spacing.md,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  input: { flex: 1, fontSize: fontSize.base, maxHeight: 100, paddingVertical: spacing.sm },
  sendButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});

export default GroupChatScreen;
