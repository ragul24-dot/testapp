import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { EmptyState, ReportCard } from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { useReports } from '../features/reports/ReportsContext';
import {
  isActiveReportStatus,
  isReportOwnedByUser,
} from '../features/reports/statusWorkflow';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type MyReportsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'MyReports'
>;

type MyReportFilter = 'all' | 'active' | 'recovered';

const FILTERS: { id: MyReportFilter; label: string }[] = [
  { id: 'all', label: 'All Created' },
  { id: 'active', label: 'Active' },
  { id: 'recovered', label: 'Recovered' },
];

export function MyReportsScreen({
  route,
  navigation,
}: MyReportsScreenProps) {
  const { user } = useAuth();
  const { reports, isReportSaved, toggleSaveReport } = useReports();
  const [filter, setFilter] = useState<MyReportFilter>(
    route.params?.initialFilter ?? 'all'
  );

  const myReports = useMemo(() => {
    return reports.filter((report) => {
      if (!isReportOwnedByUser(report, user?.id, user?.fullName)) {
        return false;
      }

      if (filter === 'all') {
        return true;
      }
      if (filter === 'active') {
        return isActiveReportStatus(report.status);
      }
      return report.status === 'recovered';
    });
  }, [reports, user?.id, user?.fullName, filter]);

  return (
    <View style={styles.container}>
      <View style={styles.filtersRow}>
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setFilter(item.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.chip,
                active ? styles.chipActive : styles.chipInactive,
              ]}
            >
              <Text
                style={[
                  typography.label,
                  active ? styles.chipTextActive : styles.chipTextInactive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={myReports}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <ReportCard
            report={item}
            isSaved={isReportSaved(item.id)}
            onToggleSave={() => toggleSaveReport(item.id)}
            onPress={() =>
              navigation.navigate('ReportDetail', { reportId: item.id })
            }
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title={
              filter === 'recovered'
                ? 'No recovered reports yet'
                : 'No reports created yet'
            }
            subtitle={
              filter === 'recovered'
                ? 'Reports you mark as Recovered will appear here.'
                : 'Post a lost or found item to share it with your neighbourhood.'
            }
            iconName="document-text-outline"
            actionLabel="Create a Report"
            onAction={() =>
              navigation.navigate('MainTabs', { screen: 'CreateReport' })
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  chip: {
    minHeight: touchTarget.min - 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  chipTextActive: {
    color: colors.textOnPrimary,
  },
  chipTextInactive: {
    color: colors.textSecondary,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
});
