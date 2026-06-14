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
import { TrendingUp, Calendar, BarChart3, ArrowLeft } from 'lucide-react-native';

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

type TimeRange = 'week' | 'month' | 'year';

export function InsightsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { moodLogs } = useAppStore();
  const theme = darkMode ? darkTheme : lightTheme;
  
  const [timeRange, setTimeRange] = useState<TimeRange>('week');

  // Mock data for visualization
  const weeklyMoods = [
    { day: 'Mon', value: 65, emotion: 'Content' },
    { day: 'Tue', value: 80, emotion: 'Happy' },
    { day: 'Wed', value: 45, emotion: 'Anxious' },
    { day: 'Thu', value: 70, emotion: 'Peaceful' },
    { day: 'Fri', value: 85, emotion: 'Excited' },
    { day: 'Sat', value: 75, emotion: 'Grateful' },
    { day: 'Sun', value: 60, emotion: 'Calm' },
  ];

  const topEmotions = [
    { name: 'Happy', count: 12, color: colors.yellow[400] },
    { name: 'Anxious', count: 8, color: colors.indigo[400] },
    { name: 'Content', count: 7, color: colors.green[400] },
    { name: 'Grateful', count: 5, color: colors.pink[400] },
  ];

  const insights = [
    {
      title: 'Best Days',
      description: 'You tend to feel most positive on Fridays and weekends.',
      icon: Calendar,
    },
    {
      title: 'Mood Patterns',
      description: 'Your stress levels decrease after using breathing exercises.',
      icon: TrendingUp,
    },
    {
      title: 'Weekly Average',
      description: 'Your overall mood score improved by 12% this week.',
      icon: BarChart3,
    },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>
            Your Insights
          </Text>

          {/* Time Range Selector */}
          <View style={styles.timeRangeContainer}>
            {(['week', 'month', 'year'] as TimeRange[]).map((range) => (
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
                    {
                      color: timeRange === range
                        ? colors.white
                        : theme.text.secondary,
                    },
                  ]}
                >
                  {range.charAt(0).toUpperCase() + range.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Mood Chart */}
          <Card variant="default" padding="lg" style={styles.chartCard}>
            <Text style={[styles.chartTitle, { color: theme.text.primary }]}>
              Mood Trends
            </Text>
            <View style={styles.chart}>
              {weeklyMoods.map((day, index) => (
                <View key={day.day} style={styles.barContainer}>
                  <View style={styles.barWrapper}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${day.value}%`,
                          backgroundColor: day.value > 70
                            ? colors.green[400]
                            : day.value > 50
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

          {/* Top Emotions */}
          <Card variant="default" padding="lg" style={styles.emotionsCard}>
            <Text style={[styles.chartTitle, { color: theme.text.primary }]}>
              Top Emotions This {timeRange.charAt(0).toUpperCase() + timeRange.slice(1)}
            </Text>
            <View style={styles.emotionsList}>
              {topEmotions.map((emotion, index) => (
                <View key={emotion.name} style={styles.emotionRow}>
                  <View style={styles.emotionInfo}>
                    <View style={[styles.emotionDot, { backgroundColor: emotion.color }]} />
                    <Text style={[styles.emotionName, { color: theme.text.primary }]}>
                      {emotion.name}
                    </Text>
                  </View>
                  <Text style={[styles.emotionCount, { color: theme.text.secondary }]}>
                    {emotion.count} times
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          {/* AI Insights */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            AI Insights
          </Text>
          {insights.map((insight, index) => {
            const Icon = insight.icon;
            return (
              <Card key={index} variant="default" padding="md" style={styles.insightCard}>
                <View style={styles.insightContent}>
                  <View style={[styles.insightIcon, { backgroundColor: theme.background.card }]}>
                    <Icon size={24} color={theme.text.accent} />
                  </View>
                  <View style={styles.insightText}>
                    <Text style={[styles.insightTitle, { color: theme.text.primary }]}>
                      {insight.title}
                    </Text>
                    <Text style={[styles.insightDescription, { color: theme.text.secondary }]}>
                      {insight.description}
                    </Text>
                  </View>
                </View>
              </Card>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 120,
  },
  backButton: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xl,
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
    marginBottom: spacing.lg,
  },
  chart: {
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
  emotionsCard: {
    marginBottom: spacing.xl,
  },
  emotionsList: {
    gap: spacing.md,
  },
  emotionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emotionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  emotionDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  emotionName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  emotionCount: {
    fontSize: fontSize.sm,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  insightCard: {
    marginBottom: spacing.md,
  },
  insightContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  insightIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  insightText: {
    flex: 1,
  },
  insightTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  insightDescription: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
});

export default InsightsScreen;
