import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Play, Pause, RotateCcw } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

import { GradientBackground, Button, Card } from '../../components';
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

type BreathingPhase = 'inhale' | 'hold' | 'exhale' | 'rest';

const BREATHING_PATTERN = {
  inhale: 4,
  hold: 4,
  exhale: 4,
  rest: 4,
};

export function BreathingActivityScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<BreathingPhase>('inhale');
  const [countdown, setCountdown] = useState(BREATHING_PATTERN.inhale);
  const [cycles, setCycles] = useState(0);
  
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [opacityAnim] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isActive) {
      interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            // Move to next phase
            const phases: BreathingPhase[] = ['inhale', 'hold', 'exhale', 'rest'];
            const currentIndex = phases.indexOf(phase);
            const nextIndex = (currentIndex + 1) % phases.length;
            const nextPhase = phases[nextIndex];
            
            if (nextPhase === 'inhale') {
              setCycles((c) => c + 1);
            }
            
            setPhase(nextPhase);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            
            return BREATHING_PATTERN[nextPhase];
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, phase]);

  useEffect(() => {
    // Animate circle based on phase
    if (isActive) {
      if (phase === 'inhale') {
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1.5,
            duration: BREATHING_PATTERN.inhale * 1000,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: BREATHING_PATTERN.inhale * 1000,
            useNativeDriver: true,
          }),
        ]).start();
      } else if (phase === 'exhale') {
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: BREATHING_PATTERN.exhale * 1000,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.6,
            duration: BREATHING_PATTERN.exhale * 1000,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
  }, [phase, isActive, scaleAnim, opacityAnim]);

  const handleToggle = () => {
    setIsActive(!isActive);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleReset = () => {
    setIsActive(false);
    setPhase('inhale');
    setCountdown(BREATHING_PATTERN.inhale);
    setCycles(0);
    scaleAnim.setValue(1);
    opacityAnim.setValue(0.6);
  };

  const getPhaseText = () => {
    switch (phase) {
      case 'inhale':
        return 'Breathe In';
      case 'hold':
        return 'Hold';
      case 'exhale':
        return 'Breathe Out';
      case 'rest':
        return 'Rest';
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            Breathing Exercise
          </Text>
          <TouchableOpacity onPress={handleReset} accessibilityRole="button" accessibilityLabel="Start over" hitSlop={12}>
            <RotateCcw size={24} color={theme.text.muted} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Breathing Circle */}
          <View style={styles.circleContainer}>
            <Animated.View
              style={[
                styles.outerCircle,
                {
                  transform: [{ scale: scaleAnim }],
                  opacity: opacityAnim,
                },
              ]}
            >
              <LinearGradient
                colors={accentGradient}
                style={styles.circleGradient}
              />
            </Animated.View>
            <View style={[styles.innerCircle, { backgroundColor: theme.background.card }]}>
              <Text style={[styles.countdown, { color: theme.text.primary }]}>
                {countdown}
              </Text>
              <Text style={[styles.phaseText, { color: theme.text.purple }]}>
                {getPhaseText()}
              </Text>
            </View>
          </View>

          {/* Cycle Counter */}
          <Text style={[styles.cyclesText, { color: theme.text.secondary }]}>
            {cycles} {cycles === 1 ? 'cycle' : 'cycles'} completed
          </Text>

          {/* Controls */}
          <View style={styles.controls}>
            <Button
              title={isActive ? 'Pause' : 'Start'}
              onPress={handleToggle}
              icon={isActive ? <Pause size={20} color={colors.white} /> : <Play size={20} color={colors.white} />}
              fullWidth
            />
          </View>

          {/* Instructions */}
          <Card variant="default" padding="md" style={styles.instructionsCard}>
            <Text style={[styles.instructionsTitle, { color: theme.text.primary }]}>
              Box Breathing (4-4-4-4)
            </Text>
            <Text style={[styles.instructionsText, { color: theme.text.secondary }]}>
              This technique helps reduce stress and improve focus. Follow the circle as it expands and contracts.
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
    justifyContent: 'center',
    padding: spacing.xl,
  },
  circleContainer: {
    width: 250,
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  circleGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
  },
  innerCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdown: {
    fontSize: 48,
    fontWeight: fontWeight.bold,
  },
  phaseText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginTop: spacing.xs,
  },
  cyclesText: {
    fontSize: fontSize.base,
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  controls: {
    width: '100%',
    marginBottom: spacing.xl,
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
    lineHeight: 20,
  },
});

export default BreathingActivityScreen;
