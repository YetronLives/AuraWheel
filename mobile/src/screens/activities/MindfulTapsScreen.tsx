import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, RotateCcw } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

import { GradientBackground, Card } from '../../components';
import { useAppStore } from '../../store';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  lightTheme, 
  darkTheme,
  colors,
  gradients,
} from '../../constants';

const AFFIRMATIONS = [
  "I am present in this moment",
  "I am calm and at peace",
  "I release tension with each tap",
  "I am grounded and centered",
  "I breathe in calm, breathe out stress",
  "I am worthy of peace and happiness",
  "This moment is all I need",
  "I let go of what I cannot control",
];

export function MindfulTapsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  const [tapCount, setTapCount] = useState(0);
  const [currentAffirmation, setCurrentAffirmation] = useState(0);
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [rippleAnim] = useState(() => new Animated.Value(0));

  const handleTap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTapCount((prev) => prev + 1);
    
    // Change affirmation every 5 taps
    if ((tapCount + 1) % 5 === 0) {
      setCurrentAffirmation((prev) => (prev + 1) % AFFIRMATIONS.length);
    }

    // Tap animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Ripple animation
    rippleAnim.setValue(0);
    Animated.timing(rippleAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  };

  const handleReset = () => {
    setTapCount(0);
    setCurrentAffirmation(0);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const rippleScale = rippleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2],
  });

  const rippleOpacity = rippleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0],
  });

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            Mindful Taps
          </Text>
          <TouchableOpacity onPress={handleReset} accessibilityRole="button" accessibilityLabel="Start over" hitSlop={12}>
            <RotateCcw size={24} color={theme.text.muted} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Affirmation */}
          <View style={styles.affirmationContainer}>
            <Text style={[styles.affirmation, { color: theme.text.purple }]}>
              "{AFFIRMATIONS[currentAffirmation]}"
            </Text>
          </View>

          {/* Tap Circle */}
          <View style={styles.tapContainer}>
            <Animated.View
              style={[
                styles.ripple,
                {
                  transform: [{ scale: rippleScale }],
                  opacity: rippleOpacity,
                },
              ]}
            >
              <LinearGradient colors={accentGradient} style={styles.rippleGradient} />
            </Animated.View>
            
            <TouchableOpacity accessibilityRole="button" onPress={handleTap} activeOpacity={0.9}>
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <LinearGradient colors={accentGradient} style={styles.tapCircle}>
                  <Text style={styles.tapText}>TAP</Text>
                  <Text style={styles.tapCountText}>{tapCount}</Text>
                </LinearGradient>
              </Animated.View>
            </TouchableOpacity>
          </View>

          {/* Progress */}
          <View style={styles.progressContainer}>
            <Text style={[styles.progressText, { color: theme.text.secondary }]}>
              {tapCount} mindful taps
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min((tapCount % 5) * 20, 100)}%`,
                    backgroundColor: theme.text.accent,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressHint, { color: theme.text.muted }]}>
              {5 - (tapCount % 5)} more for next affirmation
            </Text>
          </View>

          {/* Instructions */}
          <Card variant="default" padding="md" style={styles.instructionsCard}>
            <Text style={[styles.instructionsTitle, { color: theme.text.primary }]}>
              How to Practice
            </Text>
            <Text style={[styles.instructionsText, { color: theme.text.secondary }]}>
              1. Focus on the affirmation{'\n'}
              2. Tap the circle mindfully{'\n'}
              3. Feel the gentle vibration{'\n'}
              4. Breathe and be present
            </Text>
          </Card>
        </View>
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
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.xl,
  },
  affirmationContainer: {
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  affirmation: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  tapContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  ripple: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  rippleGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 80,
  },
  tapCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapText: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  tapCountText: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  progressText: {
    fontSize: fontSize.md,
    marginBottom: spacing.sm,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressHint: {
    fontSize: fontSize.sm,
  },
  instructionsCard: {
    width: '100%',
  },
  instructionsTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.sm,
  },
  instructionsText: {
    fontSize: fontSize.sm,
    lineHeight: 24,
  },
});

export default MindfulTapsScreen;
