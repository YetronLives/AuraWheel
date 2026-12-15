import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Brain, Eye, Target } from 'lucide-react-native';

import { Button, Card, GradientBackground, ScreenHeader, StateView } from '../../components';
import { useAppStore } from '../../store';
import { usePreferences, useSavePreferences } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import { cancelReminders, requestNotificationPermission, scheduleMoodReminders } from '../../lib/notifications';
import {
  AVAILABLE_GOALS,
  borderRadius,
  colors,
  darkTheme,
  fontSize,
  fontWeight,
  lightTheme,
  REMINDER_TIMES,
  spacing,
} from '../../constants';
import type { RootScreenProps } from '../../navigation/types';

type ReminderMode = 'off' | 'once' | 'twice';

const hhmm = (time: string | null | undefined) => (time ? time.slice(0, 5) : null);

export function WellbeingSettingsScreen({ navigation }: RootScreenProps<'WellbeingSettings'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const preferences = usePreferences();
  const save = useSavePreferences();

  const [mode, setMode] = useState<ReminderMode>('off');
  const [firstTime, setFirstTime] = useState('20:00');
  const [secondTime, setSecondTime] = useState('12:00');
  const [gentle, setGentle] = useState(true);
  const [goals, setGoals] = useState<string[]>([]);
  const [aiInsights, setAiInsights] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Fill the form whenever saved preferences arrive.
  const [loadedPrefs, setLoadedPrefs] = useState<typeof preferences.data>(undefined);
  if (preferences.data && preferences.data !== loadedPrefs) {
    const prefs = preferences.data;
    setLoadedPrefs(prefs);
    const first = hhmm(prefs.reminder_time);
    const second = hhmm(prefs.second_reminder_time);
    setMode(!first ? 'off' : second ? 'twice' : 'once');
    if (first) setFirstTime(first);
    if (second) setSecondTime(second);
    setGentle(prefs.gentle_reminders ?? true);
    setGoals(prefs.goals ?? []);
    setAiInsights(prefs.ai_insights ?? true);
  }

  const handleSave = async () => {
    setPermissionDenied(false);
    const times = mode === 'off' ? [] : mode === 'once' ? [firstTime] : [firstTime, secondTime];
    if (times.length && !(await requestNotificationPermission())) {
      setPermissionDenied(true);
      return;
    }
    try {
      await save.mutateAsync({
        reminder_time: times[0] ?? null,
        second_reminder_time: times[1] ?? null,
        logging_frequency: mode === 'twice' ? 'Twice a day' : mode === 'once' ? 'Once a day' : 'Only on tough days',
        gentle_reminders: gentle,
        goals,
        ai_insights: aiInsights,
      });
      if (times.length) await scheduleMoodReminders(times, gentle);
      else await cancelReminders();
      navigation.goBack();
    } catch {
      // Shown from the mutation state.
    }
  };

  const toggleGoal = (goal: string) =>
    setGoals((list) => (list.includes(goal) ? list.filter((g) => g !== goal) : [...list, goal]));

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={label}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? theme.text.accent : theme.background.card }]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipText, { color: active ? colors.white : theme.text.primary }]}>{label}</Text>
    </TouchableOpacity>
  );

  const timeChips = (value: string, onChange: (time: string) => void) => (
    <View style={styles.chipRow}>{REMINDER_TIMES.map((t) => chip(t.label, value === t.value, () => onChange(t.value)))}</View>
  );

  const toggleRow = (Icon: typeof Brain, title: string, description: string, value: boolean, onChange: (v: boolean) => void) => (
    <View style={styles.toggleRow}>
      <Icon size={22} color={theme.text.accent} />
      <View style={styles.toggleText}>
        <Text style={[styles.toggleTitle, { color: theme.text.primary }]}>{title}</Text>
        <Text style={[styles.toggleDescription, { color: theme.text.secondary }]}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: theme.border.default, true: colors.purple[400] }}
        accessibilityLabel={title}
      />
    </View>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Wellbeing settings" />
        {preferences.isLoading ? (
          <StateView loading />
        ) : preferences.isError ? (
          <StateView title="Couldn't load your settings" message={errorMessage(preferences.error)} actionLabel="Try again" onAction={() => preferences.refetch()} />
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <Card variant="default" padding="lg" style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Bell size={20} color={theme.text.accent} />
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Check-in reminders</Text>
              </View>
              <View style={styles.chipRow}>
                {chip('Off', mode === 'off', () => setMode('off'))}
                {chip('Once a day', mode === 'once', () => setMode('once'))}
                {chip('Twice a day', mode === 'twice', () => setMode('twice'))}
              </View>
              {mode !== 'off' && (
                <>
                  <Text style={[styles.label, { color: theme.text.secondary }]}>{mode === 'twice' ? 'First reminder' : 'Remind me at'}</Text>
                  {timeChips(firstTime, setFirstTime)}
                </>
              )}
              {mode === 'twice' && (
                <>
                  <Text style={[styles.label, { color: theme.text.secondary }]}>Second reminder</Text>
                  {timeChips(secondTime, setSecondTime)}
                </>
              )}
              {mode !== 'off' &&
                toggleRow(Bell, 'Gentle wording', 'Softer reminder messages', gentle, setGentle)}
              {permissionDenied && (
                <Text style={styles.error}>Notifications are turned off for Campaura. Turn them on in your phone's Settings.</Text>
              )}
            </Card>

            <Card variant="default" padding="lg" style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Target size={20} color={theme.text.accent} />
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>What would you like support with?</Text>
              </View>
              <View style={styles.chipRow}>{AVAILABLE_GOALS.map((goal) => chip(goal, goals.includes(goal), () => toggleGoal(goal)))}</View>
            </Card>

            <Card variant="default" padding="lg" style={styles.card}>
              {toggleRow(
                Brain,
                'Personalized suggestions',
                'Let the assistant use your recent check-ins to tailor its suggestions.',
                aiInsights,
                setAiInsights
              )}
            </Card>

            <Card variant="default" padding="lg" style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Eye size={20} color={theme.text.accent} />
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Who can see your check-ins</Text>
              </View>
              <Text style={[styles.toggleDescription, { color: theme.text.secondary }]}>
                Your RA and your school's housing admins can see your check-ins so they can support you. If you log
                strong sadness, fear or anger (7 or higher), your RA gets a private alert to follow up. Other students
                never see your check-ins.
              </Text>
            </Card>

            {save.isError && <Text style={styles.error}>{errorMessage(save.error)}</Text>}
            <Button title="Save" onPress={handleSave} loading={save.isPending} fullWidth />
          </ScrollView>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingBottom: 80 },
  card: { marginBottom: spacing.lg },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  cardTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, flex: 1 },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginTop: spacing.md, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: borderRadius.pill },
  chipText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  toggleText: { flex: 1 },
  toggleTitle: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  toggleDescription: { fontSize: fontSize.sm, marginTop: 2, lineHeight: 18 },
  error: { color: colors.red[500], fontSize: fontSize.sm, marginVertical: spacing.sm },
});

export default WellbeingSettingsScreen;
