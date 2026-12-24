import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, Megaphone, Plus, Users } from 'lucide-react-native';

import { Card, GradientBackground, StateView } from '../../components';
import { useAppStore } from '../../store';
import { useCurrentUser, useRoles } from '../../api/profile';
import { useAnnouncementsFeed } from '../../api/announcements';
import { errorMessage } from '../../api/errors';
import { colors, fontSize, fontWeight, gradients, spacing } from '../../constants';
import type { Announcement } from '../../types';
import { useTheme } from '../../hooks/useTheme';

const AUDIENCE_LABELS: Record<string, string> = {
  all: 'Everyone',
  campus: 'Your campus',
  residence_hall: 'Your hall',
  floor: 'Your floor',
  ras: 'Staff',
};

export function CommunityScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = useTheme();
  const user = useCurrentUser();
  const { isStaffView } = useRoles();
  const feed = useAnnouncementsFeed();

  const announcements = feed.data?.pages.flat() ?? [];

  const shortcuts = [
    {
      title: 'Events',
      description: 'Browse and RSVP',
      icon: Calendar,
      onPress: () => navigation.navigate('Events'),
      gradient: darkMode ? gradients.wellness.social.dark : gradients.wellness.social.light,
    },
    {
      title: 'Groups',
      description: 'Study and interest groups',
      icon: Users,
      onPress: () => navigation.navigate('StudyBuddies'),
      gradient: darkMode ? gradients.wellness.focus.dark : gradients.wellness.focus.light,
    },
  ];

  const header = (
    <>
      <Text style={[styles.title, { color: theme.text.primary }]} accessibilityRole="header">
        Community
      </Text>
      <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
        {user?.residence_hall ? `What's happening around ${user.residence_hall}` : "What's happening around campus"}
      </Text>

      <View style={styles.shortcutRow}>
        {shortcuts.map(({ title, description, icon: Icon, onPress, gradient }) => (
          <TouchableOpacity key={title} style={styles.shortcutWrap} onPress={onPress} accessibilityRole="button">
            <Card variant="default" padding="lg" style={styles.shortcutCard}>
              <LinearGradient colors={gradient} style={styles.shortcutIcon}>
                <Icon size={22} color={colors.white} />
              </LinearGradient>
              <Text style={[styles.shortcutTitle, { color: theme.text.primary }]}>{title}</Text>
              <Text style={[styles.shortcutDesc, { color: theme.text.secondary }]}>{description}</Text>
            </Card>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text.purple }]} accessibilityRole="header">
          Announcements
        </Text>
        {isStaffView && (
          <TouchableOpacity
            onPress={() => navigation.navigate('AdminAnnouncements')}
            style={styles.newButton}
            accessibilityRole="button"
            accessibilityLabel="New announcement"
          >
            <Plus size={16} color={theme.text.accent} />
            <Text style={[styles.newText, { color: theme.text.accent }]}>New</Text>
          </TouchableOpacity>
        )}
      </View>
    </>
  );

  const renderItem = ({ item }: { item: Announcement }) => (
    <Card variant="default" padding="md" style={styles.announcementCard}>
      <View style={styles.announcementHeader}>
        <Megaphone size={16} color={theme.text.accent} />
        <Text style={[styles.announcementTitle, { color: theme.text.primary }]}>{item.title}</Text>
      </View>
      <Text style={[styles.announcementBody, { color: theme.text.secondary }]}>{item.content}</Text>
      <Text style={[styles.announcementMeta, { color: theme.text.muted }]}>
        {[
          item.created_at ? new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : null,
          item.target_audience ? AUDIENCE_LABELS[item.target_audience] : null,
          item.target_residence_hall,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
    </Card>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <FlatList
          data={announcements}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={header}
          ListEmptyComponent={
            feed.isLoading ? (
              <StateView loading />
            ) : feed.isError ? (
              <StateView title="Couldn't load announcements" message={errorMessage(feed.error)} actionLabel="Try again" onAction={() => feed.refetch()} />
            ) : (
              <Card variant="default" padding="lg" style={styles.emptyCard}>
                <Megaphone size={28} color={theme.text.muted} />
                <Text style={[styles.emptyText, { color: theme.text.secondary }]}>No announcements right now.</Text>
              </Card>
            )
          }
          ListFooterComponent={feed.isFetchingNextPage ? <ActivityIndicator color={theme.text.accent} style={styles.footer} /> : undefined}
          onEndReached={() => {
            if (feed.hasNextPage && !feed.isFetchingNextPage) feed.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl refreshing={feed.isRefetching} onRefresh={() => void feed.refetch()} tintColor={theme.text.accent} />}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingBottom: 100 },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold },
  subtitle: { fontSize: fontSize.base, marginTop: spacing.xs, marginBottom: spacing.xl },
  shortcutRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl },
  shortcutWrap: { flex: 1 },
  shortcutCard: { alignItems: 'flex-start', gap: spacing.xs },
  shortcutIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  shortcutTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  shortcutDesc: { fontSize: fontSize.xs },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  newButton: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: spacing.xs },
  newText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  emptyCard: { alignItems: 'center', gap: spacing.sm },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  announcementCard: { marginBottom: spacing.sm },
  announcementHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  announcementTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold, flex: 1 },
  announcementBody: { fontSize: fontSize.sm, lineHeight: 20 },
  announcementMeta: { fontSize: fontSize.xs, marginTop: spacing.sm },
  footer: { marginVertical: spacing.lg },
});

export default CommunityScreen;
