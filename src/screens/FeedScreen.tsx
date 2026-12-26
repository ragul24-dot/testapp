import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  CategoryFilter,
  CategoryFilterChips,
  EmptyState,
  FeedFilter,
  FeedFilterModal,
  FeedSkeleton,
  FilterChips,
  RecentSearchesBar,
  ReportCard,
  RetryState,
  ScreenContainer,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { useNotifications } from '../features/notifications/NotificationsContext';
import {
  DateRangeFilter,
  DistanceFilter,
  filterAndMeasureReports,
  getReferenceCoordsForNeighbourhood,
  NEIGHBOURHOOD_REFERENCE_COORDS,
  SORT_OPTION_LABELS,
  SortOption,
} from '../features/reports/feedFilters';
import { findAllMatchSuggestions } from '../features/reports/matchingEngine';
import { isActiveReportStatus } from '../features/reports/statusWorkflow';
import { useSafety } from '../features/safety/SafetyContext';
import {
  addRecentSearch,
  clearRecentSearches,
  loadRecentSearches,
  removeRecentSearch,
} from '../features/reports/recentSearchesStorage';
import { useReports } from '../features/reports/ReportsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import {
  colors,
  MAX_FONT_SCALE,
  radius,
  spacing,
  touchTarget,
  typography,
} from '../theme';

type FeedScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Feed'>,
  NativeStackScreenProps<RootStackParamList>
>;

const PAGE_SIZE = 5;

const DATE_LABELS: Record<DateRangeFilter, string> = {
  all: 'Anytime',
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
};

