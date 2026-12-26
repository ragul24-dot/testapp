import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { LogEntry, logger, setErrorLogSink } from '../../utils/logger';

function CrashChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Simulated UI failure');
  }
  return <Text>Recovered screen content</Text>;
}

describe('Production Logger & ErrorBoundary Unit Tests', () => {
  afterEach(() => {
    setErrorLogSink(null);
  });

  it('redacts sensitive fields, emails, and session tokens from error logs', () => {
    const captured: LogEntry[] = [];
    setErrorLogSink((entry) => captured.push(entry));

    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    logger.error('Auth', 'Login failed for user@example.com with fin_acc_123abc', {
      password: 'SecretPassword!',
      accessToken: 'fin_acc_999',
      nested: { email: 'private@example.com', safeFlag: true },
    });

    consoleSpy.mockRestore();

    expect(captured).toHaveLength(1);
    expect(captured[0].message).toContain('[REDACTED_EMAIL]');
    expect(captured[0].message).toContain('[REDACTED_TOKEN]');
    expect(captured[0].context).toEqual({
      password: '[REDACTED]',
      accessToken: '[REDACTED]',
      nested: {
        email: '[REDACTED]',
        safeFlag: true,
      },
    });
  });

  it('catches render errors inside ErrorBoundary and allows safe recovery', async () => {
    const consoleSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    const { rerender } = await render(
      <ErrorBoundary>
        <CrashChild shouldThrow />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeTruthy();

    await rerender(
      <ErrorBoundary>
        <CrashChild shouldThrow={false} />
      </ErrorBoundary>
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Try Again' }));
    expect(screen.getByText('Recovered screen content')).toBeTruthy();

    consoleSpy.mockRestore();
  });
});
