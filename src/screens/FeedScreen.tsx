import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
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
  Card,
  CategoryFilter,
  CategoryFilterChips,
  EmptyState,
  FeedFilter,
  FeedSkeleton,
  FilterChips,
  ReportCard,
  ScreenContainer,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { useReports } from '../features/reports/ReportsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type FeedScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Feed'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function FeedScreen({ navigation }: FeedScreenProps) {
  const { user } = useAuth();
  const { reports } = useReports();
  const { width } = useWindowDimensions();

  const [statusFilter, setStatusFilter] = useState<FeedFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isCompactScreen = width < 360;
  const firstName = user?.fullName?.split(' ')[0] ?? 'Neighbour';
  const currentNeighbourhood = user?.neighbourhood ?? 'Oakwood Park';

  const openCount = useMemo(
    () => reports.filter((item) => item.status === 'open').length,
    [reports]
  );

  const filteredReports = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return reports.filter((report) => {
      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'resolved'
            ? report.status === 'resolved'
            : report.type === statusFilter && report.status === 'open';

      if (!matchesStatus) {
        return false;
      }

      if (categoryFilter !== 'all' && report.category !== categoryFilter) {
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
  }, [reports, statusFilter, categoryFilter, searchQuery]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 550);
  };

  const resetAllFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const dashboardHeader = (
    <View style={styles.dashboardTop}>
      <View style={styles.headerRow}>
        <View style={styles.welcomeBlock}>
          <Text style={[typography.screenTitle, styles.welcomeTitle]}>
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

        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          accessibilityRole="button"
          accessibilityLabel="Open neighbourhood notifications"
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
          <View style={styles.unreadDot} />
        </Pressable>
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
              : { ...styles.quickActionCard, ...styles.quickActionHalf, ...styles.lostCard }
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
              : { ...styles.quickActionCard, ...styles.quickActionHalf, ...styles.foundCard }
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

      <View style={styles.searchWrapper}>
        <AppIcon name="search-outline" size="sm" color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search nearby items, streets, or landmarks..."
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Search nearby reports"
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

      <View style={styles.filtersSection}>
        <FilterChips selected={statusFilter} onSelect={setStatusFilter} />
        <View style={styles.categoryFilterRow}>
          <CategoryFilterChips
            selected={categoryFilter}
            onSelect={setCategoryFilter}
          />
        </View>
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
            <Text style={[typography.label, styles.resetLink]}>Reset</Text>
          </Pressable>
        ) : (
          <Text style={[typography.caption, styles.resultCount]}>
            {filteredReports.length} shown
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <ScreenContainer>
      <View style={styles.responsiveShell}>
        {isRefreshing ? (
          <View style={styles.listContent}>
            {dashboardHeader}
            <FeedSkeleton count={3} />
          </View>
        ) : (
          <FlatList
            data={filteredReports}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={dashboardHeader}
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
                    ? 'No nearby reports match your current search or filters.'
                    : 'Your neighbourhood feed is quiet right now.'
                }
                iconName={
                  hasActiveFilters ? 'options-outline' : 'sparkles-outline'
                }
                actionLabel={
                  hasActiveFilters ? 'Reset Filters' : 'Report an Item'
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
  notificationPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  unreadDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.error,
    borderWidth: 1.5,
    borderColor: colors.surface,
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
  filtersSection: {
    marginHorizontal: -spacing.lg,
    gap: spacing.xs,
  },
  categoryFilterRow: {
    paddingHorizontal: spacing.lg,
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
});
