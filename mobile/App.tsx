import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClientProvider } from '@tanstack/react-query';

import { AppNavigator, linking } from './src/navigation';
import { ErrorBoundary, OfflineBanner } from './src/components';
import { useAppStore } from './src/store';
import { queryClient } from './src/api/queryClient';
import { useAuthBootstrap } from './src/api/auth';
import './src/api/push';
import { initMonitoring, wrapWithMonitoring } from './src/lib/monitoring';

initMonitoring();

function Root() {
  const darkMode = useAppStore((state) => state.darkMode);
  useAuthBootstrap();

  return (
    <NavigationContainer linking={linking}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      <AppNavigator />
      <OfflineBanner />
    </NavigationContainer>
  );
}

function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <Root />
          </QueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default wrapWithMonitoring(App);
