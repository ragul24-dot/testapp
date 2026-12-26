import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  EmptyState,
  MatchSuggestionCard,
  SafetyBanner,
} from '../components';
import { useMessaging } from '../features/messaging/MessagingContext';
import { useNotifications } from '../features/notifications/NotificationsContext';
import { findAllMatchSuggestions } from '../features/reports/matchingEngine';
import { useReports } from '../features/reports/ReportsContext';
import { useSafety } from '../features/safety/SafetyContext';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type MatchesScreenProps = NativeStackScreenProps<RootStackParamList, 'Matches'>;

type MatchTabFilter = 'active' | 'high' | 'confirmed';

const TABS: { id: MatchTabFilter; label: string }[] = [
  { id: 'active', label: 'Suggestions' },
  { id: 'high', label: 'Strong Matches' },
  { id: 'confirmed', label: 'Confirmed' },
];

export function MatchesScreen({ navigation }: MatchesScreenProps) {
  const {
    reports,
    matchFeedbackByPairKey,
    confirmMatch,
    dismissMatch,
    reportIncorrectMatch,
  } = useReports();
  const { openOrCreateConversationForReport } = useMessaging();
  const { pushNotification } = useNotifications();
  const { isReportHidden, isUserBlocked, isAccountSuspended } = useSafety();
  const [filter, setFilter] = useState<MatchTabFilter>('active');

  const allSuggestions = useMemo(
    () =>
      findAllMatchSuggestions(
        reports.filter(
          (r) =>
            !isReportHidden(r.id) &&
            !isUserBlocked(r.reporterId, r.reporterName) &&
            !isAccountSuspended(r.reporterId, r.reporterName)
        )
      ),
    [reports, isReportHidden, isUserBlocked, isAccountSuspended]
  );

  const visibleSuggestions = useMemo(() => {
    return allSuggestions.filter((item) => {
      const feedback = matchFeedbackByPairKey[item.pairKey];
      const decision = feedback?.decision;

      if (filter === 'confirmed') {
        return decision === 'confirmed';
      }

      if (decision === 'dismissed' || decision === 'incorrect') {
        return false;
      }

      if (filter === 'high') {
        return item.confidenceTier === 'high';
      }

      return true;
    });
  }, [allSuggestions, matchFeedbackByPairKey, filter]);

  return (
    <View style={styles.container}>
      <FlatList
        data={visibleSuggestions}
        keyExtractor={(item) => item.pairKey}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <SafetyBanner
              title="How Smart Matching Works"
              description="Findora compares category, colours, keywords, date, and approximate area. Confidence scores are guidance only—verify unique details before meeting."
              tone="trust"
              iconName="sparkles-outline"
            />

            <View style={styles.tabsRow}>
              {TABS.map((tab) => {
                const active = filter === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setFilter(tab.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.tabChip,
                      active ? styles.tabActive : styles.tabInactive,
                    ]}
                  >
                    <Text
                      style={[
                        typography.label,
                        active
                          ? styles.tabTextActive
                          : styles.tabTextInactive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const decision = matchFeedbackByPairKey[item.pairKey]?.decision;
          return (
            <MatchSuggestionCard
              suggestion={item}
              decision={decision}
              showSourceContext
              onOpenSource={() =>
                navigation.navigate('ReportDetail', {
                  reportId: item.sourceReport.id,
                })
              }
              onOpenCandidate={() =>
                navigation.navigate('ReportDetail', {
                  reportId: item.candidateReport.id,
                })
              }
              onConfirm={() => {
                confirmMatch(item.pairKey);
                pushNotification({
                  category: 'report_match',
                  title: 'Match confirmed!',
                  body: `You confirmed a possible match between "${item.sourceReport.title}" and "${item.candidateReport.title}".`,
                  reportId: item.candidateReport.id,
                });
              }}
              onDismiss={() => dismissMatch(item.pairKey)}
              onReportIncorrect={(reason) => {
                reportIncorrectMatch(item.pairKey, reason);
                Alert.alert(
                  'Feedback Recorded',
                  'Thanks! This suggestion has been removed to improve future matches.'
                );
              }}
              onMessage={() => {
                const conv = openOrCreateConversationForReport(
                  item.candidateReport
                );
                navigation.navigate('ChatThread', { conversationId: conv.id });
              }}
            />
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title={
              filter === 'confirmed'
                ? 'No confirmed matches yet'
                : 'No active match suggestions'
            }
            subtitle={
              filter === 'confirmed'
                ? 'Confirmed Lost & Found pairs will appear here for easy follow-up.'
                : 'When Lost and Found reports share category, colour, keywords, or nearby location, suggestions appear here.'
            }
            iconName="sparkles-outline"
            actionLabel={filter !== 'active' ? 'View All Suggestions' : undefined}
            onAction={
              filter !== 'active' ? () => setFilter('active') : undefined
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
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerBlock: {
    gap: spacing.md,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tabChip: {
    minHeight: touchTarget.min - 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  tabTextActive: {
    color: colors.textOnPrimary,
  },
  tabTextInactive: {
    color: colors.textSecondary,
  },
});
