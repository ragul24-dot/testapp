import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

export type AppIconName = keyof typeof Ionicons.glyphMap;

export type AppIconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const ICON_SIZES: Record<AppIconSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 30,
};

interface AppIconProps {
  name: AppIconName;
  size?: AppIconSize;
  color?: string;
}

export function AppIcon({
  name,
  size = 'md',
  color = colors.textPrimary,
}: AppIconProps) {
  return (
    <Ionicons
      name={name}
      size={ICON_SIZES[size]}
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
