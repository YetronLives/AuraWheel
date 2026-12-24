import React, { useState } from 'react';
import { Alert, Image, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Activity,
  AlertTriangle,
  Building,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Heart,
  Megaphone,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react-native';

import { Button, Card, GradientBackground, SchoolBadge, SchoolWatermark, formatClassTime } from '../../components';
import { useCurrentUser, usePreferences, useProfiles, useRoles, useSavePreferences } from '../../api/profile';
import { useMySchool } from '../../api/tenant';
import { useAnnouncementsFeed } from '../../api/announcements';
import { useUpcomingEvents } from '../../api/events';
import { classesToday, useClassSchedule } from '../../api/schedule';
import { todaysMood, useRecentMoods } from '../../api/wellness';
import { useStaffDashboardStats } from '../../api/staff';
import {
  formatClock,
  moveInOpen,
  useHallNotes,
  useOnDuty,
  usePendingShoutouts,
  useQuietHoursOpen,
  useSendQuietNote,
} from '../../api/experience';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, fontSize, fontWeight, spacing } from '../../constants';
import { useTheme } from '../../hooks/useTheme';

const MOVE_IN_STEPS = [
  { id: 'ra', label: 'Find your RA' },
  { id: 'laundry', label: 'Find the laundry room' },
  { id: 'mailbox', label: 'Find your mailbox' },
  { id: 'quiet', label: 'Read quiet hours' },
  { id: 'event', label: 'Go to one hall event' },
];

const formatEventDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const timeAgo = (iso: string | null) => {
  if (!iso) return '';
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export function HomeScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const user = useCurrentUser();
  const { isStaffView } = useRoles();
  const school = useMySchool();
  const [refreshing, setRefreshing] = useState(false);
  const [quietOpen, setQuietOpen] = useState(false);
  const [quietText, setQuietText] = useState('');

  const announcements = useAnnouncementsFeed();
  const events = useUpcomingEvents(3);
  const schedule = useClassSchedule();
  const moods = useRecentMoods();
  const stats = useStaffDashboardStats(isStaffView);
  const ra = useProfiles([user?.assigned_ra_id]);
  const raProfile = user?.assigned_ra_id ? ra.data?.get(user.assigned_ra_id) : undefined;
  const preferences = usePreferences();
  const savePreferences = useSavePreferences();
  const hallNotes = useHallNotes();
  const onDuty = useOnDuty();
  const quietHours = useQuietHoursOpen();
  const sendQuietNote = useSendQuietNote();
  const pendingShoutouts = usePendingShoutouts();
  const resident = !!user?.residence_hall_id;
  const latestNote = hallNotes.data?.[0];
  const nextEvent = events.data?.[0];
  const showMoveIn = resident && moveInOpen(user?.hall_set_at, preferences.data?.move_in_dismissed_at);
  const moveInChecks = preferences.data?.move_in_checks ?? [];

  const latestAnnouncements = announcements.data?.pages[0]?.slice(0, 2) ?? [];
  const today = classesToday(schedule.data);
  const checkedInToday = !!todaysMood(moods.data);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([
      announcements.refetch(),
      events.refetch(),
      schedule.refetch(),
      moods.refetch(),
      isStaffView ? stats.refetch() : Promise.resolve(),
      hallNotes.refetch(),
      onDuty.refetch(),
      pendingShoutouts.refetch(),
    ]);
    setRefreshing(false);
  };

  const sectionHeader = (title: string, onSeeAll?: () => void) => (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text.purple }]} accessibilityRole="header">
        {title}
      </Text>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll} accessibilityRole="button" accessibilityLabel={`See all ${title}`}>
          <Text style={[styles.seeAll, { color: theme.text.accent }]}>See all</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const linkCard = (Icon: LucideIcon, title: string, description: string, onPress: () => void) => (
    <TouchableOpacity onPress={onPress} accessibilityRole="button">
      <Card variant="default" padding="md" style={styles.listCard}>
        <View style={styles.row}>
          <View style={[styles.iconCircle, { backgroundColor: theme.background.card }]}>
            <Icon size={20} color={theme.text.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.text.primary }]}>{title}</Text>
            <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>{description}</Text>
          </View>
          <ChevronRight size={20} color={theme.text.muted} />
        </View>
      </Card>
    </TouchableOpacity>
  );

  const header = (
    <View style={styles.header}>
      <View style={styles.logo}>
        {school.data?.logo_url ? (
          <Image source={{ uri: school.data.logo_url }} style={styles.logo} resizeMode="contain" accessibilityLabel={school.data.name} />
        ) : (
          <Sparkles size={32} color={theme.text.accent} />
        )}
      </View>
      <TouchableOpacity
        onPress={() => navigation.navigate('Profile')}
        style={styles.userButton}
        accessibilityRole="button"
        accessibilityLabel="Open profile"
      >
        <Text style={[styles.greeting, { color: theme.text.purple }]}>Hi, {user?.name?.split(' ')[0] || 'there'}</Text>
        <UserIcon size={20} color={theme.text.accent} />
      </TouchableOpacity>
    </View>
  );

  const hallCard = (
    <LinearGradient
      colors={theme.gradient.card}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hallCard}
    >
      {!!school.data && <SchoolWatermark school={school.data} color={theme.text.accent} />}
      <View style={styles.row}>
        <Building size={28} color={theme.text.accent} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.hallName, { color: theme.text.primary }]}>{user?.residence_hall ?? 'Your residence'}</Text>
          <View style={styles.metaRow}>
            {!!school.data && <SchoolBadge school={school.data} size={18} />}
            <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
              {[school.data?.short_name ?? school.data?.name, user?.floor != null ? `Floor ${user.floor}` : null]
                .filter(Boolean)
                .join(' · ') || 'Set your hall in Profile'}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.hallActions}>
        <TouchableOpacity
          style={[styles.pill, { backgroundColor: theme.background.cardSolid }]}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Community' })}
          accessibilityRole="button"
        >
          <Users size={16} color={theme.text.accent} />
          <Text style={[styles.pillText, { color: theme.text.accent }]}>Groups</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.pill, { backgroundColor: theme.background.cardSolid }]}
          onPress={() => navigation.navigate('Events')}
          accessibilityRole="button"
        >
          <Calendar size={16} color={theme.text.accent} />
          <Text style={[styles.pillText, { color: theme.text.accent }]}>Events</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.pill, { backgroundColor: theme.background.cardSolid }]}
          onPress={() => navigation.navigate('CampusMap')}
          accessibilityRole="button"
        >
          <Building size={16} color={theme.text.accent} />
          <Text style={[styles.pillText, { color: theme.text.accent }]}>Map</Text>
        </TouchableOpacity>
        {resident && (
          <TouchableOpacity
            style={[styles.pill, { backgroundColor: theme.background.cardSolid }]}
            onPress={() => navigation.navigate('FloorBoard')}
            accessibilityRole="button"
          >
            <Megaphone size={16} color={theme.text.accent} />
            <Text style={[styles.pillText, { color: theme.text.accent }]}>Board</Text>
          </TouchableOpacity>
        )}
      </View>
    </LinearGradient>
  );

  const toggleMoveIn = (id: string) => {
    const next = moveInChecks.includes(id) ? moveInChecks.filter((item) => item !== id) : [...moveInChecks, id];
    savePreferences.mutate({ move_in_checks: next });
  };

  const hallPulse = resident ? (
    <Card variant="default" padding="md" style={styles.listCard}>
      <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Tonight in your hall</Text>
      <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
        {nextEvent ? `Next: ${nextEvent.title}` : 'No event scheduled'}
      </Text>
      {!!latestNote && <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>{latestNote.body}</Text>}
      <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
        {onDuty.data?.length ? `${onDuty.data.join(', ')} is on duty` : 'No RA is clocked in right now'}
      </Text>
      {!!school.data && (
        <Text style={[styles.cardMeta, { color: theme.text.muted }]}>
          Quiet hours {formatClock(school.data.quiet_hours_start)}–{formatClock(school.data.quiet_hours_end)}
        </Text>
      )}
      <View style={styles.hallActions}>
        <TouchableOpacity onPress={() => navigation.navigate('StudyMatches')} accessibilityRole="button">
          <Text style={[styles.pillText, { color: theme.text.accent }]}>Study matches</Text>
        </TouchableOpacity>
        {quietHours.data && (
          <TouchableOpacity onPress={() => setQuietOpen(true)} accessibilityRole="button">
            <Text style={[styles.pillText, { color: theme.text.accent }]}>Too loud</Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  ) : (
    <TouchableOpacity onPress={() => navigation.navigate('StudyMatches')} accessibilityRole="button">
      <Card variant="default" padding="md" style={styles.listCard}>
        <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Study matches</Text>
        <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>Find classmates who opted in for the same course.</Text>
      </Card>
    </TouchableOpacity>
  );

  const announcementsSection = (
    <>
      {sectionHeader('Announcements', () => navigation.navigate('MainTabs', { screen: 'Community' }))}
      {latestAnnouncements.length === 0 ? (
        <Card variant="default" padding="lg" style={styles.listCard}>
          <Text style={[styles.empty, { color: theme.text.secondary }]}>
            {announcements.isLoading ? 'Loading…' : 'No announcements from your hall yet.'}
          </Text>
        </Card>
      ) : (
        latestAnnouncements.map((a) => (
          <TouchableOpacity
            key={a.id}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Community' })}
            accessibilityRole="button"
          >
            <Card variant="default" padding="md" style={styles.listCard}>
              <View style={styles.row}>
                <Megaphone size={18} color={theme.text.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.text.primary }]} numberOfLines={1}>
                    {a.title}
                  </Text>
                  <Text style={[styles.cardMeta, { color: theme.text.secondary }]} numberOfLines={2}>
                    {a.content}
                  </Text>
                </View>
                <Text style={[styles.time, { color: theme.text.muted }]}>{timeAgo(a.created_at)}</Text>
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </>
  );

  const classesSection = (
    <>
      {sectionHeader("Today's classes", () => navigation.navigate('Schedule'))}
      {today.length === 0 ? (
        <Card variant="default" padding="md" style={styles.listCard}>
          <Text style={[styles.empty, { color: theme.text.secondary }]}>
            {schedule.data?.length ? 'No classes today.' : 'Add your classes to see them here.'}
          </Text>
        </Card>
      ) : (
        today.map((cls) => (
          <Card key={cls.id} variant="default" padding="md" style={styles.listCard}>
            <View style={styles.row}>
              <View style={[styles.swatch, { backgroundColor: cls.color ?? colors.purple[400] }]} />
              <Text style={[styles.cardTitle, { color: theme.text.primary, flex: 1 }]} numberOfLines={1}>
                {cls.name}
              </Text>
              <Clock size={14} color={theme.text.muted} />
              <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>{formatClassTime(cls.start_time)}</Text>
            </View>
          </Card>
        ))
      )}
    </>
  );

  const eventsSection = (
    <>
      {sectionHeader('Upcoming events', () => navigation.navigate('Events'))}
      {(events.data ?? []).length === 0 ? (
        <Card variant="default" padding="md" style={styles.listCard}>
          <Text style={[styles.empty, { color: theme.text.secondary }]}>
            {events.isLoading ? 'Loading…' : 'No upcoming events yet.'}
          </Text>
        </Card>
      ) : (
        events.data!.map((event) => (
          <TouchableOpacity key={event.id} onPress={() => navigation.navigate('Events')} accessibilityRole="button">
            <Card variant="default" padding="md" style={styles.listCard}>
              <View style={styles.row}>
                <View style={[styles.iconCircle, { backgroundColor: theme.background.card }]}>
                  <Calendar size={18} color={theme.text.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.text.primary }]} numberOfLines={1}>
                    {event.title}
                  </Text>
                  <Text style={[styles.cardMeta, { color: theme.text.secondary }]} numberOfLines={1}>
                    {formatEventDate(event.starts_at)}
                    {event.location_text ? ` · ${event.location_text}` : ''}
                  </Text>
                </View>
                <ChevronRight size={18} color={theme.text.muted} />
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </>
  );

  const student = (
    <>
      {hallCard}
      {(pendingShoutouts.data?.length ?? 0) > 0 &&
        linkCard(Heart, 'You have a shout-out', 'A staff member wrote you a note. You can read it after you agree.', () =>
          navigation.navigate('ShoutOuts')
        )}
      {showMoveIn && (
        <Card variant="default" padding="md" style={styles.listCard}>
          <Text style={[styles.cardTitle, { color: theme.text.primary }]}>New to this hall</Text>
          {MOVE_IN_STEPS.map((step) => (
            <TouchableOpacity key={step.id} onPress={() => toggleMoveIn(step.id)} accessibilityRole="checkbox" accessibilityState={{ checked: moveInChecks.includes(step.id) }}>
              <Text style={[styles.cardMeta, { color: moveInChecks.includes(step.id) ? theme.text.accent : theme.text.secondary }]}>
                {moveInChecks.includes(step.id) ? 'Done · ' : ''}
                {step.label}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => savePreferences.mutate({ move_in_dismissed_at: new Date().toISOString() })} accessibilityRole="button">
            <Text style={[styles.cardMeta, { color: theme.text.muted }]}>Dismiss</Text>
          </TouchableOpacity>
        </Card>
      )}
      {hallPulse}
      {announcementsSection}
      {classesSection}
      {eventsSection}

      {resident && (
        <>
          {sectionHeader('Your RA')}
          {linkCard(
            UserPlus,
            raProfile ? raProfile.name : 'Connect with your RA',
            raProfile ? `${raProfile.residence_hall ?? 'Your hall'} · Here to help with anything` : "Enter your RA's code in Profile",
            () => navigation.navigate('Profile')
          )}
        </>
      )}

      <TouchableOpacity onPress={() => navigation.navigate('EmotionWheel')} accessibilityRole="button">
        <Card variant="default" padding="md" style={[styles.listCard, { marginTop: spacing.lg }]}>
          <View style={styles.row}>
            <Heart size={22} color={colors.pink[400]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>
                {checkedInToday ? 'You checked in today' : 'How are you doing?'}
              </Text>
              <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                {checkedInToday ? 'Check in again any time' : 'A 10-second check-in'}
              </Text>
            </View>
            <ChevronRight size={20} color={theme.text.muted} />
          </View>
        </Card>
      </TouchableOpacity>
    </>
  );

  const staffStat = (Icon: LucideIcon, value: number | undefined, label: string) => (
    <View style={styles.staffStat} accessible accessibilityLabel={`${label}: ${value ?? 'loading'}`}>
      <Icon size={20} color={colors.white} />
      <Text style={styles.staffStatValue}>{value ?? '—'}</Text>
      <Text style={styles.staffStatLabel}>{label}</Text>
    </View>
  );

  const staff = (
    <>
      <LinearGradient
        colors={theme.gradient.accent}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.staffCard}
      >
        <Text style={styles.staffTitle}>Your community at a glance</Text>
        <View style={styles.staffStatsRow}>
          {staffStat(Users, stats.data?.resident_count, 'Residents')}
          {staffStat(AlertTriangle, stats.data?.open_flags, 'Open concerns')}
          {staffStat(Activity, stats.data?.check_ins_7d, 'Check-ins 7d')}
        </View>
        {!!stats.data?.pending_group_requests && (
          <TouchableOpacity
            onPress={() => navigation.navigate('AdminGroups')}
            style={styles.pendingBanner}
            accessibilityRole="button"
          >
            <Text style={styles.pendingText}>
              {stats.data.pending_group_requests} group request{stats.data.pending_group_requests === 1 ? '' : 's'} to review
            </Text>
            <ChevronRight size={16} color={colors.white} />
          </TouchableOpacity>
        )}
      </LinearGradient>

      {!!user?.ra_referral_code && (
        <Card variant="default" padding="lg" style={styles.codeCard}>
          <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>Your resident code</Text>
          <Text style={[styles.codeValue, { color: theme.text.primary }]} selectable>
            {user.ra_referral_code}
          </Text>
          <Text style={[styles.time, { color: theme.text.muted, textAlign: 'center' }]}>
            Residents enter this to connect with you.
          </Text>
        </Card>
      )}

      {announcementsSection}
      {eventsSection}

      {sectionHeader('Staff tools')}
      {linkCard(ClipboardCheck, 'Staff tools', 'Duty rounds, concerns, work orders, recognition', () => navigation.navigate('StaffTools'))}
      {linkCard(ShieldCheck, 'Resident concerns', 'Review alerts and check-in notes', () => navigation.navigate('RAMonitor'))}
      {linkCard(Activity, 'Community trends', 'Check-in trends for your residents', () => navigation.navigate('RAStats'))}
    </>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.text.accent} />}
        >
          {header}
          {isStaffView ? staff : student}
        </ScrollView>
        <Modal visible={quietOpen} transparent animationType="slide" onRequestClose={() => setQuietOpen(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: theme.background.primary }]}>
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Tell the RA on duty</Text>
              <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                Your neighbor will not see who sent this. It is not a conduct write-up.
              </Text>
              <TextInput
                value={quietText}
                onChangeText={setQuietText}
                placeholder="Optional detail"
                placeholderTextColor={theme.input.placeholder}
                maxLength={280}
                style={[styles.quietInput, { color: theme.text.primary, borderColor: theme.input.border }]}
              />
              <Button
                title="Send"
                onPress={async () => {
                  try {
                    await sendQuietNote.mutateAsync(quietText);
                    setQuietText('');
                    setQuietOpen(false);
                    Alert.alert('Sent', 'The RA on duty can see your note.');
                  } catch (error) {
                    Alert.alert('Not sent', errorMessage(error));
                  }
                }}
                loading={sendQuietNote.isPending}
              />
              <Button title="Close" variant="outline" onPress={() => setQuietOpen(false)} />
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingBottom: 100 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  logo: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  userButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greeting: { fontSize: fontSize.lg, fontWeight: fontWeight.medium },

  hallCard: { borderRadius: borderRadius.card, padding: spacing.xl, marginBottom: spacing.md, overflow: 'hidden' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalCard: { padding: spacing.xl, gap: spacing.md, borderTopLeftRadius: borderRadius.card, borderTopRightRadius: borderRadius.card },
  quietInput: { borderWidth: 1, borderRadius: borderRadius.lg, padding: spacing.md, minHeight: 72 },
  hallName: { fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  hallActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
  },
  pillText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  seeAll: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  listCard: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  cardMeta: { fontSize: fontSize.sm, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 2 },
  time: { fontSize: fontSize.xs },
  empty: { fontSize: fontSize.base, textAlign: 'center' },
  swatch: { width: 10, height: 10, borderRadius: 5 },

  staffCard: { borderRadius: borderRadius.card, padding: spacing.xl, marginBottom: spacing.md },
  staffTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.white, marginBottom: spacing.lg },
  staffStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  staffStat: { alignItems: 'center', gap: spacing.xs, flex: 1 },
  staffStatValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.white },
  staffStatLabel: { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.85)' },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  pendingText: { color: colors.white, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },

  codeCard: { alignItems: 'center', marginBottom: spacing.md },
  codeValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, letterSpacing: 2, marginVertical: spacing.xs },
});

export default HomeScreen;
