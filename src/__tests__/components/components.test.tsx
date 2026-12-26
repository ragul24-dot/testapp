import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AdminRoleGuard } from '../../components/AdminRoleGuard';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { FormField } from '../../components/FormField';
import { MatchSuggestionCard } from '../../components/MatchSuggestionCard';
import { ReportCard } from '../../components/ReportCard';
import { RetryState } from '../../components/RetryState';
import { AuthProvider } from '../../features/auth/AuthContext';
import { MatchSuggestion } from '../../features/reports/matchingEngine';
import { LostFoundReport } from '../../features/reports/types';
import { LoginScreen } from '../../screens/LoginScreen';
import { SignUpScreen } from '../../screens/SignUpScreen';
import { MAX_FONT_SCALE } from '../../theme';

const mockReport: LostFoundReport = {
  id: 'rep_card_1',
  type: 'lost',
  category: 'keys',
  title: 'Brass house keys with green tag',
  description: 'Three brass keys on a bright green ring lost near Maple Market.',
  dateOccurred: '2026-12-26',
  neighbourhood: 'Oakwood Park',
  locationHint: 'Near Elm St Bakery',
  reportedAt: new Date().toISOString(),
  reporterId: 'user_9',
  reporterName: 'Maya Patel',
  status: 'open',
  contactPreference: 'in_app_message',
  contactHint: '',
  privacySettings: {
    hideExactAddress: true,
    showReporterName: true,
    allowPublicComments: true,
  },
  activityHistory: [],
  rewardOffered: true,
  rewardAmount: '$20',
  imageUris: ['https://example.com/keys.jpg'],
};

