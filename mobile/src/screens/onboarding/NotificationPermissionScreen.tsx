import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Bell, CalendarDays, Heart, Megaphone } from 'lucide-react-native';

import { Card } from '../../components';
import { useAppStore, useUserId } from '../../store';
import { useSavePreferences } from '../../api/profile';
import { registerPushToken } from '../../api/push';
import { errorMessage, reportError } from '../../api/errors';
import { requestNotificationPermission, scheduleMoodReminder } from '../../lib/notifications';
import { borderRadius, darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';
import type { OnboardingScreenProps } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';

const DEFAULT_REMINDER_TIME = '20:00';

export function NotificationPermissionScreen({ navigation }: OnboardingScreenProps<'NotificationPermission'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const userId = useUserId();
  const savePreferences = useSavePreferences();

  const [announcements, setAnnouncements] = useState(true);
  const [events, setEvents] = useState(true);
  const [checkInReminder, setCheckInReminder] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async (allowPush: boolean) => {
    setBusy(true);
    try {
      const granted = allowPush ? await requestNotificationPermission() : false;
      await savePreferences.mutateAsync({
        notify_announcements: granted && announcements,
        notify_events: granted && events,
        reminder_time: granted && checkInReminder ? DEFAULT_REMINDER_TIME : null,
      });
      if (granted && userId) {
        registerPushToken(userId).catch((error) => reportError(error, 'push-token'));
        if (checkInReminder) await scheduleMoodReminder(DEFAULT_REMINDER_TIME);
      }
      navigation.navigate('ClassScheduleSetup');
    } catch {
      // Shown from the mutation state.
    } finally {
      setBusy(false);
    }
  };

  const rows = [
    { icon: Megaphone, label: 'Hall announcements', hint: 'From your RA and housing staff', value: announcements, set: setAnnouncements },
    { icon: CalendarDays, label: 'New events', hint: 'Programs in your hall and on campus', value: events, set: setEvents },
    { icon: Heart, label: 'Daily check-in reminder', hint: 'A gentle nudge at 8 PM', value: checkInReminder, set: setCheckInReminder },
  ];

  return (
    <OnboardingLayout
      step={3}
      title="Stay in the loop"
      subtitle="Get notified when your hall posts something new. You can change this any time in your profile."
      onBack={() => navigation.goBack()}
      primaryLabel="Turn on notifications"
      onPrimary={() => save(true)}
      primaryLoading={busy}
      error={savePreferences.isError ? errorMessage(savePreferences.error) : null}
      skipLabel="Not now"
      onSkip={busy ? undefined : () => save(false)}
    >
      <View style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: theme.background.card }]}>
          <Bell size={40} color={theme.text.accent} />
        </View>
      </View>
      <Card variant="default" padding="md">
        {rows.map(({ icon: Icon, label, hint, value, set }, index) => (
          <View key={label} style={[styles.row, index > 0 && styles.rowDivider, { borderColor: theme.border.light }]}>
            <Icon size={22} color={theme.text.accent} />
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: theme.text.primary }]}>{label}</Text>
              <Text style={[styles.rowHint, { color: theme.text.secondary }]}>{hint}</Text>
            </View>
            <Switch value={value} onValueChange={set} accessibilityLabel={label} />
          </View>
        ))}
      </Card>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginBottom: spacing.xl },
  heroIcon: { width: 88, height: 88, borderRadius: borderRadius.full, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth },
  rowText: { flex: 1 },
  rowLabel: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  rowHint: { fontSize: fontSize.sm, marginTop: 2 },
});

export default NotificationPermissionScreen;
