import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { User, Heart, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Button, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
  gradients,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';

interface SchoolInfo {
  name: string;
  logo_url: string | null;
  primary_color: string | null;
}

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const { currentWellness, moodLogs } = useAppStore();
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);

  // Check if user has logged any moods - if not, show 0%
  const hasLoggedMood = moodLogs && moodLogs.length > 0;

  // Fetch school info based on user's school
  useEffect(() => {
    const fetchSchoolInfo = async () => {
      if (!user?.school) return;

      try {
        const { data, error } = await supabase
          .from('schools')
          .select('name, logo_url, primary_color')
          .ilike('name', `%${user.school}%`)
          .single();

        if (error) {
          console.log('School not found, using default');
          return;
        }

        if (data) {
          setSchoolInfo(data);
        }
      } catch (err) {
        console.error('Failed to fetch school info:', err);
      }
    };

    fetchSchoolInfo();
  }, [user?.school]);

  // Default wellness values - show 0% if no mood has been logged
  const wellnessAreas = [
    { name: 'Mood', value: hasLoggedMood ? (currentWellness?.mood_score ?? 0) : 0, gradient: darkMode ? gradients.wellness.mood.dark : gradients.wellness.mood.light },
    { name: 'Sleep', value: hasLoggedMood ? (currentWellness?.sleep_score ?? 0) : 0, gradient: darkMode ? gradients.wellness.sleep.dark : gradients.wellness.sleep.light },
    { name: 'Social', value: hasLoggedMood ? (currentWellness?.social_score ?? 0) : 0, gradient: darkMode ? gradients.wellness.social.dark : gradients.wellness.social.light },
    { name: 'Energy', value: hasLoggedMood ? (currentWellness?.energy_score ?? 0) : 0, gradient: darkMode ? gradients.wellness.energy.dark : gradients.wellness.energy.light },
    { name: 'Focus', value: hasLoggedMood ? (currentWellness?.focus_score ?? 0) : 0, gradient: darkMode ? gradients.wellness.focus.dark : gradients.wellness.focus.light },
    { name: 'Stress', value: hasLoggedMood ? (currentWellness?.stress_score ?? 0) : 0, gradient: darkMode ? gradients.wellness.stress.dark : gradients.wellness.stress.light },
    { name: 'Balance', value: hasLoggedMood ? (currentWellness?.balance_score ?? 0) : 0, gradient: darkMode ? gradients.wellness.balance.dark : gradients.wellness.balance.light },
  ];

  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;
  const cardGradient = darkMode ? gradients.dark.card : gradients.light.card;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            {/* School Logo (left side) */}
            <View style={styles.schoolLogoContainer}>
              {schoolInfo?.logo_url ? (
                <Image
                  source={{ uri: schoolInfo.logo_url }}
                  style={styles.schoolLogo}
                  resizeMode="contain"
                />
              ) : (
                <Sparkles size={32} color={theme.text.accent} />
              )}
            </View>
            
            {/* User Profile Button (right side) */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Profile')}
              style={styles.userButton}
            >
              <Text style={[styles.greeting, { color: theme.text.purple }]}>
                Hi, {user?.name || 'Friend'}
              </Text>
              <User size={20} color={theme.text.accent} />
            </TouchableOpacity>
          </View>

          {/* Daily Check-in Card */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.checkInCard}
          >
            <View style={styles.checkInContent}>
              <View>
                <Text style={[styles.checkInTitle, { color: theme.text.purple }]}>
                  Daily Check-in
                </Text>
                <Text style={[styles.checkInSubtitle, { color: theme.text.secondary }]}>
                  How are you feeling today?
                </Text>
              </View>
              <Heart size={32} color={colors.pink[400]} />
            </View>
            <Button
              title="Open Emotion Wheel"
              onPress={() => navigation.navigate('MainTabs', { screen: 'Wheel' } as any)}
              variant="secondary"
              fullWidth
            />
          </LinearGradient>

          {/* Wellness Wheel */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Your Wellness Wheel
          </Text>
          <Card variant="default" style={styles.wellnessCard}>
            {/* Wheel Visualization */}
            <View style={styles.wheelContainer}>
              <View style={[styles.wheelBorder, { borderColor: darkMode ? colors.indigo[900] : colors.purple[100] }]}>
                {wellnessAreas.map((area, index) => {
                  const angle = (index * 360) / wellnessAreas.length;
                  const radius = 45;
                  const x = 50 + radius * Math.cos((angle * Math.PI) / 180);
                  const y = 50 + radius * Math.sin((angle * Math.PI) / 180);
                  
                  return (
                    <View
                      key={area.name}
                      style={[
                        styles.wellnessNode,
                        {
                          left: `${x}%`,
                          top: `${y}%`,
                        },
                      ]}
                    >
                      <LinearGradient
                        colors={area.gradient}
                        style={styles.nodeGradient}
                      >
                        <Text style={styles.nodeValue}>{area.value}%</Text>
                      </LinearGradient>
                      <Text style={[styles.nodeLabel, { color: theme.text.secondary }]}>
                        {area.name}
                      </Text>
                    </View>
                  );
                })}
                
                {/* Center Heart */}
                <View style={styles.wheelCenter}>
                  <LinearGradient
                    colors={accentGradient}
                    style={styles.centerGradient}
                  >
                    <Heart size={32} color={colors.white} />
                  </LinearGradient>
                </View>
              </View>
            </View>

            <Button
              title="Chat with AI Assistant"
              onPress={() => navigation.navigate('AIAssistant')}
              fullWidth
              style={styles.aiButton}
            />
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
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  schoolLogoContainer: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  schoolLogo: {
    width: 48,
    height: 48,
  },
  userButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  greeting: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.medium,
  },
  checkInCard: {
    borderRadius: borderRadius.card,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  checkInContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  checkInTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  checkInSubtitle: {
    fontSize: fontSize.base,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.lg,
  },
  wellnessCard: {
    padding: spacing.xl,
  },
  wheelContainer: {
    aspectRatio: 1,
    width: '100%',
    maxWidth: 280,
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  wheelBorder: {
    flex: 1,
    borderRadius: 9999,
    borderWidth: 8,
    position: 'relative',
  },
  wellnessNode: {
    position: 'absolute',
    alignItems: 'center',
    transform: [{ translateX: -24 }, { translateY: -24 }],
  },
  nodeGradient: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeValue: {
    color: colors.white,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  nodeLabel: {
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  wheelCenter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -40 }, { translateY: -40 }],
  },
  centerGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiButton: {
    marginTop: spacing.md,
  },
});

export default HomeScreen;
