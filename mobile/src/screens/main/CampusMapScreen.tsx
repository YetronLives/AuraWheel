import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  ActivityIndicator,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import MapView, { Marker, Callout, LongPressEvent } from 'react-native-maps';
import * as Location from 'expo-location';
import { ArrowLeft, MapPin, Clock, Phone, Navigation, Plus, X } from 'lucide-react-native';

import { GradientBackground, Card } from '../../components';
import { useRoles } from '../../api/profile';
import { useCampusPlaces, useCampusResources, useCreateCampusPlace } from '../../api/campus';
import { campusRegion, useCampuses, useDefaultCampus, type MapRegion } from '../../api/tenant';
import { errorMessage } from '../../api/errors';
import type { CampusPlace, PlaceCategory } from '../../types';
import {
  fontSize,
  fontWeight,
  spacing,
  borderRadius,
  colors,
  PLACE_CATEGORY_META,
  PLACE_CATEGORIES,
} from '../../constants';
import { useTheme } from '../../hooks/useTheme';

// Shown only until the school's campus has coordinates.
const FALLBACK_REGION: MapRegion = { latitude: 39.5, longitude: -98.35, latitudeDelta: 30, longitudeDelta: 30 };

interface PlaceForm {
  name: string;
  category: PlaceCategory;
  description: string;
  address: string;
  phone: string;
  hours: string;
}

const emptyForm: PlaceForm = {
  name: '',
  category: 'other',
  description: '',
  address: '',
  phone: '',
  hours: '',
};

