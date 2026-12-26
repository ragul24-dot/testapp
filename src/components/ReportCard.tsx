import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCategoryMeta } from '../constants/categories';
import { LostFoundReport } from '../features/reports/types';
import { colors, radius, spacing, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface ReportCardProps {
  report: LostFoundReport;
  onPress: () => void;
}

export function ReportCard({ report, onPress }: ReportCardProps) {
  const categoryMeta = getCategoryMeta(report.category);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <StatusBadge type={report.type} status={report.status} />
        <Text style={[typography.caption, styles.timeText]}>
          {formatRelativeTime(report.reportedAt)}
        </Text>
      </View>

      <Text style={[typography.cardTitle, styles.title]} numberOfLines={2}>
        {report.title}
      </Text>

      <Text style={[typography.body, styles.description]} numberOfLines={2}>
        {report.description}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons
            name={categoryMeta.iconName}
            size={14}
            color={colors.primary}
          />
          <Text style={[typography.caption, styles.metaText]}>
            {categoryMeta.label}
          </Text>
        </View>

        <View style={[styles.metaItem, styles.locationItem]}>
          <Ionicons
            name="location-outline"
            size={14}
            color={colors.textSecondary}
          />
          <Text
            style={[typography.caption, styles.metaText]}
            numberOfLines={1}
          >
            {report.neighbourhood} · {report.locationHint}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  locationItem: {
    flex: 1,
  },
  metaText: {
    color: colors.textSecondary,
    flexShrink: 1,
  },
});
