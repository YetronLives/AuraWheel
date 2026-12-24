import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { Button, Card, GradientBackground } from '../../components';
import { useCurrentUser } from '../../api/profile';
import { useCreateHallNote, useDeleteHallNote, useHallNotes } from '../../api/experience';
import { errorMessage } from '../../api/errors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants';
import { useTheme } from '../../hooks/useTheme';

export function HallNotesScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const user = useCurrentUser();
  const notes = useHallNotes();
  const createNote = useCreateHallNote();
  const removeNote = useDeleteHallNote();
  const [body, setBody] = useState('');
  const [forMyHall, setForMyHall] = useState(!!user?.residence_hall_id);

  const send = async () => {
    if (!body.trim()) return;
    try {
      await createNote.mutateAsync({
        body,
        residenceHallId: forMyHall ? user?.residence_hall_id ?? null : null,
      });
      setBody('');
    } catch (error) {
      Alert.alert('Could not post', errorMessage(error));
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>Hall notes</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.hint, { color: theme.text.secondary }]}>
            A short note residents see on Home. Use it for things like “Wi-Fi is down” or “dryer 3 is out”.
          </Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Wi-Fi is down in the lobby"
            placeholderTextColor={theme.input.placeholder}
            maxLength={280}
            style={[styles.input, { color: theme.text.primary, backgroundColor: theme.input.background, borderColor: theme.input.border }]}
          />
          {!!user?.residence_hall_id && (
            <TouchableOpacity onPress={() => setForMyHall((value) => !value)} accessibilityRole="checkbox" accessibilityState={{ checked: forMyHall }}>
              <Text style={{ color: theme.text.accent }}>
                {forMyHall ? `Only ${user.residence_hall}` : 'Everyone at the school'}
              </Text>
            </TouchableOpacity>
          )}
          <Button title="Post note" onPress={send} loading={createNote.isPending} />
          {(notes.data ?? []).map((note) => (
            <Card key={note.id} variant="default" padding="md">
              <Text style={[styles.body, { color: theme.text.primary }]}>{note.body}</Text>
              <TouchableOpacity onPress={() => removeNote.mutate(note.id)} accessibilityRole="button">
                <Text style={[styles.meta, { color: theme.text.accent }]}>Remove</Text>
              </TouchableOpacity>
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
  hint: { fontSize: fontSize.sm, lineHeight: 20 },
  input: { borderWidth: 1, borderRadius: borderRadius.lg, padding: spacing.md, minHeight: 72 },
  body: { fontSize: fontSize.base },
  meta: { fontSize: fontSize.sm, marginTop: spacing.sm },
});

export default HallNotesScreen;
