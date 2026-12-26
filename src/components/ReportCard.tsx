import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getCategoryMeta } from '../constants/categories';
import { LostFoundReport } from '../features/reports/types';
import { colors, spacing, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';
import { AppIcon } from './AppIcon';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

interface ReportCardProps {
  report: LostFoundReport;
  onPress: () => void;
}

export function ReportCard({ report, onPress }: ReportCardProps) {
  const categoryMeta = getCategoryMeta(report.category);

  return (
    <Card
      variant="elevated"
      onPress={onPress}
      accessibilityLabel={`${report.type} report: ${report.title} in ${report.neighbourhood}`}
      accessibilityHint="Opens full report details"
      style={styles.card}
    >
      <View style={styles.topRow}>
        <StatusBadge type={report.type} status={report.status} />
        <View style={styles.topRight}>
          {report.rewardOffered ? (
            <View style={styles.rewardTag}>
              <AppIcon name="gift-outline" size="xs" color={colors.warningText} />
              <Text style={[typography.caption, styles.rewardTagText]}>
                Reward
              </Text>
            </View>
          ) : null}
          <Text style={[typography.caption, styles.timeText]}>
            {formatRelativeTime(report.reportedAt)}
          </Text>
        </View>
      </View>

      <Text style={[typography.cardTitle, styles.title]} numberOfLines={2}>
        {report.title}
      </Text>

      <Text style={[typography.body, styles.description]} numberOfLines={2}>
        {report.description}
      </Text>

      <View style={styles.divider} />

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <AppIcon
            name={categoryMeta.iconName}
            size="xs"
            color={colors.primary}
          />
          <Text style={[typography.caption, styles.metaCategory]}>
            {categoryMeta.label}
          </Text>
        </View>

        <View style={[styles.metaItem, styles.locationItem]}>
          <AppIcon
            name="location-outline"
            size="xs"
            color={colors.textMuted}
          />
          <Text
            style={[typography.caption, styles.metaText]}
            numberOfLines={1}
          >
            {report.neighbourhood} · {report.locationHint}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rewardTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  rewardTagText: {
    color: colors.warningText,
    fontWeight: '600',
  },
  timeText: {
    color: colors.textMuted,
  },
  title: {
    color: colors.textPrimary,
  },
  description: {
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginTop: spacing.xxs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  locationItem: {
    flex: 1,
  },
  metaCategory: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  metaText: {
    color: colors.textMuted,
    flexShrink: 1,
  },
});
