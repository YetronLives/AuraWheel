import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Clock, MapPin, Plus, Trash2 } from 'lucide-react-native';

import {
  Card,
  CLASS_COLORS,
  ClassFormModal,
  classToForm,
  emptyClassForm,
  formatClassTime,
  formToClass,
  GradientBackground,
  ScreenHeader,
  StateView,
  type ClassForm,
} from '../../components';
import { useAppStore } from '../../store';
import { useAddClasses, useClassSchedule, useDeleteClass, useUpdateClass } from '../../api/schedule';
import { useCampusPlaces } from '../../api/campus';
import { useDefaultCampus } from '../../api/tenant';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, darkTheme, DAYS_OF_WEEK, fontSize, fontWeight, lightTheme, spacing } from '../../constants';
import type { ClassSchedule } from '../../types';
import type { RootScreenProps } from '../../navigation/types';

const todayName = () => DAYS_OF_WEEK[(new Date().getDay() + 6) % 7];

export function ScheduleScreen({ navigation }: RootScreenProps<'Schedule'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const schedule = useClassSchedule();
  const campus = useDefaultCampus();
  const places = useCampusPlaces(campus?.id ?? null);
  const addClasses = useAddClasses();
  const updateClass = useUpdateClass();
  const deleteClass = useDeleteClass();

  const [selectedDay, setSelectedDay] = useState(todayName());
  const [editing, setEditing] = useState<ClassSchedule | null>(null);
  const [formInitial, setFormInitial] = useState<ClassForm | null>(null);

  const classes = useMemo(() => schedule.data ?? [], [schedule.data]);
  const classesByDay = useMemo(() => {
    const counts: Record<string, number> = {};
    classes.forEach((c) => c.days?.forEach((d) => (counts[d] = (counts[d] ?? 0) + 1)));
    return counts;
  }, [classes]);
  const dayClasses = useMemo(
    () => classes.filter((c) => c.days?.includes(selectedDay)).sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [classes, selectedDay]
  );

  const saving = addClasses.isPending || updateClass.isPending;
  const saveError = addClasses.error ?? updateClass.error;

  const openAdd = () => {
    addClasses.reset();
    updateClass.reset();
    setEditing(null);
    setFormInitial(emptyClassForm([selectedDay]));
  };

  const openEdit = (cls: ClassSchedule) => {
    addClasses.reset();
    updateClass.reset();
    setEditing(cls);
    setFormInitial(classToForm(cls));
  };

  const handleSubmit = async (form: ClassForm) => {
    try {
      if (editing) await updateClass.mutateAsync({ id: editing.id, ...formToClass(form) });
      else await addClasses.mutateAsync([formToClass(form)]);
      setFormInitial(null);
    } catch {
      // Shown in the form.
    }
  };

  const handleDelete = (cls: ClassSchedule) =>
    Alert.alert('Delete class', `Remove ${cls.name} from your schedule?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deleteClass.mutate(cls.id, {
            onError: (err) => Alert.alert('Could not delete', errorMessage(err)),
          }),
      },
    ]);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="My schedule" />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayStrip} contentContainerStyle={styles.dayStripContent}>
          {DAYS_OF_WEEK.map((day) => {
            const active = day === selectedDay;
            const count = classesByDay[day] ?? 0;
            return (
              <TouchableOpacity
                key={day}
                onPress={() => setSelectedDay(day)}
                style={[styles.dayPill, { backgroundColor: active ? theme.text.accent : theme.background.card }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${day}, ${count} class${count === 1 ? '' : 'es'}`}
              >
                <Text style={[styles.dayPillText, { color: active ? colors.white : theme.text.secondary }]}>{day.substring(0, 3)}</Text>
                {count > 0 && <View style={[styles.dayDot, { backgroundColor: active ? colors.white : theme.text.accent }]} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {schedule.isLoading ? (
            <StateView loading />
          ) : schedule.isError ? (
            <StateView title="Couldn't load your schedule" message={errorMessage(schedule.error)} actionLabel="Try again" onAction={() => schedule.refetch()} />
          ) : dayClasses.length === 0 ? (
            <Card variant="default" padding="lg" style={styles.emptyCard}>
              <Text style={[styles.emptyTitle, { color: theme.text.primary }]}>No classes on {selectedDay}</Text>
              <Text style={[styles.emptyText, { color: theme.text.secondary }]}>Tap + to add a class.</Text>
            </Card>
          ) : (
            dayClasses.map((cls) => (
              <TouchableOpacity key={cls.id} activeOpacity={0.8} onPress={() => openEdit(cls)} accessibilityRole="button" accessibilityLabel={`Edit ${cls.name}`}>
                <Card variant="default" padding="md" style={styles.classCard}>
                  <View style={styles.classRow}>
                    <View style={[styles.colorStripe, { backgroundColor: cls.color || CLASS_COLORS[0] }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.className, { color: theme.text.primary }]}>{cls.name}</Text>
                      <View style={styles.metaRow}>
                        <Clock size={14} color={theme.text.accent} />
                        <Text style={[styles.metaText, { color: theme.text.secondary }]}>
                          {formatClassTime(cls.start_time)} – {formatClassTime(cls.end_time)}
                        </Text>
                      </View>
                      {!!cls.location_text && (
                        <TouchableOpacity style={styles.metaRow} onPress={() => navigation.navigate('CampusMap')} accessibilityRole="link">
                          <MapPin size={14} color={theme.text.accent} />
                          <Text style={[styles.metaText, styles.locationLink, { color: theme.text.accent }]}>{cls.location_text}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <TouchableOpacity onPress={() => handleDelete(cls)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${cls.name}`}>
                      <Trash2 size={18} color={theme.text.muted} />
                    </TouchableOpacity>
                  </View>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.text.accent }]}
          onPress={openAdd}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Add class"
        >
          <Plus size={24} color={colors.white} />
        </TouchableOpacity>

        <ClassFormModal
          visible={formInitial !== null}
          initial={formInitial ?? emptyClassForm()}
          editing={!!editing}
          places={places.data ?? []}
          saving={saving}
          error={saveError ? errorMessage(saveError) : null}
          onClose={() => setFormInitial(null)}
          onSubmit={handleSubmit}
        />
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dayStrip: { flexGrow: 0, marginBottom: spacing.md },
  dayStripContent: { paddingHorizontal: spacing.xl, gap: spacing.sm },
  dayPill: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: borderRadius.pill, alignItems: 'center', minWidth: 52 },
  dayPillText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  dayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 4 },
  scrollContent: { paddingHorizontal: spacing.xl, paddingBottom: 140 },
  emptyCard: { alignItems: 'center', marginTop: spacing.lg },
  emptyTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  emptyText: { fontSize: fontSize.sm, textAlign: 'center' },
  classCard: { marginBottom: spacing.md },
  classRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  colorStripe: { width: 5, alignSelf: 'stretch', borderRadius: 3, minHeight: 44 },
  className: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 2 },
  metaText: { fontSize: fontSize.sm },
  locationLink: { textDecorationLine: 'underline', fontWeight: fontWeight.medium },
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
});

export default ScheduleScreen;
