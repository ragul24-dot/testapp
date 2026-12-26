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
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  EmptyState,
  FeedFilter,
  FeedSkeleton,
  FilterChips,
  ReportCard,
  ScreenContainer,
} from '../components';
import { useReports } from '../features/reports/ReportsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type FeedScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Feed'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function FeedScreen({ navigation }: FeedScreenProps) {
  const { reports } = useReports();
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const openCount = useMemo(
    () => reports.filter((item) => item.status === 'open').length,
    [reports]
  );

  const filteredReports = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return reports.filter((report) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'resolved'
            ? report.status === 'resolved'
            : report.type === filter && report.status === 'open';

      if (!matchesFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        report.title.toLowerCase().includes(query) ||
        report.description.toLowerCase().includes(query) ||
        report.neighbourhood.toLowerCase().includes(query) ||
        report.locationHint.toLowerCase().includes(query)
      );
    });
  }, [reports, filter, searchQuery]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 550);
  };

  const hasActiveFilters = filter !== 'all' || searchQuery.trim().length > 0;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <AppIcon name="compass" size="md" color={colors.textOnPrimary} />
          </View>
          <View>
            <Text style={[typography.screenTitle, styles.brandTitle]}>
              Findora
            </Text>
            <Text style={[typography.caption, styles.subtitle]}>
              {openCount} active neighbourhood {openCount === 1 ? 'report' : 'reports'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.searchWrapper}>
        <AppIcon name="search-outline" size="sm" color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search items, streets, or neighbourhoods..."
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Search neighbourhood reports"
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

      <View style={styles.filtersContainer}>
        <FilterChips selected={filter} onSelect={setFilter} />
      </View>

      {isRefreshing ? (
        <View style={styles.skeletonWrapper}>
          <FeedSkeleton count={3} />
        </View>
      ) : (
        <FlatList
          data={filteredReports}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => (
            <ReportCard
              report={item}
              onPress={() =>
                navigation.navigate('ReportDetail', { reportId: item.id })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title="No matching reports"
              subtitle={
                hasActiveFilters
                  ? 'No reports match your current filter or search terms.'
                  : 'Your neighbourhood feed is quiet right now.'
              }
              iconName={hasActiveFilters ? 'options-outline' : 'sparkles-outline'}
              actionLabel={hasActiveFilters ? 'Reset Filters' : 'Post a Report'}
              onAction={() => {
                if (hasActiveFilters) {
                  setFilter('all');
                  setSearchQuery('');
                } else {
                  navigation.navigate('CreateReport');
                }
              }}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: colors.primaryDark,
  },
  subtitle: {
    color: colors.textMuted,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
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
  filtersContainer: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  skeletonWrapper: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
});
