import React, { useState } from 'react';
import { Linking, Text, TouchableOpacity } from 'react-native';

import { Button, Input } from '../../components';
import { useAppStore } from '../../store';
import { signUp } from '../../api/auth';
import { errorMessage } from '../../api/errors';
import { APP_NAME, darkTheme, lightTheme, LEGAL_URLS } from '../../constants';
import type { AuthScreenProps } from '../../navigation/types';
import { AuthLayout, authStyles } from './AuthLayout';

const MIN_PASSWORD_LENGTH = 8;

export function SignUpScreen({ navigation }: AuthScreenProps<'SignUp'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { needsConfirmation } = await signUp({ name, email, password });
      // Without confirmation the new session takes over navigation.
      if (needsConfirmation) {
        navigation.replace('CheckEmail', { email: email.trim(), reason: 'confirm' });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={`Join ${APP_NAME}`} subtitle="Use your school email to find your campus automatically.">
      <Input value={name} onChangeText={setName} placeholder="Your name" label="Name" autoCapitalize="words" autoComplete="name" />
      <Input
        value={email}
        onChangeText={setEmail}
        placeholder="you@school.edu"
        label="Email"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input
        value={password}
        onChangeText={setPassword}
        placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
        label="Password"
        secureTextEntry
        autoComplete="new-password"
      />

      {!!error && (
        <Text style={authStyles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}

      <Button title="Create account" onPress={handleSignUp} loading={loading} fullWidth style={authStyles.primaryButton} />

      <Text style={[authStyles.linkText, { color: theme.text.muted, marginTop: 16 }]}>
        By creating an account you agree to the{' '}
        <Text style={{ color: theme.text.accent }} accessibilityRole="link" onPress={() => Linking.openURL(LEGAL_URLS.terms)}>
          Terms
        </Text>{' '}
        and{' '}
        <Text style={{ color: theme.text.accent }} accessibilityRole="link" onPress={() => Linking.openURL(LEGAL_URLS.privacy)}>
          Privacy Policy
        </Text>
        .
      </Text>

      <TouchableOpacity onPress={() => navigation.navigate('Login')} style={authStyles.link} accessibilityRole="button">
        <Text style={[authStyles.linkText, { color: theme.text.secondary }]}>
          Already have an account? <Text style={[authStyles.linkBold, { color: theme.text.accent }]}>Sign in</Text>
        </Text>
      </TouchableOpacity>
    </AuthLayout>
  );
}

export default SignUpScreen;
