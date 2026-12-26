import React from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../../features/auth/AuthContext';
import { authService } from '../../features/auth/authService';

function AuthHarness() {
  const {
    user,
    session,
    isInitializing,
    authError,
    signUp,
    login,
    completeOnboarding,
    logout,
  } = useAuth();

  return (
    <View>
      <Text testID="init-state">{isInitializing ? 'loading' : 'ready'}</Text>
      <Text testID="user-email">{user?.email ?? 'none'}</Text>
      <Text testID="user-role">{user?.role ?? 'none'}</Text>
      <Text testID="onboarded">
        {user?.hasCompletedOnboarding ? 'yes' : 'no'}
      </Text>
      <Text testID="session-token">{session?.accessToken ?? 'none'}</Text>
      <Text testID="auth-error">{authError ?? ''}</Text>

      <Pressable
        testID="btn-signup-member"
        onPress={() => {
          void signUp({
            fullName: 'Ananya Rao',
            neighbourhood: 'Oakwood Park',
            email: 'ananya@example.com',
            password: 'Password!123',
          });
        }}
      />
      <Pressable
        testID="btn-signup-admin"
        onPress={() => {
          void signUp({
            fullName: 'Moderator Alex',
            neighbourhood: 'Oakwood Park',
            email: 'alex@findora.admin',
            password: 'Password!123',
          });
        }}
      />
      <Pressable
        testID="btn-complete-onboarding"
        onPress={() => {
          void completeOnboarding('Maple Grove');
        }}
      />
      <Pressable
        testID="btn-logout"
        onPress={() => {
          void logout();
        }}
      />
      <Pressable
        testID="btn-login-bad"
        onPress={() => {
          void login({
            email: 'ananya@example.com',
            password: 'Wrong!Password1',
          });
        }}
      />
      <Pressable
        testID="btn-login-ok"
        onPress={() => {
          void login({ email: 'ananya@example.com', password: 'Password!123' });
        }}
      />
    </View>
  );
}

describe('Authentication Workflow Integration Tests', () => {
  it('completes sign up, onboarding persistence, logout, session restore, and rejects invalid credentials', async () => {
    await render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('init-state').props.children).toBe('ready');
    });

    await fireEvent.press(screen.getByTestId('btn-signup-member'));
    await waitFor(() => {
      expect(screen.getByTestId('user-email').props.children).toBe(
        'ananya@example.com'
      );
    });

    expect(screen.getByTestId('user-role').props.children).toBe('member');
    expect(screen.getByTestId('onboarded').props.children).toBe('no');
    expect(screen.getByTestId('session-token').props.children).toContain(
      'fin_acc_'
    );

    await fireEvent.press(screen.getByTestId('btn-complete-onboarding'));
    await waitFor(() => {
      expect(screen.getByTestId('onboarded').props.children).toBe('yes');
    });

    await fireEvent.press(screen.getByTestId('btn-logout'));
    await waitFor(() => {
      expect(screen.getByTestId('user-email').props.children).toBe('none');
    });

    await fireEvent.press(screen.getByTestId('btn-login-bad'));
    await waitFor(() => {
      expect(screen.getByTestId('auth-error').props.children).toContain(
        'Invalid email or password'
      );
    });

    await fireEvent.press(screen.getByTestId('btn-login-ok'));
    await waitFor(() => {
      expect(screen.getByTestId('user-email').props.children).toBe(
        'ananya@example.com'
      );
      expect(screen.getByTestId('onboarded').props.children).toBe('yes');
    });
  });

  it('assigns admin role for @findora.admin accounts and blocks suspended accounts from logging in', async () => {
    await render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('init-state').props.children).toBe('ready');
    });

    await fireEvent.press(screen.getByTestId('btn-signup-admin'));
    await waitFor(() => {
      expect(screen.getByTestId('user-role').props.children).toBe('admin');
    });

    await fireEvent.press(screen.getByTestId('btn-logout'));
    await waitFor(() => {
      expect(screen.getByTestId('user-email').props.children).toBe('none');
    });

    const member = await authService.signUp({
      fullName: 'Member Sam',
      neighbourhood: 'Cedar Lane',
      email: 'sam@example.com',
      password: 'Password!123',
    });
    await authService.logout();
    await authService.setAccountStatus(member.user.id, 'suspended');

    await act(async () => {
      await expect(
        authService.login({
          email: 'sam@example.com',
          password: 'Password!123',
        })
      ).rejects.toThrow('suspended');
    });
  });
});
