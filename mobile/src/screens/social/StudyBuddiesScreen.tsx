import React, { useMemo, useState } from 'react';
import { Alert, RefreshControl, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { BookOpen, Building2, Clock, MapPin, Plus, Sparkles, Users } from 'lucide-react-native';

import { Button, Card, GradientBackground, ScreenHeader, StateView } from '../../components';
import { useAppStore } from '../../store';
import { groupStatus, type GroupListItem, useGroups, useJoinGroup, useLeaveGroup } from '../../api/groups';
import { useRoles } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';
import type { GroupType } from '../../types';

type Filter = 'all' | GroupType;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'residence', label: 'Residence' },
  { value: 'study', label: 'Study' },
  { value: 'interest', label: 'Interest' },
];

const TYPE_ICON = { residence: Building2, study: BookOpen, interest: Sparkles } as const;

export function StudyBuddiesScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const { isStaffView } = useRoles();

  const groups = useGroups();
  const join = useJoinGroup();
  const leave = useLeaveGroup();
  const [filter, setFilter] = useState<Filter>('all');

  const sections = useMemo(() => {
    const visible = (groups.data ?? []).filter((g) => filter === 'all' || g.group_type === filter);
    const mine = visible.filter((g) => g.my_role && groupStatus(g) === 'approved');
    const requests = visible.filter((g) => groupStatus(g) !== 'approved');
    const discover = visible.filter((g) => !g.my_role && groupStatus(g) === 'approved');
    return [
      { title: 'Your groups', data: mine },
      { title: isStaffView ? 'Requests' : 'Your requests', data: requests },
      { title: 'Discover', data: discover },
    ].filter((s) => s.data.length > 0);
  }, [groups.data, filter, isStaffView]);

  const handleLeave = (group: GroupListItem) =>
    Alert.alert('Leave group', `Leave ${group.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => leave.mutate(group.id, { onError: (err) => Alert.alert('Could not leave', errorMessage(err)) }),
      },
    ]);

  const handleJoin = (group: GroupListItem) =>
    join.mutate(group.id, { onError: (err) => Alert.alert('Could not join', errorMessage(err)) });

  const renderGroup = ({ item: group }: { item: GroupListItem }) => {
    const status = groupStatus(group);
    const Icon = TYPE_ICON[group.group_type ?? 'study'];
    return (
      <Card variant="default" padding="md" style={styles.groupCard}>
        <View style={styles.groupHeader}>
          <View style={[styles.typeIcon, { backgroundColor: theme.background.secondary }]}>
            <Icon size={18} color={theme.text.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.groupName, { color: theme.text.primary }]}>{group.name}</Text>
            {!!group.major && <Text style={[styles.groupMeta, { color: theme.text.secondary }]}>{group.major}</Text>}
          </View>
          {group.is_official && (
            <View style={[styles.badge, { backgroundColor: theme.text.accent }]}>
              <Text style={styles.badgeText}>Official</Text>
            </View>
          )}
          {status !== 'approved' && (
            <View style={[styles.badge, { backgroundColor: status === 'pending' ? colors.yellow[500] : colors.red[500] }]}>
              <Text style={styles.badgeText}>{status === 'pending' ? 'Pending' : 'Declined'}</Text>
            </View>
          )}
        </View>

        {!!group.description && (
          <Text style={[styles.description, { color: theme.text.secondary }]} numberOfLines={3}>
            {group.description}
          </Text>
        )}

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Users size={14} color={theme.text.accent} />
            <Text style={[styles.statText, { color: theme.text.secondary }]}>
              {group.member_count} member{group.member_count === 1 ? '' : 's'}
            </Text>
          </View>
          {!!group.location && (
            <View style={styles.stat}>
              <MapPin size={14} color={theme.text.accent} />
              <Text style={[styles.statText, { color: theme.text.secondary }]} numberOfLines={1}>
                {group.location}
              </Text>
            </View>
          )}
          {!!group.next_meeting_time && (
            <View style={styles.stat}>
              <Clock size={14} color={theme.text.accent} />
              <Text style={[styles.statText, { color: theme.text.secondary }]}>{group.next_meeting_time}</Text>
            </View>
          )}
        </View>

        {status === 'approved' && (
          <View style={styles.actions}>
            {group.my_role ? (
              <>
                <Button
                  title="Open chat"
                  size="sm"
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('GroupChat', { groupId: group.id, groupName: group.name })}
                />
                {group.my_role !== 'owner' && (
                  <Button title="Leave" size="sm" variant="outline" style={styles.actionButton} onPress={() => handleLeave(group)} />
                )}
              </>
            ) : (
              <Button title="Join" size="sm" style={styles.actionButton} onPress={() => handleJoin(group)} />
            )}
          </View>
        )}
        {status === 'pending' && (
          <Text style={[styles.pendingNote, { color: theme.text.muted }]}>
            {isStaffView ? 'Waiting for review in Group requests.' : 'Staff will review your request soon.'}
          </Text>
        )}
      </Card>
    );
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader
          title="Groups"
          right={
            <TouchableOpacity onPress={() => navigation.navigate('RequestGroup')} accessibilityRole="button" accessibilityLabel="Request a new group">
              <Plus size={24} color={theme.text.accent} />
            </TouchableOpacity>
          }
        />

        <View style={styles.filters}>
          {FILTERS.map((f) => {
            const active = f.value === filter;
            return (
              <TouchableOpacity
                key={f.value}
                onPress={() => setFilter(f.value)}
                style={[styles.filterChip, { backgroundColor: active ? theme.text.accent : theme.background.card }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.filterText, { color: active ? colors.white : theme.text.secondary }]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {groups.isLoading ? (
          <StateView loading />
        ) : groups.isError ? (
          <StateView title="Couldn't load groups" message={errorMessage(groups.error)} actionLabel="Try again" onAction={() => groups.refetch()} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(g) => g.id}
            renderItem={renderGroup}
            renderSectionHeader={({ section }) => (
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>{section.title}</Text>
            )}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={groups.isRefetching} onRefresh={() => void groups.refetch()} />}
            ListEmptyComponent={
              <StateView
                title="No groups yet"
                message="Start one for your floor, your major, or something you love."
                actionLabel="Request a group"
                onAction={() => navigation.navigate('RequestGroup')}
              />
            }
            ListFooterComponent={
              sections.length > 0 ? (
                <TouchableOpacity onPress={() => navigation.navigate('RequestGroup')} accessibilityRole="button">
                  <Card variant="default" padding="lg" style={styles.requestCard}>
                    <Plus size={28} color={theme.text.accent} />
                    <Text style={[styles.requestTitle, { color: theme.text.primary }]}>Request a new group</Text>
                    <Text style={[styles.requestText, { color: theme.text.secondary }]}>
                      Don't see what you're looking for? Staff review new groups before they go live.
                    </Text>
                  </Card>
                </TouchableOpacity>
              ) : undefined
            }
          />
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filters: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  filterChip: { paddingVertical: spacing.xs + 2, paddingHorizontal: spacing.md, borderRadius: borderRadius.pill },
  filterText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: 120, flexGrow: 1 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.md, marginBottom: spacing.sm },
  groupCard: { marginBottom: spacing.md },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  typeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  groupName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  groupMeta: { fontSize: fontSize.sm, marginTop: 2 },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: borderRadius.pill },
  badgeText: { color: colors.white, fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  description: { fontSize: fontSize.sm, lineHeight: 20, marginTop: spacing.sm },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm },
  stat: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, maxWidth: '100%' },
  statText: { fontSize: fontSize.sm },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  actionButton: { flex: 1 },
  pendingNote: { fontSize: fontSize.sm, marginTop: spacing.sm, fontStyle: 'italic' },
  requestCard: { alignItems: 'center', marginTop: spacing.sm },
  requestTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginTop: spacing.sm },
  requestText: { fontSize: fontSize.sm, textAlign: 'center', marginTop: spacing.xs },
});

export default StudyBuddiesScreen;
