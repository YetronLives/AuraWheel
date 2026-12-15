import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Button, Input, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius, 
  lightTheme, 
  darkTheme,
  gradients,
  colors,
  APP_NAME,
} from '../../constants';
import { AuthStackParamList } from '../../navigation/AuthNavigator';

type SignUpScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'SignUp'>;

interface SignUpScreenProps {
  navigation: SignUpScreenNavigationProp;
}

export function SignUpScreen({ navigation }: SignUpScreenProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const { setUser, setSession } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignUp = async () => {
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Sign up with Supabase
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.user) {
        // Profile is created automatically by database trigger
        // Just wait a moment for the trigger to complete, then fetch the profile
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single();

        setSession(data.session);
        setUser(profile || {
          id: data.user.id,
          email: data.user.email || '',
          name,
          role: 'student',
          school: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        
        navigation.navigate('Welcome');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    navigation.navigate('Login');
  };

  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Logo Section */}
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={accentGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoGradient}
              >
                <Sparkles size={48} color={colors.white} />
              </LinearGradient>
              <LinearGradient
                colors={accentGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.titleGradientContainer}
              >
                <Text style={styles.title}>{APP_NAME}</Text>
              </LinearGradient>
            </View>

            {/* Form Section */}
            <View style={styles.formContainer}>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                label="Name"
                autoCapitalize="words"
                autoComplete="name"
              />

              <Input
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                label="Email"
                keyboardType="email-address"
                autoComplete="email"
              />

              <Input
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                label="Password"
                secureTextEntry
                autoComplete="password"
              />

              {error ? (
                <Text style={styles.errorText}>{error}</Text>
              ) : null}

              <Button
                title="Sign Up"
                onPress={handleSignUp}
                loading={loading}
                fullWidth
                style={styles.signUpButton}
              />

              <TouchableOpacity onPress={handleLogin} style={styles.loginLink}>
                <Text style={[styles.loginText, { color: theme.text.secondary }]}>
                  Already have an account?{' '}
                  <Text style={[styles.loginTextBold, { color: theme.text.accent }]}>
                    Log in
                  </Text>
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  logoGradient: {
    width: 96,
    height: 96,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  titleGradientContainer: {
    borderRadius: borderRadius.sm,
    padding: spacing.xs,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.white,
    textAlign: 'center',
  },
  formContainer: {
    width: '100%',
  },
  errorText: {
    color: colors.red[500],
    fontSize: fontSize.sm,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  signUpButton: {
    marginTop: spacing.md,
  },
  loginLink: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  loginText: {
    fontSize: fontSize.base,
  },
  loginTextBold: {
    fontWeight: fontWeight.semibold,
  },
});

export default SignUpScreen;
