import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  AppIconName,
  Button,
  Card,
  EmptyState,
  SafetyBanner,
} from '../components';
import { useNotifications } from '../features/notifications/NotificationsContext';
import {
  AppNotification,
  NotificationCategory,
} from '../features/notifications/types';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type NotificationsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Notifications'
>;

type NotificationFilter = 'all' | 'unread' | NotificationCategory;

const FILTER_TABS: { id: NotificationFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'new_message', label: 'Messages' },
  { id: 'report_match', label: 'Matches' },
  { id: 'saved_update', label: 'Saved' },
  { id: 'status_change', label: 'Status' },
  { id: 'community_response', label: 'Community' },
];

const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; icon: AppIconName; tint: string; text: string }
> = {
  new_message: {
    label: 'Message',
    icon: 'chatbubbles-outline',
    tint: colors.infoBg,
    text: colors.infoText,
  },
  report_match: {
    label: 'Match',
    icon: 'sparkles-outline',
    tint: colors.foundBg,
    text: colors.foundText,
  },
  saved_update: {
    label: 'Saved',
    icon: 'bookmark-outline',
    tint: colors.primaryTint,
    text: colors.primaryDark,
  },
  status_change: {
    label: 'Status',
    icon: 'checkmark-circle-outline',
    tint: colors.resolvedBg,
    text: colors.resolvedText,
  },
  community_response: {
    label: 'Community',
    icon: 'people-outline',
    tint: colors.warningBg,
    text: colors.warningText,
  },
};

