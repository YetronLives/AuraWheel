import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Platform,
  Alert,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { ArrowLeft, Plus, X, Clock, MapPin, Trash2, Check } from 'lucide-react-native';

import { GradientBackground, Card, Button, Input } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import {
  fetchClassSchedule,
  createClass,
  updateClass,
  deleteClass,
} from '../../services/schedule';
import { fetchCampusPlaces } from '../../services/residenceLife';
import { ClassSchedule, CampusPlace } from '../../types';
import {
  fontSize,
  fontWeight,
  spacing,
  borderRadius,
  lightTheme,
  darkTheme,
  colors,
  DAYS_OF_WEEK,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';

const CLASS_COLORS = [
  colors.purple[400],
  colors.pink[400],
  colors.blue[400],
  colors.green[400],
  colors.orange[400],
  colors.yellow[400],
  colors.red[400],
  colors.indigo[400],
];

interface ClassForm {
  id?: string;
  name: string;
  days: string[];
  start_time: string;
  end_time: string;
  color: string;
  semester: string;
  place_id?: string;
  location_text?: string;
}

const defaultForm = (): ClassForm => ({
  name: '',
  days: [],
  start_time: '09:00',
  end_time: '10:00',
  color: CLASS_COLORS[0],
  semester: '',
});

const todayName = () => DAYS_OF_WEEK[(new Date().getDay() + 6) % 7]; // Mon-first index

const toDate = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};

