import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { Card, GradientBackground, StateView } from '../../components';
import { useProfiles } from '../../api/profile';
import { useQuietNotes } from '../../api/experience';
import { fontSize, fontWeight, spacing } from '../../constants';
import { useTheme } from '../../hooks/useTheme';

export function QuietNotesScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const notes = useQuietNotes();
  const authors = useProfiles((notes.data ?? []).map((note) => note.author_id));

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>Quiet hours</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.hint, { color: theme.text.secondary }]}>
            A resident asked for help with noise. This is not a conduct write-up, and other residents cannot see who sent it.
          </Text>
          {(notes.data ?? []).map((note) => (
            <Card key={note.id} variant="default" padding="md">
              <Text style={[styles.body, { color: theme.text.primary }]}>
                {authors.data?.get(note.author_id)?.name ?? 'Resident'}
                {note.floor != null ? ` · Floor ${note.floor}` : ''}
              </Text>
              {!!note.note && <Text style={[styles.meta, { color: theme.text.secondary }]}>{note.note}</Text>}
              <Text style={[styles.meta, { color: theme.text.muted }]}>{new Date(note.created_at).toLocaleString()}</Text>
            </Card>
          ))}
          {notes.isSuccess && notes.data.length === 0 && (
            <StateView title="No notes" message="Residents can send one during quiet hours." />
          )}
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
  hint: { fontSize: fontSize.sm, lineHeight: 20 },
  body: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  meta: { fontSize: fontSize.sm, marginTop: spacing.xs },
});

export default QuietNotesScreen;
