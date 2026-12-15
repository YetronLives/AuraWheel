import * as Sentry from '@sentry/react-native';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

// Crash reporting is off unless a DSN is configured for the build.
export function initMonitoring(): void {
  if (!dsn) return;
  Sentry.init({
    dsn,
    enabled: !__DEV__,
    environment: process.env.EXPO_PUBLIC_APP_ENV ?? (__DEV__ ? 'development' : 'production'),
    tracesSampleRate: 0.1,
    // Wellbeing data must never leave the device in crash reports.
    sendDefaultPii: false,
    beforeBreadcrumb: (breadcrumb) =>
      breadcrumb.category === 'console' || breadcrumb.category === 'fetch' || breadcrumb.category === 'xhr'
        ? null
        : breadcrumb,
  });
}

export function setMonitoringUser(userId: string | null): void {
  if (!dsn) return;
  Sentry.setUser(userId ? { id: userId } : null);
}

export function captureException(error: unknown, extra?: Record<string, unknown>): void {
  if (__DEV__) console.error(error);
  if (!dsn) return;
  Sentry.captureException(error, extra ? { extra } : undefined);
}

export const wrapWithMonitoring = <P extends Record<string, unknown>>(
  component: React.ComponentType<P>
): React.ComponentType<P> => (dsn ? Sentry.wrap(component) : component);
