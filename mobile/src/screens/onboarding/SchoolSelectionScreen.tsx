import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Search, Check } from 'lucide-react-native';

import { Card, Input, SchoolBadge, StateView } from '../../components';
import { useCurrentUser, useSetMySchool } from '../../api/profile';
import { useSchools } from '../../api/tenant';
import { signOut } from '../../api/auth';
import { errorMessage } from '../../api/errors';
import { fontSize, fontWeight, spacing } from '../../constants';
import type { OnboardingScreenProps } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';
import { useTheme } from '../../hooks/useTheme';

export function SchoolSelectionScreen({ navigation }: OnboardingScreenProps<'SchoolSelection'>) {
  const theme = useTheme();
  const user = useCurrentUser();
  const schools = useSchools();
  const setMySchool = useSetMySchool();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(user?.school_id ?? null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (schools.data ?? []).filter(
      (s) => !q || s.name.toLowerCase().includes(q) || (s.short_name ?? '').toLowerCase().includes(q)
    );
  }, [schools.data, search]);

  const handleContinue = async () => {
    if (!selectedId) return;
    if (selectedId !== user?.school_id) await setMySchool.mutateAsync(selectedId);
    navigation.navigate('ResidentVerification');
  };

  return (
    <OnboardingLayout
      step={1}
      title={`Hey ${user?.name?.split(' ')[0] || 'there'}, where do you live on campus?`}
      subtitle="Choose your school to connect with your residence community."
      primaryLabel="Continue"
      onPrimary={() => handleContinue().catch(() => undefined)}
      primaryDisabled={!selectedId}
      primaryLoading={setMySchool.isPending}
      error={setMySchool.isError ? errorMessage(setMySchool.error) : null}
      skipLabel="Sign out"
      onSkip={() => signOut()}
    >
      <Input
        value={search}
        onChangeText={setSearch}
        placeholder="Search for your school"
        leftIcon={<Search size={20} color={theme.text.muted} />}
        accessibilityLabel="Search schools"
      />

      {schools.isLoading && <StateView loading />}
      {schools.isError && (
        <StateView title="Couldn't load schools" message={errorMessage(schools.error)} actionLabel="Try again" onAction={() => schools.refetch()} />
      )}
      {schools.isSuccess && filtered.length === 0 && (
        <Text style={[styles.empty, { color: theme.text.secondary }]}>
          {schools.data.length === 0
            ? 'Campaura is not open at any schools yet.'
            : "We couldn't find that school. Campaura is in a small pilot right now."}
        </Text>
      )}

      <View style={styles.list}>
        {filtered.map((school) => {
          const selected = selectedId === school.id;
          return (
            <TouchableOpacity
              key={school.id}
              onPress={() => setSelectedId(school.id)}
              activeOpacity={0.7}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={school.name}
            >
              <Card variant={selected ? 'gradient' : 'default'} padding="md">
                <View style={styles.row}>
                  <View style={styles.badge}>
                    <SchoolBadge school={school} size={48} />
                  </View>
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: theme.text.primary }]}>{school.name}</Text>
                    {!!school.short_name && (
                      <Text style={[styles.short, { color: theme.text.secondary }]}>{school.short_name}</Text>
                    )}
                  </View>
                  {selected && <Check size={20} color={theme.text.accent} />}
                </View>
              </Card>
            </TouchableOpacity>
          );
        })}
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  badge: { marginRight: spacing.md },
  info: { flex: 1 },
  name: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  short: { fontSize: fontSize.sm, marginTop: spacing.xs },
  empty: { fontSize: fontSize.base, textAlign: 'center', marginVertical: spacing.xl },
});

export default SchoolSelectionScreen;
