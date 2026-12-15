import React, { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { MailCheck } from 'lucide-react-native';

import { Button } from '../../components';
import { useAppStore } from '../../store';
import { requestPasswordReset, resendConfirmation } from '../../api/auth';
import { errorMessage } from '../../api/errors';
import { darkTheme, lightTheme } from '../../constants';
import type { AuthScreenProps } from '../../navigation/types';
import { AuthLayout, authStyles } from './AuthLayout';

export function CheckEmailScreen({ navigation, route }: AuthScreenProps<'CheckEmail'>) {
  const { email, reason } = route.params;
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');

  const resend = async () => {
    setSending(true);
    setStatus('');
    try {
      if (reason === 'confirm') await resendConfirmation(email);
      else await requestPasswordReset(email);
      setStatus('Sent. It can take a minute to arrive; check spam too.');
    } catch (err) {
      setStatus(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout
      title="Check your email"
      subtitle={
        reason === 'confirm'
          ? `We sent a confirmation link to ${email}. Open it on this phone to finish creating your account.`
          : `If ${email} has an account, we sent a link to reset your password. Open it on this phone.`
      }
      icon={MailCheck}
    >
      {!!status && (
        <Text style={[authStyles.linkText, { color: theme.text.secondary, marginBottom: 16 }]} accessibilityLiveRegion="polite">
          {status}
        </Text>
      )}
      <Button title="Resend email" variant="outline" onPress={resend} loading={sending} fullWidth />
      <TouchableOpacity onPress={() => navigation.navigate('Login')} style={authStyles.link} accessibilityRole="button">
        <Text style={[authStyles.linkText, { color: theme.text.accent }]}>Back to sign in</Text>
      </TouchableOpacity>
    </AuthLayout>
  );
}

export default CheckEmailScreen;
