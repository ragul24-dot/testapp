import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../features/auth/AuthContext';
import { MessagingProvider } from '../features/messaging/MessagingContext';
import { NotificationsProvider } from '../features/notifications/NotificationsContext';
import { ReportsProvider } from '../features/reports/ReportsContext';
import { SafetyProvider } from '../features/safety/SafetyContext';
import { RootNavigator } from '../navigation/RootNavigator';

export function AppShell() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SafetyProvider>
          <NotificationsProvider>
            <ReportsProvider>
              <MessagingProvider>
                <NavigationContainer>
                  <StatusBar style="dark" />
                  <RootNavigator />
                </NavigationContainer>
              </MessagingProvider>
            </ReportsProvider>
          </NotificationsProvider>
        </SafetyProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
