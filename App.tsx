import React, { useEffect, useMemo } from 'react';
import { StatusBar, LogBox } from 'react-native';

LogBox.ignoreAllLogs(true);
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import { AppNavigator, linking } from '@/navigation';
import {
  ToastProvider,
  ErrorBoundary,
  OfflineBanner,
} from '@/components/common';
import { useThemeMode, useNetworkStatus } from '@/hooks';
import { useAppStore } from '@/hooks/useAppStore';
import '@/i18n';

function AppContent(): React.JSX.Element {
  const { isDark, theme } = useThemeMode();
  const { isConnected, checkConnection } = useNetworkStatus();
  const accountToken = useAppStore(state => state.gatewayAccount?.token);
  const pendingAccountChanges = useAppStore(state => state.accountConnectionChanges);
  const hydrationStatus = useAppStore(state => state.storeHydrationStatus);
  const syncAccountConnections = useAppStore(state => state.syncAccountConnections);
  useEffect(() => {
    if (isConnected && accountToken && hydrationStatus === 'ready') syncAccountConnections();
  }, [accountToken, pendingAccountChanges, hydrationStatus, isConnected, syncAccountConnections]);
  const navigationTheme = useMemo(() => {
    const baseNavigationTheme = isDark ? DarkTheme : DefaultTheme;
    return {
      ...baseNavigationTheme,
      colors: {
        ...baseNavigationTheme.colors,
        primary: theme.primary,
        background: theme.background,
        card: theme.card,
        text: theme.text,
        border: theme.border,
        notification: theme.notification,
      },
    };
  }, [isDark, theme]);
  const paperTheme = isDark ? MD3DarkTheme : MD3LightTheme;

  return (
    <PaperProvider theme={paperTheme}>
      <ToastProvider>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <NavigationContainer linking={linking} theme={navigationTheme}>
          <AppNavigator />
        </NavigationContainer>
        {!isConnected && <OfflineBanner onRetry={checkConnection} />}
      </ToastProvider>
    </PaperProvider>
  );
}

export default function App(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
