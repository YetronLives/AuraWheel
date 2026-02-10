import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, MapPin, Clock, Phone } from 'lucide-react-native';

import { GradientBackground, Card } from '../../components';
import { useAppStore } from '../../store';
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
  const theme = darkMode ? darkTheme : lightTheme;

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

  const resources = [
    {
      name: 'Counseling Center',
      location: 'Student Center, Room 201',
      hours: 'Mon-Fri: 8am - 5pm',
      phone: '(470) 578-6600',
      description: 'Free and confidential counseling services for all students.',
    },
    {
      name: 'Health Services',
      location: 'Health Building, 1st Floor',
      hours: 'Mon-Fri: 9am - 6pm',
      phone: '(470) 578-6644',
      description: 'Primary care, immunizations, and health education.',
    },
    {
      name: 'Recreation Center',
      location: 'Sports Complex',
      hours: '6am - 10pm Daily',
      phone: '(470) 578-6225',
      description: 'Fitness facilities, group classes, and wellness programs.',
    },
    {
      name: 'Meditation Room',
      location: 'Library, Floor 3',
      hours: 'Open 24/7',
      phone: null,
      description: 'A quiet space for meditation and reflection.',
    },
    {
      name: 'Campus Police (Non-Emergency)',
      location: 'Public Safety Building',
      hours: '24/7',
      phone: '(470) 578-6206',
      description: 'For non-emergency assistance and escort services.',
    },
  ];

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
              Interactive map coming soon
            </Text>
            <Text style={styles.mapSubtext}>
              View resources on campus map
            </Text>
          </Card>

          {/* Resources List */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Wellness Resources
          </Text>

          {resources.map((resource, index) => (
            <Card key={index} variant="default" padding="lg" style={styles.resourceCard}>
              <Text style={[styles.resourceName, { color: theme.text.primary }]}>
                {resource.name}
              </Text>
              <Text style={[styles.resourceDescription, { color: theme.text.secondary }]}>
                {resource.description}
              </Text>
              
              <View style={styles.resourceDetails}>
                <View style={styles.detailRow}>
                  <MapPin size={16} color={theme.text.accent} />
                  <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                    {resource.location}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Clock size={16} color={theme.text.accent} />
                  <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                    {resource.hours}
                  </Text>
                </View>
                {resource.phone && (
                  <TouchableOpacity
                    onPress={() => handlePhoneCall(resource.phone!)}
                    style={styles.detailRow}
                    activeOpacity={0.7}
                  >
                    <Phone size={16} color={theme.text.accent} />
                    <Text style={[styles.detailText, styles.phoneText, { color: theme.text.accent }]}>
                      {resource.phone}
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
