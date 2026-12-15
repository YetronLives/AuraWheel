import React, { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { KeyRound } from 'lucide-react-native';

import { Button, Input } from '../../components';
import { useAppStore } from '../../store';
import { signOut, updatePassword } from '../../api/auth';
import { errorMessage } from '../../api/errors';
import { darkTheme, lightTheme } from '../../constants';
import { AuthLayout, authStyles } from './AuthLayout';

// Shown after opening a password-reset link, outside the normal navigators.
export function ResetPasswordScreen() {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError("Those passwords don't match.");
      return;
    }
    setLoading(true);
    setError('');
    try {
      await updatePassword(password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password" icon={KeyRound}>
      <Input
        value={password}
        onChangeText={setPassword}
        label="New password"
        placeholder="At least 8 characters"
        secureTextEntry
        autoComplete="new-password"
      />
      <Input
        value={confirm}
        onChangeText={setConfirm}
        label="Confirm password"
        placeholder="Type it again"
        secureTextEntry
        autoComplete="new-password"
      />
      {!!error && (
        <Text style={authStyles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <Button title="Save password" onPress={handleSave} loading={loading} fullWidth style={authStyles.primaryButton} />
      <TouchableOpacity onPress={() => signOut()} style={authStyles.link} accessibilityRole="button">
        <Text style={[authStyles.linkText, { color: theme.text.secondary }]}>Cancel and sign out</Text>
      </TouchableOpacity>
    </AuthLayout>
  );
}

export default ResetPasswordScreen;
