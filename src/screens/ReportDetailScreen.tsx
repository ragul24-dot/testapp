import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  EmptyState,
  SafetyBanner,
  StatusBadge,
} from '../components';
import { getCategoryMeta } from '../constants/categories';
import { useReports } from '../features/reports/ReportsContext';
import { SafeStorageStatus } from '../features/reports/types';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type ReportDetailScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'ReportDetail'
>;

const STORAGE_LABELS: Record<SafeStorageStatus, string> = {
  with_finder: 'Kept safely with finder',
  local_business: 'Stored at local shop / cafe',
  community_desk: 'Dropped at community / security desk',
  police_station: 'Handed to local police station',
};

export function ReportDetailScreen({
  route,
  navigation,
}: ReportDetailScreenProps) {
  const { reportId } = route.params;
  const { getReportById, toggleResolveReport } = useReports();
  const report = getReportById(reportId);

  if (!report) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Report not found"
          subtitle="This neighbourhood report may have been removed."
          iconName="alert-circle-outline"
          actionLabel="Back to Feed"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  const categoryMeta = getCategoryMeta(report.category);
  const isResolved = report.status === 'resolved';
  const displayReporter = report.privacySettings.showReporterName
    ? report.reporterName
    : 'Verified Neighbour';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.badgeRow}>
        <StatusBadge type={report.type} status={report.status} />
        <Text style={[typography.caption, styles.timeText]}>
          Reported {formatRelativeTime(report.reportedAt)}
        </Text>
      </View>

      <Text style={[typography.screenTitle, styles.title]}>{report.title}</Text>

      {report.imageUris.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.galleryRow}
        >
          {report.imageUris.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.photo} />
          ))}
        </ScrollView>
      ) : null}

      <Card variant="elevated" style={styles.infoCard}>
        <View style={styles.infoRow}>
          <AppIcon name={categoryMeta.iconName} size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            Category: {categoryMeta.label}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <AppIcon name="calendar-outline" size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            Date {report.type === 'lost' ? 'lost' : 'found'}:{' '}
            {report.dateOccurred}
            {report.timeOfDay ? ` (${report.timeOfDay})` : ''}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <AppIcon name="location-outline" size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            {report.neighbourhood} · {report.locationHint}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <AppIcon name="person-outline" size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            Posted by {displayReporter}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <AppIcon name="chatbubble-outline" size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            {report.contactHint || 'Message via Findora'}
          </Text>
        </View>
        {report.type === 'found' && report.safeStorageStatus ? (
          <View style={styles.infoRow}>
            <AppIcon
              name="shield-checkmark-outline"
              size="sm"
              color={colors.primary}
            />
            <Text style={[typography.body, styles.infoText]}>
              Storage: {STORAGE_LABELS[report.safeStorageStatus]}
            </Text>
          </View>
        ) : null}
        {report.rewardOffered && report.rewardAmount ? (
          <View style={styles.rewardBanner}>
            <AppIcon name="gift-outline" size="sm" color={colors.warningText} />
            <Text style={[typography.label, styles.rewardText]}>
              Reward: {report.rewardAmount}
            </Text>
          </View>
        ) : null}
      </Card>

      <View style={styles.detailsSection}>
        <Text style={[typography.sectionTitle, styles.sectionTitle]}>
          Details
        </Text>
        <Text style={[typography.body, styles.description]}>
          {report.description}
        </Text>
      </View>

      {report.type === 'found' && report.pickupInstructions ? (
        <Card variant="subtle" style={styles.pickupCard}>
          <Text style={[typography.cardTitle, styles.pickupTitle]}>
            Pickup Instructions
          </Text>
          <Text style={[typography.body, styles.description]}>
            {report.pickupInstructions}
          </Text>
        </Card>
      ) : null}

      <SafetyBanner
        title="Safe Meetup Reminder"
        description="When returning or collecting an item, prefer busy public spots such as parks, libraries, or neighbourhood shops."
        tone="info"
      />

      <Button
        label={isResolved ? 'Reopen Report' : 'Mark as Reunited'}
        leftIcon={isResolved ? 'refresh-outline' : 'checkmark-circle-outline'}
        variant={isResolved ? 'outline' : 'primary'}
        onPress={() => toggleResolveReport(report.id)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  badgeRow: {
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
  galleryRow: {
    gap: spacing.sm,
  },
  photo: {
    width: 160,
    height: 120,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  infoCard: {
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    color: colors.textPrimary,
    flex: 1,
  },
  rewardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  rewardText: {
    color: colors.warningText,
    flex: 1,
  },
  detailsSection: {
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.textPrimary,
  },
  description: {
    color: colors.textSecondary,
  },
  pickupCard: {
    gap: spacing.xs,
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryLight,
  },
  pickupTitle: {
    color: colors.primaryDark,
  },
});
