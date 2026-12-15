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
import { ArrowLeft, Play, Square, MapPin, CheckCircle2, AlertTriangle, Plus, X } from 'lucide-react-native';

import { GradientBackground, Card, Button, Input } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import {
  fetchActiveDutyShift,
  fetchDutyShifts,
  startDutyShift,
  endDutyShift,
  fetchRounds,
  createRoundsEntry,
} from '../../services/staffTools';
import { fontSize, fontWeight, spacing, lightTheme, darkTheme, colors } from '../../constants';
import { DutyShift, RoundsEntry, RoundsStatus } from '../../types';

const fmtTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '--';
const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString() : '');

export function DutyLogScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [activeShift, setActiveShift] = useState<DutyShift | null>(null);
  const [shifts, setShifts] = useState<DutyShift[]>([]);
  const [rounds, setRounds] = useState<RoundsEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [showRound, setShowRound] = useState(false);
  const [roundNote, setRoundNote] = useState('');
  const [roundLocation, setRoundLocation] = useState('');
  const [roundStatus, setRoundStatus] = useState<RoundsStatus>('ok');
  const [savingRound, setSavingRound] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [active, allShifts] = await Promise.all([
        fetchActiveDutyShift(user.id),
        fetchDutyShifts(user.id),
      ]);
      setActiveShift(active);
      setShifts(allShifts);
      const roundEntries = await fetchRounds(user.id, active?.id);
      setRounds(roundEntries);
    } catch (err) {
      console.error('Error loading duty data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleStart = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const shift = await startDutyShift(user.id, undefined, user.residence_hall_id);
      setActiveShift(shift);
      await load();
    } catch (err) {
      console.error('Error starting duty:', err);
      Alert.alert('Error', 'Could not start your shift.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnd = async () => {
    if (!activeShift) return;
    Alert.alert('End shift', 'End your current duty shift?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'End shift',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await endDutyShift(activeShift.id);
            setActiveShift(null);
            await load();
          } catch (err) {
            console.error('Error ending duty:', err);
            Alert.alert('Error', 'Could not end your shift.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const handleAddRound = async () => {
    if (!user || !roundNote.trim()) return;
    setSavingRound(true);
    try {
      const entry = await createRoundsEntry({
        staff_id: user.id,
        duty_shift_id: activeShift?.id,
        location_text: roundLocation.trim() || undefined,
        note: roundNote.trim(),
        status: roundStatus,
      });
      setRounds((prev) => [entry, ...prev]);
      setRoundNote('');
      setRoundLocation('');
      setRoundStatus('ok');
      setShowRound(false);
    } catch (err) {
      console.error('Error logging round:', err);
      Alert.alert('Error', 'Could not log this round.');
    } finally {
      setSavingRound(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Duty & Rounds</Text>
          <View style={{ width: 24 }} />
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
            {/* Duty status */}
            <Card variant="default" padding="lg" style={styles.statusCard}>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: activeShift ? colors.green[500] : theme.text.muted },
                  ]}
                />
                <Text style={[styles.statusText, { color: theme.text.primary }]}>
                  {activeShift ? 'On duty' : 'Off duty'}
                </Text>
              </View>
              {activeShift && (
                <Text style={[styles.statusMeta, { color: theme.text.secondary }]}>
                  Started {fmtTime(activeShift.started_at)}
                </Text>
              )}
              {activeShift ? (
                <Button
                  title="End shift"
                  variant="outline"
                  onPress={handleEnd}
                  loading={busy}
                  icon={<Square size={18} color={theme.text.accent} />}
                  fullWidth
                />
              ) : (
                <Button
                  title="Start duty"
                  onPress={handleStart}
                  loading={busy}
                  icon={<Play size={18} color={colors.white} />}
                  fullWidth
                />
              )}
            </Card>

            {/* Rounds */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
                {activeShift ? 'This shift’s rounds' : 'Recent rounds'}
              </Text>
              <TouchableOpacity style={styles.addBtn} onPress={() => setShowRound(true)}>
                <Plus size={18} color={theme.text.accent} />
                <Text style={[styles.addBtnText, { color: theme.text.accent }]}>Log round</Text>
              </TouchableOpacity>
            </View>

            {rounds.length === 0 && (
              <Card variant="default" padding="lg" style={styles.emptyCard}>
                <MapPin size={28} color={theme.text.muted} />
                <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                  No rounds logged yet. Tap “Log round” as you check areas.
                </Text>
              </Card>
            )}
            {rounds.map((r) => (
              <Card key={r.id} variant="default" padding="md" style={styles.roundCard}>
                <View style={styles.roundHeader}>
                  {r.status === 'concern' ? (
                    <AlertTriangle size={18} color={colors.orange[500]} />
                  ) : (
                    <CheckCircle2 size={18} color={colors.green[500]} />
                  )}
                  <Text style={[styles.roundLocation, { color: theme.text.primary }]}>
                    {r.location_text || (r.status === 'concern' ? 'Concern noted' : 'All clear')}
                  </Text>
                  <Text style={[styles.roundTime, { color: theme.text.muted }]}>{fmtTime(r.created_at)}</Text>
                </View>
                {!!r.note && (
                  <Text style={[styles.roundNote, { color: theme.text.secondary }]}>{r.note}</Text>
                )}
              </Card>
            ))}

            {/* Shift history */}
            <Text style={[styles.sectionTitle, { color: theme.text.purple, marginTop: spacing.lg }]}>
              Shift history
            </Text>
            {shifts.filter((s) => s.id !== activeShift?.id).length === 0 && (
              <Text style={[styles.emptyText, { color: theme.text.muted, textAlign: 'left' }]}>
                No past shifts yet.
              </Text>
            )}
            {shifts
              .filter((s) => s.id !== activeShift?.id)
              .map((s) => (
                <Card key={s.id} variant="default" padding="md" style={styles.shiftCard}>
                  <View style={styles.roundHeader}>
                    <Text style={[styles.roundLocation, { color: theme.text.primary }]}>
                      {fmtDate(s.started_at || s.scheduled_start || s.created_at)}
                    </Text>
                    <View style={[styles.statusPill, { backgroundColor: theme.background.card }]}>
                      <Text style={[styles.statusPillText, { color: theme.text.secondary }]}>{s.status}</Text>
                    </View>
                  </View>
                  <Text style={[styles.roundNote, { color: theme.text.secondary }]}>
                    {fmtTime(s.started_at)} – {fmtTime(s.ended_at)}
                  </Text>
                </Card>
              ))}
          </ScrollView>
        )}

        {/* Log round modal */}
        <Modal visible={showRound} transparent animationType="slide" onRequestClose={() => setShowRound(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.background.cardSolid }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Log a round</Text>
                <TouchableOpacity onPress={() => setShowRound(false)}>
                  <X size={24} color={theme.text.muted} />
                </TouchableOpacity>
              </View>

              <Input
                value={roundLocation}
                onChangeText={setRoundLocation}
                label="Location"
                placeholder="e.g. East Hall, Floor 3"
              />
              <Input
                value={roundNote}
                onChangeText={setRoundNote}
                label="Notes"
                placeholder="What did you observe?"
                multiline
                autoCapitalize="sentences"
              />

              <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Status</Text>
              <View style={styles.statusToggle}>
                {(['ok', 'concern'] as RoundsStatus[]).map((s) => {
                  const active = roundStatus === s;
                  const activeColor = s === 'concern' ? colors.orange[500] : colors.green[500];
                  return (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setRoundStatus(s)}
                      style={[
                        styles.statusOption,
                        { backgroundColor: active ? activeColor : theme.background.card },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusOptionText,
                          { color: active ? colors.white : theme.text.secondary },
                        ]}
                      >
                        {s === 'ok' ? 'All clear' : 'Concern'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Button
                title="Save round"
                onPress={handleAddRound}
                loading={savingRound}
                disabled={!roundNote.trim()}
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
  statusCard: { marginBottom: spacing.xl, gap: spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  statusText: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  statusMeta: { fontSize: fontSize.sm, marginTop: -spacing.xs },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.md },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  addBtnText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  emptyCard: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  roundCard: { marginBottom: spacing.sm },
  roundHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  roundLocation: { flex: 1, fontSize: fontSize.base, fontWeight: fontWeight.medium },
  roundTime: { fontSize: fontSize.xs },
  roundNote: { fontSize: fontSize.sm, marginTop: spacing.xs, lineHeight: 20 },
  shiftCard: { marginBottom: spacing.sm },
  statusPill: { paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: 999 },
  statusPillText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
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
  statusToggle: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  statusOption: { flex: 1, paddingVertical: spacing.sm, borderRadius: 999, alignItems: 'center' },
  statusOptionText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
});

export default DutyLogScreen;
