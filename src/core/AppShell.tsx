import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ReportsProvider } from '../features/reports/ReportsContext';
import { RootNavigator } from '../navigation/RootNavigator';

export function AppShell() {
  return (
    <SafeAreaProvider>
      <ReportsProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <RootNavigator />
        </NavigationContainer>
      </ReportsProvider>
    </SafeAreaProvider>
  );
}
