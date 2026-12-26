import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ReportStatus, ReportType } from '../features/reports/types';
import { colors, radius, spacing, typography } from '../theme';

interface StatusBadgeProps {
  type: ReportType;
  status: ReportStatus;
}

export function StatusBadge({ type, status }: StatusBadgeProps) {
  const isResolved = status === 'resolved';

  const label = isResolved
    ? 'Reunited'
    : type === 'lost'
      ? 'Lost'
      : 'Found';

  const badgeStyle = isResolved
    ? styles.resolvedBg
    : type === 'lost'
      ? styles.lostBg
      : styles.foundBg;

  const textStyle = isResolved
    ? styles.resolvedText
    : type === 'lost'
      ? styles.lostText
      : styles.foundText;

  return (
    <View style={[styles.badge, badgeStyle]}>
      <Text style={[typography.caption, styles.label, textStyle]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  label: {
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  lostBg: {
    backgroundColor: colors.lostBg,
  },
  lostText: {
    color: colors.lostText,
  },
  foundBg: {
    backgroundColor: colors.foundBg,
  },
  foundText: {
    color: colors.foundText,
  },
  resolvedBg: {
    backgroundColor: colors.resolvedBg,
  },
  resolvedText: {
    color: colors.resolvedText,
  },
});
