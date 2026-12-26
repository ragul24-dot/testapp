import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { logger } from '../utils/logger';
import { RetryState } from './RetryState';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logger.error('ErrorBoundary', 'Unhandled render error caught', {
      name: error.name,
      message: error.message,
      componentStack: info.componentStack?.slice(0, 400),
    });
  }

  handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <RetryState
            title="Something went wrong"
            message="Findora hit an unexpected error. Tap below to reload this screen safely."
            onRetry={this.handleReset}
          />
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
