import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Check, Clock, MapPin, X } from 'lucide-react-native';

import { Button } from './Button';
import { Input } from './Input';
import { useAppStore } from '../store';
import {
  borderRadius,
  colors,
  darkTheme,
  DAYS_OF_WEEK,
  fontSize,
  fontWeight,
  lightTheme,
  spacing,
} from '../constants';
import type { CampusPlace, ClassSchedule } from '../types';

export const CLASS_COLORS = [
  colors.purple[400],
  colors.pink[400],
  colors.blue[400],
  colors.green[400],
  colors.orange[400],
  colors.yellow[400],
  colors.red[400],
  colors.indigo[400],
];

export interface ClassForm {
  name: string;
  days: string[];
  start_time: string;
  end_time: string;
  color: string;
  semester: string;
  place_id: string | null;
  location_text: string | null;
}

export const emptyClassForm = (days: string[] = []): ClassForm => ({
  name: '',
  days,
  start_time: '09:00',
  end_time: '10:00',
  color: CLASS_COLORS[0],
  semester: '',
  place_id: null,
  location_text: null,
});

export const classToForm = (cls: ClassSchedule): ClassForm => ({
  name: cls.name,
  days: cls.days ?? [],
  start_time: cls.start_time?.slice(0, 5) || '09:00',
  end_time: cls.end_time?.slice(0, 5) || '10:00',
  color: cls.color || CLASS_COLORS[0],
  semester: cls.semester ?? '',
  place_id: cls.place_id,
  location_text: cls.location_text,
});

export const formToClass = (form: ClassForm) => ({
  name: form.name.trim(),
  days: form.days,
  start_time: form.start_time,
  end_time: form.end_time,
  color: form.color,
  semester: form.semester.trim() || null,
  place_id: form.place_id,
  location_text: form.location_text,
});

const toDate = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};

const toHHMM = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export const formatClassTime = (hhmm: string) => toDate(hhmm).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

interface ClassFormModalProps {
  visible: boolean;
  initial: ClassForm;
  editing?: boolean;
  places?: CampusPlace[];
  saving?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (form: ClassForm) => void;
}

