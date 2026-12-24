import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { Card, GradientBackground, StateView, Toggle } from '../../components';
import { useCurrentUser, usePreferences, useSavePreferences } from '../../api/profile';
import { useStudyMatches } from '../../api/experience';
import { fontSize, fontWeight, spacing } from '../../constants';
import { useTheme } from '../../hooks/useTheme';

export function StudyMatchesScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const user = useCurrentUser();
  const preferences = usePreferences();
  const savePreferences = useSavePreferences();
  const optedIn = preferences.data?.study_opt_in ?? false;
  const [hallOnly, setHallOnly] = useState(false);
  const matches = useStudyMatches(hallOnly && !!user?.residence_hall_id);
  const visible = optedIn ? matches.data ?? [] : [];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>Study matches</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Card variant="default" padding="md">
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>Show me to classmates</Text>
                <Text style={[styles.meta, { color: theme.text.secondary }]}>
                  Only people in your classes who also opt in can see your name. No photos.
                </Text>
              </View>
              <Toggle
                value={optedIn}
                onValueChange={(value) => savePreferences.mutate({ study_opt_in: value })}
                accessibilityLabel="Show me to classmates"
              />
            </View>
          </Card>
          {!!user?.residence_hall_id && optedIn && (
            <Card variant="default" padding="md">
              <View style={styles.row}>
                <Text style={[styles.cardTitle, { color: theme.text.primary, flex: 1 }]}>Only my hall</Text>
                <Toggle value={hallOnly} onValueChange={setHallOnly} accessibilityLabel="Only my hall" />
              </View>
            </Card>
          )}
          {!optedIn && <StateView title="Opt in to see matches" message="Your name stays hidden until you turn this on." />}
          {optedIn && matches.isSuccess && visible.length === 0 && (
            <StateView title="No matches yet" message="When a classmate at your school opts in for the same course, they show up here." />
          )}
          {visible.map((match) => (
            <Card key={`${match.user_id}-${match.class_name}`} variant="default" padding="md">
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>{match.name}</Text>
              <Text style={[styles.meta, { color: theme.text.secondary }]}>
                {match.class_name}
                {match.same_hall ? ' · Your hall' : ''}
              </Text>
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  content: { padding: spacing.xl, paddingTop: 0, gap: spacing.md, paddingBottom: 80 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  meta: { fontSize: fontSize.sm, marginTop: 2 },
});

export default StudyMatchesScreen;
