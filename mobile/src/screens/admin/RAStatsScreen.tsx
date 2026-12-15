import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Users, AlertTriangle, Activity, TrendingUp } from 'lucide-react-native';

import { GradientBackground, Card } from '../../components';
import { useAppStore } from '../../store';
import { useCurrentUser, useRoles } from '../../api/profile';
import { useResidentMoodTrend, useStaffDashboardStats } from '../../api/staff';
import {
  fontSize,
  fontWeight,
  spacing,
  lightTheme,
  darkTheme,
  colors,
} from '../../constants';

export function RAStatsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const user = useCurrentUser();
  const { isSupervisor } = useRoles();
  const theme = darkMode ? darkTheme : lightTheme;

  const trendQuery = useResidentMoodTrend(14);
  const statsQuery = useStaffDashboardStats();
  const trend = (trendQuery.data ?? []).map((p) => ({ date: p.day, avgScore: p.avg_score, entries: p.entries }));
  const stats7d = statsQuery.data;
  const engagement = stats7d
    ? {
        residentCount: stats7d.resident_count,
        openAlerts: stats7d.open_flags,
        checkInsLast7d: stats7d.check_ins_7d,
        topEmotions: stats7d.top_emotions ?? [],
      }
    : null;
  const loading = trendQuery.isLoading || statsQuery.isLoading;
  const refreshing = trendQuery.isRefetching || statsQuery.isRefetching;
  const onRefresh = () => {
    void trendQuery.refetch();
    void statsQuery.refetch();
  };

  const scored = trend.filter((p) => p.avgScore != null);
  const avgScore = scored.length
    ? Math.round(scored.reduce((sum, p) => sum + (p.avgScore ?? 0), 0) / scored.length)
    : null;
  const maxScore = Math.max(100, ...scored.map((p) => p.avgScore ?? 0));

  const stats = [
    {
      icon: Users,
      label: 'My residents',
      value: engagement ? String(engagement.residentCount) : '—',
      color: colors.purple[500],
    },
    {
      icon: AlertTriangle,
      label: 'Open alerts',
      value: engagement ? String(engagement.openAlerts) : '—',
      color: colors.orange[500],
    },
    {
      icon: Activity,
      label: 'Check-ins (7d)',
      value: engagement ? String(engagement.checkInsLast7d) : '—',
      color: colors.blue[500],
    },
    {
      icon: TrendingUp,
      label: 'Avg intensity (14d)',
      value: avgScore != null ? String(avgScore) : '—',
      color: colors.green[500],
    },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>My Community Stats</Text>
          <View style={{ width: 24 }} />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.text.accent} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.text.accent} />
            }
          >
            <Text style={[styles.scopeNote, { color: theme.text.muted }]}>
              {isSupervisor
                ? 'These insights cover residents at your school.'
                : 'These insights cover only the residents linked to your referral code.'}
            </Text>

            <View style={styles.statsGrid}>
              {stats.map((s) => {
                const Icon = s.icon;
                return (
                  <Card key={s.label} variant="default" padding="lg" style={styles.statCard}>
                    <Icon size={22} color={s.color} />
                    <Text style={[styles.statValue, { color: theme.text.primary }]}>{s.value}</Text>
                    <Text style={[styles.statLabel, { color: theme.text.secondary }]}>{s.label}</Text>
                  </Card>
                );
              })}
            </View>

            {/* Mood trend */}
            <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Check-in intensity (14 days)</Text>
            <Card variant="default" padding="lg" style={styles.chartCard}>
              {scored.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                  No mood check-ins from your residents yet.
                </Text>
              ) : (
                <View style={styles.chart}>
                  {trend.map((p) => (
                    <View key={p.date} style={styles.barColumn}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: p.avgScore != null ? Math.max(4, (p.avgScore / maxScore) * 120) : 2,
                            backgroundColor: p.avgScore != null ? colors.purple[400] : theme.border.default,
                          },
                        ]}
                      />
                    </View>
                  ))}
                </View>
              )}
            </Card>

            {/* Top emotions */}
            <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Top emotions (7 days)</Text>
            <Card variant="default" padding="lg">
              {!engagement || engagement.topEmotions.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                  No recent emotion data.
                </Text>
              ) : (
                engagement.topEmotions.map((e) => {
                  const top = engagement.topEmotions[0].count || 1;
                  return (
                    <View key={e.emotion} style={styles.emotionRow}>
                      <Text style={[styles.emotionName, { color: theme.text.primary }]}>{e.emotion}</Text>
                      <View style={styles.emotionBarTrack}>
                        <View
                          style={[
                            styles.emotionBarFill,
                            { width: `${(e.count / top) * 100}%` },
                          ]}
                        />
                      </View>
                      <Text style={[styles.emotionCount, { color: theme.text.secondary }]}>{e.count}</Text>
                    </View>
                  );
                })
              )}
            </Card>

            {!!user?.ra_referral_code && (
              <Card variant="default" padding="lg" style={styles.codeCard}>
                <Text style={[styles.codeLabel, { color: theme.text.secondary }]}>
                  Residents link to you with
                </Text>
                <Text style={[styles.codeValue, { color: theme.text.primary }]}>
                  {user.ra_referral_code}
                </Text>
              </Card>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  scopeNote: { fontSize: fontSize.xs, marginBottom: spacing.md, lineHeight: 18 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  statCard: { width: '47%', alignItems: 'flex-start', gap: spacing.xs },
  statValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, marginTop: spacing.xs },
  statLabel: { fontSize: fontSize.sm },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  chartCard: { minHeight: 160, justifyContent: 'center' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 130 },
  barColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: 8, borderRadius: 4 },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  emotionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  emotionName: { width: 90, fontSize: fontSize.sm, textTransform: 'capitalize' },
  emotionBarTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(168,85,247,0.15)',
    overflow: 'hidden',
  },
  emotionBarFill: { height: 10, borderRadius: 5, backgroundColor: colors.purple[400] },
  emotionCount: { width: 28, textAlign: 'right', fontSize: fontSize.sm },
  codeCard: { marginTop: spacing.xl, alignItems: 'center' },
  codeLabel: { fontSize: fontSize.sm, marginBottom: spacing.xs },
  codeValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, letterSpacing: 2 },
});

export default RAStatsScreen;
