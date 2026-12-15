import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import {
  User as UserIcon,
  Heart,
  Sparkles,
  Calendar,
  ChevronRight,
  UserPlus,
  Users,
  AlertTriangle,
  Activity,
  ShieldCheck,
  ClipboardCheck,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
import { fetchUpcomingEvents, fetchResidentEngagement, ResidentEngagement } from '../../services/residenceLife';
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
import { CampusEvent } from '../../types';

interface SchoolInfo {
  name: string;
  logo_url: string | null;
  primary_color: string | null;
}

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const { currentWellness, moodLogs } = useAppStore();
  const { user, isStaffView } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;
  const isStaff = isStaffView();

  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [engagement, setEngagement] = useState<ResidentEngagement | null>(null);

  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;
  const cardGradient = darkMode ? gradients.dark.card : gradients.light.card;

  const hasLoggedMood = moodLogs && moodLogs.length > 0;
  const moodScore = hasLoggedMood ? currentWellness?.mood_score ?? 0 : 0;
  const isLinkedToRA = !!user?.assigned_ra_id;

  useEffect(() => {
    const fetchSchoolInfo = async () => {
      if (!user?.school) return;
      try {
        const { data, error } = await supabase
          .from('schools')
          .select('name, logo_url, primary_color')
          .ilike('name', `%${user.school}%`)
          .single();
        if (error) return;
        if (data) setSchoolInfo(data);
      } catch (err) {
        console.error('Failed to fetch school info:', err);
      }
    };
    fetchSchoolInfo();
  }, [user?.school]);

  const loadStaff = useCallback(async () => {
    try {
      setEngagement(await fetchResidentEngagement());
    } catch (err) {
      console.error('Error loading RA overview:', err);
    }
  }, []);

  const loadStudent = useCallback(async () => {
    try {
      const evts = await fetchUpcomingEvents();
      setEvents(evts.slice(0, 2));
    } catch (err) {
      console.error('Error loading events:', err);
    }
  }, []);

  useEffect(() => {
    if (isStaff) loadStaff();
    else loadStudent();
  }, [isStaff, loadStaff, loadStudent]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.schoolLogoContainer}>
        {schoolInfo?.logo_url ? (
          <Image source={{ uri: schoolInfo.logo_url }} style={styles.schoolLogo} resizeMode="contain" />
        ) : (
          <Sparkles size={32} color={theme.text.accent} />
        )}
      </View>
      <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.userButton}>
        <Text style={[styles.greeting, { color: theme.text.purple }]}>
          Hi, {user?.name?.split(' ')[0] || 'Friend'}
        </Text>
        <UserIcon size={20} color={theme.text.accent} />
      </TouchableOpacity>
    </View>
  );

  const renderStudent = () => (
    <>
      {/* Progress snapshot */}
      <LinearGradient
        colors={cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.progressCard}
      >
        <View style={styles.progressRow}>
          <View>
            <Text style={[styles.progressLabel, { color: theme.text.secondary }]}>Today's mood</Text>
            <Text style={[styles.progressValue, { color: theme.text.primary }]}>
              {hasLoggedMood ? `${moodScore}%` : 'Not logged'}
            </Text>
            <Text style={[styles.progressHint, { color: theme.text.secondary }]}>
              {hasLoggedMood ? 'Keep up your streak!' : 'Start with a quick check-in'}
            </Text>
          </View>
          <Heart size={36} color={colors.pink[400]} />
        </View>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: theme.background.cardSolid }]}
          onPress={() => navigation.navigate('EmotionWheel')}
        >
          <Text style={[styles.primaryBtnText, { color: theme.text.accent }]}>Check in now</Text>
        </TouchableOpacity>
      </LinearGradient>

      {/* My RA */}
      <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Your RA</Text>
      <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
        <Card variant="default" padding="md" style={styles.raCard}>
          <View style={styles.raRow}>
            <View style={[styles.raIcon, { backgroundColor: theme.background.card }]}>
              <UserPlus size={20} color={theme.text.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.raTitle, { color: theme.text.primary }]}>
                {isLinkedToRA ? "You're connected with your RA" : 'Connect with your RA'}
              </Text>
              <Text style={[styles.raDescription, { color: theme.text.secondary }]}>
                {isLinkedToRA
                  ? 'Your RA can support you and your community'
                  : "Enter your RA's referral code to get connected"}
              </Text>
            </View>
            <ChevronRight size={20} color={theme.text.muted} />
          </View>
        </Card>
      </TouchableOpacity>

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
            No upcoming events yet.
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

  const renderStaff = () => (
    <>
      <LinearGradient
        colors={accentGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.staffCard}
      >
        <Text style={styles.staffTitle}>Your community at a glance</Text>
        <View style={styles.staffStatsRow}>
          <View style={styles.staffStat}>
            <Users size={20} color={colors.white} />
            <Text style={styles.staffStatValue}>{engagement?.residentCount ?? '—'}</Text>
            <Text style={styles.staffStatLabel}>Residents</Text>
          </View>
          <View style={styles.staffStat}>
            <AlertTriangle size={20} color={colors.white} />
            <Text style={styles.staffStatValue}>{engagement?.openAlerts ?? '—'}</Text>
            <Text style={styles.staffStatLabel}>Open alerts</Text>
          </View>
          <View style={styles.staffStat}>
            <Activity size={20} color={colors.white} />
            <Text style={styles.staffStatValue}>{engagement?.checkInsLast7d ?? '—'}</Text>
            <Text style={styles.staffStatLabel}>Check-ins 7d</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Referral code */}
      {!!user?.ra_referral_code && (
        <Card variant="default" padding="lg" style={styles.codeCard}>
          <Text style={[styles.codeLabel, { color: theme.text.secondary }]}>
            Your resident referral code
          </Text>
          <Text style={[styles.codeValue, { color: theme.text.primary }]}>
            {user.ra_referral_code}
          </Text>
          <Text style={[styles.codeHint, { color: theme.text.muted }]}>
            Share with residents to link them to you. Manage it in Profile.
          </Text>
        </Card>
      )}

      {/* Shortcuts */}
      <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Quick actions</Text>
      <TouchableOpacity onPress={() => navigation.navigate('StaffTools')}>
        <Card variant="default" padding="md" style={styles.raCard}>
          <View style={styles.raRow}>
            <View style={[styles.raIcon, { backgroundColor: theme.background.card }]}>
              <ClipboardCheck size={20} color={theme.text.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.raTitle, { color: theme.text.primary }]}>Staff Tools</Text>
              <Text style={[styles.raDescription, { color: theme.text.secondary }]}>
                Duty rounds, concerns, work orders, recognition
              </Text>
            </View>
            <ChevronRight size={20} color={theme.text.muted} />
          </View>
        </Card>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('RAMonitor')}>
        <Card variant="default" padding="md" style={styles.raCard}>
          <View style={styles.raRow}>
            <View style={[styles.raIcon, { backgroundColor: theme.background.card }]}>
              <ShieldCheck size={20} color={theme.text.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.raTitle, { color: theme.text.primary }]}>RA Monitor</Text>
              <Text style={[styles.raDescription, { color: theme.text.secondary }]}>
                Review alerts and check-in notes
              </Text>
            </View>
            <ChevronRight size={20} color={theme.text.muted} />
          </View>
        </Card>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('RAStats')}>
        <Card variant="default" padding="md" style={styles.raCard}>
          <View style={styles.raRow}>
            <View style={[styles.raIcon, { backgroundColor: theme.background.card }]}>
              <Activity size={20} color={theme.text.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.raTitle, { color: theme.text.primary }]}>My Community Stats</Text>
              <Text style={[styles.raDescription, { color: theme.text.secondary }]}>
                Mood trends and engagement for your residents
              </Text>
            </View>
            <ChevronRight size={20} color={theme.text.muted} />
          </View>
        </Card>
      </TouchableOpacity>
    </>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {renderHeader()}
          {isStaff ? renderStaff() : renderStudent()}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  schoolLogoContainer: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  schoolLogo: { width: 48, height: 48 },
  userButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greeting: { fontSize: fontSize.lg, fontWeight: fontWeight.medium },

  progressCard: { borderRadius: borderRadius.card, padding: spacing.xl, marginBottom: spacing.xl },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  progressLabel: { fontSize: fontSize.sm },
  progressValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, marginVertical: spacing.xs },
  progressHint: { fontSize: fontSize.sm },
  primaryBtn: { paddingVertical: spacing.md, borderRadius: borderRadius.button, alignItems: 'center' },
  primaryBtnText: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },

  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.md },
  seeAll: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  raCard: { marginBottom: spacing.sm },
  raRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  raIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  raTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  raDescription: { fontSize: fontSize.sm, marginTop: 2 },

  emptyCard: { alignItems: 'center' },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  eventCard: { marginBottom: spacing.sm },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  eventDate: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  eventTitle: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  eventMeta: { fontSize: fontSize.xs, marginTop: 2 },

  staffCard: { borderRadius: borderRadius.card, padding: spacing.xl, marginBottom: spacing.xl },
  staffTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.white, marginBottom: spacing.lg },
  staffStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  staffStat: { alignItems: 'center', gap: spacing.xs, flex: 1 },
  staffStatValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.white },
  staffStatLabel: { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.85)' },

  codeCard: { alignItems: 'center', marginBottom: spacing.xl },
  codeLabel: { fontSize: fontSize.sm, marginBottom: spacing.xs },
  codeValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, letterSpacing: 2 },
  codeHint: { fontSize: fontSize.xs, textAlign: 'center', marginTop: spacing.xs },
});

export default HomeScreen;
