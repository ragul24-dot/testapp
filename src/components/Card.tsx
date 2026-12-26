import React from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '../theme';

export type CardVariant = 'elevated' | 'outlined' | 'subtle';

interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  onPress?: () => void;
  style?: ViewStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export function Card({
  children,
  variant = 'elevated',
  onPress,
  style,
  accessibilityLabel,
  accessibilityHint,
}: CardProps) {
  const cardStyles = [styles.base, VARIANT_STYLES[variant], style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [
          ...cardStyles,
          pressed && styles.pressed,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyles}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
    transform: [{ scale: 0.99 }],
  },
});

const VARIANT_STYLES: Record<CardVariant, ViewStyle> = {
  elevated: {
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    ...shadows.sm,
  },
  outlined: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  subtle: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.borderSubtle,
  },
};