export function CampusMapScreen() {
  const navigation = useNavigation();
  const { isStaffView: canEdit } = useRoles();
  const theme = useTheme();

  const mapRef = useRef<MapView>(null);

  const campuses = useCampuses();
  const defaultCampus = useDefaultCampus();
  const [selectedCampusId, setSelectedCampusId] = useState<string | null>(null);
  const campusId = selectedCampusId ?? defaultCampus?.id ?? null;
  const campus = campuses.data?.find((c) => c.id === campusId) ?? null;
  const region = campusRegion(campus) ?? FALLBACK_REGION;

  const placesQuery = useCampusPlaces(campusId);
  const places = useMemo(() => placesQuery.data ?? [], [placesQuery.data]);
  const loading = placesQuery.isLoading;
  const createPlace = useCreateCampusPlace();
  const resources = useCampusResources();
  const campusSafety = resources.data?.find((r) => r.is_emergency && r.category === 'safety' && r.phone);
  const [activeCategories, setActiveCategories] = useState<Set<PlaceCategory>>(
    () => new Set(PLACE_CATEGORIES)
  );
  const [locationGranted, setLocationGranted] = useState(false);

  // Add-pin flow (RA/admin only)
  const [addMode, setAddMode] = useState(false);
  const [draftCoord, setDraftCoord] = useState<{ latitude: number; longitude: number } | null>(null);
  const [form, setForm] = useState<PlaceForm>(emptyForm);
  const submitting = createPlace.isPending;

  // Re-center the map whenever the campus changes.
  useEffect(() => {
    mapRef.current?.animateToRegion(region, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campus?.id, campus?.latitude, campus?.longitude]);

  // Request location permission once for the "you are here" dot.
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        setLocationGranted(status === 'granted');
      } catch (err) {
        console.error('Location permission error:', err);
      }
    })();
  }, []);

  const toggleCategory = (category: PlaceCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const visiblePlaces = useMemo(
    () => places.filter((p) => activeCategories.has(p.category)),
    [places, activeCategories]
  );

  const mappablePlaces = useMemo(
    () => visiblePlaces.filter((p) => p.latitude != null && p.longitude != null),
    [visiblePlaces]
  );

  const handlePhoneCall = async (phoneNumber: string) => {
    const cleanedNumber = phoneNumber.replace(/[^\d+]/g, '');
    const phoneUrl = `tel:${cleanedNumber}`;
    try {
      const supported = await Linking.canOpenURL(phoneUrl);
      if (supported) await Linking.openURL(phoneUrl);
      else Alert.alert('Unable to Make Call', 'Your device does not support phone calls.');
    } catch (error) {
      console.error('Error making phone call:', error);
      Alert.alert('Error', 'Could not initiate the phone call.');
    }
  };

  const openDirections = async (place: CampusPlace) => {
    if (place.latitude == null || place.longitude == null) return;
    const dest = `${place.latitude},${place.longitude}`;
    // Try the native maps app first, then fall back to the universal Google
    // Maps web URL (which always opens, e.g. in Safari on the iOS Simulator
    // where the Apple Maps app is not installed).
    const candidates =
      Platform.OS === 'ios'
        ? [
            `http://maps.apple.com/?daddr=${dest}`,
            `https://www.google.com/maps/dir/?api=1&destination=${dest}`,
          ]
        : [
            `google.navigation:q=${dest}`,
            `https://www.google.com/maps/dir/?api=1&destination=${dest}`,
          ];

    for (const url of candidates) {
      try {
        await Linking.openURL(url);
        return;
      } catch {
        // Try the next candidate.
      }
    }
    Alert.alert('Error', 'Could not open directions.');
  };

  const handleSelectCampus = (next: string) => {
    if (next === campusId) return;
    // Leaving add mode when switching campuses avoids placing a pin on the
    // wrong campus.
    setAddMode(false);
    setSelectedCampusId(next);
  };

  const startAddMode = () => {
    setAddMode(true);
    Alert.alert(
      'Add a location',
      'Tap or long-press anywhere on the map to drop a pin for the new location.'
    );
  };

  const handleMapPress = (coordinate: { latitude: number; longitude: number }) => {
    if (!addMode) return;
    setDraftCoord(coordinate);
    setForm({ ...emptyForm });
    setAddMode(false);
  };

  const submitNewPlace = async () => {
    if (!form.name.trim() || !draftCoord) return;
    try {
      await createPlace.mutateAsync({
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim() || null,
        address: form.address.trim() || null,
        phone: form.phone.trim() || null,
        hours: form.hours.trim() || null,
        latitude: draftCoord.latitude,
        longitude: draftCoord.longitude,
        campus_id: campusId,
        is_active: true,
      });
      setDraftCoord(null);
      setForm(emptyForm);
      Alert.alert('Location added', 'The new location is now on the map.');
    } catch (err) {
      Alert.alert('Could not add location', errorMessage(err));
    }
  };

  const cancelDraft = () => {
    setDraftCoord(null);
    setForm(emptyForm);
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Campus Map</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Campus switcher */}
        {(campuses.data?.length ?? 0) > 1 && (
        <View style={[styles.segment, { backgroundColor: theme.background.card }]}>
          {campuses.data!.map((c) => {
            const active = c.id === campusId;
            return (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.segmentItem,
                  active && { backgroundColor: theme.text.accent },
                ]}
                onPress={() => handleSelectCampus(c.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? theme.text.onAccent : theme.text.secondary },
                  ]}
                >
                  {c.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        )}

        {/* Category filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chipContainer}
        >
          {PLACE_CATEGORIES.map((category) => {
            const meta = PLACE_CATEGORY_META[category];
            const Icon = meta.icon;
            const active = activeCategories.has(category);
            return (
              <TouchableOpacity accessibilityRole="button"
                key={category}
                onPress={() => toggleCategory(category)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? meta.color : theme.background.card,
                    borderColor: meta.color,
                  },
                ]}
              >
                <Icon size={14} color={active ? colors.white : meta.color} />
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.white : theme.text.secondary },
                  ]}
                >
                  {meta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Map */}
        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={region}
            showsUserLocation={locationGranted}
            showsMyLocationButton={locationGranted}
            onPress={(e) => handleMapPress(e.nativeEvent.coordinate)}
            onLongPress={(e: LongPressEvent) => handleMapPress(e.nativeEvent.coordinate)}
          >
            {mappablePlaces.map((place) => {
              const meta = PLACE_CATEGORY_META[place.category];
              return (
                <Marker
                  key={place.id}
                  coordinate={{ latitude: place.latitude!, longitude: place.longitude! }}
                  pinColor={meta.color}
                  onCalloutPress={() => openDirections(place)}
                >
                  <Callout tooltip={false}>
                    <View style={styles.callout}>
                      <Text style={styles.calloutTitle}>{place.name}</Text>
                      <Text style={styles.calloutCategory}>{meta.label}</Text>
                      {!!place.hours && <Text style={styles.calloutMeta}>{place.hours}</Text>}
                      <Text style={styles.calloutAction}>Tap for directions</Text>
                    </View>
                  </Callout>
                </Marker>
              );
            })}

            {/* Draft pin being placed */}
            {draftCoord && (
              <Marker coordinate={draftCoord} pinColor={theme.text.accent} />
            )}
          </MapView>

          {/* Add-mode banner */}
          {addMode && (
            <View style={[styles.addBanner, { backgroundColor: theme.text.accent }]}>
              <Text style={[styles.addBannerText, { color: theme.text.onAccent }]}>Tap the map to place the new location</Text>
              <TouchableOpacity onPress={() => setAddMode(false)} accessibilityRole="button" accessibilityLabel="Stop adding a place" hitSlop={12}>
                <X size={18} color={theme.text.onAccent} />
              </TouchableOpacity>
            </View>
          )}

          {/* Add-location FAB (RA/admin only) */}
          {canEdit && !addMode && !draftCoord && (
            <TouchableOpacity
              style={[styles.fab, { backgroundColor: theme.text.accent }]}
              onPress={startAddMode}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Add a place to the map"
            >
              <Plus size={24} color={theme.text.onAccent} />
            </TouchableOpacity>
          )}
        </View>

        {/* List of places */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            {campus ? `${campus.name} places` : 'Campus places'}
          </Text>

          {loading && (
            <ActivityIndicator color={theme.text.accent} style={{ marginVertical: spacing.lg }} />
          )}

          {!loading && visiblePlaces.length === 0 && (
            <Text style={[styles.detailText, { color: theme.text.secondary }]}>
              No places match the selected filters.
            </Text>
          )}

          {visiblePlaces.map((place) => {
            const meta = PLACE_CATEGORY_META[place.category];
            const Icon = meta.icon;
            const hasCoord = place.latitude != null && place.longitude != null;
            return (
              <Card key={place.id} variant="default" padding="lg" style={styles.resourceCard}>
                <View style={styles.resourceHeader}>
                  <View style={[styles.resourceIcon, { backgroundColor: meta.color }]}>
                    <Icon size={18} color={colors.white} />
                  </View>
                  <Text style={[styles.resourceName, { color: theme.text.primary }]}>
                    {place.name}
                  </Text>
                </View>
                {!!place.description && (
                  <Text style={[styles.resourceDescription, { color: theme.text.secondary }]}>
                    {place.description}
                  </Text>
                )}
                <View style={styles.resourceDetails}>
                  {!!place.address && (
                    <View style={styles.detailRow}>
                      <MapPin size={16} color={theme.text.accent} />
                      <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                        {place.address}
                      </Text>
                    </View>
                  )}
                  {!!place.hours && (
                    <View style={styles.detailRow}>
                      <Clock size={16} color={theme.text.accent} />
                      <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                        {place.hours}
                      </Text>
                    </View>
                  )}
                  {!!place.phone && (
                    <TouchableOpacity accessibilityRole="button"
                      onPress={() => handlePhoneCall(place.phone!)}
                      style={styles.detailRow}
                      activeOpacity={0.7}
                    >
                      <Phone size={16} color={theme.text.accent} />
                      <Text style={[styles.detailText, styles.linkText, { color: theme.text.accent }]}>
                        {place.phone}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {hasCoord && (
                    <TouchableOpacity accessibilityRole="button"
                      onPress={() => openDirections(place)}
                      style={styles.detailRow}
                      activeOpacity={0.7}
                    >
                      <Navigation size={16} color={theme.text.accent} />
                      <Text style={[styles.detailText, styles.linkText, { color: theme.text.accent }]}>
                        Get directions
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Card>
            );
          })}

          {/* Emergency Note */}
          <Card variant="default" padding="md" style={styles.emergencyCard}>
            <Text style={[styles.emergencyTitle, { color: colors.red[500] }]}>
              In case of emergency
            </Text>
            <View style={styles.emergencyContent}>
              <Text style={[styles.emergencyText, { color: theme.text.secondary }]}>Call </Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => handlePhoneCall('911')}>
                <Text style={[styles.emergencyPhone, { color: colors.red[500] }]}>911</Text>
              </TouchableOpacity>
              {!!campusSafety?.phone && (
                <>
                  <Text style={[styles.emergencyText, { color: theme.text.secondary }]}>
                    {' '}or {campusSafety.title}:{' '}
                  </Text>
                  <TouchableOpacity accessibilityRole="button" onPress={() => handlePhoneCall(campusSafety.phone!)}>
                    <Text style={[styles.emergencyPhone, { color: colors.red[500] }]}>{campusSafety.phone}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </Card>
        </ScrollView>

        {/* New place form */}
        <Modal
          visible={draftCoord !== null}
          transparent
          animationType="slide"
          onRequestClose={cancelDraft}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={[styles.modalCard, { backgroundColor: theme.background.primary }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>New location</Text>
                <TouchableOpacity onPress={cancelDraft} accessibilityRole="button" accessibilityLabel="Cancel new place" hitSlop={12}>
                  <X size={24} color={theme.text.secondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Name *</Text>
                <TextInput
                  value={form.name}
                  onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
                  placeholder="e.g. Wellness Hub"
                  placeholderTextColor={theme.text.muted}
                  style={[styles.input, { backgroundColor: theme.background.card, color: theme.text.primary, borderColor: theme.border.default }]}
                />

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Category</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipContainer}
                >
                  {PLACE_CATEGORIES.map((category) => {
                    const meta = PLACE_CATEGORY_META[category];
                    const Icon = meta.icon;
                    const active = form.category === category;
                    return (
                      <TouchableOpacity accessibilityRole="button"
                        key={category}
                        onPress={() => setForm((f) => ({ ...f, category }))}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? meta.color : theme.background.card,
                            borderColor: meta.color,
                          },
                        ]}
                      >
                        <Icon size={14} color={active ? colors.white : meta.color} />
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? colors.white : theme.text.secondary },
                          ]}
                        >
                          {meta.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Description</Text>
                <TextInput
                  value={form.description}
                  onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
                  placeholder="What is this place?"
                  placeholderTextColor={theme.text.muted}
                  multiline
                  style={[styles.input, styles.inputMultiline, { backgroundColor: theme.background.card, color: theme.text.primary, borderColor: theme.border.default }]}
                />

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Address</Text>
                <TextInput
                  value={form.address}
                  onChangeText={(t) => setForm((f) => ({ ...f, address: t }))}
                  placeholder="Building / room"
                  placeholderTextColor={theme.text.muted}
                  style={[styles.input, { backgroundColor: theme.background.card, color: theme.text.primary, borderColor: theme.border.default }]}
                />

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Phone</Text>
                <TextInput
                  value={form.phone}
                  onChangeText={(t) => setForm((f) => ({ ...f, phone: t }))}
                  placeholder="(470) 578-0000"
                  placeholderTextColor={theme.text.muted}
                  keyboardType="phone-pad"
                  style={[styles.input, { backgroundColor: theme.background.card, color: theme.text.primary, borderColor: theme.border.default }]}
                />

                <Text style={[styles.fieldLabel, { color: theme.text.secondary }]}>Hours</Text>
                <TextInput
                  value={form.hours}
                  onChangeText={(t) => setForm((f) => ({ ...f, hours: t }))}
                  placeholder="Mon-Fri: 8am - 5pm"
                  placeholderTextColor={theme.text.muted}
                  style={[styles.input, { backgroundColor: theme.background.card, color: theme.text.primary, borderColor: theme.border.default }]}
                />

                <TouchableOpacity accessibilityRole="button"
                  style={[
                    styles.submitBtn,
                    { backgroundColor: theme.button.primary, opacity: form.name.trim() && !submitting ? 1 : 0.6 },
                  ]}
                  onPress={submitNewPlace}
                  disabled={!form.name.trim() || submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color={theme.button.text} />
                  ) : (
                    <Text style={[styles.submitText, { color: theme.button.text }]}>Add location</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
  segment: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    borderRadius: borderRadius.pill,
    padding: 4,
    marginBottom: spacing.md,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.pill,
  },
  segmentText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  chipScroll: {
    flexGrow: 0,
    marginBottom: spacing.sm,
  },
  chipContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  mapContainer: {
    height: 320,
    marginHorizontal: spacing.xl,
    borderRadius: borderRadius.card,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  addBanner: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.button,
  },
  addBannerText: {
    color: colors.white,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    flex: 1,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.md,
    right: spacing.md,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  callout: {
    minWidth: 160,
    padding: spacing.xs,
  },
  calloutTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: colors.gray[700],
  },
  calloutCategory: {
    fontSize: fontSize.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  calloutMeta: {
    fontSize: fontSize.xs,
    color: colors.gray[600],
    marginTop: 2,
  },
  calloutAction: {
    fontSize: fontSize.xs,
    color: colors.purple[600],
    fontWeight: fontWeight.medium,
    marginTop: spacing.xs,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  resourceCard: {
    marginBottom: spacing.md,
  },
  resourceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  resourceIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourceName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    flex: 1,
  },
  resourceDescription: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  resourceDetails: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailText: {
    fontSize: fontSize.sm,
  },
  linkText: {
    textDecorationLine: 'underline',
    fontWeight: fontWeight.medium,
  },
  emergencyCard: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.red[200],
  },
  emergencyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  emergencyContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  emergencyText: {
    fontSize: fontSize.sm,
  },
  emergencyPhone: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    textDecorationLine: 'underline',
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
    maxHeight: '85%',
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
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.button,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.base,
  },
  inputMultiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  submitBtn: {
    borderRadius: borderRadius.button,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  submitText: {
    color: colors.white,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
});

export default CampusMapScreen;