export function ClassFormModal({ visible, initial, editing, places, saving, error, onClose, onSubmit }: ClassFormModalProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [form, setForm] = useState<ClassForm>(initial);
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);
  const [choosingPlace, setChoosingPlace] = useState(false);

  // Start from `initial` each time the modal opens or is given a new class.
  const [shown, setShown] = useState({ visible, initial });
  if (shown.visible !== visible || shown.initial !== initial) {
    setShown({ visible, initial });
    if (visible) {
      setForm(initial);
      setPicker(null);
      setChoosingPlace(false);
    }
  }

  const toggleDay = (day: string) =>
    setForm((f) => ({ ...f, days: f.days.includes(day) ? f.days.filter((d) => d !== day) : [...f.days, day] }));

  const onTimeChange = (event: DateTimePickerEvent, date?: Date) => {
    const which = picker;
    if (Platform.OS === 'android') setPicker(null);
    if (event.type === 'dismissed' || !date || !which) return;
    setForm((f) => (which === 'start' ? { ...f, start_time: toHHMM(date) } : { ...f, end_time: toHHMM(date) }));
  };

  const endsBeforeStart = form.end_time <= form.start_time;
  const canSave = !!form.name.trim() && form.days.length > 0 && !endsBeforeStart;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.background.primary }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text.primary }]} accessibilityRole="header">
              {editing ? 'Edit class' : 'Add class'}
            </Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
              <X size={24} color={theme.text.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Input
              value={form.name}
              onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
              placeholder="e.g. Intro to Psychology"
              label="Class name"
              autoCapitalize="words"
              maxLength={100}
            />

            <Text style={[styles.label, { color: theme.text.secondary }]}>Days</Text>
            <View style={styles.wrapRow}>
              {DAYS_OF_WEEK.map((day) => {
                const active = form.days.includes(day);
                return (
                  <TouchableOpacity
                    key={day}
                    onPress={() => toggleDay(day)}
                    style={[styles.dayButton, { backgroundColor: active ? theme.text.accent : theme.background.card }]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={day}
                  >
                    <Text style={[styles.dayText, { color: active ? colors.white : theme.text.primary }]}>{day.substring(0, 3)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.timeRow}>
              {(['start', 'end'] as const).map((which) => (
                <View key={which} style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.text.secondary }]}>{which === 'start' ? 'Start' : 'End'}</Text>
                  <TouchableOpacity
                    style={[styles.field, { backgroundColor: theme.background.card }]}
                    onPress={() => setPicker((p) => (p === which ? null : which))}
                    accessibilityRole="button"
                    accessibilityLabel={`${which === 'start' ? 'Start' : 'End'} time ${formatClassTime(which === 'start' ? form.start_time : form.end_time)}`}
                  >
                    <Clock size={16} color={theme.text.accent} />
                    <Text style={[styles.fieldText, { color: theme.text.primary }]}>
                      {formatClassTime(which === 'start' ? form.start_time : form.end_time)}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
            {picker && (
              <DateTimePicker
                value={toDate(picker === 'start' ? form.start_time : form.end_time)}
                mode="time"
                is24Hour={false}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onTimeChange}
              />
            )}
            {endsBeforeStart && <Text style={styles.error}>The class needs to end after it starts.</Text>}

            <Text style={[styles.label, { color: theme.text.secondary }]}>Color</Text>
            <View style={styles.wrapRow}>
              {CLASS_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setForm((f) => ({ ...f, color: c }))}
                  style={[styles.swatch, { backgroundColor: c }]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: form.color === c }}
                  accessibilityLabel="Class color"
                >
                  {form.color === c && <Check size={16} color={colors.white} />}
                </TouchableOpacity>
              ))}
            </View>

            {places && (
              <>
                <Text style={[styles.label, { color: theme.text.secondary }]}>Location</Text>
                <TouchableOpacity
                  style={[styles.field, { backgroundColor: theme.background.card }]}
                  onPress={() => setChoosingPlace((v) => !v)}
                  accessibilityRole="button"
                >
                  <MapPin size={16} color={theme.text.accent} />
                  <Text style={[styles.fieldText, { color: form.location_text ? theme.text.primary : theme.text.muted }]}>
                    {form.location_text || 'Link a place from the campus map'}
                  </Text>
                </TouchableOpacity>
                {choosingPlace && (
                  <ScrollView style={[styles.placeList, { borderColor: theme.border.default }]} nestedScrollEnabled>
                    {[null, ...places].map((place) => (
                      <TouchableOpacity accessibilityRole="button"
                        key={place?.id ?? 'none'}
                        style={[styles.placeOption, { borderBottomColor: theme.border.default }]}
                        onPress={() => {
                          setForm((f) => ({ ...f, place_id: place?.id ?? null, location_text: place?.name ?? null }));
                          setChoosingPlace(false);
                        }}
                      >
                        <Text style={[styles.placeName, { color: place ? theme.text.primary : theme.text.secondary }]}>
                          {place?.name ?? 'No location'}
                        </Text>
                        {!!place?.address && <Text style={[styles.placeAddress, { color: theme.text.muted }]}>{place.address}</Text>}
                      </TouchableOpacity>
                    ))}
                    {places.length === 0 && (
                      <Text style={[styles.placeAddress, { color: theme.text.muted, padding: spacing.md }]}>
                        No campus places have been added yet.
                      </Text>
                    )}
                  </ScrollView>
                )}
              </>
            )}

            <Text style={[styles.label, { color: theme.text.secondary }]}>Semester (optional)</Text>
            <Input value={form.semester} onChangeText={(t) => setForm((f) => ({ ...f, semester: t }))} placeholder="e.g. Fall 2026" />

            {!!error && <Text style={styles.error}>{error}</Text>}
            <Button title={editing ? 'Save changes' : 'Add class'} onPress={() => onSubmit(form)} loading={saving} disabled={!canSave} fullWidth />
            <View style={{ height: spacing.xl }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  card: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
    maxHeight: '90%',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginTop: spacing.md, marginBottom: spacing.xs },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  dayButton: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: borderRadius.pill },
  dayText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  timeRow: { flexDirection: 'row', gap: spacing.md },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.button,
  },
  fieldText: { fontSize: fontSize.base, flex: 1 },
  swatch: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  placeList: { borderWidth: 1, borderRadius: borderRadius.md, marginTop: spacing.sm, maxHeight: 260, overflow: 'hidden' },
  placeOption: { paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  placeName: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  placeAddress: { fontSize: fontSize.sm, marginTop: 2 },
  error: { color: colors.red[500], fontSize: fontSize.sm, marginTop: spacing.sm, marginBottom: spacing.sm },
});

export default ClassFormModal;