export function NotificationsScreen({ navigation }: NotificationsScreenProps) {
  const {
    notifications,
    unreadCount,
    permissionStatus,
    requestPermissions,
    openSystemSettings,
    markAsRead,
    toggleReadStatus,
    markAllAsRead,
  } = useNotifications();

  const [filter, setFilter] = useState<NotificationFilter>('all');

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      if (filter === 'all') {
        return true;
      }
      if (filter === 'unread') {
        return item.unread;
      }
      return item.category === filter;
    });
  }, [notifications, filter]);

  const handleOpenNotification = (item: AppNotification) => {
    markAsRead(item.id);
    if (item.conversationId) {
      navigation.navigate('ChatThread', {
        conversationId: item.conversationId,
      });
      return;
    }
    if (item.reportId) {
      navigation.navigate('ReportDetail', { reportId: item.reportId });
    }
  };

  const renderPermissionNotice = () => {
    if (permissionStatus === 'granted') {
      return null;
    }

    if (permissionStatus === 'denied') {
      return (
        <Card variant="outlined" style={styles.permissionCard}>
          <SafetyBanner
            title="Device Notifications Disabled"
            description="Push alerts are turned off in system settings. You will still see all updates here inside Findora."
            tone="warning"
            iconName="notifications-off-outline"
          />
          <Button
            label="Open Device Settings"
            leftIcon="settings-outline"
            variant="outline"
            size="sm"
            onPress={() => {
              void openSystemSettings();
            }}
          />
        </Card>
      );
    }

    if (permissionStatus === 'undetermined') {
      return (
        <Card variant="outlined" style={styles.permissionCard}>
          <SafetyBanner
            title="Enable Push Alerts"
            description="Allow notifications so you never miss new messages, report matches, or status updates."
            tone="info"
            iconName="notifications-outline"
          />
          <Button
            label="Allow Notifications"
            leftIcon="notifications-outline"
            variant="primary"
            size="sm"
            onPress={() => {
              void requestPermissions();
            }}
          />
        </Card>
      );
    }

    return (
      <SafetyBanner
        title="In-App Notification Center Active"
        description="Device push alerts are unavailable on this platform; all neighbourhood updates stay synced here."
        tone="trust"
        iconName="notifications-outline"
      />
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerStack}>
            <View style={styles.topRow}>
              <Text style={[typography.body, styles.summaryText]}>
                {unreadCount > 0
                  ? `${unreadCount} unread ${unreadCount === 1 ? 'notification' : 'notifications'}`
                  : 'All caught up'}
              </Text>

              <View style={styles.topActions}>
                {unreadCount > 0 ? (
                  <Button
                    label="Mark all read"
                    variant="ghost"
                    size="sm"
                    fullWidth={false}
                    onPress={markAllAsRead}
                  />
                ) : null}

                <Pressable
                  onPress={() => navigation.navigate('NotificationSettings')}
                  accessibilityRole="button"
                  accessibilityLabel="Notification preferences"
                  style={styles.settingsBtn}
                >
                  <AppIcon
                    name="settings-outline"
                    size="sm"
                    color={colors.textPrimary}
                  />
                </Pressable>
              </View>
            </View>

            {renderPermissionNotice()}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersRow}
            >
              {FILTER_TABS.map((tab) => {
                const active = filter === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setFilter(tab.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.filterChip,
                      active ? styles.filterActive : styles.filterInactive,
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        styles.filterText,
                        active
                          ? styles.filterTextActive
                          : styles.filterTextInactive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => {
          const meta = CATEGORY_META[item.category];
          return (
            <Card
              variant={item.unread ? 'elevated' : 'outlined'}
              onPress={() => handleOpenNotification(item)}
              style={item.unread ? styles.unreadCard : undefined}
            >
              <View style={styles.cardRow}>
                <View
                  style={[styles.iconBadge, { backgroundColor: meta.tint }]}
                >
                  <AppIcon name={meta.icon} size="md" color={meta.text} />
                </View>

                <View style={styles.textCol}>
                  <View style={styles.titleRow}>
                    <View
                      style={[
                        styles.categoryPill,
                        { backgroundColor: meta.tint },
                      ]}
                    >
                      <Text
                        style={[
                          typography.caption,
                          { color: meta.text, fontWeight: '700', fontSize: 10 },
                        ]}
                      >
                        {meta.label.toUpperCase()}
                      </Text>
                    </View>

                    <Text style={[typography.caption, styles.itemTime]}>
                      {formatRelativeTime(item.createdAt)}
                    </Text>

                    {item.unread ? <View style={styles.unreadDot} /> : null}
                  </View>

                  <Text
                    style={[
                      typography.cardTitle,
                      styles.itemTitle,
                      item.unread && styles.boldTitle,
                    ]}
                  >
                    {item.title}
                  </Text>

                  <Text style={[typography.body, styles.itemBody]}>
                    {item.body}
                  </Text>

                  <View style={styles.cardFooter}>
                    <Pressable
                      onPress={() => toggleReadStatus(item.id)}
                      hitSlop={8}
                      accessibilityRole="button"
                      style={styles.readToggleBtn}
                    >
                      <AppIcon
                        name={
                          item.unread
                            ? 'mail-open-outline'
                            : 'mail-unread-outline'
                        }
                        size="xs"
                        color={colors.primary}
                      />
                      <Text style={[typography.caption, styles.readToggleText]}>
                        {item.unread ? 'Mark as read' : 'Mark as unread'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title="No notifications here"
            subtitle={
              filter !== 'all'
                ? 'No notifications match this filter.'
                : 'New messages, report matches, saved updates, and community replies will appear here.'
            }
            iconName="notifications-off-outline"
            actionLabel={filter !== 'all' ? 'Show All' : undefined}
            onAction={filter !== 'all' ? () => setFilter('all') : undefined}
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
  headerStack: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 40,
  },
  summaryText: {
    color: colors.textSecondary,
    flex: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  settingsBtn: {
    width: touchTarget.min - 4,
    height: touchTarget.min - 4,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCard: {
    gap: spacing.sm,
    padding: spacing.md,
  },
  filtersRow: {
    gap: spacing.sm,
  },
  filterChip: {
    minHeight: touchTarget.min - 6,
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
  filterText: {
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.textOnPrimary,
  },
  filterTextInactive: {
    color: colors.textSecondary,
  },
  unreadCard: {
    borderColor: colors.primaryLight,
    backgroundColor: colors.surface,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  categoryPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  itemTime: {
    color: colors.textMuted,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  itemTitle: {
    color: colors.textPrimary,
  },
  boldTitle: {
    fontWeight: '700',
  },
  itemBody: {
    color: colors.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: spacing.xxs,
  },
  readToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  readToggleText: {
    color: colors.primary,
    fontWeight: '600',
  },
});
