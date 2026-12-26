import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { getCategoryMeta } from '../constants/categories';
import { formatDistanceLabel } from '../features/reports/feedFilters';
import { LostFoundReport } from '../features/reports/types';
import { colors, MAX_FONT_SCALE, radius, spacing, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';
import { AppIcon } from './AppIcon';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

interface ReportCardProps {
  report: LostFoundReport;
  distanceKm?: number;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onPress: () => void;
}

export const ReportCard = React.memo(function ReportCard({
  report,
  distanceKm,
  isSaved = false,
  onToggleSave,
  onPress,
}: ReportCardProps) {
  const categoryMeta = getCategoryMeta(report.category);
  const distanceLabel = formatDistanceLabel(distanceKm);
  const coverImage = report.imageUris[0];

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
              <AppIcon
                name="gift-outline"
                size="xs"
                color={colors.warningText}
              />
              <Text style={[typography.caption, styles.rewardTagText]}>
                Reward
              </Text>
            </View>
          ) : null}
          <Text
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[typography.caption, styles.timeText]}
          >
            {formatRelativeTime(report.reportedAt)}
          </Text>
          {onToggleSave ? (
            <Pressable
              onPress={onToggleSave}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ selected: isSaved }}
              accessibilityLabel={
                isSaved ? 'Remove from saved reports' : 'Save report'
              }
              style={styles.bookmarkBtn}
            >
              <AppIcon
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size="sm"
                color={isSaved ? colors.primary : colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.mainRow}>
        <View style={styles.textCol}>
          <Text
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[typography.cardTitle, styles.title]}
            numberOfLines={2}
          >
            {report.title}
          </Text>
          <Text
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[typography.body, styles.description]}
            numberOfLines={2}
          >
            {report.description}
          </Text>
        </View>

        {coverImage ? (
          <Image
            source={{ uri: coverImage }}
            resizeMode="cover"
            fadeDuration={150}
            accessibilityRole="image"
            accessibilityLabel={`Photo of ${report.title}`}
            style={styles.thumb}
          />
        ) : null}
      </View>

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

        {distanceLabel ? (
          <View style={styles.distancePill}>
            <Text style={[typography.caption, styles.distanceText]}>
              {distanceLabel}
            </Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
});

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
  bookmarkBtn: {
    padding: 2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  textCol: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
  },
  description: {
    color: colors.textSecondary,
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginTop: spacing.xxs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  distancePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  distanceText: {
    color: colors.primaryDark,
    fontWeight: '600',
    fontSize: 11,
  },
});