export function FeedScreen({ navigation }: FeedScreenProps) {
  const { user } = useAuth();
  const { unreadCount: unreadNotificationCount } = useNotifications();
  const { isUserBlocked, isReportHidden, isAccountSuspended } = useSafety();
  const {
    reports,
    savedReportIds,
    matchFeedbackByPairKey,
    toggleSaveReport,
    isReportSaved,
    isLoading,
    feedError,
    refreshFeed,
    retryFeed,
  } = useReports();
  const { width } = useWindowDimensions();

  const [statusFilter, setStatusFilter] = useState<FeedFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [distanceKm, setDistanceKm] = useState<DistanceFilter>('all');
  const [neighbourhoodFilter, setNeighbourhoodFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const isCompactScreen = width < 360;
  const firstName = user?.fullName?.split(' ')[0] ?? 'Neighbour';
  const currentNeighbourhood = user?.neighbourhood ?? 'Oakwood Park';
  const userCoords = useMemo(
    () => getReferenceCoordsForNeighbourhood(currentNeighbourhood),
    [currentNeighbourhood]
  );

  const neighbourhoodOptions = useMemo(() => {
    const unique = new Set<string>(Object.keys(NEIGHBOURHOOD_REFERENCE_COORDS));
    if (currentNeighbourhood) {
      unique.add(currentNeighbourhood);
    }
    for (const item of reports) {
      if (item.neighbourhood) {
        unique.add(item.neighbourhood);
      }
    }
    return Array.from(unique);
  }, [reports, currentNeighbourhood]);

  const visibleSourceReports = useMemo(
    () =>
      reports.filter(
        (item) =>
          !isReportHidden(item.id) &&
          !isUserBlocked(item.reporterId, item.reporterName) &&
          !isAccountSuspended(item.reporterId, item.reporterName)
      ),
    [reports, isReportHidden, isUserBlocked, isAccountSuspended]
  );

  const openCount = useMemo(
    () =>
      visibleSourceReports.filter((item) => isActiveReportStatus(item.status))
        .length,
    [visibleSourceReports]
  );

  const activeMatchCount = useMemo(() => {
    const suggestions = findAllMatchSuggestions(visibleSourceReports);
    return suggestions.filter((s) => {
      const decision = matchFeedbackByPairKey[s.pairKey]?.decision;
      return decision !== 'dismissed' && decision !== 'incorrect';
    }).length;
  }, [visibleSourceReports, matchFeedbackByPairKey]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const history = await loadRecentSearches(user?.id);
      if (mounted) {
        setRecentSearches(history);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const filteredReports = useMemo(
    () =>
      filterAndMeasureReports(
        visibleSourceReports,
        {
          status: statusFilter,
          category: categoryFilter,
          dateRange,
          distanceKm,
          neighbourhood: neighbourhoodFilter,
          sortBy,
          searchQuery,
        },
        userCoords
      ),
    [
      visibleSourceReports,
      statusFilter,
      categoryFilter,
      dateRange,
      distanceKm,
      neighbourhoodFilter,
      sortBy,
      searchQuery,
      userCoords,
    ]
  );

  // Reset pagination when filter criteria change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    statusFilter,
    categoryFilter,
    dateRange,
    distanceKm,
    neighbourhoodFilter,
    sortBy,
    searchQuery,
  ]);

  const paginatedReports = useMemo(
    () => filteredReports.slice(0, visibleCount),
    [filteredReports, visibleCount]
  );

  const hasMore = paginatedReports.length < filteredReports.length;

  const handleLoadMore = useCallback(() => {
    if (!hasMore || isLoadingMore || isLoading) {
      return;
    }
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => prev + PAGE_SIZE);
      setIsLoadingMore(false);
    }, 300);
  }, [hasMore, isLoadingMore, isLoading]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setVisibleCount(PAGE_SIZE);
    await refreshFeed();
    setIsRefreshing(false);
  };

  const resetAllFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setDateRange('all');
    setDistanceKm('all');
    setNeighbourhoodFilter('all');
    setSortBy('newest');
    setSearchQuery('');
  };

  const commitRecentSearch = useCallback(
    async (term: string) => {
      const next = await addRecentSearch(term, user?.id);
      setRecentSearches(next);
    },
    [user?.id]
  );

  const advancedFilterCount =
    (dateRange !== 'all' ? 1 : 0) +
    (distanceKm !== 'all' ? 1 : 0) +
    (neighbourhoodFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    advancedFilterCount > 0 ||
    searchQuery.trim().length > 0;

  const showSkeleton = (isLoading && reports.length === 0) || isRefreshing;

  const dashboardHeader = (
    <View style={styles.dashboardTop}>
      <View style={styles.headerRow}>
        <View style={styles.welcomeBlock}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[typography.screenTitle, styles.welcomeTitle]}
          >
            Welcome, {firstName}
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            accessibilityRole="button"
            accessibilityLabel={`Current neighbourhood: ${currentNeighbourhood}`}
            style={styles.locationPill}
          >
            <AppIcon name="location" size="xs" color={colors.primary} />
            <Text
              style={[typography.caption, styles.locationText]}
              numberOfLines={1}
            >
              {currentNeighbourhood}
            </Text>
            <Text style={[typography.caption, styles.locationMeta]}>
              · {openCount} active
            </Text>
          </Pressable>
        </View>

        <View style={styles.headerIconsRow}>
          <Pressable
            onPress={() => navigation.navigate('SavedReports')}
            accessibilityRole="button"
            accessibilityLabel={`Open saved reports (${savedReportIds.length} saved)`}
            style={({ pressed }) => [
              styles.notificationButton,
              pressed && styles.notificationPressed,
            ]}
          >
            <AppIcon
              name={savedReportIds.length > 0 ? 'bookmark' : 'bookmark-outline'}
              size="md"
              color={
                savedReportIds.length > 0 ? colors.primary : colors.textPrimary
              }
            />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Notifications')}
            accessibilityRole="button"
            accessibilityLabel={`Open neighbourhood notifications (${unreadNotificationCount} unread)`}
            style={({ pressed }) => [
              styles.notificationButton,
              pressed && styles.notificationPressed,
            ]}
          >
            <AppIcon
              name="notifications-outline"
              size="md"
              color={colors.textPrimary}
            />
            {unreadNotificationCount > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={[typography.caption, styles.unreadBadgeText]}>
                  {unreadNotificationCount > 9
                    ? '9+'
                    : unreadNotificationCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.quickActionsRow,
          isCompactScreen && styles.quickActionsColumn,
        ]}
      >
        <Card
          variant="elevated"
          onPress={() =>
            navigation.navigate('CreateReport', { initialType: 'lost' })
          }
          accessibilityLabel="Report Lost Item"
          accessibilityHint="Opens the report form pre-selected for a lost item"
          style={
            isCompactScreen
              ? { ...styles.quickActionCard, ...styles.lostCard }
              : {
                  ...styles.quickActionCard,
                  ...styles.quickActionHalf,
                  ...styles.lostCard,
                }
          }
        >
          <View style={[styles.quickIconCircle, styles.lostIconCircle]}>
            <AppIcon name="alert-circle" size="md" color={colors.lostText} />
          </View>
          <Text style={[typography.cardTitle, styles.lostActionTitle]}>
            Report Lost Item
          </Text>
          <Text style={[typography.caption, styles.quickActionSub]}>
            Alert neighbours nearby
          </Text>
        </Card>

        <Card
          variant="elevated"
          onPress={() =>
            navigation.navigate('CreateReport', { initialType: 'found' })
          }
          accessibilityLabel="Report Found Item"
          accessibilityHint="Opens the report form pre-selected for a found item"
          style={
            isCompactScreen
              ? { ...styles.quickActionCard, ...styles.foundCard }
              : {
                  ...styles.quickActionCard,
                  ...styles.quickActionHalf,
                  ...styles.foundCard,
                }
          }
        >
          <View style={[styles.quickIconCircle, styles.foundIconCircle]}>
            <AppIcon name="sparkles" size="md" color={colors.foundText} />
          </View>
          <Text style={[typography.cardTitle, styles.foundActionTitle]}>
            Report Found Item
          </Text>
          <Text style={[typography.caption, styles.quickActionSub]}>
            Help reunite an owner
          </Text>
        </Card>
      </View>

      {activeMatchCount > 0 ? (
        <Card
          variant="outlined"
          onPress={() => navigation.navigate('Matches')}
          accessibilityLabel={`View ${activeMatchCount} smart match suggestions`}
          style={styles.matchesBanner}
        >
          <View style={styles.matchesBannerRow}>
            <View style={styles.matchesIconWrap}>
              <AppIcon name="sparkles" size="sm" color={colors.primaryDark} />
            </View>
            <View style={styles.matchesTextCol}>
              <Text style={[typography.label, styles.matchesTitle]}>
                {activeMatchCount} Smart Match{' '}
                {activeMatchCount === 1 ? 'Suggestion' : 'Suggestions'}
              </Text>
              <Text style={[typography.caption, styles.matchesSub]}>
                Possible Lost & Found pairs detected nearby — tap to review
              </Text>
            </View>
            <AppIcon
              name="chevron-forward"
              size="sm"
              color={colors.primaryDark}
            />
          </View>
        </Card>
      ) : null}

      <View style={styles.searchRow}>
        <View style={styles.searchWrapper}>
          <AppIcon name="search-outline" size="sm" color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => {
              void commitRecentSearch(searchQuery);
            }}
            placeholder="Search item, category, location, or date..."
            placeholderTextColor={colors.textMuted}
            allowFontScaling
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Search nearby reports"
            accessibilityHint="Filters visible lost and found items by keyword, category, location, or date"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <AppIcon name="close-circle" size="sm" color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setIsFilterModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open date, distance, and neighbourhood filters"
          style={({ pressed }) => [
            styles.filterButton,
            advancedFilterCount > 0 && styles.filterButtonActive,
            pressed && styles.notificationPressed,
          ]}
        >
          <AppIcon
            name="options-outline"
            size="sm"
            color={
              advancedFilterCount > 0
                ? colors.textOnPrimary
                : colors.textPrimary
            }
          />
          <Text
            style={[
              typography.label,
              advancedFilterCount > 0
                ? styles.filterBtnTextActive
                : styles.filterBtnText,
            ]}
          >
            {advancedFilterCount > 0 ? `Filters (${advancedFilterCount})` : 'Filter'}
          </Text>
        </Pressable>
      </View>

      <RecentSearchesBar
        searches={recentSearches}
        onSelect={(term) => {
          setSearchQuery(term);
          void commitRecentSearch(term);
        }}
        onRemove={(term) => {
          void (async () => {
            setRecentSearches(await removeRecentSearch(term, user?.id));
          })();
        }}
        onClearAll={() => {
          void (async () => {
            setRecentSearches(await clearRecentSearches(user?.id));
          })();
        }}
      />

      <View style={styles.filtersSection}>
        <FilterChips selected={statusFilter} onSelect={setStatusFilter} />
        <View style={styles.categoryFilterRow}>
          <CategoryFilterChips
            selected={categoryFilter}
            onSelect={setCategoryFilter}
          />
        </View>

        {advancedFilterCount > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeTagsRow}
          >
            {sortBy !== 'newest' ? (
              <Pressable
                onPress={() => setSortBy('newest')}
                style={styles.activeTag}
              >
                <Text style={[typography.caption, styles.activeTagText]}>
                  Sort: {SORT_OPTION_LABELS[sortBy]} ×
                </Text>
              </Pressable>
            ) : null}
            {dateRange !== 'all' ? (
              <Pressable
                onPress={() => setDateRange('all')}
                style={styles.activeTag}
              >
                <Text style={[typography.caption, styles.activeTagText]}>
                  Date: {DATE_LABELS[dateRange]} ×
                </Text>
              </Pressable>
            ) : null}
            {distanceKm !== 'all' ? (
              <Pressable
                onPress={() => setDistanceKm('all')}
                style={styles.activeTag}
              >
                <Text style={[typography.caption, styles.activeTagText]}>
                  Within {distanceKm} km ×
                </Text>
              </Pressable>
            ) : null}
            {neighbourhoodFilter !== 'all' ? (
              <Pressable
                onPress={() => setNeighbourhoodFilter('all')}
                style={styles.activeTag}
              >
                <Text style={[typography.caption, styles.activeTagText]}>
                  {neighbourhoodFilter} ×
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        ) : null}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[typography.sectionTitle, styles.sectionTitle]}>
          Recent Nearby Reports
        </Text>
        {hasActiveFilters ? (
          <Pressable
            onPress={resetAllFilters}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={[typography.label, styles.resetLink]}>Reset all</Text>
          </Pressable>
        ) : (
          <Text style={[typography.caption, styles.resultCount]}>
            {paginatedReports.length} of {filteredReports.length}
          </Text>
        )}
      </View>
    </View>
  );

  const feedFooter = () => {
    if (showSkeleton || feedError || paginatedReports.length === 0) {
      return null;
    }

    if (isLoadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[typography.caption, styles.footerText]}>
            Loading more nearby reports...
          </Text>
        </View>
      );
    }

    if (hasMore) {
      return (
        <View style={styles.footerAction}>
          <Button
            label={`Load More (${filteredReports.length - paginatedReports.length} remaining)`}
            variant="outline"
            size="sm"
            onPress={handleLoadMore}
          />
        </View>
      );
    }

    return (
      <Text style={[typography.caption, styles.endOfFeedText]}>
        You&apos;re caught up · Showing all {filteredReports.length} nearby{' '}
        {filteredReports.length === 1 ? 'report' : 'reports'}
      </Text>
    );
  };

  return (
    <ScreenContainer>
      <View style={styles.responsiveShell}>
        {showSkeleton ? (
          <View style={styles.listContent}>
            {dashboardHeader}
            <FeedSkeleton count={3} />
          </View>
        ) : feedError ? (
          <View style={styles.listContent}>
            {dashboardHeader}
            <RetryState
              message={feedError}
              isRetrying={isLoading}
              onRetry={() => {
                void retryFeed();
              }}
            />
          </View>
        ) : (
          <FlatList
            data={paginatedReports}
            keyExtractor={(item) => item.report.id}
            ListHeaderComponent={dashboardHeader}
            ListFooterComponent={feedFooter}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            initialNumToRender={5}
            maxToRenderPerBatch={5}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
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
            renderItem={({ item }) => (
              <ReportCard
                report={item.report}
                distanceKm={item.distanceKm}
                isSaved={isReportSaved(item.report.id)}
                onToggleSave={() => toggleSaveReport(item.report.id)}
                onPress={() =>
                  navigation.navigate('ReportDetail', {
                    reportId: item.report.id,
                  })
                }
              />
            )}
            ListEmptyComponent={
              <EmptyState
                title="No matching reports"
                subtitle={
                  hasActiveFilters
                    ? 'No nearby reports match your current filters or search terms.'
                    : 'Your neighbourhood feed is quiet right now.'
                }
                iconName={
                  hasActiveFilters ? 'options-outline' : 'sparkles-outline'
                }
                actionLabel={
                  hasActiveFilters ? 'Reset All Filters' : 'Report an Item'
                }
                onAction={() => {
                  if (hasActiveFilters) {
                    resetAllFilters();
                  } else {
                    navigation.navigate('CreateReport');
                  }
                }}
              />
            }
          />
        )}
      </View>

      <FeedFilterModal
        visible={isFilterModalOpen}
        sortBy={sortBy}
        dateRange={dateRange}
        distanceKm={distanceKm}
        neighbourhood={neighbourhoodFilter}
        neighbourhoodOptions={neighbourhoodOptions}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(next) => {
          setSortBy(next.sortBy);
          setDateRange(next.dateRange);
          setDistanceKm(next.distanceKm);
          setNeighbourhoodFilter(next.neighbourhood);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  responsiveShell: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  dashboardTop: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  welcomeBlock: {
    flex: 1,
    gap: spacing.xs,
  },
  welcomeTitle: {
    color: colors.textPrimary,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    maxWidth: '100%',
  },
  locationText: {
    color: colors.primaryDark,
    fontWeight: '600',
    flexShrink: 1,
  },
  locationMeta: {
    color: colors.textMuted,
  },
  notificationButton: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  notificationPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  unreadBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: radius.full,
    backgroundColor: colors.error,
    borderWidth: 1.5,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: colors.textOnPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickActionsColumn: {
    flexDirection: 'column',
  },
  quickActionHalf: {
    flex: 1,
  },
  quickActionCard: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  lostCard: {
    backgroundColor: colors.errorBg,
    borderColor: colors.lostBorder,
  },
  foundCard: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.foundBorder,
  },
  quickIconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxs,
  },
  lostIconCircle: {
    backgroundColor: colors.lostBg,
  },
  foundIconCircle: {
    backgroundColor: colors.foundBg,
  },
  lostActionTitle: {
    color: colors.lostText,
  },
  foundActionTitle: {
    color: colors.foundText,
  },
  quickActionSub: {
    color: colors.textSecondary,
  },
  matchesBanner: {
    padding: spacing.md,
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryLight,
  },
  matchesBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  matchesIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchesTextCol: {
    flex: 1,
    gap: 1,
  },
  matchesTitle: {
    color: colors.primaryDark,
  },
  matchesSub: {
    color: colors.textSecondary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchWrapper: {
    flex: 1,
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
  filterButton: {
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterBtnText: {
    color: colors.textPrimary,
  },
  filterBtnTextActive: {
    color: colors.textOnPrimary,
  },
  filtersSection: {
    marginHorizontal: -spacing.lg,
    gap: spacing.xs,
  },
  categoryFilterRow: {
    paddingHorizontal: spacing.lg,
  },
  activeTagsRow: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  activeTag: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
  },
  activeTagText: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  sectionTitle: {
    color: colors.textPrimary,
  },
  resultCount: {
    color: colors.textMuted,
  },
  resetLink: {
    color: colors.primary,
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  footerText: {
    color: colors.textSecondary,
  },
  footerAction: {
    paddingVertical: spacing.sm,
  },
  endOfFeedText: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
});
