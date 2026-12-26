import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoadingState, ScreenContainer } from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { AccountSettingsScreen } from '../screens/AccountSettingsScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';
import { ChatThreadScreen } from '../screens/ChatThreadScreen';
import { DesignSystemScreen } from '../screens/DesignSystemScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MatchesScreen } from '../screens/MatchesScreen';
import { MyReportsScreen } from '../screens/MyReportsScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ReportDetailScreen } from '../screens/ReportDetailScreen';
import { ReviewReportScreen } from '../screens/ReviewReportScreen';
import { SafetyCenterScreen } from '../screens/SafetyCenterScreen';
import { SavedReportsScreen } from '../screens/SavedReportsScreen';
import { SignUpScreen } from '../screens/SignUpScreen';
import { colors } from '../theme';
import { MainTabNavigator } from './MainTabNavigator';
import { AuthStackParamList, RootStackParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<RootStackParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="SignUp" component={SignUpScreen} />
    </AuthStack.Navigator>
  );
}

export function RootNavigator() {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <ScreenContainer>
        <LoadingState message="Restoring your secure Findora session..." />
      </ScreenContainer>
    );
  }

  if (!user) {
    return <AuthNavigator />;
  }

  if (!user.hasCompletedOnboarding) {
    return <OnboardingScreen />;
  }

  return (
    <AppStack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.textPrimary, fontWeight: '600' },
        headerShadowVisible: false,
      }}
    >
      <AppStack.Screen
        name="MainTabs"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <AppStack.Screen
        name="ReportDetail"
        component={ReportDetailScreen}
        options={{ title: 'Report Details' }}
      />
      <AppStack.Screen
        name="ReviewReport"
        component={ReviewReportScreen}
        options={{ title: 'Review Report' }}
      />
      <AppStack.Screen
        name="ChatThread"
        component={ChatThreadScreen}
        options={{ title: 'Safe Chat' }}
      />
      <AppStack.Screen
        name="Matches"
        component={MatchesScreen}
        options={{ title: 'Smart Match Suggestions' }}
      />
      <AppStack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: 'Notifications' }}
      />
      <AppStack.Screen
        name="NotificationSettings"
        component={NotificationSettingsScreen}
        options={{ title: 'Notification Preferences' }}
      />
      <AppStack.Screen
        name="MyReports"
        component={MyReportsScreen}
        options={{ title: 'My Reports & Recoveries' }}
      />
      <AppStack.Screen
        name="SavedReports"
        component={SavedReportsScreen}
        options={{ title: 'Saved Reports' }}
      />
      <AppStack.Screen
        name="AccountSettings"
        component={AccountSettingsScreen}
        options={{ title: 'Account Settings' }}
      />
      <AppStack.Screen
        name="SafetyCenter"
        component={SafetyCenterScreen}
        options={{ title: 'Trust & Safety Center' }}
      />
      <AppStack.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
        options={{ title: 'Admin Moderation' }}
      />
      <AppStack.Screen
        name="DesignSystem"
        component={DesignSystemScreen}
        options={{ title: 'Findora Design System' }}
      />
    </AppStack.Navigator>
  );
}
