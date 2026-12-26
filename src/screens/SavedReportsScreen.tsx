import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppIcon, EmptyState, ReportCard } from '../components';
import { useReports } from '../features/reports/ReportsContext';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type SavedReportsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'SavedReports'
>;

export function SavedReportsScreen({ navigation }: SavedReportsScreenProps) {
  const { reports, savedReportIds, toggleSaveReport } = useReports();

  const savedReports = useMemo(
    () => reports.filter((report) => savedReportIds.includes(report.id)),
    [reports, savedReportIds]
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={savedReports}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.cardWrap}>
            <ReportCard
              report={item}
              onPress={() =>
                navigation.navigate('ReportDetail', { reportId: item.id })
              }
            />
            <Pressable
              onPress={() => toggleSaveReport(item.id)}
              style={styles.unsaveBtn}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.title} from saved reports`}
            >
              <AppIcon
                name="bookmark"
                size="xs"
                color={colors.primaryDark}
              />
              <Text style={[typography.caption, styles.unsaveText]}>
                Saved · Tap to remove
              </Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            title="No saved reports yet"
            subtitle="Bookmark neighbourhood reports you want to watch or follow up on later."
            iconName="bookmark-outline"
            actionLabel="Browse Feed"
            onAction={() =>
              navigation.navigate('MainTabs', { screen: 'Feed' })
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
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  cardWrap: {
    gap: spacing.xs,
  },
  unsaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  unsaveText: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
});
