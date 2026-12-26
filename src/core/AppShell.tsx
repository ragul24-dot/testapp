import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { AuthProvider } from '../features/auth/AuthContext';
import { MessagingProvider } from '../features/messaging/MessagingContext';
import { NotificationsProvider } from '../features/notifications/NotificationsContext';
import { ReportsProvider } from '../features/reports/ReportsContext';
import { SafetyProvider } from '../features/safety/SafetyContext';
import { RootNavigator } from '../navigation/RootNavigator';
import { logger } from '../utils/logger';

export function AppShell() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AuthProvider>
          <SafetyProvider>
            <NotificationsProvider>
              <ReportsProvider>
                <MessagingProvider>
                  <NavigationContainer
                    onUnhandledAction={(action) => {
                      logger.warn('Navigation', 'Unhandled navigation action', {
                        type: action.type,
                      });
                    }}
                  >
                    <StatusBar style="dark" />
                    <RootNavigator />
                  </NavigationContainer>
                </MessagingProvider>
              </ReportsProvider>
            </NotificationsProvider>
          </SafetyProvider>
        </AuthProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
