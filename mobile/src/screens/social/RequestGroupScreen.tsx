import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Check } from 'lucide-react-native';

import { Button, Card, GradientBackground, Input, ScreenHeader } from '../../components';
import { useAppStore } from '../../store';
import { useCreateGroup } from '../../api/groups';
import { useCurrentUser, useRoles } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';
import type { GroupType } from '../../types';

const TYPES: { value: GroupType; label: string; hint: string }[] = [
  { value: 'residence', label: 'Residence', hint: 'For people in your hall or on your floor' },
  { value: 'study', label: 'Study', hint: 'For a class or major' },
  { value: 'interest', label: 'Interest', hint: 'Hobbies, clubs, anything else' },
];

export function RequestGroupScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const user = useCurrentUser();
  const { isStaffView } = useRoles();
  const createGroup = useCreateGroup();

  const [groupType, setGroupType] = useState<GroupType>(user?.residence_hall_id ? 'residence' : 'study');
  const [name, setName] = useState('');
  const [major, setMajor] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [isOfficial, setIsOfficial] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const hallId = groupType === 'residence' ? user?.residence_hall_id ?? null : null;
  const residenceWithoutHall = groupType === 'residence' && !hallId;
  const canSubmit = name.trim().length >= 3 && !residenceWithoutHall && !createGroup.isPending;

  const handleSubmit = async () => {
    try {
      await createGroup.mutateAsync({
        name,
        description,
        major: groupType === 'study' ? major : undefined,
        location: location.trim() || (groupType === 'residence' ? user?.residence_hall ?? 'TBD' : 'TBD'),
        groupType,
        residenceHallId: hallId,
        isOfficial: isStaffView && isOfficial,
      });
      setSubmitted(true);
    } catch {
      // Shown below the form.
    }
  };

  if (submitted) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.successContainer}>
            <View style={[styles.successIcon, { backgroundColor: colors.green[500] }]}>
              <Check size={40} color={colors.white} />
            </View>
            <Text style={[styles.successTitle, { color: theme.text.primary }]}>
              {isStaffView ? 'Group created' : 'Request sent'}
            </Text>
            <Text style={[styles.successText, { color: theme.text.secondary }]}>
              {isStaffView
                ? `${name.trim()} is live. Students can find it in Groups.`
                : `Staff will review ${name.trim()} soon. You'll see it under Your requests until then.`}
            </Text>
            <Button title="Back to groups" onPress={() => navigation.goBack()} style={styles.successButton} />
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title={isStaffView ? 'New group' : 'Request a group'} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            {!isStaffView && (
              <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
                New groups are reviewed by your housing staff before they go live. You'll be the group's owner.
              </Text>
            )}

            <Card variant="default" padding="lg" style={styles.formCard}>
              <Text style={[styles.label, { color: theme.text.primary }]}>Type</Text>
              <View style={styles.typeRow}>
                {TYPES.map((t) => {
                  const active = t.value === groupType;
                  return (
                    <TouchableOpacity
                      key={t.value}
                      onPress={() => setGroupType(t.value)}
                      style={[styles.typeChip, { backgroundColor: active ? theme.text.accent : theme.background.secondary }]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      accessibilityHint={t.hint}
                    >
                      <Text style={[styles.typeText, { color: active ? colors.white : theme.text.secondary }]}>{t.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.hint, { color: theme.text.muted }]}>
                {residenceWithoutHall
                  ? 'Add your residence hall in Profile to start a residence group.'
                  : groupType === 'residence'
                    ? `For residents of ${user?.residence_hall ?? 'your hall'}.`
                    : TYPES.find((t) => t.value === groupType)!.hint}
              </Text>

              <Input
                label="Group name *"
                value={name}
                onChangeText={setName}
                placeholder={groupType === 'residence' ? 'e.g. 3rd floor movie night' : groupType === 'study' ? 'e.g. CHEM 1211 study group' : 'e.g. Pickup soccer'}
                maxLength={80}
              />
              {groupType === 'study' && (
                <Input label="Class or major" value={major} onChangeText={setMajor} placeholder="e.g. Nursing" maxLength={80} />
              )}
              <Input
                label="Description"
                value={description}
                onChangeText={setDescription}
                placeholder="What's the group about?"
                multiline
                numberOfLines={3}
                maxLength={500}
              />
              <Input
                label="Where you'll meet"
                value={location}
                onChangeText={setLocation}
                placeholder={groupType === 'residence' ? 'e.g. 3rd floor lounge' : 'e.g. Library, room 204'}
                maxLength={120}
              />

              {isStaffView && (
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.text.primary }]}>Official group</Text>
                    <Text style={[styles.hint, { color: theme.text.muted }]}>Shown first, with an Official badge</Text>
                  </View>
                  <Switch value={isOfficial} onValueChange={setIsOfficial} accessibilityLabel="Official group" />
                </View>
              )}
            </Card>

            {!!createGroup.error && (
              <Text style={[styles.error, { color: colors.red[500] }]}>{errorMessage(createGroup.error)}</Text>
            )}

            <Button
              title={isStaffView ? 'Create group' : 'Send request'}
              onPress={handleSubmit}
              loading={createGroup.isPending}
              disabled={!canSubmit}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },
  subtitle: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.lg },
  formCard: { marginBottom: spacing.lg, gap: spacing.sm },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  hint: { fontSize: fontSize.xs, marginBottom: spacing.sm },
  typeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  typeChip: { flex: 1, paddingVertical: spacing.sm, borderRadius: borderRadius.lg, alignItems: 'center' },
  typeText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  error: { fontSize: fontSize.sm, textAlign: 'center', marginBottom: spacing.md },
  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  successTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  successText: { fontSize: fontSize.base, textAlign: 'center', lineHeight: 22, marginBottom: spacing.xl },
  successButton: { minWidth: 200 },
});

export default RequestGroupScreen;
