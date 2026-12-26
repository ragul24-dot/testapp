import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { AppIcon, Button, Card, SafetyBanner } from '../components';
import { useNotifications } from '../features/notifications/NotificationsContext';
import { NotificationPreferences } from '../features/notifications/types';
import { colors, spacing, typography } from '../theme';

const PREFERENCE_ITEMS: {
  key: keyof NotificationPreferences;
  title: string;
  subtitle: string;
}[] = [
  {
    key: 'newMessages',
    title: 'New Messages',
    subtitle: 'Alerts when a neighbour sends you a safe in-app chat message',
  },
  {
    key: 'reportMatches',
    title: 'Report Matches',
    subtitle: 'Alerts when a new Lost or Found item matches your area & category',
  },
  {
    key: 'savedReportUpdates',
    title: 'Saved Report Updates',
    subtitle: 'Updates on neighbourhood reports you bookmarked',
  },
  {
    key: 'statusChanges',
    title: 'Status Changes',
    subtitle: 'Alerts when a report is marked Reunited or reopened',
  },
  {
    key: 'communityResponses',
    title: 'Community Responses',
    subtitle: 'Alerts when neighbours post sighting tips on reports',
  },
];

export function NotificationSettingsScreen() {
  const {
    preferences,
    permissionStatus,
    requestPermissions,
    openSystemSettings,
    updatePreference,
  } = useNotifications();

  const permissionLabel =
    permissionStatus === 'granted'
      ? 'Enabled on this device'
      : permissionStatus === 'denied'
        ? 'Disabled in device settings'
        : permissionStatus === 'unavailable'
          ? 'In-app center only on this platform'
          : 'Not requested yet';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Card variant="elevated" style={styles.card}>
        <Text style={[typography.sectionTitle, styles.cardTitle]}>
          Device Permission Status
        </Text>

        <View style={styles.statusRow}>
          <AppIcon
            name={
              permissionStatus === 'granted'
                ? 'notifications'
                : 'notifications-off-outline'
            }
            size="md"
            color={
              permissionStatus === 'granted'
                ? colors.foundText
                : colors.warningText
            }
          />
          <View style={styles.statusTextCol}>
            <Text style={[typography.bodyStrong, styles.statusTitle]}>
              {permissionLabel}
            </Text>
            <Text style={[typography.caption, styles.statusSub]}>
              {permissionStatus === 'denied'
                ? 'Findora continues working smoothly with in-app notifications.'
                : 'Manage OS push delivery anytime.'}
            </Text>
          </View>
        </View>

        {permissionStatus === 'undetermined' ? (
          <Button
            label="Enable Device Notifications"
            leftIcon="notifications-outline"
            size="sm"
            onPress={() => {
              void requestPermissions();
            }}
          />
        ) : null}

        {permissionStatus === 'denied' ? (
          <Button
            label="Open Device Settings"
            leftIcon="settings-outline"
            variant="outline"
            size="sm"
            onPress={() => {
              void openSystemSettings();
            }}
          />
        ) : null}
      </Card>

      <Card variant="elevated" style={styles.card}>
        <Text style={[typography.sectionTitle, styles.cardTitle]}>
          Notification Preferences
        </Text>

        {PREFERENCE_ITEMS.map((item) => (
          <View key={item.key} style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={[typography.bodyStrong, styles.switchTitle]}>
                {item.title}
              </Text>
              <Text style={[typography.caption, styles.switchSubtitle]}>
                {item.subtitle}
              </Text>
            </View>
            <Switch
              value={preferences[item.key]}
              onValueChange={(value) => updatePreference(item.key, value)}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={
                preferences[item.key] ? colors.primary : colors.surface
              }
            />
          </View>
        ))}
      </Card>

      <SafetyBanner
        title="Privacy-Safe Notifications"
        description="Notification previews never include personal phone numbers, email addresses, or exact home street numbers."
        tone="trust"
      />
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
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  card: {
    gap: spacing.md,
  },
  cardTitle: {
    color: colors.textPrimary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
  },
  statusTextCol: {
    flex: 1,
    gap: 2,
  },
  statusTitle: {
    color: colors.textPrimary,
  },
  statusSub: {
    color: colors.textMuted,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  switchTextCol: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    color: colors.textPrimary,
  },
  switchSubtitle: {
    color: colors.textMuted,
  },
});
