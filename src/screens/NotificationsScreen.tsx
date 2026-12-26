import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppIcon, AppIconName, Button, Card, EmptyState } from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type NotificationsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Notifications'
>;

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  icon: AppIconName;
  reportId?: string;
  unread: boolean;
}

export function NotificationsScreen({ navigation }: NotificationsScreenProps) {
  const { user } = useAuth();
  const neighbourhood = user?.neighbourhood ?? 'Oakwood Park';

  const [items, setItems] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: `New Lost Report in ${neighbourhood}`,
      body: 'Golden tabby cat with blue collar reported near Elm St & 4th Ave Bakery.',
      timeLabel: '35m ago',
      icon: 'paw-outline',
      reportId: 'rep-1',
      unread: true,
    },
    {
      id: 'notif-2',
      title: 'Keys Found Nearby',
      body: 'Set of 3 house keys with brass tag left at North Playground kiosk.',
      timeLabel: '3h ago',
      icon: 'key-outline',
      reportId: 'rep-2',
      unread: true,
    },
    {
      id: 'notif-3',
      title: 'Community Reunion Update',
      body: 'White wireless earbuds charging case near Central Library was marked Reunited.',
      timeLabel: '1d ago',
      icon: 'checkmark-circle-outline',
      reportId: 'rep-4',
      unread: false,
    },
  ]);

  const unreadCount = useMemo(
    () => items.filter((item) => item.unread).length,
    [items]
  );

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  const handleOpenNotification = (notification: NotificationItem) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === notification.id ? { ...item, unread: false } : item
      )
    );
    if (notification.reportId) {
      navigation.navigate('ReportDetail', { reportId: notification.reportId });
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <Text style={[typography.body, styles.summaryText]}>
          {unreadCount > 0
            ? `${unreadCount} unread neighbourhood ${unreadCount === 1 ? 'alert' : 'alerts'}`
            : 'All caught up in your neighbourhood'}
        </Text>
        {unreadCount > 0 ? (
          <Button
            label="Mark all read"
            variant="ghost"
            size="sm"
            fullWidth={false}
            onPress={handleMarkAllRead}
          />
        ) : null}
      </View>

      {items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          subtitle="Alerts for nearby lost & found reports will appear here."
          iconName="notifications-off-outline"
        />
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => handleOpenNotification(item)}
              accessibilityRole="button"
            >
              <Card
                variant={item.unread ? 'elevated' : 'outlined'}
                style={item.unread ? styles.unreadCard : undefined}
              >
                <View style={styles.cardRow}>
                  <View
                    style={[
                      styles.iconBadge,
                      item.unread
                        ? styles.iconBadgeUnread
                        : styles.iconBadgeRead,
                    ]}
                  >
                    <AppIcon
                      name={item.icon}
                      size="md"
                      color={item.unread ? colors.primary : colors.textMuted}
                    />
                  </View>

                  <View style={styles.textCol}>
                    <View style={styles.titleRow}>
                      <Text
                        style={[typography.cardTitle, styles.itemTitle]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      {item.unread ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={[typography.body, styles.itemBody]}>
                      {item.body}
                    </Text>
                    <Text style={[typography.caption, styles.itemTime]}>
                      {item.timeLabel}
                    </Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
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
  list: {
    gap: spacing.md,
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
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeUnread: {
    backgroundColor: colors.primaryLight,
  },
  iconBadgeRead: {
    backgroundColor: colors.surfaceMuted,
  },
  textCol: {
    flex: 1,
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemTitle: {
    color: colors.textPrimary,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  itemBody: {
    color: colors.textSecondary,
  },
  itemTime: {
    color: colors.textMuted,
  },
});
