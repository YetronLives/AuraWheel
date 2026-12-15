import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { Card, GradientBackground, ScreenHeader, StateView } from '../../components';
import { useAppStore } from '../../store';
import { useMoodSummaries, type MoodSummaries, type SummaryRange } from '../../api/wellness';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, darkTheme, fontSize, fontWeight, lightTheme, PRIMARY_EMOTIONS, spacing } from '../../constants';
import type { Json } from '../../types/database';

interface Bar {
  key: string;
  label: string;
  value: number | null;
}

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

function buildBars(summaries: MoodSummaries): Bar[] {
  if (summaries.range === 'year') {
    const byMonth = new Map(summaries.months.map((m) => [m.month, m.avg_mood_score]));
    return MONTHS.map((label, i) => ({ key: String(i), label, value: byMonth.get(i + 1) ?? null }));
  }
  if (summaries.range === 'week') {
    const byDay = new Map(summaries.days.map((d) => [d.summary_date, d.mood_score]));
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date();
      day.setDate(day.getDate() - (6 - i));
      return {
        key: isoDate(day),
        label: day.toLocaleDateString(undefined, { weekday: 'narrow' }),
        value: byDay.get(isoDate(day)) ?? null,
      };
    });
  }
  return summaries.weeks.slice(-5).map((w) => ({
    key: w.week_start,
    label: new Date(`${w.week_start}T00:00:00`).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }),
    value: w.avg_mood_score,
  }));
}

