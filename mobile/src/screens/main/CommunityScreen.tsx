import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Calendar, Users, Megaphone, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { fetchUpcomingEvents, fetchAnnouncements } from '../../services/residenceLife';
import {
  fontSize,
  fontWeight,
  spacing,
  borderRadius,
  lightTheme,
  darkTheme,
  colors,
  gradients,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { CampusEvent, Announcement } from '../../types';

export function CommunityScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [evts, anns] = await Promise.all([
        fetchUpcomingEvents(),
        fetchAnnouncements(5),
      ]);
      setEvents(evts.slice(0, 3));
      setAnnouncements(anns);
    } catch (err) {
      console.error('Error loading community data:', err);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

  const shortcuts = [
    {
      title: 'Campus Events',
      description: 'Browse and RSVP to events',
      icon: Calendar,
      onPress: () => navigation.navigate('Events'),
      gradient: darkMode ? gradients.wellness.social.dark : gradients.wellness.social.light,
    },
    {
      title: 'Groups',
      description: 'Find study buddies & interest groups',
      icon: Users,
      onPress: () => navigation.navigate('StudyBuddies'),
      gradient: darkMode ? gradients.wellness.focus.dark : gradients.wellness.focus.light,
    },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.text.accent} />
          }
        >
          <Text style={[styles.title, { color: theme.text.primary }]}>Community</Text>
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            {user?.residence_hall
              ? `What's happening around ${user.residence_hall}`
              : "What's happening around campus"}
          </Text>

          {/* Shortcuts */}
          <View style={styles.shortcutRow}>
            {shortcuts.map((s) => {
              const Icon = s.icon;
              return (
                <TouchableOpacity key={s.title} style={styles.shortcutWrap} onPress={s.onPress}>
                  <Card variant="default" padding="lg" style={styles.shortcutCard}>
                    <LinearGradient colors={s.gradient} style={styles.shortcutIcon}>
                      <Icon size={22} color={colors.white} />
                    </LinearGradient>
                    <Text style={[styles.shortcutTitle, { color: theme.text.primary }]}>{s.title}</Text>
                    <Text style={[styles.shortcutDesc, { color: theme.text.secondary }]}>
                      {s.description}
                    </Text>
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Upcoming events */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Upcoming Events</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Events')}>
              <Text style={[styles.seeAll, { color: theme.text.accent }]}>See all</Text>
            </TouchableOpacity>
          </View>
          {events.length === 0 ? (
            <Card variant="default" padding="lg" style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                No upcoming events yet. Check back soon!
              </Text>
            </Card>
          ) : (
            events.map((event) => (
              <TouchableOpacity key={event.id} onPress={() => navigation.navigate('Events')}>
                <Card variant="default" padding="md" style={styles.eventCard}>
                  <View style={styles.eventRow}>
                    <View style={[styles.eventDate, { backgroundColor: theme.background.card }]}>
                      <Calendar size={18} color={theme.text.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.eventTitle, { color: theme.text.primary }]} numberOfLines={1}>
                        {event.title}
                      </Text>
                      <Text style={[styles.eventMeta, { color: theme.text.secondary }]} numberOfLines={1}>
                        {formatDate(event.starts_at)}
                        {event.location_text ? ` • ${event.location_text}` : ''}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={theme.text.muted} />
                  </View>
                </Card>
              </TouchableOpacity>
            ))
          )}

          {/* Announcements feed */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple, marginTop: spacing.xl }]}>
            Announcements
          </Text>
          {announcements.length === 0 ? (
            <Card variant="default" padding="lg" style={styles.emptyCard}>
              <Megaphone size={28} color={theme.text.muted} />
              <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                No announcements right now.
              </Text>
            </Card>
          ) : (
            announcements.map((a) => (
              <Card key={a.id} variant="default" padding="md" style={styles.announcementCard}>
                <View style={styles.announcementHeader}>
                  <Megaphone size={16} color={theme.text.accent} />
                  <Text style={[styles.announcementTitle, { color: theme.text.primary }]}>
                    {a.title}
                  </Text>
                </View>
                <Text style={[styles.announcementBody, { color: theme.text.secondary }]} numberOfLines={3}>
                  {a.content}
                </Text>
                <Text style={[styles.announcementDate, { color: theme.text.muted }]}>
                  {new Date(a.created_at).toLocaleDateString()}
                </Text>
              </Card>
            ))
          )}
        </ScrollView>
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
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.md },
  seeAll: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  emptyCard: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  eventCard: { marginBottom: spacing.sm },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  eventDate: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  eventTitle: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  eventMeta: { fontSize: fontSize.xs, marginTop: 2 },
  announcementCard: { marginBottom: spacing.sm },
  announcementHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  announcementTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold, flex: 1 },
  announcementBody: { fontSize: fontSize.sm, lineHeight: 20 },
  announcementDate: { fontSize: fontSize.xs, marginTop: spacing.sm },
});

export default CommunityScreen;
