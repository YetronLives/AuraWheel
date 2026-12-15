import React, { useMemo } from 'react';
import { Alert, RefreshControl, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Check, Plus, Trash2, Users, X } from 'lucide-react-native';

import { Card, GradientBackground, ScreenHeader, StateView } from '../../components';
import { useAppStore } from '../../store';
import { groupStatus, type GroupListItem, useDeleteGroup, useGroups, useReviewGroup } from '../../api/groups';
import { useProfiles } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';

const TYPE_LABEL = { residence: 'Residence', study: 'Study', interest: 'Interest' } as const;

const timeAgo = (iso: string | null) => {
  if (!iso) return '';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
};

export function AdminGroupsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const groups = useGroups();
  const review = useReviewGroup();
  const remove = useDeleteGroup();

  const pending = useMemo(() => (groups.data ?? []).filter((g) => groupStatus(g) === 'pending'), [groups.data]);
  const active = useMemo(() => (groups.data ?? []).filter((g) => groupStatus(g) === 'approved'), [groups.data]);
  const requesterIds = useMemo(
    () => [...new Set(pending.map((g) => g.created_by).filter((id): id is string => !!id))],
    [pending]
  );
  const requesters = useProfiles(requesterIds);

  const sections = [
    { title: `Requests (${pending.length})`, data: pending, kind: 'pending' as const },
    { title: `Active groups (${active.length})`, data: active, kind: 'active' as const },
  ].filter((s) => s.data.length > 0);

  const handleReview = (group: GroupListItem, status: 'approved' | 'rejected') => {
    const run = () =>
      review.mutate(
        { groupId: group.id, status },
        { onError: (err) => Alert.alert('Could not update the request', errorMessage(err)) }
      );
    if (status === 'approved') return run();
    Alert.alert('Decline request', `Decline ${group.name}? The requester will see it as declined.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: run },
    ]);
  };

  const handleDelete = (group: GroupListItem) =>
    Alert.alert('Delete group', `Delete ${group.name}? Its members and chat history will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => remove.mutate(group.id, { onError: (err) => Alert.alert('Could not delete', errorMessage(err)) }),
      },
    ]);

  const renderItem = ({ item: group, section }: { item: GroupListItem; section: (typeof sections)[number] }) => {
    const requester = group.created_by ? requesters.data?.get(group.created_by) : null;
    return (
      <Card variant="default" padding="md" style={styles.card}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: theme.text.primary }]}>{group.name}</Text>
            <Text style={[styles.meta, { color: theme.text.secondary }]}>
              {TYPE_LABEL[group.group_type ?? 'study']}
              {group.major ? ` · ${group.major}` : ''}
              {group.location ? ` · ${group.location}` : ''}
            </Text>
            {section.kind === 'pending' ? (
              <Text style={[styles.meta, { color: theme.text.muted }]}>
                Requested by {requester?.name ?? 'a student'}
                {requester?.residence_hall ? ` (${requester.residence_hall})` : ''} · {timeAgo(group.created_at)}
              </Text>
            ) : (
              <View style={styles.memberRow}>
                <Users size={14} color={theme.text.accent} />
                <Text style={[styles.meta, { color: theme.text.secondary }]}>{group.member_count} members</Text>
              </View>
            )}
            {section.kind === 'pending' && !!group.description && (
              <Text style={[styles.description, { color: theme.text.secondary }]}>{group.description}</Text>
            )}
          </View>
          {section.kind === 'pending' ? (
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => handleReview(group, 'approved')}
                style={[styles.actionButton, { backgroundColor: colors.green[100] }]}
                accessibilityRole="button"
                accessibilityLabel={`Approve ${group.name}`}
              >
                <Check size={20} color={colors.green[600]} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleReview(group, 'rejected')}
                style={[styles.actionButton, { backgroundColor: colors.red[100] }]}
                accessibilityRole="button"
                accessibilityLabel={`Decline ${group.name}`}
              >
                <X size={20} color={colors.red[600]} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={() => handleDelete(group)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${group.name}`}>
              <Trash2 size={18} color={theme.text.muted} />
            </TouchableOpacity>
          )}
        </View>
      </Card>
    );
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader
          title="Groups"
          right={
            <TouchableOpacity onPress={() => navigation.navigate('RequestGroup')} accessibilityRole="button" accessibilityLabel="New group">
              <Plus size={24} color={theme.text.accent} />
            </TouchableOpacity>
          }
        />
        {groups.isLoading ? (
          <StateView loading />
        ) : groups.isError ? (
          <StateView title="Couldn't load groups" message={errorMessage(groups.error)} actionLabel="Try again" onAction={() => groups.refetch()} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(g) => g.id}
            renderItem={renderItem}
            renderSectionHeader={({ section }) => (
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>{section.title}</Text>
            )}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={groups.isRefetching} onRefresh={() => void groups.refetch()} />}
            ListEmptyComponent={
              <StateView
                title="No groups yet"
                message="Create official groups for halls and floors, or wait for student requests."
                actionLabel="New group"
                onAction={() => navigation.navigate('RequestGroup')}
              />
            }
          />
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl, flexGrow: 1 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.md, marginBottom: spacing.sm },
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  meta: { fontSize: fontSize.sm, marginTop: 2 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 2 },
  description: { fontSize: fontSize.sm, marginTop: spacing.xs, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  actionButton: { width: 40, height: 40, borderRadius: borderRadius.lg, alignItems: 'center', justifyContent: 'center' },
});

export default AdminGroupsScreen;
