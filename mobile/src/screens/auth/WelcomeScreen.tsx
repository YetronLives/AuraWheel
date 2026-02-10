import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Sparkles, Heart, Brain, Users } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Button, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius, 
  lightTheme, 
  darkTheme,
  gradients,
  colors,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';

type WelcomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function WelcomeScreen() {
  const navigation = useNavigation<WelcomeScreenNavigationProp>();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  const features = [
    {
      icon: Heart,
      title: 'Track Your Emotions',
      description: 'Log how you feel with our interactive emotion wheel',
    },
    {
      icon: Brain,
      title: 'AI-Powered Support',
      description: 'Get personalized insights and coping strategies',
    },
    {
      icon: Users,
      title: 'Connect with Peers',
      description: 'Join study groups and support communities',
    },
  ];

  const handleGetStarted = () => {
    // Navigate to onboarding
    navigation.navigate('Onboarding' as any);
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <LinearGradient
              colors={accentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoGradient}
            >
              <Sparkles size={40} color={colors.white} />
            </LinearGradient>
            <Text style={[styles.welcomeText, { color: theme.text.purple }]}>
              Welcome, {user?.name || 'Friend'}!
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
              Your journey to better mental wellness starts here
            </Text>
          </View>

          {/* Features */}
          <View style={styles.featuresContainer}>
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={index}
                  variant="default"
                  padding="md"
                  style={styles.featureCard}
                >
                  <View style={styles.featureContent}>
                    <View style={[styles.iconContainer, { backgroundColor: theme.background.card }]}>
                      <Icon size={24} color={theme.text.accent} />
                    </View>
                    <View style={styles.featureText}>
                      <Text style={[styles.featureTitle, { color: theme.text.primary }]}>
                        {feature.title}
                      </Text>
                      <Text style={[styles.featureDescription, { color: theme.text.secondary }]}>
                        {feature.description}
                      </Text>
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>

          {/* CTA Button */}
          <View style={styles.ctaContainer}>
            <Button
              title="Get Started"
              onPress={handleGetStarted}
              fullWidth
            />
          </View>
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  welcomeText: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fontSize.base,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  featuresContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  featureCard: {
    marginBottom: spacing.sm,
  },
  featureContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  featureDescription: {
    fontSize: fontSize.sm,
  },
  ctaContainer: {
    paddingVertical: spacing.xl,
  },
});

export default WelcomeScreen;
