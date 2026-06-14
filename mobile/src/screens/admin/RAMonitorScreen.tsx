import React, { useCallback, useEffect, useState } from 'react';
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
import { ArrowLeft, AlertTriangle, Check, X, MessageSquarePlus, User as UserIcon } from 'lucide-react-native';

import { GradientBackground, Card, Button, Input } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import {
  fetchResidentFlags,
  updateFlagStatus,
  fetchMyResidents,
  fetchRANotes,
  addRANote,
  ResidentFlagWithResident,
} from '../../services/residenceLife';
import {
  fontSize,
  fontWeight,
  spacing,
  lightTheme,
  darkTheme,
  colors,
} from '../../constants';
import { User, RANote, FlagSeverity } from '../../types';

type Tab = 'flags' | 'residents';

const severityColor = (severity: FlagSeverity) =>
  severity === 'high' ? colors.red[500] : severity === 'medium' ? colors.orange[500] : colors.yellow[500];

export function RAMonitorScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [tab, setTab] = useState<Tab>('flags');
  const [flags, setFlags] = useState<ResidentFlagWithResident[]>([]);
  const [residents, setResidents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedResident, setSelectedResident] = useState<User | null>(null);
  const [notes, setNotes] = useState<RANote[]>([]);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const load = useCallback(async () => {
    try {
      const [openFlags, myResidents] = await Promise.all([
        fetchResidentFlags('open'),
        fetchMyResidents(),
      ]);
      setFlags(openFlags);
      setResidents(myResidents);
    } catch (err) {
      console.error('Error loading RA monitor data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleFlagAction = async (flagId: string, status: 'acknowledged' | 'resolved') => {
    try {
      await updateFlagStatus(flagId, status, user?.id);
      setFlags((prev) => prev.filter((f) => f.id !== flagId));
    } catch (err) {
      console.error('Error updating flag:', err);
      Alert.alert('Error', 'Could not update the flag.');
    }
  };

  const openResident = async (resident: User) => {
    setSelectedResident(resident);
    setNoteText('');
    try {
      const residentNotes = await fetchRANotes(resident.id);
      setNotes(residentNotes);
    } catch (err) {
      console.error('Error loading notes:', err);
      setNotes([]);
    }
  };

  const handleAddNote = async () => {
    if (!user || !selectedResident || !noteText.trim()) return;
    setSavingNote(true);
    try {
      const note = await addRANote(selectedResident.id, user.id, noteText.trim());
      setNotes((prev) => [note, ...prev]);
      setNoteText('');
    } catch (err) {
      console.error('Error adding note:', err);
      Alert.alert('Error', 'Could not save the note.');
    } finally {
      setSavingNote(false);
    }
  };

  const residentLabel = (r?: User) => {
    if (!r) return 'Resident';
    const parts = [r.residence_hall, r.floor ? `Floor ${r.floor}` : null, r.room_number ? `Rm ${r.room_number}` : null].filter(Boolean);
    return parts.join(' • ');
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>RA Monitor</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.tabs}>
          {(['flags', 'residents'] as Tab[]).map((t) => {
            const active = tab === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                style={[styles.tab, { backgroundColor: active ? theme.text.accent : 'transparent' }]}
              >
                <Text style={[styles.tabText, { color: active ? colors.white : theme.text.secondary }]}>
                  {t === 'flags' ? `Alerts (${flags.length})` : `Residents (${residents.length})`}
                </Text>
              </TouchableOpacity>
            );
          })}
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
            {tab === 'flags' && (
              <>
                {flags.length === 0 && (
                  <Card variant="default" padding="lg" style={styles.emptyCard}>
                    <Check size={32} color={colors.green[500]} />
                    <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                      No open alerts. Your residents are doing okay.
                    </Text>
                  </Card>
                )}
                {flags.map((flag) => (
                  <Card key={flag.id} variant="default" padding="lg" style={styles.flagCard}>
                    <View style={styles.flagHeader}>
                      <AlertTriangle size={18} color={severityColor(flag.severity)} />
                      <Text style={[styles.flagResident, { color: theme.text.primary }]}>
                        {flag.resident?.name ?? 'Resident'}
                      </Text>
                      <View style={[styles.severityBadge, { backgroundColor: severityColor(flag.severity) }]}>
                        <Text style={styles.severityText}>{flag.severity.toUpperCase()}</Text>
                      </View>
                    </View>
                    <Text style={[styles.flagMeta, { color: theme.text.muted }]}>
                      {residentLabel(flag.resident)}
                    </Text>
                    {!!flag.note && (
                      <Text style={[styles.flagNote, { color: theme.text.secondary }]}>{flag.note}</Text>
                    )}
                    <View style={styles.flagActions}>
                      <TouchableOpacity
                        style={[styles.flagActionBtn, { backgroundColor: theme.background.card }]}
                        onPress={() => handleFlagAction(flag.id, 'acknowledged')}
                      >
                        <Text style={[styles.flagActionText, { color: theme.text.accent }]}>Acknowledge</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.flagActionBtn, { backgroundColor: colors.green[500] }]}
                        onPress={() => handleFlagAction(flag.id, 'resolved')}
                      >
                        <Text style={[styles.flagActionText, { color: colors.white }]}>Resolve</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                ))}
              </>
            )}

            {tab === 'residents' && (
              <>
                {residents.length === 0 && (
                  <Card variant="default" padding="lg" style={styles.emptyCard}>
                    <UserIcon size={32} color={theme.text.muted} />
                    <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                      No residents found for your assignment yet.
                    </Text>
                  </Card>
                )}
                {residents.map((resident) => (
                  <TouchableOpacity key={resident.id} onPress={() => openResident(resident)}>
                    <Card variant="default" padding="md" style={styles.residentCard}>
                      <View style={styles.residentRow}>
                        <View>
                          <Text style={[styles.residentName, { color: theme.text.primary }]}>
                            {resident.name}
                          </Text>
                          <Text style={[styles.residentMeta, { color: theme.text.secondary }]}>
                            {residentLabel(resident) || resident.email}
                          </Text>
                        </View>
                        <MessageSquarePlus size={20} color={theme.text.accent} />
                      </View>
                    </Card>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </ScrollView>
        )}

        {/* Resident notes modal */}
        <Modal
          visible={!!selectedResident}
          transparent
          animationType="slide"
          onRequestClose={() => setSelectedResident(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.background.cardSolid }]}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={[styles.modalTitle, { color: theme.text.primary }]}>
                    {selectedResident?.name}
                  </Text>
                  <Text style={[styles.residentMeta, { color: theme.text.secondary }]}>
                    {residentLabel(selectedResident ?? undefined)}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedResident(null)}>
                  <X size={24} color={theme.text.muted} />
                </TouchableOpacity>
              </View>

              <Input
                value={noteText}
                onChangeText={setNoteText}
                placeholder="Add a check-in note..."
                multiline
                autoCapitalize="sentences"
              />
              <Button
                title="Save Note"
                onPress={handleAddNote}
                loading={savingNote}
                disabled={!noteText.trim()}
                fullWidth
              />

              <Text style={[styles.notesHeading, { color: theme.text.purple }]}>History</Text>
              <ScrollView style={styles.notesList} showsVerticalScrollIndicator={false}>
                {notes.length === 0 && (
                  <Text style={[styles.residentMeta, { color: theme.text.muted }]}>No notes yet.</Text>
                )}
                {notes.map((note) => (
                  <View key={note.id} style={[styles.noteItem, { borderColor: theme.border.default }]}>
                    <Text style={[styles.noteText, { color: theme.text.primary }]}>{note.note}</Text>
                    <Text style={[styles.noteDate, { color: theme.text.muted }]}>
                      {new Date(note.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                ))}
              </ScrollView>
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
  tabs: { flexDirection: 'row', paddingHorizontal: spacing.xl, gap: spacing.sm, marginBottom: spacing.md },
  tab: { flex: 1, paddingVertical: spacing.sm, borderRadius: 999, alignItems: 'center' },
  tabText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  emptyCard: { alignItems: 'center', gap: spacing.md },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  flagCard: { marginBottom: spacing.md },
  flagHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flagResident: { flex: 1, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  severityBadge: { paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: 999 },
  severityText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.white },
  flagMeta: { fontSize: fontSize.xs, marginTop: spacing.xs },
  flagNote: { fontSize: fontSize.sm, marginTop: spacing.sm, lineHeight: 20 },
  flagActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flagActionBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: 999, alignItems: 'center' },
  flagActionText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  residentCard: { marginBottom: spacing.sm },
  residentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  residentName: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  residentMeta: { fontSize: fontSize.sm, marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  notesHeading: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginTop: spacing.lg, marginBottom: spacing.sm },
  notesList: { maxHeight: 220 },
  noteItem: { paddingVertical: spacing.sm, borderBottomWidth: 1 },
  noteText: { fontSize: fontSize.sm, lineHeight: 20 },
  noteDate: { fontSize: fontSize.xs, marginTop: spacing.xs },
});

export default RAMonitorScreen;
