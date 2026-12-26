import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import { getCategoryMeta } from '../constants/categories';
import { useReports } from '../features/reports/ReportsContext';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type ReportDetailScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'ReportDetail'
>;

export function ReportDetailScreen({ route }: ReportDetailScreenProps) {
  const { reportId } = route.params;
  const { getReportById, toggleResolveReport } = useReports();
  const report = getReportById(reportId);

  if (!report) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Report not found"
          subtitle="This neighbourhood report may have been removed."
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

      <View style={styles.card}>
        <View style={styles.infoRow}>
          <Ionicons name={categoryMeta.iconName} size={18} color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            Category: {categoryMeta.label}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={18} color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            {report.neighbourhood} · {report.locationHint}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="person-outline" size={18} color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            Posted by {report.reporterName}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="chatbubble-outline" size={18} color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            {report.contactHint}
          </Text>
        </View>
      </View>

      <Text style={[typography.sectionTitle, styles.sectionTitle]}>Details</Text>
      <Text style={[typography.body, styles.description]}>
        {report.description}
      </Text>

      <Pressable
        onPress={() => toggleResolveReport(report.id)}
        style={[
          styles.actionButton,
          isResolved ? styles.reopenButton : styles.resolveButton,
        ]}
      >
        <Text
          style={[
            typography.button,
            isResolved ? styles.reopenText : styles.resolveText,
          ]}
        >
          {isResolved ? 'Reopen Report' : 'Mark as Reunited'}
        </Text>
      </Pressable>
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
    gap: spacing.md,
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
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
  sectionTitle: {
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  description: {
    color: colors.textSecondary,
  },
  actionButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  resolveButton: {
    backgroundColor: colors.primary,
  },
  reopenButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resolveText: {
    color: colors.white,
  },
  reopenText: {
    color: colors.textPrimary,
  },
});
