import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, AlertTriangle, ChevronDown, Check, X } from 'lucide-react-native';

import { GradientBackground, Card, Button, Input } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { fetchMyResidents } from '../../services/residenceLife';
import { createResidentFlag } from '../../services/staffTools';
import { fontSize, fontWeight, spacing, lightTheme, darkTheme, colors } from '../../constants';
import { User, FlagSeverity } from '../../types';

const SEVERITIES: { value: FlagSeverity; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: colors.yellow[500] },
  { value: 'medium', label: 'Medium', color: colors.orange[500] },
  { value: 'high', label: 'High', color: colors.red[500] },
];

export function IncidentReportScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [residents, setResidents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<User | null>(null);
  const [severity, setSeverity] = useState<FlagSeverity>('medium');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const myResidents = await fetchMyResidents();
      setResidents(myResidents);
    } catch (err) {
      console.error('Error loading residents:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async () => {
    if (!user || !selected || !note.trim()) return;
    setSubmitting(true);
    try {
      await createResidentFlag({
        resident_id: selected.id,
        ra_id: user.id,
        severity,
        note: note.trim(),
      });
      Alert.alert('Concern submitted', 'This resident has been flagged for follow-up.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
      setSelected(null);
      setNote('');
      setSeverity('medium');
    } catch (err) {
      console.error('Error submitting concern:', err);
      Alert.alert('Error', 'Could not submit this concern.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Report a Concern</Text>
          <View style={{ width: 24 }} />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.text.accent} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <Card variant="default" padding="lg" style={styles.introCard}>
              <AlertTriangle size={22} color={colors.orange[500]} />
              <Text style={[styles.introText, { color: theme.text.secondary }]}>
                Flag a resident who may need support. They won’t be notified — this routes to the
                care team for follow-up.
              </Text>
            </Card>

            {/* Resident picker */}
            <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Resident</Text>
            <TouchableOpacity
              style={[styles.selector, { backgroundColor: theme.background.card, borderColor: theme.border.default }]}
              onPress={() => setPickerOpen(true)}
            >
              <Text style={[styles.selectorText, { color: selected ? theme.text.primary : theme.text.muted }]}>
                {selected ? selected.name : 'Select a resident'}
              </Text>
              <ChevronDown size={20} color={theme.text.muted} />
            </TouchableOpacity>

            {/* Severity */}
            <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Severity</Text>
            <View style={styles.severityRow}>
              {SEVERITIES.map((s) => {
                const active = severity === s.value;
                return (
                  <TouchableOpacity
                    key={s.value}
                    onPress={() => setSeverity(s.value)}
                    style={[
                      styles.severityOption,
                      { backgroundColor: active ? s.color : theme.background.card },
                    ]}
                  >
                    <Text
                      style={[
                        styles.severityText,
                        { color: active ? colors.white : theme.text.secondary },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Note */}
            <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>What happened?</Text>
            <Input
              value={note}
              onChangeText={setNote}
              placeholder="Describe what you observed..."
              multiline
              autoCapitalize="sentences"
            />

            <View style={{ height: spacing.md }} />
            <Button
              title="Submit concern"
              onPress={handleSubmit}
              loading={submitting}
              disabled={!selected || !note.trim()}
              fullWidth
            />
          </ScrollView>
        )}

        {/* Resident picker modal */}
        <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.background.cardSolid }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>Select resident</Text>
                <TouchableOpacity onPress={() => setPickerOpen(false)}>
                  <X size={24} color={theme.text.muted} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                {residents.length === 0 && (
                  <Text style={[styles.introText, { color: theme.text.muted }]}>
                    No residents are linked to you yet.
                  </Text>
                )}
                {residents.map((r) => {
                  const isSel = selected?.id === r.id;
                  return (
                    <TouchableOpacity
                      key={r.id}
                      style={[styles.residentRow, { borderColor: theme.border.default }]}
                      onPress={() => {
                        setSelected(r);
                        setPickerOpen(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.residentName, { color: theme.text.primary }]}>{r.name}</Text>
                        <Text style={[styles.residentMeta, { color: theme.text.secondary }]}>
                          {[r.residence_hall, r.room_number ? `Rm ${r.room_number}` : null]
                            .filter(Boolean)
                            .join(' • ') || r.email}
                        </Text>
                      </View>
                      {isSel && <Check size={20} color={theme.text.accent} />}
                    </TouchableOpacity>
                  );
                })}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  introCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  introText: { flex: 1, fontSize: fontSize.sm, lineHeight: 20 },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginBottom: spacing.sm },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  selectorText: { fontSize: fontSize.base },
  severityRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  severityOption: { flex: 1, paddingVertical: spacing.sm, borderRadius: 999, alignItems: 'center' },
  severityText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '80%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  residentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  residentName: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  residentMeta: { fontSize: fontSize.sm, marginTop: 2 },
});

export default IncidentReportScreen;
