import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, MAX_FONT_SCALE, radius, spacing, typography } from '../theme';
import { AppIcon, AppIconName } from './AppIcon';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  subtitle: string;
  iconName?: AppIconName;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  subtitle,
  iconName = 'search-outline',
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <View style={styles.iconCircle}>
        <AppIcon name={iconName} size="xl" color={colors.primary} />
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
        style={[typography.body, styles.subtitle]}
      >
        {subtitle}
      </Text>
      {actionLabel && onAction ? (
        <View style={styles.actionWrapper}>
          <Button
            label={actionLabel}
            onPress={onAction}
            variant="outline"
            size="sm"
            fullWidth={false}
          />
        </View>
      ) : null}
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
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  actionWrapper: {
    marginTop: spacing.sm,
  },
});
