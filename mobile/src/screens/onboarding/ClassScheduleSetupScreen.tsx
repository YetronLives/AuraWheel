import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Clock, Plus, X } from 'lucide-react-native';

import { Card, ClassFormModal, emptyClassForm, formatClassTime, formToClass, type ClassForm } from '../../components';
import { useAppStore } from '../../store';
import { useAddClasses } from '../../api/schedule';
import { useCompleteOnboarding } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import { borderRadius, darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';
import type { OnboardingScreenProps } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';

type DraftClass = ClassForm & { key: number };

export function ClassScheduleSetupScreen({ navigation }: OnboardingScreenProps<'ClassScheduleSetup'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const addClasses = useAddClasses();
  const onboarding = useCompleteOnboarding();

  const [drafts, setDrafts] = useState<DraftClass[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [blankForm] = useState(() => emptyClassForm());

  // Completing onboarding swaps the navigator for the main app.
  const finish = async (saveClasses: boolean) => {
    if (saveClasses && drafts.length) {
      await addClasses.mutateAsync(drafts.map(({ key: _key, ...form }) => formToClass(form)));
      setDrafts([]);
    }
    await onboarding.complete();
  };

  const error = addClasses.error ?? onboarding.error;

  return (
    <OnboardingLayout
      step={4}
      title="Add your classes"
      subtitle="Optional. We'll show today's classes on your home screen. You can add or change these later."
      onBack={() => navigation.goBack()}
      primaryLabel={drafts.length ? 'Save and finish' : 'Finish'}
      onPrimary={() => finish(true).catch(() => undefined)}
      primaryLoading={addClasses.isPending || onboarding.isPending}
      error={error ? errorMessage(error) : null}
      onSkip={drafts.length ? () => finish(false).catch(() => undefined) : undefined}
    >
      {drafts.length > 0 && (
        <View style={styles.list}>
          {drafts.map((draft) => (
            <Card key={draft.key} variant="default" padding="md">
              <View style={styles.cardHeader}>
                <View style={[styles.swatch, { backgroundColor: draft.color }]} />
                <Text style={[styles.name, { color: theme.text.primary }]}>{draft.name}</Text>
                <TouchableOpacity
                  onPress={() => setDrafts((list) => list.filter((d) => d.key !== draft.key))}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${draft.name}`}
                  hitSlop={8}
                >
                  <X size={20} color={theme.text.muted} />
                </TouchableOpacity>
              </View>
              <View style={styles.detail}>
                <Calendar size={16} color={theme.text.accent} />
                <Text style={[styles.detailText, { color: theme.text.secondary }]}>{draft.days.map((d) => d.slice(0, 3)).join(', ')}</Text>
              </View>
              <View style={styles.detail}>
                <Clock size={16} color={theme.text.accent} />
                <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                  {formatClassTime(draft.start_time)} – {formatClassTime(draft.end_time)}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      )}

      <TouchableOpacity
        onPress={() => setShowForm(true)}
        style={[styles.addButton, { borderColor: theme.text.accent }]}
        accessibilityRole="button"
      >
        <Plus size={24} color={theme.text.accent} />
        <Text style={[styles.addText, { color: theme.text.accent }]}>Add a class</Text>
      </TouchableOpacity>

      <ClassFormModal
        visible={showForm}
        initial={blankForm}
        onClose={() => setShowForm(false)}
        onSubmit={(form) => {
          setDrafts((list) => [...list, { ...form, key: Date.now() }]);
          setShowForm(false);
        }}
      />
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, marginBottom: spacing.xl },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  name: { flex: 1, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  detail: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  detailText: { fontSize: fontSize.sm },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  addText: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
});

export default ClassScheduleSetupScreen;
