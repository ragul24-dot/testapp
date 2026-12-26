import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ReportStatus, ReportType } from '../features/reports/types';
import { colors, radius, spacing, typography } from '../theme';
import { AppIcon, AppIconName } from './AppIcon';

interface StatusBadgeProps {
  type: ReportType;
  status: ReportStatus;
}

export function StatusBadge({ type, status }: StatusBadgeProps) {
  const isResolved = status === 'resolved';

  const config: {
    label: string;
    icon: AppIconName;
    bg: string;
    border: string;
    text: string;
  } = isResolved
    ? {
        label: 'Reunited',
        icon: 'checkmark-circle',
        bg: colors.resolvedBg,
        border: colors.resolvedBorder,
        text: colors.resolvedText,
      }
    : type === 'lost'
      ? {
          label: 'Lost',
          icon: 'alert-circle',
          bg: colors.lostBg,
          border: colors.lostBorder,
          text: colors.lostText,
        }
      : {
          label: 'Found',
          icon: 'sparkles',
          bg: colors.foundBg,
          border: colors.foundBorder,
          text: colors.foundText,
        };

  return (
    <View
      accessibilityLabel={`Status: ${config.label}`}
      style={[
        styles.badge,
        { backgroundColor: config.bg, borderColor: config.border },
      ]}
    >
      <AppIcon name={config.icon} size="xs" color={config.text} />
      <Text style={[typography.caption, styles.label, { color: config.text }]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});
