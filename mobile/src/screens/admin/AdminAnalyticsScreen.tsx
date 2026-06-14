import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { GradientBackground, Card } from '../../components';
import { useAppStore } from '../../store';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
} from '../../constants';

const { width } = Dimensions.get('window');

type TimeRange = 'week' | 'month' | 'semester';

export function AdminAnalyticsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [timeRange, setTimeRange] = useState<TimeRange>('week');

  // Mock analytics data
  const overallMood = [
    { day: 'Mon', avg: 68 },
    { day: 'Tue', avg: 72 },
    { day: 'Wed', avg: 65 },
    { day: 'Thu', avg: 70 },
    { day: 'Fri', avg: 78 },
    { day: 'Sat', avg: 82 },
    { day: 'Sun', avg: 75 },
  ];

  const topConcerns = [
    { concern: 'Academic Stress', percentage: 42, color: colors.red[400] },
    { concern: 'Sleep Issues', percentage: 28, color: colors.blue[400] },
    { concern: 'Social Anxiety', percentage: 18, color: colors.purple[400] },
    { concern: 'Homesickness', percentage: 12, color: colors.yellow[400] },
  ];

  const engagementStats = [
    { label: 'Daily Active Users', value: '1,247', subtitle: 'of 4,500 students' },
    { label: 'Avg Session Duration', value: '8.5 min', subtitle: '+2.3 min from last week' },
    { label: 'Mood Logs This Week', value: '2,341', subtitle: '12% increase' },
    { label: 'Activities Completed', value: '892', subtitle: 'breathing, focus, etc.' },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            Campus Analytics
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.institutionNote, { color: theme.text.muted }]}>
            Institution-wide data, visible to admins only. RAs see only their own
            community in My Community Stats.
          </Text>

          {/* Time Range Selector */}
          <View style={styles.timeRangeContainer}>
            {(['week', 'month', 'semester'] as TimeRange[]).map((range) => (
              <TouchableOpacity
                key={range}
                onPress={() => setTimeRange(range)}
                style={[
                  styles.timeRangeButton,
                  {
                    backgroundColor: timeRange === range
                      ? theme.text.accent
                      : theme.background.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.timeRangeText,
                    { color: timeRange === range ? colors.white : theme.text.secondary },
                  ]}
                >
                  {range.charAt(0).toUpperCase() + range.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Campus Mood Overview */}
          <Card variant="default" padding="lg" style={styles.chartCard}>
            <Text style={[styles.chartTitle, { color: theme.text.primary }]}>
              Campus Mood Overview
            </Text>
            <Text style={[styles.chartSubtitle, { color: theme.text.secondary }]}>
              Average mood score across all students
            </Text>
            <View style={styles.barChart}>
              {overallMood.map((day, index) => (
                <View key={day.day} style={styles.barContainer}>
                  <View style={styles.barWrapper}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${day.avg}%`,
                          backgroundColor: day.avg > 75
                            ? colors.green[400]
                            : day.avg > 65
                            ? colors.yellow[400]
                            : colors.orange[400],
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: theme.text.secondary }]}>
                    {day.day}
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          {/* Top Concerns */}
          <Card variant="default" padding="lg" style={styles.concernsCard}>
            <Text style={[styles.chartTitle, { color: theme.text.primary }]}>
              Top Student Concerns
            </Text>
            <Text style={[styles.chartSubtitle, { color: theme.text.secondary }]}>
              Based on mood logs and AI chat analysis
            </Text>
            {topConcerns.map((concern, index) => (
              <View key={concern.concern} style={styles.concernRow}>
                <View style={styles.concernInfo}>
                  <View style={[styles.concernDot, { backgroundColor: concern.color }]} />
                  <Text style={[styles.concernName, { color: theme.text.primary }]}>
                    {concern.concern}
                  </Text>
                </View>
                <View style={styles.concernBar}>
                  <View
                    style={[
                      styles.concernFill,
                      { width: `${concern.percentage}%`, backgroundColor: concern.color },
                    ]}
                  />
                </View>
                <Text style={[styles.concernPercentage, { color: theme.text.secondary }]}>
                  {concern.percentage}%
                </Text>
              </View>
            ))}
          </Card>

          {/* Engagement Stats */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Engagement Metrics
          </Text>
          <View style={styles.statsGrid}>
            {engagementStats.map((stat, index) => (
              <Card key={index} variant="default" padding="md" style={styles.statCard}>
                <Text style={[styles.statLabel, { color: theme.text.secondary }]}>
                  {stat.label}
                </Text>
                <Text style={[styles.statValue, { color: theme.text.primary }]}>
                  {stat.value}
                </Text>
                <Text style={[styles.statSubtitle, { color: theme.text.muted }]}>
                  {stat.subtitle}
                </Text>
              </Card>
            ))}
          </View>

          {/* Privacy Notice */}
          <Card variant="default" padding="md" style={styles.privacyCard}>
            <Text style={[styles.privacyText, { color: theme.text.secondary }]}>
              🔒 All data shown is anonymized and aggregated. Individual student data is never exposed. FERPA compliant.
            </Text>
          </Card>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: 0,
    paddingBottom: 100,
  },
  institutionNote: {
    fontSize: fontSize.xs,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  timeRangeButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    alignItems: 'center',
  },
  timeRangeText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  chartCard: {
    marginBottom: spacing.xl,
  },
  chartTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  chartSubtitle: {
    fontSize: fontSize.sm,
    marginBottom: spacing.lg,
  },
  barChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 150,
    alignItems: 'flex-end',
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
  },
  barWrapper: {
    flex: 1,
    width: 24,
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: borderRadius.sm,
    minHeight: 4,
  },
  barLabel: {
    fontSize: fontSize.xs,
    marginTop: spacing.sm,
  },
  concernsCard: {
    marginBottom: spacing.xl,
  },
  concernRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  concernInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 120,
  },
  concernDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  concernName: {
    fontSize: fontSize.sm,
  },
  concernBar: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
    marginHorizontal: spacing.md,
  },
  concernFill: {
    height: '100%',
    borderRadius: 4,
  },
  concernPercentage: {
    fontSize: fontSize.sm,
    width: 40,
    textAlign: 'right',
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  statCard: {
    width: '47%',
  },
  statLabel: {
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  statValue: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  statSubtitle: {
    fontSize: fontSize.xs,
  },
  privacyCard: {},
  privacyText: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
});

export default AdminAnalyticsScreen;
