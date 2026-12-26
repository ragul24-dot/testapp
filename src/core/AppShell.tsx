import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../features/auth/AuthContext';
import { MessagingProvider } from '../features/messaging/MessagingContext';
import { ReportsProvider } from '../features/reports/ReportsContext';
import { RootNavigator } from '../navigation/RootNavigator';

export function AppShell() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ReportsProvider>
          <MessagingProvider>
            <NavigationContainer>
              <StatusBar style="dark" />
              <RootNavigator />
            </NavigationContainer>
          </MessagingProvider>
        </ReportsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
