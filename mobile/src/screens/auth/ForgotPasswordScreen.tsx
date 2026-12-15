import React, { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { KeyRound } from 'lucide-react-native';

import { Button, Input } from '../../components';
import { useAppStore } from '../../store';
import { requestPasswordReset } from '../../api/auth';
import { errorMessage } from '../../api/errors';
import { darkTheme, lightTheme } from '../../constants';
import type { AuthScreenProps } from '../../navigation/types';
import { AuthLayout, authStyles } from './AuthLayout';

export function ForgotPasswordScreen({ navigation, route }: AuthScreenProps<'ForgotPassword'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [email, setEmail] = useState(route.params?.email ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async () => {
    if (!email.trim()) {
      setError('Enter the email you signed up with.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(email);
      navigation.replace('CheckEmail', { email: email.trim(), reason: 'reset' });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We'll email you a link. Open it on this phone to choose a new password."
      icon={KeyRound}
    >
      <Input
        value={email}
        onChangeText={setEmail}
        placeholder="you@school.edu"
        label="Email"
        keyboardType="email-address"
        autoComplete="email"
      />
      {!!error && (
        <Text style={authStyles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <Button title="Send reset link" onPress={handleSend} loading={loading} fullWidth style={authStyles.primaryButton} />
      <TouchableOpacity onPress={() => navigation.goBack()} style={authStyles.link} accessibilityRole="button">
        <Text style={[authStyles.linkText, { color: theme.text.secondary }]}>Back to sign in</Text>
      </TouchableOpacity>
    </AuthLayout>
  );
}

export default ForgotPasswordScreen;
