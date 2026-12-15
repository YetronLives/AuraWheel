import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, GradientBackground, Input, ScreenHeader } from '../../components';
import { useAppStore } from '../../store';
import { deleteAccount } from '../../api/account';
import { errorMessage } from '../../api/errors';
import { colors, darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';

const CONFIRM_WORD = 'DELETE';

export function DeleteAccountScreen() {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  // Signing out afterwards returns the app to the welcome screen.
  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await deleteAccount();
    } catch (err) {
      setError(errorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Delete account" />
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card variant="default" padding="lg" style={styles.card}>
            <Text style={[styles.heading, { color: theme.text.primary }]}>This can't be undone</Text>
            <Text style={[styles.body, { color: theme.text.secondary }]}>Deleting your account permanently removes:</Text>
            {[
              'Your profile, residence details and RA link',
              'Your mood check-ins, summaries and wellbeing settings',
              'Your class schedule and focus tasks',
              'Your event RSVPs and group memberships',
              'Notes and concerns staff recorded about you',
            ].map((line) => (
              <Text key={line} style={[styles.bullet, { color: theme.text.secondary }]}>
                {'\u2022'} {line}
              </Text>
            ))}
            <Text style={[styles.body, { color: theme.text.secondary, marginTop: spacing.md }]}>
              Announcements, events and group messages you posted stay for your community but are no longer linked to
              your name.
            </Text>
          </Card>

          <Input
            value={confirm}
            onChangeText={setConfirm}
            label={`Type ${CONFIRM_WORD} to confirm`}
            placeholder={CONFIRM_WORD}
            autoCapitalize="characters"
          />
          {!!error && (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          )}
          <Button
            title="Delete my account"
            onPress={handleDelete}
            loading={deleting}
            disabled={confirm.trim().toUpperCase() !== CONFIRM_WORD}
            variant="danger"
            fullWidth
          />
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.xl, paddingBottom: 80 },
  card: { marginBottom: spacing.xl },
  heading: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  body: { fontSize: fontSize.base, lineHeight: 22, marginBottom: spacing.xs },
  bullet: { fontSize: fontSize.sm, lineHeight: 20, marginLeft: spacing.sm },
  error: { color: colors.red[500], fontSize: fontSize.sm, textAlign: 'center', marginBottom: spacing.md },
});

export default DeleteAccountScreen;
