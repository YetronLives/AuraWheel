import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

import { GradientBackground } from '../../components';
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

const { width, height } = Dimensions.get('window');

const SOOTHING_COLORS: Array<{
  name: string;
  gradient: readonly [string, string, string];
  description: string;
}> = [
  {
    name: 'Calm Ocean',
    gradient: ['#667eea', '#764ba2', '#667eea'] as const,
    description: 'Let the deep blue wash over you',
  },
  {
    name: 'Sunset Warmth',
    gradient: ['#f093fb', '#f5576c', '#f093fb'] as const,
    description: 'Embrace the gentle warmth',
  },
  {
    name: 'Forest Peace',
    gradient: ['#11998e', '#38ef7d', '#11998e'] as const,
    description: 'Find tranquility in nature',
  },
  {
    name: 'Lavender Dreams',
    gradient: ['#a18cd1', '#fbc2eb', '#a18cd1'] as const,
    description: 'Drift into peaceful thoughts',
  },
  {
    name: 'Golden Hour',
    gradient: ['#f6d365', '#fda085', '#f6d365'] as const,
    description: 'Bask in warm golden light',
  },
];

export function SoothingColorsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [currentIndex, setCurrentIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const currentColor = SOOTHING_COLORS[currentIndex];

  useEffect(() => {
    // Continuous pulse animation
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, []);

  const changeColor = (direction: 'prev' | 'next') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      if (direction === 'next') {
        setCurrentIndex((prev) => (prev + 1) % SOOTHING_COLORS.length);
      } else {
        setCurrentIndex((prev) => (prev - 1 + SOOTHING_COLORS.length) % SOOTHING_COLORS.length);
      }
      
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.backgroundContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={currentColor.gradient}
          style={styles.background}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>

      <SafeAreaView style={styles.overlay}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Soothing Colors</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <Text style={styles.colorName}>{currentColor.name}</Text>
            <Text style={styles.colorDescription}>{currentColor.description}</Text>
          </Animated.View>
        </View>

        {/* Navigation */}
        <View style={styles.navigation}>
          <TouchableOpacity
            onPress={() => changeColor('prev')}
            style={styles.navButton}
          >
            <ChevronLeft size={32} color={colors.white} />
          </TouchableOpacity>

          <View style={styles.dots}>
            {SOOTHING_COLORS.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  index === currentIndex && styles.dotActive,
                ]}
              />
            ))}
          </View>

          <TouchableOpacity
            onPress={() => changeColor('next')}
            style={styles.navButton}
          >
            <ChevronRight size={32} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionsText}>
            Take a deep breath and let the colors relax your mind
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  background: {
    flex: 1,
  },
  overlay: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  colorName: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.white,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  colorDescription: {
    fontSize: fontSize.lg,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  navButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  dotActive: {
    backgroundColor: colors.white,
    width: 24,
  },
  instructions: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  instructionsText: {
    fontSize: fontSize.base,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
});

export default SoothingColorsScreen;
