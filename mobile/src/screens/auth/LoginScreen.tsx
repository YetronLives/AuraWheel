import React, { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';

import { Button, Input } from '../../components';
import { useAppStore } from '../../store';
import { signIn } from '../../api/auth';
import { errorMessage } from '../../api/errors';
import { darkTheme, lightTheme } from '../../constants';
import type { AuthScreenProps } from '../../navigation/types';
import { AuthLayout, authStyles } from './AuthLayout';

export function LoginScreen({ navigation }: AuthScreenProps<'Login'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unconfirmed, setUnconfirmed] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    setError('');
    setUnconfirmed(false);
    try {
      await signIn(email, password);
    } catch (err) {
      const message = errorMessage(err);
      setError(message);
      setUnconfirmed(message.toLowerCase().includes('confirm your email'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to see what's happening in your hall.">
      <Input
        value={email}
        onChangeText={setEmail}
        placeholder="you@school.edu"
        label="Email"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input value={password} onChangeText={setPassword} placeholder="••••••••" label="Password" secureTextEntry autoComplete="password" />

      {!!error && (
        <Text style={authStyles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {unconfirmed && (
        <TouchableOpacity
          onPress={() => navigation.navigate('CheckEmail', { email: email.trim(), reason: 'confirm' })}
          accessibilityRole="button"
        >
          <Text style={[authStyles.linkText, { color: theme.text.accent }]}>Resend confirmation email</Text>
        </TouchableOpacity>
      )}

      <Button title="Sign in" onPress={handleLogin} loading={loading} fullWidth style={authStyles.primaryButton} />

      <TouchableOpacity
        onPress={() => navigation.navigate('ForgotPassword', { email: email.trim() })}
        style={authStyles.link}
        accessibilityRole="button"
      >
        <Text style={[authStyles.linkText, { color: theme.text.accent }]}>Forgot your password?</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('SignUp')} style={authStyles.link} accessibilityRole="button">
        <Text style={[authStyles.linkText, { color: theme.text.secondary }]}>
          New here? <Text style={[authStyles.linkBold, { color: theme.text.accent }]}>Create an account</Text>
        </Text>
      </TouchableOpacity>
    </AuthLayout>
  );
}

export default LoginScreen;
