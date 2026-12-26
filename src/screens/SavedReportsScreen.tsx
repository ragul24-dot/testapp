import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  CategoryFilter,
  CategoryFilterChips,
  EmptyState,
  FeedFilter,
  FeedSkeleton,
  FilterChips,
  ReportCard,
  RetryState,
  SafetyBanner,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import {
  filterAndMeasureReports,
  getReferenceCoordsForNeighbourhood,
} from '../features/reports/feedFilters';
import { useReports } from '../features/reports/ReportsContext';
import { REPORT_STATUS_META } from '../features/reports/statusWorkflow';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type SavedReportsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'SavedReports'
>;

export function SavedReportsScreen({ navigation }: SavedReportsScreenProps) {
  const { user } = useAuth();
  const {
    reports,
    savedReportIds,
    savedReportUpdates,
    savedReportsLoading,
    savedReportsError,
    refreshSavedReports,
    retrySavedReports,
    toggleSaveReport,
    acknowledgeSavedUpdate,
  } = useReports();

  const [statusFilter, setStatusFilter] = useState<FeedFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const userCoords = useMemo(
    () => getReferenceCoordsForNeighbourhood(user?.neighbourhood),
    [user?.neighbourhood]
  );

  const savedReports = useMemo(
    () => reports.filter((report) => savedReportIds.includes(report.id)),
    [reports, savedReportIds]
  );

  const filteredSaved = useMemo(
    () =>
      filterAndMeasureReports(
        savedReports,
        {
          status: statusFilter,
          category: categoryFilter,
          dateRange: 'all',
          distanceKm: 'all',
          neighbourhood: 'all',
          sortBy: 'newest',
          searchQuery,
        },
        userCoords
      ),
    [savedReports, statusFilter, categoryFilter, searchQuery, userCoords]
  );

  const pendingUpdateCount = useMemo(
    () =>
      savedReports.filter((item) => Boolean(savedReportUpdates[item.id]))
        .length,
    [savedReports, savedReportUpdates]
  );

  const hasFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshSavedReports();
    setIsRefreshing(false);
  };

  const showSkeleton =
    (savedReportsLoading && savedReports.length === 0) || isRefreshing;

  const headerBlock = (
    <View style={styles.headerBlock}>
      {pendingUpdateCount > 0 ? (
        <SafetyBanner
          title={`${pendingUpdateCount} Saved ${pendingUpdateCount === 1 ? 'Report' : 'Reports'} Updated`}
          description="Status changed on your bookmarked items. Tap a highlighted report to view the latest status."
          tone="info"
          iconName="notifications-outline"
        />
      ) : null}

      {savedReports.length > 0 ? (
        <>
          <View style={styles.searchWrapper}>
            <AppIcon name="search-outline" size="sm" color={colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search saved reports..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
              accessibilityLabel="Search saved reports"
            />
            {searchQuery.length > 0 ? (
              <Pressable
                onPress={() => setSearchQuery('')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <AppIcon
                  name="close-circle"
                  size="sm"
                  color={colors.textMuted}
                />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.filtersBleed}>
            <FilterChips selected={statusFilter} onSelect={setStatusFilter} />
            <View style={styles.categoryWrap}>
              <CategoryFilterChips
                selected={categoryFilter}
                onSelect={setCategoryFilter}
              />
            </View>
          </View>

          <View style={styles.countRow}>
            <Text style={[typography.label, styles.countText]}>
              {filteredSaved.length} of {savedReports.length} saved
            </Text>
            {hasFilters ? (
              <Pressable onPress={resetFilters} hitSlop={8}>
                <Text style={[typography.label, styles.resetText]}>
                  Reset Filters
                </Text>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      {showSkeleton ? (
        <View style={styles.listContent}>
          {headerBlock}
          <FeedSkeleton count={3} />
        </View>
      ) : savedReportsError ? (
        <View style={styles.listContent}>
          <RetryState
            title="Unable to load saved reports"
            message={savedReportsError}
            isRetrying={savedReportsLoading}
            onRetry={() => {
              void retrySavedReports();
            }}
          />
        </View>
      ) : (
        <FlatList
          data={filteredSaved}
          keyExtractor={(item) => item.report.id}
          ListHeaderComponent={headerBlock}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                void handleRefresh();
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const statusUpdate = savedReportUpdates[item.report.id];

            return (
              <View style={styles.cardWrap}>
                {statusUpdate ? (
                  <View style={styles.statusUpdateBanner}>
                    <AppIcon
                      name="sparkles"
                      size="xs"
                      color={colors.infoText}
                    />
                    <Text style={[typography.caption, styles.statusUpdateText]}>
                      Status changed to{' '}
                      {REPORT_STATUS_META[statusUpdate.currentStatus].label} ·{' '}
                      {formatRelativeTime(statusUpdate.updatedAt)}
                    </Text>
                    <Pressable
                      onPress={() => acknowledgeSavedUpdate(item.report.id)}
                      hitSlop={8}
                    >
                      <Text style={[typography.caption, styles.dismissText]}>
                        Dismiss
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                <ReportCard
                  report={item.report}
                  distanceKm={item.distanceKm}
                  isSaved
                  onToggleSave={() => toggleSaveReport(item.report.id)}
                  onPress={() => {
                    acknowledgeSavedUpdate(item.report.id);
                    navigation.navigate('ReportDetail', {
                      reportId: item.report.id,
                    });
                  }}
                />
              </View>
            );
          }}
          ListEmptyComponent={
            savedReports.length === 0 ? (
              <EmptyState
                title="No saved reports yet"
                subtitle="Tap the bookmark icon on any Lost or Found report to track updates when its status changes."
                iconName="bookmark-outline"
                actionLabel="Browse Feed"
                onAction={() =>
                  navigation.navigate('MainTabs', { screen: 'Feed' })
                }
              />
            ) : (
              <EmptyState
                title="No matching saved reports"
                subtitle="No saved reports match your current filter or search."
                iconName="options-outline"
                actionLabel="Reset Filters"
                onAction={resetFilters}
              />
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerBlock: {
    gap: spacing.md,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.comfortable,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    paddingVertical: spacing.sm,
  },
  filtersBleed: {
    marginHorizontal: -spacing.lg,
    gap: spacing.xs,
  },
  categoryWrap: {
    paddingHorizontal: spacing.lg,
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countText: {
    color: colors.textSecondary,
  },
  resetText: {
    color: colors.primary,
  },
  cardWrap: {
    gap: spacing.xs,
  },
  statusUpdateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.infoBorder,
  },
  statusUpdateText: {
    color: colors.infoText,
    fontWeight: '600',
    flex: 1,
  },
  dismissText: {
    color: colors.infoText,
    fontWeight: '700',
  },
});
