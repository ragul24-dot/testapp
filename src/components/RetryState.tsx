import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, MAX_FONT_SCALE, radius, spacing, typography } from '../theme';
import { AppIcon } from './AppIcon';
import { Button } from './Button';

interface RetryStateProps {
  title?: string;
  message: string;
  onRetry: () => void;
  isRetrying?: boolean;
}

export function RetryState({
  title = 'Unable to load reports',
  message,
  onRetry,
  isRetrying = false,
}: RetryStateProps) {
  return (
    <View
      style={styles.container}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.iconCircle}>
        <AppIcon name="cloud-offline-outline" size="xl" color={colors.errorText} />
      </View>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={[typography.cardTitle, styles.title]}
      >
        {title}
      </Text>
      <Text
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={[typography.body, styles.message]}
      >
        {message}
      </Text>
      <View style={styles.buttonWrap}>
        <Button
          label={isRetrying ? 'Retrying...' : 'Try Again'}
          leftIcon="refresh-outline"
          variant="primary"
          size="sm"
          fullWidth={false}
          loading={isRetrying}
          onPress={onRetry}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
    textAlign: 'center',
  },
  message: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  buttonWrap: {
    marginTop: spacing.sm,
  },
});
