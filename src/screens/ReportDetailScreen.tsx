import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { RootStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type ReportDetailScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'ReportDetail'
>;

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

      <Card variant="elevated" style={styles.infoCard}>
        <View style={styles.infoRow}>
          <AppIcon name={categoryMeta.iconName} size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            Category: {categoryMeta.label}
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
            Posted by {report.reporterName}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <AppIcon name="chatbubble-outline" size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            {report.contactHint}
          </Text>
        </View>
      </Card>

      <View style={styles.detailsSection}>
        <Text style={[typography.sectionTitle, styles.sectionTitle]}>
          Details
        </Text>
        <Text style={[typography.body, styles.description]}>
          {report.description}
        </Text>
      </View>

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
  detailsSection: {
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.textPrimary,
  },
  description: {
    color: colors.textSecondary,
  },
});
