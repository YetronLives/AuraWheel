import type { ConfigContext, ExpoConfig } from 'expo/config';

// Static settings live in app.json. Values that differ per environment or must
// stay out of git come from EAS environment variables (see "environment" in
// eas.json) or from .env when running locally.
export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId: string | undefined = process.env.EAS_PROJECT_ID ?? config.extra?.eas?.projectId;
  const androidMapsKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  const iosMapsKey = process.env.GOOGLE_MAPS_IOS_API_KEY;

  return {
    ...config,
    name: config.name ?? 'Campaura',
    slug: config.slug ?? 'campaura',
    owner: process.env.EXPO_OWNER ?? config.owner,
    // Over-the-air updates only reach builds with the same app version.
    runtimeVersion: { policy: 'appVersion' },
    updates: projectId ? { ...config.updates, url: `https://u.expo.dev/${projectId}` } : config.updates,
    ios: {
      ...config.ios,
      // Only needed if the map switches to the Google provider; iOS uses Apple Maps by default.
      config: { ...config.ios?.config, ...(iosMapsKey && { googleMapsApiKey: iosMapsKey }) },
    },
    android: {
      ...config.android,
      config: { ...config.android?.config, ...(androidMapsKey && { googleMaps: { apiKey: androidMapsKey } }) },
    },
    extra: {
      ...config.extra,
      eas: { ...config.extra?.eas, ...(projectId && { projectId }) },
    },
  };
};
