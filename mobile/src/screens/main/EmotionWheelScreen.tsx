import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { CheckCircle, ArrowLeft } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

import { GradientBackground, Button, Card } from '../../components';
import { useAppStore } from '../../store';
import { useLogMood } from '../../api/wellness';
import { errorMessage } from '../../api/errors';
import {
  fontSize,
  fontWeight,
  spacing,
  borderRadius,
  colors,
  PRIMARY_EMOTIONS,
} from '../../constants';
import { useTheme } from '../../hooks/useTheme';

const { width } = Dimensions.get('window');
const WHEEL_SIZE = width - 80;

export function EmotionWheelScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const logMood = useLogMood();
  const theme = useTheme();

  const [selectedPrimary, setSelectedPrimary] = useState<string | null>(null);
  const [selectedSecondary, setSelectedSecondary] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [saved, setSaved] = useState(false);

  const selectedEmotion = PRIMARY_EMOTIONS.find((e) => e.name === selectedPrimary);

  const handlePrimarySelect = (emotion: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedPrimary(emotion);
    setSelectedSecondary(null);
  };

  const handleSecondarySelect = (emotion: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSecondary(emotion);
  };

  const handleSave = async () => {
    if (!selectedPrimary || !selectedSecondary) return;
    try {
      await logMood.mutateAsync({ primaryEmotion: selectedPrimary, secondaryEmotion: selectedSecondary, intensity, notes: note });
      setSaved(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleLogAnother = () => {
    setSelectedPrimary(null);
    setSelectedSecondary(null);
    setIntensity(5);
    setNote('');
    setSaved(false);
    logMood.reset();
  };

  if (saved) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.savedContainer}>
            <View style={[styles.checkCircle, { backgroundColor: colors.green[100] }]}>
              <CheckCircle size={64} color={colors.green[500]} />
            </View>
            <Text style={[styles.savedTitle, { color: theme.text.primary }]}>
              Mood Logged!
            </Text>
            <Text style={[styles.savedSubtitle, { color: theme.text.secondary }]}>
              You're feeling {selectedSecondary} ({selectedPrimary})
            </Text>
            <Button
              title="Log Another Emotion"
              onPress={handleLogAnother}
              variant="secondary"
              style={styles.logAnotherButton}
            />
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.topBackButton} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>
            How are you feeling?
          </Text>
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            {selectedPrimary
              ? `Select a specific ${selectedPrimary.toLowerCase()} emotion`
              : 'Tap on an emotion to explore'}
          </Text>

          {/* Emotion Wheel */}
          {!selectedPrimary && (
            <View style={styles.wheelContainer}>
              <View style={styles.wheel}>
                {PRIMARY_EMOTIONS.map((emotion, index) => {
                  const angle = (index * 360) / PRIMARY_EMOTIONS.length - 90;
                  const x = (WHEEL_SIZE / 2 - 45) * Math.cos((angle * Math.PI) / 180);
                  const y = (WHEEL_SIZE / 2 - 45) * Math.sin((angle * Math.PI) / 180);
                  const emotionGradient = darkMode ? emotion.colorDark : emotion.colorLight;
                  
                  return (
                    <TouchableOpacity
                      key={emotion.name}
                      onPress={() => handlePrimarySelect(emotion.name)}
                      accessibilityRole="button"
                      accessibilityLabel={emotion.name}
                      accessibilityHint="Shows more specific feelings"
                      style={[
                        styles.emotionButton,
                        {
                          left: WHEEL_SIZE / 2 + x - 40,
                          top: WHEEL_SIZE / 2 + y - 40,
                        },
                      ]}
                    >
                      <LinearGradient
                        colors={emotionGradient as [string, string]}
                        style={styles.emotionGradient}
                      >
                        <Text style={styles.emotionText}>{emotion.name}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Secondary Emotions */}
          {selectedPrimary && selectedEmotion && (
            <View style={styles.secondaryContainer}>
              <View style={styles.secondaryGrid}>
                {selectedEmotion.secondary.map((emotion) => {
                  const isSelected = selectedSecondary === emotion;
                  const emotionGradient = darkMode 
                    ? selectedEmotion.colorDark 
                    : selectedEmotion.colorLight;
                  
                  return (
                    <TouchableOpacity
                      key={emotion}
                      onPress={() => handleSecondarySelect(emotion)}
                      accessibilityRole="button"
                      accessibilityLabel={emotion}
                      accessibilityState={{ selected: isSelected }}
                      style={styles.secondaryButtonWrapper}
                    >
                      {isSelected ? (
                        <LinearGradient
                          colors={emotionGradient as [string, string]}
                          style={styles.secondaryButton}
                        >
                          <Text style={[styles.secondaryText, { color: colors.white }]}>
                            {emotion}
                          </Text>
                        </LinearGradient>
                      ) : (
                        <View style={[styles.secondaryButton, { backgroundColor: theme.background.card }]}>
                          <Text style={[styles.secondaryText, { color: theme.text.primary }]}>
                            {emotion}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Intensity Slider */}
              {selectedSecondary && (
                <Card variant="default" padding="lg" style={styles.intensityCard}>
                  <Text style={[styles.intensityLabel, { color: theme.text.primary }]}>
                    Intensity: {intensity}/10
                  </Text>
                  <View style={styles.intensitySlider}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                      <TouchableOpacity
                        key={level}
                        onPress={() => setIntensity(level)}
                        accessibilityRole="button"
                        accessibilityLabel={`Intensity ${level} of 10`}
                        accessibilityState={{ selected: level === intensity }}
                        style={[
                          styles.intensityDot,
                          {
                            backgroundColor: level <= intensity
                              ? theme.text.accent
                              : theme.border.default,
                          },
                        ]}
                      />
                    ))}
                  </View>
                </Card>
              )}

              {selectedSecondary && (
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Add a note (optional)"
                  placeholderTextColor={theme.input.placeholder}
                  maxLength={280}
                  style={{
                    color: theme.text.primary,
                    borderColor: theme.input.border,
                    borderWidth: 1,
                    borderRadius: borderRadius.lg,
                    padding: spacing.md,
                    marginBottom: spacing.md,
                  }}
                />
              )}

              {logMood.isError && (
                <Text style={{ color: colors.red[500], textAlign: 'center', marginBottom: spacing.md }} accessibilityRole="alert">
                  {errorMessage(logMood.error)}
                </Text>
              )}
              <View style={styles.actionButtons}>
                <Button
                  title="Go Back"
                  onPress={() => setSelectedPrimary(null)}
                  variant="outline"
                  style={styles.backButton}
                />
                <Button
                  title="Save"
                  onPress={handleSave}
                  disabled={!selectedSecondary}
                  loading={logMood.isPending}
                  style={styles.saveButton}
                />
              </View>
            </View>
          )}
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
    paddingBottom: 120,
  },
  topBackButton: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.base,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  wheelContainer: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  wheel: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
    position: 'relative',
  },
  emotionButton: {
    position: 'absolute',
    width: 80,
    height: 80,
  },
  emotionGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emotionText: {
    color: colors.white,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },
  secondaryContainer: {
    marginTop: spacing.lg,
  },
  secondaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
  },
  secondaryButtonWrapper: {
    width: '45%',
  },
  secondaryButton: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
  },
  secondaryText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  intensityCard: {
    marginTop: spacing.xl,
  },
  intensityLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  intensitySlider: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  intensityDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  backButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  savedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  checkCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  savedTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  savedSubtitle: {
    fontSize: fontSize.md,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  logAnotherButton: {
    marginTop: spacing.lg,
  },
});

export default EmotionWheelScreen;
