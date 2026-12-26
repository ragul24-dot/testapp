import React, { useState } from 'react';
import { Text, View } from 'react-native';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Button } from '../../components/Button';
import { AuthProvider, useAuth } from '../../features/auth/AuthContext';
import { MessagingProvider } from '../../features/messaging/MessagingContext';
import { NotificationsProvider } from '../../features/notifications/NotificationsContext';
import { ReportsProvider } from '../../features/reports/ReportsContext';
import { SafetyProvider } from '../../features/safety/SafetyContext';
import { AdminDashboardScreen } from '../../screens/AdminDashboardScreen';
import { FeedScreen } from '../../screens/FeedScreen';
import { MatchesScreen } from '../../screens/MatchesScreen';
import { OnboardingScreen } from '../../screens/OnboardingScreen';
import { SignUpScreen } from '../../screens/SignUpScreen';

function createMockNavigation(onNavigate: (route: string) => void) {
  return {
    navigate: jest.fn((route: string) => onNavigate(route)),
    goBack: jest.fn(() => onNavigate('Feed')),
    setOptions: jest.fn(),
  } as never;
}

function E2EJourneyShell() {
  const { user, isInitializing, logout, login } = useAuth();
  const [activeScreen, setActiveScreen] = useState<
    'Feed' | 'Matches' | 'AdminDashboard'
  >('Feed');

  if (isInitializing) {
    return <Text>Loading session</Text>;
  }

  const nav = createMockNavigation((route) => {
    if (
      route === 'Feed' ||
      route === 'Matches' ||
      route === 'AdminDashboard'
    ) {
      setActiveScreen(route);
    }
  });

  if (!user) {
    return (
      <View>
        <SignUpScreen
          navigation={nav}
          route={{ key: 'SignUp', name: 'SignUp' } as never}
        />
        <Button
          label="Switch To Admin Account"
          onPress={() => {
            void login({
              email: 'admin@findora.admin',
              password: 'Password!123',
            });
          }}
        />
      </View>
    );
  }

  if (!user.hasCompletedOnboarding) {
    return <OnboardingScreen />;
  }

  return (
    <View>
      <View>
        <Button label="Open Feed" onPress={() => setActiveScreen('Feed')} />
        <Button
          label="Open Matches"
          onPress={() => setActiveScreen('Matches')}
        />
        <Button
          label="Open Admin Route"
          onPress={() => setActiveScreen('AdminDashboard')}
        />
        <Button label="Sign Out E2E" onPress={() => void logout()} />
      </View>

      {activeScreen === 'Feed' ? (
        <FeedScreen
          navigation={nav}
          route={{ key: 'Feed', name: 'Feed' } as never}
        />
      ) : activeScreen === 'Matches' ? (
        <MatchesScreen
          navigation={nav}
          route={{ key: 'Matches', name: 'Matches' } as never}
        />
      ) : (
        <AdminDashboardScreen
          navigation={nav}
          route={{ key: 'AdminDashboard', name: 'AdminDashboard' } as never}
        />
      )}
    </View>
  );
}

describe('End-to-End Main User Journey Test', () => {
  it('walks a user from Sign Up -> 3-Step Onboarding -> Feed Discovery & Filtering -> Smart Matches -> RBAC Admin Route', async () => {
    await render(
      <AuthProvider>
        <NotificationsProvider>
          <SafetyProvider>
            <ReportsProvider>
              <MessagingProvider>
                <E2EJourneyShell />
              </MessagingProvider>
            </ReportsProvider>
          </SafetyProvider>
        </NotificationsProvider>
      </AuthProvider>
    );

    // 1. User lands on Sign Up screen
    expect(
      await screen.findByRole('header', { name: 'Join Your Neighbourhood' })
    ).toBeTruthy();

    await fireEvent.changeText(
      screen.getByLabelText('Full Name, required'),
      'Maya Lin'
    );
    await fireEvent.changeText(
      screen.getByLabelText('Neighbourhood, required'),
      'Oakwood Park'
    );
    await fireEvent.changeText(
      screen.getByLabelText('Email Address, required'),
      'maya@example.com'
    );
    await fireEvent.changeText(
      screen.getByLabelText('Password, required'),
      'Findora!2026'
    );
    await fireEvent.changeText(
      screen.getByLabelText('Confirm Password, required'),
      'Findora!2026'
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create Account' })
    );

    // 2. Transitions into 3-step Onboarding
    expect(await screen.findByText('Step 1 of 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Step 2 of 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Step 3 of 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Get Started' }));

    // 3. Reaches Home Feed & filters reports by keyword
    expect(
      await screen.findByRole('header', { name: 'Welcome, Maya' })
    ).toBeTruthy();

    const searchInput = await screen.findByLabelText('Search nearby reports');
    await fireEvent.changeText(searchInput, 'keys');
    await waitFor(() => {
      expect(screen.queryAllByText(/keys/i).length).toBeGreaterThan(0);
    });

    // 4. Navigates to Smart Match Suggestions
    await fireEvent.press(screen.getByRole('button', { name: 'Open Matches' }));
    expect(await screen.findByText(/Smart Match/i)).toBeTruthy();

    // 5. Member is blocked from Admin route by AdminRoleGuard
    await fireEvent.press(
      screen.getByRole('button', { name: 'Open Admin Route' })
    );
    expect(await screen.findByText('Admin Access Required')).toBeTruthy();
  });
});
