import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  CategoryFilter,
  CategoryFilterChips,
  EmptyState,
  FeedFilter,
  FeedFilterModal,
  FilterChips,
  RecentSearchesBar,
  ReportCard,
  ScreenContainer,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import {
  DateRangeFilter,
  DistanceFilter,
  filterAndMeasureReports,
  getReferenceCoordsForNeighbourhood,
  NEIGHBOURHOOD_REFERENCE_COORDS,
  SORT_OPTION_LABELS,
  SortOption,
} from '../features/reports/feedFilters';
import {
  addRecentSearch,
  clearRecentSearches,
  loadRecentSearches,
  removeRecentSearch,
} from '../features/reports/recentSearchesStorage';
import { useReports } from '../features/reports/ReportsContext';
import { useSafety } from '../features/safety/SafetyContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type SearchScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Search'>,
  NativeStackScreenProps<RootStackParamList>
>;

const SUGGESTED_QUERIES = ['keys', 'Oakwood Park', 'today', 'wallet', 'pets'];

export function SearchScreen({ navigation }: SearchScreenProps) {
  const { user } = useAuth();
  const { reports, isReportSaved, toggleSaveReport } = useReports();
  const { isUserBlocked, isReportHidden, isAccountSuspended } = useSafety();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FeedFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [distanceKm, setDistanceKm] = useState<DistanceFilter>('all');
  const [neighbourhoodFilter, setNeighbourhoodFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const currentNeighbourhood = user?.neighbourhood ?? 'Oakwood Park';
  const userCoords = useMemo(
    () => getReferenceCoordsForNeighbourhood(currentNeighbourhood),
    [currentNeighbourhood]
  );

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

  const results = useMemo(
    () =>
      filterAndMeasureReports(
        reports.filter(
          (item) =>
            !isReportHidden(item.id) &&
            !isUserBlocked(item.reporterId, item.reporterName) &&
            !isAccountSuspended(item.reporterId, item.reporterName)
        ),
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
      reports,
      isReportHidden,
      isUserBlocked,
      isAccountSuspended,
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

  const commitSearchTerm = useCallback(
    async (term: string) => {
      const updated = await addRecentSearch(term, user?.id);
      setRecentSearches(updated);
    },
    [user?.id]
  );

  const handleSelectRecent = (term: string) => {
    setSearchQuery(term);
    void commitSearchTerm(term);
  };

  const handleRemoveRecent = (term: string) => {
    void (async () => {
      const updated = await removeRecentSearch(term, user?.id);
      setRecentSearches(updated);
    })();
  };

  const handleClearRecent = () => {
    void (async () => {
      const updated = await clearRecentSearches(user?.id);
      setRecentSearches(updated);
    })();
  };

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setDateRange('all');
    setDistanceKm('all');
    setNeighbourhoodFilter('all');
    setSortBy('newest');
  };

  const modalFilterCount =
    (dateRange !== 'all' ? 1 : 0) +
    (distanceKm !== 'all' ? 1 : 0) +
    (neighbourhoodFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    modalFilterCount > 0;

  const searchHeader = (
    <View style={styles.headerContainer}>
      <View style={styles.titleBlock}>
        <Text style={[typography.screenTitle, styles.title]}>
          Global Search
        </Text>
        <Text style={[typography.caption, styles.subtitle]}>
          Search by item name, category, location, keyword, or date (e.g.
          &ldquo;today&rdquo; or &ldquo;2026-12-26&rdquo;)
        </Text>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchInputBox}>
          <AppIcon name="search-outline" size="sm" color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => {
              void commitSearchTerm(searchQuery);
            }}
            placeholder="Item, category, street, keyword, or date..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Global search for lost and found reports"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search input"
            >
              <AppIcon name="close-circle" size="sm" color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setIsFilterModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open sort and filter options"
          style={({ pressed }) => [
            styles.filterBtn,
            modalFilterCount > 0 && styles.filterBtnActive,
            pressed && styles.filterBtnPressed,
          ]}
        >
          <AppIcon
            name="options-outline"
            size="sm"
            color={
              modalFilterCount > 0 ? colors.textOnPrimary : colors.textPrimary
            }
          />
          <Text
            style={[
              typography.label,
              modalFilterCount > 0
                ? styles.filterBtnTextActive
                : styles.filterBtnText,
            ]}
          >
            {modalFilterCount > 0 ? `Sort/Filter (${modalFilterCount})` : 'Sort & Filter'}
          </Text>
        </Pressable>
      </View>

      <RecentSearchesBar
        searches={recentSearches}
        onSelect={handleSelectRecent}
        onRemove={handleRemoveRecent}
        onClearAll={handleClearRecent}
      />

      {recentSearches.length === 0 && !searchQuery ? (
        <View style={styles.suggestionsBlock}>
          <Text style={[typography.caption, styles.suggestionsLabel]}>
            Try searching:
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsRow}
          >
            {SUGGESTED_QUERIES.map((suggestion) => (
              <Pressable
                key={suggestion}
                onPress={() => handleSelectRecent(suggestion)}
                style={styles.suggestionChip}
              >
                <Text style={[typography.caption, styles.suggestionText]}>
                  {suggestion}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.chipsSection}>
        <FilterChips selected={statusFilter} onSelect={setStatusFilter} />
        <View style={styles.categoryWrap}>
          <CategoryFilterChips
            selected={categoryFilter}
            onSelect={setCategoryFilter}
          />
        </View>
      </View>

      <View style={styles.resultsBar}>
        <Text style={[typography.label, styles.resultsCount]}>
          {results.length} {results.length === 1 ? 'result' : 'results'} ·{' '}
          {SORT_OPTION_LABELS[sortBy]}
        </Text>
        {hasActiveFilters ? (
          <Pressable
            onPress={handleClearAllFilters}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={[typography.label, styles.clearFiltersText]}>
              Clear Filters
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <ScreenContainer>
      <View style={styles.responsiveShell}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.report.id}
          ListHeaderComponent={searchHeader}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          renderItem={({ item }) => (
            <ReportCard
              report={item.report}
              distanceKm={item.distanceKm}
              isSaved={isReportSaved(item.report.id)}
              onToggleSave={() => toggleSaveReport(item.report.id)}
              onPress={() => {
                if (searchQuery.trim().length >= 2) {
                  void commitSearchTerm(searchQuery);
                }
                navigation.navigate('ReportDetail', {
                  reportId: item.report.id,
                });
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title="No matching reports found"
              subtitle={
                searchQuery.trim()
                  ? `We couldn't find any reports matching "${searchQuery.trim()}" with your current filters. Try a broader keyword, category (e.g. Keys, Pets), neighbourhood, or clear filters.`
                  : 'No reports match the selected filters. Try expanding the distance, date range, or clearing filters.'
              }
              iconName="search-outline"
              actionLabel="Clear Search & Filters"
              onAction={handleClearAllFilters}
            />
          }
        />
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
  headerContainer: {
    gap: spacing.md,
  },
  titleBlock: {
    gap: spacing.xxs,
  },
  title: {
    color: colors.textPrimary,
  },
  subtitle: {
    color: colors.textMuted,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchInputBox: {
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
  filterBtn: {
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
  filterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterBtnPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  filterBtnText: {
    color: colors.textPrimary,
  },
  filterBtnTextActive: {
    color: colors.textOnPrimary,
  },
  suggestionsBlock: {
    gap: spacing.xs,
  },
  suggestionsLabel: {
    color: colors.textMuted,
  },
  suggestionsRow: {
    gap: spacing.sm,
  },
  suggestionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  suggestionText: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  chipsSection: {
    marginHorizontal: -spacing.lg,
    gap: spacing.xs,
  },
  categoryWrap: {
    paddingHorizontal: spacing.lg,
  },
  resultsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultsCount: {
    color: colors.textSecondary,
  },
  clearFiltersText: {
    color: colors.primary,
  },
});
