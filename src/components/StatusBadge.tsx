import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { REPORT_STATUS_META } from '../features/reports/statusWorkflow';
import { ReportStatus, ReportType } from '../features/reports/types';
import { colors, MAX_FONT_SCALE, radius, spacing, typography } from '../theme';
import { AppIcon, AppIconName } from './AppIcon';

interface StatusBadgeProps {
  type: ReportType;
  status: ReportStatus;
}

export function StatusBadge({ type, status }: StatusBadgeProps) {
  const typeLabel = type === 'lost' ? 'Lost' : 'Found';

  let label: string = typeLabel;
  let icon: AppIconName = type === 'lost' ? 'alert-circle' : 'sparkles';
  let bg: string = type === 'lost' ? colors.lostBg : colors.foundBg;
  let border: string = type === 'lost' ? colors.lostBorder : colors.foundBorder;
  let text: string = type === 'lost' ? colors.lostText : colors.foundText;

  if (status !== 'open') {
    const meta = REPORT_STATUS_META[status];
    label = `${typeLabel} · ${meta.label}`;
    icon = meta.icon;
    bg = meta.bg;
    border = meta.border;
    text = meta.text;
  }

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Status: ${label}`}
      style={[styles.badge, { backgroundColor: bg, borderColor: border }]}
    >
      <AppIcon name={icon} size="xs" color={text} />
      <Text
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={[typography.caption, styles.label, { color: text }]}
      >
        {label}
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