function countEmotions(summaries: MoodSummaries): { name: string; count: number }[] {
  const rows: { emotions_breakdown: Json | null }[] =
    summaries.range === 'year' ? summaries.months : summaries.days;
  const totals = new Map<string, number>();
  for (const row of rows) {
    const breakdown = row.emotions_breakdown;
    if (!breakdown || typeof breakdown !== 'object' || Array.isArray(breakdown)) continue;
    for (const [emotion, count] of Object.entries(breakdown)) {
      totals.set(emotion, (totals.get(emotion) ?? 0) + (typeof count === 'number' ? count : 0));
    }
  }
  return [...totals.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

const emotionColor = (name: string) => PRIMARY_EMOTIONS.find((e) => e.name === name)?.colorLight[1] ?? colors.purple[300];

const barColor = (value: number) => (value >= 70 ? colors.green[400] : value >= 45 ? colors.yellow[400] : colors.orange[400]);

export function InsightsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const [range, setRange] = useState<SummaryRange>('week');
  const summaries = useMoodSummaries(range);

  const bars = useMemo(() => (summaries.data ? buildBars(summaries.data) : []), [summaries.data]);
  const emotions = useMemo(() => (summaries.data ? countEmotions(summaries.data) : []), [summaries.data]);
  const checkIns = emotions.reduce((sum, e) => sum + e.count, 0);
  const scored = bars.filter((b) => b.value != null);
  const average = scored.length ? Math.round(scored.reduce((sum, b) => sum + (b.value ?? 0), 0) / scored.length) : null;
  const rangeLabel = range === 'week' ? 'the last 7 days' : range === 'month' ? 'the last 30 days' : 'this year';

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Your patterns" />
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.rangeRow} accessibilityRole="tablist">
            {(['week', 'month', 'year'] as SummaryRange[]).map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => setRange(r)}
                style={[styles.rangeButton, { backgroundColor: range === r ? theme.text.accent : theme.background.card }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: range === r }}
              >
                <Text style={[styles.rangeText, { color: range === r ? colors.white : theme.text.secondary }]}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {summaries.isLoading ? (
            <StateView loading />
          ) : summaries.isError ? (
            <StateView title="Couldn't load your patterns" message={errorMessage(summaries.error)} actionLabel="Try again" onAction={() => summaries.refetch()} />
          ) : checkIns === 0 ? (
            <StateView
              title="No check-ins yet"
              message={`Check in a few times and your patterns for ${rangeLabel} will show up here.`}
              actionLabel="Check in now"
              onAction={() => navigation.navigate('EmotionWheel')}
            />
          ) : (
            <>
              <View style={styles.statsRow}>
                <Card variant="default" padding="md" style={styles.statCard}>
                  <Text style={[styles.statValue, { color: theme.text.primary }]}>{checkIns}</Text>
                  <Text style={[styles.statLabel, { color: theme.text.secondary }]}>Check-ins</Text>
                </Card>
                <Card variant="default" padding="md" style={styles.statCard}>
                  <Text style={[styles.statValue, { color: theme.text.primary }]}>{average != null ? `${average}` : '—'}</Text>
                  <Text style={[styles.statLabel, { color: theme.text.secondary }]}>Average intensity</Text>
                </Card>
                <Card variant="default" padding="md" style={styles.statCard}>
                  <Text style={[styles.statValue, { color: theme.text.primary }]} numberOfLines={1} adjustsFontSizeToFit>
                    {emotions[0]?.name ?? '—'}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.text.secondary }]}>Most often</Text>
                </Card>
              </View>

              <Card variant="default" padding="lg" style={styles.card}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>
                  Mood {range === 'month' ? 'by week' : range === 'year' ? 'by month' : 'by day'}
                </Text>
                <View style={styles.chart} accessible accessibilityLabel={`Average check-in intensity ${average ?? 'not available'} out of 100 for ${rangeLabel}`}>
                  {bars.map((bar) => (
                    <View key={bar.key} style={styles.barColumn}>
                      <View style={styles.barTrack}>
                        {bar.value != null && (
                          <View style={[styles.bar, { height: `${Math.max(bar.value, 4)}%`, backgroundColor: barColor(bar.value) }]} />
                        )}
                      </View>
                      <Text style={[styles.barLabel, { color: theme.text.secondary }]}>{bar.label}</Text>
                    </View>
                  ))}
                </View>
                <Text style={[styles.note, { color: theme.text.muted }]}>Mood is your check-in intensity on a 0–100 scale. Gaps are days without a check-in.</Text>
              </Card>

              <Card variant="default" padding="lg" style={styles.card}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>What you felt most</Text>
                {emotions.slice(0, 6).map((emotion) => (
                  <View key={emotion.name} style={styles.emotionRow}>
                    <View style={[styles.emotionDot, { backgroundColor: emotionColor(emotion.name) }]} />
                    <Text style={[styles.emotionName, { color: theme.text.primary }]}>{emotion.name}</Text>
                    <View style={[styles.emotionTrack, { backgroundColor: theme.background.card }]}>
                      <View
                        style={[
                          styles.emotionFill,
                          { width: `${(emotion.count / emotions[0].count) * 100}%`, backgroundColor: emotionColor(emotion.name) },
                        ]}
                      />
                    </View>
                    <Text style={[styles.emotionCount, { color: theme.text.secondary }]}>{emotion.count}</Text>
                  </View>
                ))}
              </Card>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 80 },
  rangeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl },
  rangeButton: { flex: 1, paddingVertical: spacing.sm, borderRadius: borderRadius.pill, alignItems: 'center' },
  rangeText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  statCard: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  statLabel: { fontSize: fontSize.xs, marginTop: 2 },
  card: { marginBottom: spacing.lg },
  cardTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  chart: { flexDirection: 'row', justifyContent: 'space-between', height: 150, alignItems: 'flex-end' },
  barColumn: { flex: 1, alignItems: 'center', height: '100%' },
  barTrack: { flex: 1, width: 20, justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: borderRadius.sm },
  barLabel: { fontSize: fontSize.xs, marginTop: spacing.sm },
  note: { fontSize: fontSize.xs, marginTop: spacing.md },
  emotionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  emotionDot: { width: 12, height: 12, borderRadius: 6 },
  emotionName: { width: 80, fontSize: fontSize.base, fontWeight: fontWeight.medium },
  emotionTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  emotionFill: { height: 8, borderRadius: 4 },
  emotionCount: { width: 28, textAlign: 'right', fontSize: fontSize.sm },
});

export default InsightsScreen;