describe('UI Component & Accessibility Tests', () => {
  it('renders Button with accessible role, state, font scaling, and press gating', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(
      <Button
        label="Publish Report"
        accessibilityHint="Submits your report"
        onPress={onPress}
      />
    );

    const btn = screen.getByRole('button', { name: 'Publish Report' });
    expect(btn.props.accessibilityState).toEqual({ disabled: false, busy: false });
    const labelEl = screen.getByText('Publish Report');
    expect(labelEl.props.maxFontSizeMultiplier).toBe(MAX_FONT_SCALE);

    await fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(<Button label="Publish Report" loading onPress={onPress} />);
    const busyBtn = screen.getByRole('button', { name: 'Publish Report' });
    expect(busyBtn.props.accessibilityState).toEqual({
      disabled: true,
      busy: true,
    });
    await fireEvent.press(busyBtn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders FormField with required accessibility metadata, live errors, char count, and scalable text', async () => {
    const onChangeText = jest.fn();
    const { rerender } = await render(
      <FormField
        label="Item Title"
        required
        maxLength={80}
        showCharCount
        value="Brass keys"
        helperText="Keep personal IDs out of titles"
        onChangeText={onChangeText}
      />
    );

    const input = screen.getByLabelText('Item Title, required');
    expect(input.props.allowFontScaling).toBe(true);
    expect(input.props.maxFontSizeMultiplier).toBe(MAX_FONT_SCALE);
    expect(screen.getByText('10/80')).toBeTruthy();
    expect(screen.getByText('Keep personal IDs out of titles')).toBeTruthy();

    await rerender(
      <FormField
        label="Item Title"
        required
        value=""
        errorText="Item title is required."
        onChangeText={onChangeText}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeTruthy();
    expect(screen.getByText('Item title is required.')).toBeTruthy();
  });

  it('renders ReportCard with status badge, reward tag, image description, and save toggle', async () => {
    const onPress = jest.fn();
    const onToggleSave = jest.fn();

    await render(
      <ReportCard
        report={mockReport}
        distanceKm={0.4}
        isSaved={false}
        onPress={onPress}
        onToggleSave={onToggleSave}
      />
    );

    expect(screen.getByText('Brass house keys with green tag')).toBeTruthy();
    expect(screen.getByText('Reward')).toBeTruthy();
    expect(screen.getByText('400 m away')).toBeTruthy();
    expect(
      screen.getByLabelText('Photo of Brass house keys with green tag')
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Save report' })
    );
    expect(onToggleSave).toHaveBeenCalledTimes(1);

    await fireEvent.press(
      screen.getByLabelText(
        'lost report: Brass house keys with green tag in Oakwood Park'
      )
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('handles MatchSuggestionCard confirm, dismiss, and incorrect match feedback modal', async () => {
    const foundMatch: LostFoundReport = {
      ...mockReport,
      id: 'rep_found_2',
      type: 'found',
      title: 'Found keys with green plastic tag',
    };
    const suggestion: MatchSuggestion = {
      pairKey: 'rep_card_1::rep_found_2',
      sourceReport: mockReport,
      candidateReport: foundMatch,
      score: 78,
      confidenceTier: 'high',
      confidenceLabel: 'Strong Possible Match',
      reasons: ['Same category (Keys)', 'Matching colour: green'],
      matchedColors: ['green'],
      matchedKeywords: ['keys', 'green'],
      distanceKm: 0.3,
    };

    const onConfirm = jest.fn();
    const onDismiss = jest.fn();
    const onReportIncorrect = jest.fn();

    await render(
      <MatchSuggestionCard
        suggestion={suggestion}
        onOpenCandidate={jest.fn()}
        onConfirm={onConfirm}
        onDismiss={onDismiss}
        onReportIncorrect={onReportIncorrect}
      />
    );

    expect(screen.getByText('Strong Possible Match (~78%)')).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Confirm Match' })
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Report Incorrect Match' })
    );
    await fireEvent.press(
      screen.getByRole('radio', { name: 'Colour or size does not match' })
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Submit Feedback' })
    );
    expect(onReportIncorrect).toHaveBeenCalledWith(
      'Colour or size does not match'
    );
  });

  it('renders EmptyState and RetryState with screen-reader headers and actions', async () => {
    const onAction = jest.fn();
    const onRetry = jest.fn();

    await render(
      <>
        <EmptyState
          title="No reports yet"
          subtitle="Try adjusting filters."
          actionLabel="Clear Filters"
          onAction={onAction}
        />
        <RetryState
          message="Network timeout occurred."
          onRetry={onRetry}
        />
      </>
    );

    expect(screen.getByRole('header', { name: 'No reports yet' })).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Clear Filters' })
    );
    expect(onAction).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole('header', { name: 'Unable to load reports' })
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try Again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('validates LoginScreen and SignUpScreen form feedback and password visibility toggle', async () => {
    const mockNav = {
      navigate: jest.fn(),
      goBack: jest.fn(),
    } as never;

    await render(
      <AuthProvider>
        <LoginScreen
          navigation={mockNav}
          route={{ key: 'Login', name: 'Login' } as never}
        />
      </AuthProvider>
    );

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Log In' })
    );
    expect(await screen.findByText('Email address is required.')).toBeTruthy();
    expect(screen.getByText('Password is required.')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Show password' })
    );
    expect(
      screen.getByRole('button', { name: 'Hide password' })
    ).toBeTruthy();

    await render(
      <AuthProvider>
        <SignUpScreen
          navigation={mockNav}
          route={{ key: 'SignUp', name: 'SignUp' } as never}
        />
      </AuthProvider>
    );

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Create Account' })
    );
    expect(await screen.findByText('Full name is required.')).toBeTruthy();
    expect(screen.getByText('Neighbourhood name is required.')).toBeTruthy();
  });

  it('enforces RBAC inside AdminRoleGuard for non-admin users', async () => {
    const onGoBack = jest.fn();
    await render(
      <AuthProvider>
        <AdminRoleGuard onGoBack={onGoBack}>
          <Button label="Moderation Secret" onPress={jest.fn()} />
        </AdminRoleGuard>
      </AuthProvider>
    );

    expect(await screen.findByText('Admin Access Required')).toBeTruthy();
    expect(screen.queryByText('Moderation Secret')).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Return Safely' })
    );
    expect(onGoBack).toHaveBeenCalledTimes(1);
  });
});
