import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Award, Plus, X } from 'lucide-react-native';

import { GradientBackground, Card, Button, Input } from '../../components';
import { useRecognitions } from '../../api/staff';
import { useCreateShoutout } from '../../api/experience';
import { useProfiles } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import { fontSize, fontWeight, spacing, colors } from '../../constants';
import type { RecognitionCategory } from '../../types';
import { useTheme } from '../../hooks/useTheme';

const CATEGORIES: { value: RecognitionCategory; label: string; color: string }[] = [
  { value: 'shoutout', label: 'Shout-out', color: colors.purple[500] },
  { value: 'teamwork', label: 'Teamwork', color: colors.blue[500] },
  { value: 'kindness', label: 'Kindness', color: colors.pink[500] },
  { value: 'leadership', label: 'Leadership', color: colors.orange[500] },
  { value: 'improvement', label: 'Growth', color: colors.green[500] },
];

const categoryMeta = (c: RecognitionCategory) =>
  CATEGORIES.find((x) => x.value === c) ?? CATEGORIES[0];

export function RecognitionScreen() {
  const navigation = useNavigation();
  const theme = useTheme();

  const recognitions = useRecognitions();
  const items = useMemo(() => recognitions.data ?? [], [recognitions.data]);
  const loading = recognitions.isLoading;
  const refreshing = recognitions.isRefetching;
  const onRefresh = () => void recognitions.refetch();
  const senderIds = useMemo(() => [...new Set(items.map((r) => r.from_user))], [items]);
  const senders = useProfiles(senderIds);
  const createRecognition = useCreateShoutout();
  const saving = createRecognition.isPending;

  const [showForm, setShowForm] = useState(false);
  const [toName, setToName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<RecognitionCategory>('shoutout');

  const handleCreate = async () => {
    if (!message.trim() || !email.trim()) return;
    try {
      await createRecognition.mutateAsync({ name: toName, email, message, category });
      setToName('');
      setEmail('');
      setMessage('');
      setCategory('shoutout');
      setShowForm(false);
    } catch (err) {
      Alert.alert('Could not send this recognition', errorMessage(err));
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Recognition</Text>
          <TouchableOpacity onPress={() => setShowForm(true)} accessibilityRole="button" accessibilityLabel="Give recognition" hitSlop={12}>
            <Plus size={24} color={theme.text.accent} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.text.accent} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.text.accent} />
            }
          >
            {items.length === 0 && (
              <Card variant="default" padding="lg" style={styles.emptyCard}>
                <Award size={28} color={theme.text.muted} />
                <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                  No shout-outs yet. Be the first to recognize someone.
                </Text>
              </Card>
            )}
            {items.map((r) => {
              const meta = categoryMeta(r.category);
              return (
                <Card key={r.id} variant="default" padding="md" style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Award size={18} color={meta.color} />
                    <Text style={[styles.recipient, { color: theme.text.primary }]}>
                      {r.to_name || 'Someone great'}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: meta.color }]}>
                      <Text style={styles.badgeText}>{meta.label}</Text>
                    </View>
                  </View>
                  <Text style={[styles.message, { color: theme.text.secondary }]}>{r.message}</Text>
                  <Text style={[styles.from, { color: theme.text.muted }]}>
                    — {senders.data?.get(r.from_user)?.name ?? 'Staff'}
                    {r.to_user ? (r.accepted_at ? ' · They agreed to see it' : ' · Waiting for them') : ''}
                  </Text>
                </Card>
              );
            })}
          </ScrollView>
        )}

        {/* Create modal */}
        <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.background.cardSolid }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Send recognition</Text>
                <TouchableOpacity onPress={() => setShowForm(false)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
                  <X size={24} color={theme.text.muted} />
                </TouchableOpacity>
              </View>

              <Input value={toName} onChangeText={setToName} label="Name" placeholder="How should we address them?" />
              <Input
                value={email}
                onChangeText={setEmail}
                label="School email *"
                placeholder="name@school.edu"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Text style={[styles.from, { color: theme.text.muted }]}>
                They see the note only after they agree. It is not a public board.
              </Text>
              <Input
                value={message}
                onChangeText={setMessage}
                label="Message"
                placeholder="What did they do well?"
                multiline
                autoCapitalize="sentences"
              />

              <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Category</Text>
              <View style={styles.categoryRow}>
                {CATEGORIES.map((c) => {
                  const active = category === c.value;
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={c.value}
                      onPress={() => setCategory(c.value)}
                      style={[
                        styles.categoryOption,
                        { backgroundColor: active ? c.color : theme.background.card },
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryText,
                          { color: active ? colors.white : theme.text.secondary },
                        ]}
                      >
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Button
                title="Send recognition"
                onPress={handleCreate}
                loading={saving}
                disabled={!email.trim() || !message.trim()}
                fullWidth
              />
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  emptyCard: { alignItems: 'center', gap: spacing.sm },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  card: { marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  recipient: { flex: 1, fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  badge: { paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: 999 },
  badgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.white },
  message: { fontSize: fontSize.sm, lineHeight: 20 },
  from: { fontSize: fontSize.xs, marginTop: spacing.sm, fontStyle: 'italic' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '85%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginBottom: spacing.sm },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  categoryOption: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 999 },
  categoryText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
});

export default RecognitionScreen;
