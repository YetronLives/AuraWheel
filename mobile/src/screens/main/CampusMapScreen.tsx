import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, MapPin, Clock, Phone } from 'lucide-react-native';

import { GradientBackground, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { fetchCampusPlaces } from '../../services/residenceLife';
import { CampusPlace } from '../../types';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
} from '../../constants';

export function CampusMapScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [places, setPlaces] = useState<CampusPlace[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCampusPlaces(user?.campus)
      .then(setPlaces)
      .catch((err) => console.error('Error loading campus places:', err))
      .finally(() => setLoading(false));
  }, [user?.campus]);

  // Handle phone call
  const handlePhoneCall = async (phoneNumber: string) => {
    // Clean the phone number - remove parentheses, spaces, and dashes
    const cleanedNumber = phoneNumber.replace(/[^\d+]/g, '');
    const phoneUrl = `tel:${cleanedNumber}`;

    try {
      const supported = await Linking.canOpenURL(phoneUrl);
      if (supported) {
        await Linking.openURL(phoneUrl);
      } else {
        Alert.alert('Unable to Make Call', 'Your device does not support phone calls.');
      }
    } catch (error) {
      console.error('Error making phone call:', error);
      Alert.alert('Error', 'Could not initiate the phone call.');
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            Campus Resources
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Map Placeholder */}
          <Card variant="gradient" padding="lg" style={styles.mapPlaceholder}>
            <MapPin size={48} color={colors.white} />
            <Text style={styles.mapText}>
              {places.length} places on campus
            </Text>
            <Text style={styles.mapSubtext}>
              Find resources and buildings near you
            </Text>
          </Card>

          {/* Resources List */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Campus Places
          </Text>

          {loading && (
            <ActivityIndicator color={theme.text.accent} style={{ marginVertical: spacing.lg }} />
          )}

          {!loading && places.length === 0 && (
            <Text style={[styles.detailText, { color: theme.text.secondary }]}>
              No places available yet.
            </Text>
          )}

          {places.map((place) => (
            <Card key={place.id} variant="default" padding="lg" style={styles.resourceCard}>
              <Text style={[styles.resourceName, { color: theme.text.primary }]}>
                {place.name}
              </Text>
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
                  <TouchableOpacity
                    onPress={() => handlePhoneCall(place.phone!)}
                    style={styles.detailRow}
                    activeOpacity={0.7}
                  >
                    <Phone size={16} color={theme.text.accent} />
                    <Text style={[styles.detailText, styles.phoneText, { color: theme.text.accent }]}>
                      {place.phone}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </Card>
          ))}

          {/* Emergency Note */}
          <Card variant="default" padding="md" style={styles.emergencyCard}>
            <Text style={[styles.emergencyTitle, { color: colors.red[500] }]}>
              In case of emergency
            </Text>
            <View style={styles.emergencyContent}>
              <Text style={[styles.emergencyText, { color: theme.text.secondary }]}>
                Call{' '}
              </Text>
              <TouchableOpacity onPress={() => handlePhoneCall('911')}>
                <Text style={[styles.emergencyPhone, { color: colors.red[500] }]}>
                  911
                </Text>
              </TouchableOpacity>
              <Text style={[styles.emergencyText, { color: theme.text.secondary }]}>
                {' '}or Campus Police:{' '}
              </Text>
              <TouchableOpacity onPress={() => handlePhoneCall('(470) 578-6666')}>
                <Text style={[styles.emergencyPhone, { color: colors.red[500] }]}>
                  (470) 578-6666
                </Text>
              </TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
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
    padding: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: 0,
    paddingBottom: 100,
  },
  mapPlaceholder: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  mapText: {
    color: colors.white,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.md,
  },
  mapSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  resourceCard: {
    marginBottom: spacing.md,
  },
  resourceName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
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
  phoneText: {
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
});

export default CampusMapScreen;