const toHHMM = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const formatTime = (hhmm: string) =>
  toDate(hhmm).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export function ScheduleScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const { classSchedule, setClassSchedule, addClass, updateClass: updateClassInStore, removeClass } =
    useAppStore();
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string>(todayName());
  const [campusPlaces, setCampusPlaces] = useState<CampusPlace[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ClassForm>(defaultForm());
  const [saving, setSaving] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchClassSchedule(user.id)
      .then(setClassSchedule)
      .catch((err) => console.error('Error loading schedule:', err))
      .finally(() => setLoading(false));
    fetchCampusPlaces(user.campus)
      .then(setCampusPlaces)
      .catch((err) => console.error('Error loading campus places:', err));
  }, [user?.id, user?.campus]);

  const classesByDay = useMemo(() => {
    const map: Record<string, number> = {};
    classSchedule.forEach((c) => c.days?.forEach((d) => (map[d] = (map[d] || 0) + 1)));
    return map;
  }, [classSchedule]);

  const dayClasses = useMemo(
    () =>
      classSchedule
        .filter((c) => c.days?.includes(selectedDay))
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [classSchedule, selectedDay]
  );

  const toggleDay = (day: string) => {
    setForm((f) => ({
      ...f,
      days: f.days.includes(day) ? f.days.filter((d) => d !== day) : [...f.days, day],
    }));
  };

  const openAdd = () => {
    setForm({ ...defaultForm(), days: [selectedDay] });
    setShowForm(true);
  };

  const openEdit = (cls: ClassSchedule) => {
    setForm({
      id: cls.id,
      name: cls.name,
      days: cls.days ?? [],
      start_time: cls.start_time?.slice(0, 5) || '09:00',
      end_time: cls.end_time?.slice(0, 5) || '10:00',
      color: cls.color || CLASS_COLORS[0],
      semester: cls.semester || '',
      place_id: cls.place_id,
      location_text: cls.location_text,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!user || !form.name.trim() || form.days.length === 0) return;
    setSaving(true);
    try {
      const payload = {
        user_id: user.id,
        name: form.name.trim(),
        days: form.days,
        start_time: form.start_time,
        end_time: form.end_time,
        color: form.color,
        semester: form.semester.trim() || undefined,
        place_id: form.place_id,
        location_text: form.location_text,
      };
      if (form.id) {
        const updated = await updateClass(form.id, payload);
        updateClassInStore(form.id, updated);
      } else {
        const created = await createClass(payload);
        addClass(created);
      }
      setShowForm(false);
    } catch (err: any) {
      Alert.alert('Could not save class', err?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete class', 'Remove this class from your schedule?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteClass(id);
            removeClass(id);
          } catch (err: any) {
            Alert.alert('Could not delete', err?.message ?? 'Please try again.');
          }
        },
      },
    ]);
  };

  const onChangeStart = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowStartPicker(false);
    if (event.type !== 'dismissed' && date) setForm((f) => ({ ...f, start_time: toHHMM(date) }));
  };

  const onChangeEnd = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowEndPicker(false);
    if (event.type !== 'dismissed' && date) setForm((f) => ({ ...f, end_time: toHHMM(date) }));
  };

  const selectPlace = (place: CampusPlace | null) => {
    setForm((f) => ({
      ...f,
      place_id: place?.id,
      location_text: place?.name,
    }));
    setShowLocationPicker(false);
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>My Schedule</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Day selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.dayStrip}
          contentContainerStyle={styles.dayStripContent}
        >
          {DAYS_OF_WEEK.map((day) => {
            const active = day === selectedDay;
            const count = classesByDay[day] || 0;
            return (
              <TouchableOpacity
                key={day}
                onPress={() => setSelectedDay(day)}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: active ? theme.text.accent : theme.background.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dayPillText,
                    { color: active ? colors.white : theme.text.secondary },
                  ]}
                >
                  {day.substring(0, 3)}
                </Text>
                {count > 0 && (
                  <View
                    style={[
                      styles.dayDot,
                      { backgroundColor: active ? colors.white : theme.text.accent },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Day timeline */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <ActivityIndicator color={theme.text.accent} style={{ marginVertical: spacing.xl }} />
          ) : dayClasses.length === 0 ? (
            <Card variant="default" padding="lg" style={styles.emptyCard}>
              <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>
                No classes on {selectedDay}
              </Text>
              <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                Tap the + button to add a class to your schedule.
              </Text>
            </Card>
          ) : (
            dayClasses.map((cls) => (
              <TouchableOpacity key={cls.id} activeOpacity={0.8} onPress={() => openEdit(cls)}>
                <Card variant="default" padding="md" style={styles.classCard}>
                  <View style={styles.classRow}>
                    <View
                      style={[styles.colorStripe, { backgroundColor: cls.color || CLASS_COLORS[0] }]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.className, { color: theme.text.primary }]}>
                        {cls.name}
                      </Text>
                      <View style={styles.metaRow}>
                        <Clock size={14} color={theme.text.accent} />
                        <Text style={[styles.metaText, { color: theme.text.secondary }]}>
                          {formatTime(cls.start_time)} - {formatTime(cls.end_time)}
                        </Text>
                      </View>
                      {!!cls.location_text && (
                        <TouchableOpacity
                          style={styles.metaRow}
                          onPress={() => navigation.navigate('CampusMap')}
                        >
                          <MapPin size={14} color={theme.text.accent} />
                          <Text style={[styles.metaText, styles.locationLink, { color: theme.text.accent }]}>
                            {cls.location_text}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <TouchableOpacity onPress={() => handleDelete(cls.id)} hitSlop={8}>
                      <Trash2 size={18} color={theme.text.muted} />
                    </TouchableOpacity>
                  </View>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

        {/* Add FAB */}
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.text.accent }]}
          onPress={openAdd}
          activeOpacity={0.85}
        >
          <Plus size={24} color={colors.white} />
        </TouchableOpacity>

        {/* Add/Edit modal */}
        <Modal
          visible={showForm}
          transparent
          animationType="slide"
          onRequestClose={() => setShowForm(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={[styles.modalCard, { backgroundColor: theme.background.primary }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>
                  {form.id ? 'Edit class' : 'Add class'}
                </Text>
                <TouchableOpacity onPress={() => setShowForm(false)}>
                  <X size={24} color={theme.text.secondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Input
                  value={form.name}
                  onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
                  placeholder="e.g. Intro to Psychology"
                  label="Class name"
                />

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Days</Text>
                <View style={styles.daysGrid}>
                  {DAYS_OF_WEEK.map((day) => {
                    const active = form.days.includes(day);
                    return (
                      <TouchableOpacity
                        key={day}
                        onPress={() => toggleDay(day)}
                        style={[
                          styles.dayButton,
                          { backgroundColor: active ? theme.text.accent : theme.background.card },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayButtonText,
                            { color: active ? colors.white : theme.text.primary },
                          ]}
                        >
                          {day.substring(0, 3)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.timeRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Start</Text>
                    <TouchableOpacity
                      style={[styles.timeField, { backgroundColor: theme.background.card }]}
                      onPress={() => setShowStartPicker((s) => !s)}
                    >
                      <Clock size={16} color={theme.text.accent} />
                      <Text style={[styles.timeText, { color: theme.text.primary }]}>
                        {formatTime(form.start_time)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>End</Text>
                    <TouchableOpacity
                      style={[styles.timeField, { backgroundColor: theme.background.card }]}
                      onPress={() => setShowEndPicker((s) => !s)}
                    >
                      <Clock size={16} color={theme.text.accent} />
                      <Text style={[styles.timeText, { color: theme.text.primary }]}>
                        {formatTime(form.end_time)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {showStartPicker && (
                  <DateTimePicker
                    value={toDate(form.start_time)}
                    mode="time"
                    is24Hour={false}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={onChangeStart}
                  />
                )}
                {showEndPicker && (
                  <DateTimePicker
                    value={toDate(form.end_time)}
                    mode="time"
                    is24Hour={false}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={onChangeEnd}
                  />
                )}

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Color</Text>
                <View style={styles.colorRow}>
                  {CLASS_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      onPress={() => setForm((f) => ({ ...f, color: c }))}
                      style={[styles.colorSwatch, { backgroundColor: c }]}
                    >
                      {form.color === c && <Check size={16} color={colors.white} />}
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Location</Text>
                <TouchableOpacity
                  style={[styles.locationField, { backgroundColor: theme.background.card }]}
                  onPress={() => setShowLocationPicker(true)}
                >
                  <MapPin size={16} color={theme.text.accent} />
                  <Text
                    style={[
                      styles.timeText,
                      { color: form.location_text ? theme.text.primary : theme.text.muted },
                    ]}
                  >
                    {form.location_text || 'Link a place from the campus map'}
                  </Text>
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>
                  Semester (optional)
                </Text>
                <Input
                  value={form.semester}
                  onChangeText={(t) => setForm((f) => ({ ...f, semester: t }))}
                  placeholder="e.g. Fall 2026"
                />

                <Button
                  title={form.id ? 'Save changes' : 'Add class'}
                  onPress={handleSave}
                  loading={saving}
                  disabled={!form.name.trim() || form.days.length === 0}
                  fullWidth
                />
                <View style={{ height: spacing.xl }} />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Location picker modal */}
        <Modal
          visible={showLocationPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowLocationPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: theme.background.primary }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>
                  Choose a location
                </Text>
                <TouchableOpacity onPress={() => setShowLocationPicker(false)}>
                  <X size={24} color={theme.text.secondary} />
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 360 }}>
                <TouchableOpacity
                  style={[styles.placeOption, { borderBottomColor: theme.border.default }]}
                  onPress={() => selectPlace(null)}
                >
                  <Text style={[styles.placeName, { color: theme.text.secondary }]}>No location</Text>
                </TouchableOpacity>
                {campusPlaces.map((place) => (
                  <TouchableOpacity
                    key={place.id}
                    style={[styles.placeOption, { borderBottomColor: theme.border.default }]}
                    onPress={() => selectPlace(place)}
                  >
                    <MapPin size={16} color={theme.text.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.placeName, { color: theme.text.primary }]}>
                        {place.name}
                      </Text>
                      {!!place.address && (
                        <Text style={[styles.placeAddress, { color: theme.text.muted }]}>
                          {place.address}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
                {campusPlaces.length === 0 && (
                  <Text style={[styles.placeAddress, { color: theme.text.muted, padding: spacing.md }]}>
                    No campus places available yet for your campus.
                  </Text>
                )}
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  dayStrip: {
    flexGrow: 0,
    marginBottom: spacing.md,
  },
  dayStripContent: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  dayPill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    alignItems: 'center',
    minWidth: 52,
  },
  dayPillText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 4,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 140,
  },
  emptyCard: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  emptyText: {
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
  classCard: {
    marginBottom: spacing.md,
  },
  classRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  colorStripe: {
    width: 5,
    alignSelf: 'stretch',
    borderRadius: 3,
    minHeight: 44,
  },
  className: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  metaText: {
    fontSize: fontSize.sm,
  },
  locationLink: {
    textDecorationLine: 'underline',
    fontWeight: fontWeight.medium,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.xxl,
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalCard: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  fieldLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dayButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
  },
  dayButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  timeField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.button,
  },
  timeText: {
    fontSize: fontSize.base,
    flex: 1,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.button,
  },
  placeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  placeName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  placeAddress: {
    fontSize: fontSize.sm,
    marginTop: 2,
  },
});

export default ScheduleScreen;
