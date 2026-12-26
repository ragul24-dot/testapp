import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Card,
  EmptyState,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { useMessaging } from '../features/messaging/MessagingContext';
import { Conversation } from '../features/messaging/types';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type ConversationsScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Messages'>,
  NativeStackScreenProps<RootStackParamList>
>;

type ThreadFilter = 'all' | 'unread' | 'blocked';

const FILTER_OPTIONS: { id: ThreadFilter; label: string }[] = [
  { id: 'all', label: 'All Chats' },
  { id: 'unread', label: 'Unread' },
  { id: 'blocked', label: 'Blocked' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (!parts[0]) {
    return 'N';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ConversationsScreen({ navigation }: ConversationsScreenProps) {
  const { conversations, totalUnreadCount } = useMessaging();
  const [filter, setFilter] = useState<ThreadFilter>('all');

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      if (filter === 'unread') {
        return conv.unreadCount > 0 && !conv.isBlocked;
      }
      if (filter === 'blocked') {
        return conv.isBlocked;
      }
      return true;
    });
  }, [conversations, filter]);

  const renderConversation = ({ item }: { item: Conversation }) => {
    const hasUnread = item.unreadCount > 0 && !item.isBlocked;

    return (
      <Card
        variant={hasUnread ? 'elevated' : 'outlined'}
        onPress={() =>
          navigation.navigate('ChatThread', { conversationId: item.id })
        }
        accessibilityLabel={`Conversation with ${item.participantName} about ${item.reportTitle}`}
        style={hasUnread ? styles.unreadCard : styles.card}
      >
        <View style={styles.row}>
          <View style={styles.avatarWrap}>
            <View
              style={[
                styles.avatarCircle,
                item.isBlocked && styles.avatarBlocked,
              ]}
            >
              <Text style={[typography.label, styles.avatarInitials]}>
                {getInitials(item.participantName)}
              </Text>
            </View>
            {hasUnread ? <View style={styles.onlineUnreadDot} /> : null}
          </View>

          <View style={styles.mainCol}>
            <View style={styles.topLine}>
              <Text
                style={[
                  typography.cardTitle,
                  styles.participantName,
                  hasUnread && styles.boldText,
                ]}
                numberOfLines={1}
              >
                {item.participantName}
              </Text>
              <Text style={[typography.caption, styles.timestamp]}>
                {formatRelativeTime(item.lastMessageAt)}
              </Text>
            </View>

            <View style={styles.reportTagRow}>
              <View
                style={[
                  styles.typeTag,
                  item.reportType === 'lost'
                    ? styles.lostTag
                    : styles.foundTag,
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color:
                        item.reportType === 'lost'
                          ? colors.lostText
                          : colors.foundText,
                      fontWeight: '700',
                      fontSize: 10,
                    },
                  ]}
                >
                  {item.reportType.toUpperCase()}
                </Text>
              </View>
              <Text
                style={[typography.caption, styles.reportTitle]}
                numberOfLines={1}
              >
                {item.reportTitle}
              </Text>
            </View>

            <View style={styles.previewRow}>
              <Text
                style={[
                  typography.body,
                  styles.previewText,
                  hasUnread && styles.previewUnread,
                ]}
                numberOfLines={2}
              >
                {item.isBlocked
                  ? 'Blocked conversation · Tap to manage'
                  : item.lastMessagePreview}
              </Text>

              {hasUnread ? (
                <View style={styles.unreadCountBadge}>
                  <Text style={[typography.caption, styles.unreadCountText]}>
                    {item.unreadCount}
                  </Text>
                </View>
              ) : null}

              {item.isBlocked ? (
                <View style={styles.blockedPill}>
                  <AppIcon
                    name="ban-outline"
                    size="xs"
                    color={colors.errorText}
                  />
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <ScreenContainer>
      <View style={styles.shell}>
        <View style={styles.header}>
          <View>
            <Text style={[typography.screenTitle, styles.title]}>Messages</Text>
            <Text style={[typography.caption, styles.subtitle]}>
              {totalUnreadCount > 0
                ? `${totalUnreadCount} unread neighbourhood ${totalUnreadCount === 1 ? 'message' : 'messages'}`
                : 'All conversations caught up'}
            </Text>
          </View>
        </View>

        <View style={styles.bannerWrap}>
          <SafetyBanner
            title="Private Contact Protected"
            description="Chat safely inside Findora. Phone numbers and emails are automatically blocked from messages."
            tone="trust"
          />
        </View>

        <View style={styles.filtersRow}>
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => setFilter(option.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.filterChip,
                  active ? styles.filterActive : styles.filterInactive,
                ]}
              >
                <Text
                  style={[
                    typography.label,
                    active
                      ? styles.filterTextActive
                      : styles.filterTextInactive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={renderConversation}
          ListEmptyComponent={
            <EmptyState
              title={
                filter === 'unread'
                  ? 'No unread messages'
                  : filter === 'blocked'
                    ? 'No blocked conversations'
                    : 'No conversations yet'
              }
              subtitle={
                filter === 'all'
                  ? 'Open any Lost or Found report and tap "Message Neighbour" to coordinate safely.'
                  : 'Switch filter tabs to view your other neighbourhood chats.'
              }
              iconName="chatbubbles-outline"
              actionLabel={filter !== 'all' ? 'Show All Chats' : 'Browse Feed'}
              onAction={() => {
                if (filter !== 'all') {
                  setFilter('all');
                } else {
                  navigation.navigate('Feed');
                }
              }}
            />
          }
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  title: {
    color: colors.textPrimary,
  },
  subtitle: {
    color: colors.textMuted,
  },
  bannerWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  filterChip: {
    minHeight: touchTarget.min - 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  filterActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  filterTextActive: {
    color: colors.textOnPrimary,
  },
  filterTextInactive: {
    color: colors.textSecondary,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  card: {
    padding: spacing.md,
  },
  unreadCard: {
    padding: spacing.md,
    borderColor: colors.primaryLight,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBlocked: {
    backgroundColor: colors.surfaceMuted,
  },
  avatarInitials: {
    color: colors.primaryDark,
  },
  onlineUnreadDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  mainCol: {
    flex: 1,
    gap: spacing.xs,
  },
  topLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  participantName: {
    color: colors.textPrimary,
    flex: 1,
  },
  boldText: {
    fontWeight: '700',
  },
  timestamp: {
    color: colors.textMuted,
  },
  reportTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  typeTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.sm,
  },
  lostTag: {
    backgroundColor: colors.lostBg,
  },
  foundTag: {
    backgroundColor: colors.foundBg,
  },
  reportTitle: {
    color: colors.primaryDark,
    fontWeight: '600',
    flex: 1,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  previewText: {
    color: colors.textSecondary,
    flex: 1,
  },
  previewUnread: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  unreadCountBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadCountText: {
    color: colors.textOnPrimary,
    fontWeight: '700',
    fontSize: 11,
  },
  blockedPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
