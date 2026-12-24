import React, { useState } from 'react';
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
  Image,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Calendar, MapPin, Clock, Plus, X, ImagePlus } from 'lucide-react-native';

import { GradientBackground, Card, Button, Input } from '../../components';
import { useCancelEvent, useCreateEvent, useMyRsvps, useToggleRsvp, useUpcomingEvents, useUpdateEvent } from '../../api/events';
import { useCurrentUser, useRoles } from '../../api/profile';
import { errorMessage } from '../../api/errors';
import {
  fontSize,
  fontWeight,
  spacing,
} from '../../constants';
import type { RsvpStatus } from '../../types';
import { useTheme } from '../../hooks/useTheme';

export function EventsScreen() {
  const navigation = useNavigation();
  const user = useCurrentUser();
  const { isStaffView: canCreate } = useRoles();
  const theme = useTheme();

  const eventsQuery = useUpcomingEvents();
  const events = eventsQuery.data ?? [];
  const loading = eventsQuery.isLoading;
  const rsvps = useMyRsvps().data ?? {};
  const toggleRsvp = useToggleRsvp();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const cancelEvent = useCancelEvent();
  const creating = createEvent.isPending || updateEvent.isPending;

  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [invite, setInvite] = useState<'all' | 'residence_hall' | 'floor'>('residence_hall');
  const [form, setForm] = useState({ title: '', description: '', location: '' });
  const [startsAt, setStartsAt] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  const [posterUri, setPosterUri] = useState<string | null>(null);
  const [posterBase64, setPosterBase64] = useState<string | null>(null);
  const [posterExt, setPosterExt] = useState<'jpg' | 'png'>('jpg');

  const handleRSVP = (eventId: string, status: RsvpStatus) =>
    toggleRsvp.mutate(
      { eventId, status },
      { onError: (err) => Alert.alert('Could not update your RSVP', errorMessage(err)) }
    );

  const openPicker = () => {
    setPickerMode('date');
    setShowPicker(true);
  };

  const onChangePicker = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      if (event.type === 'dismissed' || !selected) {
        setShowPicker(false);
        return;
      }
      if (pickerMode === 'date') {
        const base = startsAt ?? new Date();
        const merged = new Date(selected);
        merged.setHours(base.getHours(), base.getMinutes(), 0, 0);
        setStartsAt(merged);
        // Chain into the time picker after the date is chosen.
        setPickerMode('time');
        setShowPicker(true);
      } else {
        const base = startsAt ?? new Date();
        const merged = new Date(base);
        merged.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        setStartsAt(merged);
        setShowPicker(false);
      }
    } else if (selected) {
      // iOS uses a single datetime spinner.
      setStartsAt(selected);
    }
  };

  const pickPoster = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to add a poster image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.7,
      base64: true,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    setPosterUri(asset.uri);
    setPosterBase64(asset.base64 ?? null);
    const extMatch = /\.(\w+)$/.exec(asset.uri || '');
    setPosterExt((extMatch?.[1] || 'jpg').toLowerCase() === 'png' ? 'png' : 'jpg');
  };

  const resetForm = () => {
    setForm({ title: '', description: '', location: '' });
    setStartsAt(null);
    setPosterUri(null);
    setPosterBase64(null);
    setPosterExt('jpg');
  };

  const handleCreate = async () => {
    if (!form.title.trim() || !startsAt) {
      Alert.alert('Missing info', 'A title and start date/time are required.');
      return;
    }
    const hallId = invite === 'all' ? null : user?.residence_hall_id ?? null;
    try {
      if (editingId) {
        await updateEvent.mutateAsync({
          id: editingId,
          title: form.title.trim(),
          description: form.description.trim() || null,
          location_text: form.location.trim() || null,
        });
        setEditingId(null);
      } else {
        await createEvent.mutateAsync({
          title: form.title.trim(),
          description: form.description.trim() || null,
          location_text: form.location.trim() || null,
          starts_at: startsAt.toISOString(),
          target_audience: hallId ? invite : 'all',
          target_residence_hall_id: hallId,
          target_floor: invite === 'floor' ? user?.floor ?? null : null,
          poster: posterBase64 ? { base64: posterBase64, ext: posterExt } : null,
        });
      }
      setShowCreate(false);
      resetForm();
    } catch (err) {
      Alert.alert('Could not create the event', errorMessage(err));
    }
  };

  const formatWhen = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Events</Text>
          {canCreate ? (
            <TouchableOpacity onPress={() => setShowCreate(true)} accessibilityRole="button" accessibilityLabel="Create event" hitSlop={12}>
              <Plus size={24} color={theme.text.accent} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 24 }} />
          )}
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
              <RefreshControl refreshing={eventsQuery.isRefetching} onRefresh={() => void eventsQuery.refetch()} tintColor={theme.text.accent} />
            }
          >
            {events.length === 0 && (
              <Card variant="default" padding="lg" style={styles.emptyCard}>
                <Calendar size={32} color={theme.text.muted} />
                <Text style={[styles.emptyText, { color: theme.text.secondary }]}>
                  No upcoming events yet. Check back soon!
                </Text>
              </Card>
            )}

            {events.map((event) => {
              const status = rsvps[event.id];
              return (
                <Card key={event.id} variant="default" padding="lg" style={styles.eventCard}>
                  {!!event.image_url && (
                    <Image source={{ uri: event.image_url }} style={styles.poster} resizeMode="cover" />
                  )}
                  <Text style={[styles.eventTitle, { color: theme.text.primary }]}>{event.title}</Text>
                  {!!event.description && (
                    <Text style={[styles.eventDescription, { color: theme.text.secondary }]}>
                      {event.description}
                    </Text>
                  )}
                  <View style={styles.detailRow}>
                    <Clock size={16} color={theme.text.accent} />
                    <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                      {formatWhen(event.starts_at)}
                    </Text>
                  </View>
                  {!!event.location_text && (
                    <View style={styles.detailRow}>
                      <MapPin size={16} color={theme.text.accent} />
                      <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                        {event.location_text}
                      </Text>
                    </View>
                  )}

                  {canCreate && event.created_by === user?.id && (
                    <View style={styles.rsvpRow}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => {
                          setEditingId(event.id);
                          setForm({ title: event.title, description: event.description ?? '', location: event.location_text ?? '' });
                          setStartsAt(new Date(event.starts_at));
                          setShowCreate(true);
                        }}
                      >
                        <Text style={{ color: theme.text.accent }}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity accessibilityRole="button" onPress={() => cancelEvent.mutate(event.id)}>
                        <Text style={{ color: theme.text.accent }}>Cancel event</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={styles.rsvpRow}>
                    {(['going', 'maybe', 'declined'] as RsvpStatus[]).map((s) => {
                      const active = status === s;
                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={s}
                          onPress={() => handleRSVP(event.id, s)}
                          style={[
                            styles.rsvpButton,
                            {
                              backgroundColor: active ? theme.text.accent : theme.background.card,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.rsvpText,
                              { color: active ? theme.text.onAccent : theme.text.secondary },
                            ]}
                          >
                            {s === 'going' ? 'Going' : s === 'maybe' ? 'Maybe' : "Can't go"}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </Card>
              );
            })}
          </ScrollView>
        )}

        {/* Create event modal (staff only) */}
        <Modal visible={showCreate} transparent animationType="slide" onRequestClose={() => setShowCreate(false)}>
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={[styles.modalContent, { backgroundColor: theme.background.cardSolid }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>New Event</Text>
                <TouchableOpacity onPress={() => setShowCreate(false)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
                  <X size={24} color={theme.text.muted} />
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {/* Poster picker */}
                <TouchableOpacity accessibilityRole="button" onPress={pickPoster} activeOpacity={0.8}>
                  {posterUri ? (
                    <Image source={{ uri: posterUri }} style={styles.posterPreview} resizeMode="cover" />
                  ) : (
                    <View style={[styles.posterPlaceholder, { borderColor: theme.border.default }]}>
                      <ImagePlus size={28} color={theme.text.accent} />
                      <Text style={[styles.posterPlaceholderText, { color: theme.text.secondary }]}>
                        Add event poster (optional)
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
                {posterUri && (
                  <TouchableOpacity accessibilityRole="button" onPress={pickPoster}>
                    <Text style={[styles.changePosterText, { color: theme.text.accent }]}>
                      Change poster
                    </Text>
                  </TouchableOpacity>
                )}

                <Input
                  value={form.title}
                  onChangeText={(t) => setForm((f) => ({ ...f, title: t }))}
                  label="Title"
                  placeholder="Floor study night"
                  autoCapitalize="sentences"
                />
                <Input
                  value={form.description}
                  onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
                  label="Description"
                  placeholder="What's happening?"
                  multiline
                  autoCapitalize="sentences"
                />
                <Input
                  value={form.location}
                  onChangeText={(t) => setForm((f) => ({ ...f, location: t }))}
                  label="Location"
                  placeholder="Commons 300 Lounge"
                  autoCapitalize="sentences"
                />

                {/* Date & time picker */}
                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Starts at</Text>
                <TouchableOpacity accessibilityRole="button"
                  onPress={openPicker}
                  style={[styles.dateButton, { backgroundColor: theme.input.background, borderColor: theme.input.border }]}
                >
                  <Calendar size={18} color={theme.text.accent} />
                  <Text style={[styles.dateButtonText, { color: startsAt ? theme.text.primary : theme.input.placeholder }]}>
                    {startsAt
                      ? startsAt.toLocaleString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })
                      : 'Select date & time'}
                  </Text>
                </TouchableOpacity>

                {showPicker && (
                  <DateTimePicker
                    value={startsAt ?? new Date()}
                    mode={Platform.OS === 'ios' ? 'datetime' : pickerMode}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    minimumDate={new Date()}
                    onChange={onChangePicker}
                  />
                )}
                {Platform.OS === 'ios' && showPicker && (
                  <Button
                    title="Done"
                    variant="outline"
                    size="sm"
                    onPress={() => setShowPicker(false)}
                    style={{ marginTop: spacing.sm }}
                  />
                )}

                {!!user?.residence_hall_id && (
                  <>
                    <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Who's invited</Text>
                    <View style={styles.rsvpRow}>
                      {[
                        { value: 'residence_hall' as const, label: user.residence_hall ?? 'My hall' },
                        ...(user.floor != null ? [{ value: 'floor' as const, label: `Floor ${user.floor}` }] : []),
                        { value: 'all' as const, label: 'Everyone at school' },
                      ].map((option) => {
                        const active = invite === option.value;
                        return (
                          <TouchableOpacity
                            key={option.label}
                            onPress={() => setInvite(option.value)}
                            style={[styles.rsvpButton, { backgroundColor: active ? theme.text.accent : theme.background.secondary }]}
                            accessibilityRole="radio"
                            accessibilityState={{ selected: active }}
                          >
                            <Text style={[styles.rsvpText, { color: active ? theme.text.onAccent : theme.text.secondary }]} numberOfLines={1}>
                              {option.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                )}

                <Button
                  title={editingId ? 'Save changes' : 'Create Event'}
                  onPress={handleCreate}
                  loading={creating}
                  fullWidth
                  style={{ marginTop: spacing.lg }}
                />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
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
  emptyCard: { alignItems: 'center', gap: spacing.md },
  emptyText: { fontSize: fontSize.base, textAlign: 'center' },
  eventCard: { marginBottom: spacing.md },
  poster: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  eventTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  eventDescription: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.sm },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  detailText: { fontSize: fontSize.sm },
  rsvpRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  rsvpButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    alignItems: 'center',
  },
  rsvpText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  posterPreview: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: spacing.sm,
  },
  posterPlaceholder: {
    width: '100%',
    height: 140,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  posterPlaceholderText: { fontSize: fontSize.sm },
  changePosterText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.md,
  },
  fieldLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  dateButtonText: { fontSize: fontSize.base },
});

export default EventsScreen;
