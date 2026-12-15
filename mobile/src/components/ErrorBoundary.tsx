import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { captureException } from '../lib/monitoring';
import { colors, fontSize, fontWeight, spacing, borderRadius } from '../constants';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

// Last line of defence: shows a recovery screen instead of a blank app.
// Uses fixed colors so it still renders if theme state is what broke.
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    captureException(error, { componentStack: info.componentStack ?? undefined });
  }

  private reset = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={styles.container} accessibilityRole="alert">
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.message}>
          The app ran into a problem. Your data is safe. Try again, and if it keeps happening,
          close and reopen Campaura.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={this.reset}
          accessibilityRole="button"
          accessibilityLabel="Try again"
        >
          <Text style={styles.buttonText}>Try again</Text>
        </TouchableOpacity>
        <Text style={styles.crisis}>
          If you are in crisis, call or text 988, or call 911 in an emergency.
        </Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    backgroundColor: colors.white,
    gap: spacing.lg,
  },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray[700] },
  message: { fontSize: fontSize.base, textAlign: 'center', color: colors.gray[600], lineHeight: 22 },
  button: {
    backgroundColor: colors.purple[500],
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    borderRadius: borderRadius.button,
  },
  buttonText: { color: colors.white, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  crisis: { fontSize: fontSize.sm, textAlign: 'center', color: colors.gray[500], marginTop: spacing.xl },
});

export default ErrorBoundary;
