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
import { ArrowLeft, Wrench, Plus, X } from 'lucide-react-native';

import { GradientBackground, Card, Button, Input } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import {
  fetchMaintenanceRequests,
  createMaintenanceRequest,
  updateMaintenanceStatus,
} from '../../services/staffTools';
import { fontSize, fontWeight, spacing, lightTheme, darkTheme, colors } from '../../constants';
import { MaintenanceRequest, MaintenancePriority, MaintenanceStatus } from '../../types';

const PRIORITIES: { value: MaintenancePriority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: colors.green[500] },
  { value: 'medium', label: 'Medium', color: colors.yellow[500] },
  { value: 'high', label: 'High', color: colors.orange[500] },
  { value: 'urgent', label: 'Urgent', color: colors.red[500] },
];

const priorityColor = (p: MaintenancePriority) =>
  PRIORITIES.find((x) => x.value === p)?.color ?? colors.gray[400];

const statusLabel: Record<MaintenanceStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  cancelled: 'Cancelled',
};

export function MaintenanceScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<MaintenancePriority>('medium');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchMaintenanceRequests();
      setRequests(data);
    } catch (err) {
      console.error('Error loading maintenance requests:', err);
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

  const handleCreate = async () => {
    if (!user || !title.trim()) return;
    setSaving(true);
    try {
      const created = await createMaintenanceRequest({
        reported_by: user.id,
        residence_hall_id: user.residence_hall_id,
        title: title.trim(),
        description: description.trim() || undefined,
        location_text: location.trim() || undefined,
        priority,
      });
      setRequests((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setLocation('');
      setPriority('medium');
      setShowForm(false);
    } catch (err) {
      console.error('Error creating maintenance request:', err);
      Alert.alert('Error', 'Could not submit this work order.');
    } finally {
      setSaving(false);
    }
  };

  const cycleStatus = (req: MaintenanceRequest) => {
    const options: { label: string; status: MaintenanceStatus }[] = [
      { label: 'Mark open', status: 'open' },
      { label: 'Mark in progress', status: 'in_progress' },
      { label: 'Mark resolved', status: 'resolved' },
      { label: 'Cancel order', status: 'cancelled' },
    ];
    Alert.alert(req.title, 'Update status', [
      ...options.map((o) => ({
        text: o.label,
        onPress: async () => {
          try {
            await updateMaintenanceStatus(req.id, o.status);
            setRequests((prev) =>
              prev.map((r) => (r.id === req.id ? { ...r, status: o.status } : r))
            );
          } catch (err) {
            console.error('Error updating status:', err);
            Alert.alert('Error', 'Could not update status.');
          }
        },
      })),
      { text: 'Close', style: 'cancel' as const },
    ]);
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Maintenance</Text>
          <TouchableOpacity onPress={() => setShowForm(true)}>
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
            {requests.length === 0 && (
              <Card variant="default" padding="lg" style={styles.emptyCard}>
                <Wrench size={28} color={theme.text.muted} />
                <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                  No work orders yet. Tap + to submit one.
                </Text>
              </Card>
            )}
            {requests.map((r) => (
              <TouchableOpacity key={r.id} onPress={() => cycleStatus(r)}>
                <Card variant="default" padding="md" style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={[styles.priorityDot, { backgroundColor: priorityColor(r.priority) }]} />
                    <Text style={[styles.cardTitle, { color: theme.text.primary }]} numberOfLines={1}>
                      {r.title}
                    </Text>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor:
                            r.status === 'resolved' ? colors.green[500] : theme.background.card,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          { color: r.status === 'resolved' ? colors.white : theme.text.secondary },
                        ]}
                      >
                        {statusLabel[r.status]}
                      </Text>
                    </View>
                  </View>
                  {!!r.location_text && (
                    <Text style={[styles.cardMeta, { color: theme.text.muted }]}>{r.location_text}</Text>
                  )}
                  {!!r.description && (
                    <Text style={[styles.cardDesc, { color: theme.text.secondary }]} numberOfLines={2}>
                      {r.description}
                    </Text>
                  )}
                </Card>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Create modal */}
        <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.background.cardSolid }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>New work order</Text>
                <TouchableOpacity onPress={() => setShowForm(false)}>
                  <X size={24} color={theme.text.muted} />
                </TouchableOpacity>
              </View>

              <Input value={title} onChangeText={setTitle} label="Title" placeholder="e.g. Broken laundry dryer" />
              <Input
                value={location}
                onChangeText={setLocation}
                label="Location"
                placeholder="e.g. West Hall laundry room"
              />
              <Input
                value={description}
                onChangeText={setDescription}
                label="Description"
                placeholder="Add any details..."
                multiline
                autoCapitalize="sentences"
              />

              <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Priority</Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map((p) => {
                  const active = priority === p.value;
                  return (
                    <TouchableOpacity
                      key={p.value}
                      onPress={() => setPriority(p.value)}
                      style={[
                        styles.priorityOption,
                        { backgroundColor: active ? p.color : theme.background.card },
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityText,
                          { color: active ? colors.white : theme.text.secondary },
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Button
                title="Submit work order"
                onPress={handleCreate}
                loading={saving}
                disabled={!title.trim()}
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
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  priorityDot: { width: 10, height: 10, borderRadius: 5 },
  cardTitle: { flex: 1, fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  statusPill: { paddingVertical: 2, paddingHorizontal: spacing.sm, borderRadius: 999 },
  statusPillText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  cardMeta: { fontSize: fontSize.xs, marginTop: spacing.xs },
  cardDesc: { fontSize: fontSize.sm, marginTop: spacing.xs, lineHeight: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '88%' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginBottom: spacing.sm },
  priorityRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  priorityOption: { flex: 1, paddingVertical: spacing.sm, borderRadius: 999, alignItems: 'center' },
  priorityText: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
});

export default MaintenanceScreen;
