import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  AppIconName,
  Button,
  Card,
  SafetyBanner,
} from '../components';
import { useSafety } from '../features/safety/SafetyContext';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type SafetyCenterScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'SafetyCenter'
>;

const SAFE_MEETUP_RULES: {
  icon: AppIconName;
  title: string;
  body: string;
}[] = [
  {
    icon: 'storefront-outline',
    title: 'Choose busy public places',
    body: 'Meet at libraries, community centres, cafes, or designated police safe-exchange zones—never at private residences.',
  },
  {
    icon: 'sunny-outline',
    title: 'Meet during daylight hours',
    body: 'Arrange handoffs in well-lit spaces during open business hours and consider bringing a friend or neighbour.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Verify a hidden detail first',
    body: 'Ask the claimant to describe a unique mark, serial number, or engraving not listed in the public report.',
  },
  {
    icon: 'card-outline',
    title: 'Never send money upfront',
    body: 'Do not pay courier fees, gift cards, or deposits before inspecting and receiving your item in person.',
  },
];

export function SafetyCenterScreen({ navigation }: SafetyCenterScreenProps) {
  const { blockedUsers, moderationFlags, unblockUser } = useSafety();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <SafetyBanner
        title="Findora Trust & Safety"
        description="Your safety and privacy come first. Personal addresses, emails, and phone numbers stay protected by default."
        tone="trust"
      />

      <Card variant="elevated" style={styles.card}>
        <Text style={[typography.sectionTitle, styles.cardTitle]}>
          Safe Meetup Guidance
        </Text>
        <View style={styles.rulesList}>
          {SAFE_MEETUP_RULES.map((rule) => (
            <View key={rule.title} style={styles.ruleRow}>
              <View style={styles.ruleIcon}>
                <AppIcon name={rule.icon} size="sm" color={colors.primaryDark} />
              </View>
              <View style={styles.ruleTextCol}>
                <Text style={[typography.label, styles.ruleTitle]}>
                  {rule.title}
                </Text>
                <Text style={[typography.body, styles.ruleBody]}>
                  {rule.body}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Card>

      <Card variant="elevated" style={styles.card}>
        <Text style={[typography.sectionTitle, styles.cardTitle]}>
          Privacy & Contact Protection
        </Text>
        <Text style={[typography.body, styles.ruleBody]}>
          • Exact street and unit numbers are stripped from public feeds by
          default.{'\n'}• In-app chat blocks phone numbers, emails, and external
          links automatically.{'\n'}• Contact sharing stays off unless you give
          explicit confirmation.
        </Text>
        <Button
          label="Manage Privacy & Consent"
          leftIcon="settings-outline"
          variant="outline"
          size="sm"
          onPress={() => navigation.navigate('AccountSettings')}
        />
      </Card>

      <Card variant="elevated" style={styles.card}>
        <Text style={[typography.sectionTitle, styles.cardTitle]}>
          Blocked Users ({blockedUsers.length})
        </Text>
        {blockedUsers.length === 0 ? (
          <Text style={[typography.body, styles.emptySub]}>
            You have not blocked any users. Blocked neighbours cannot message
            you and their posts are hidden from your feed.
          </Text>
        ) : (
          <View style={styles.listStack}>
            {blockedUsers.map((record) => (
              <View key={record.key} style={styles.rowItem}>
                <View style={styles.rowTextCol}>
                  <Text style={[typography.label, styles.rowTitle]}>
                    {record.displayName}
                  </Text>
                  <Text style={[typography.caption, styles.rowMeta]}>
                    Blocked {formatRelativeTime(record.blockedAt)}
                  </Text>
                </View>
                <Button
                  label="Unblock"
                  variant="outline"
                  size="sm"
                  fullWidth={false}
                  onPress={() => unblockUser(record.key)}
                />
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card variant="elevated" style={styles.card}>
        <Text style={[typography.sectionTitle, styles.cardTitle]}>
          Moderation Flags ({moderationFlags.length})
        </Text>
        {moderationFlags.length === 0 ? (
          <Text style={[typography.body, styles.emptySub]}>
            No reports or chats flagged. Use &ldquo;Report Abuse&rdquo; on any
            post or chat thread to alert community moderators.
          </Text>
        ) : (
          <View style={styles.listStack}>
            {moderationFlags.map((flag) => (
              <View key={flag.id} style={styles.flagItem}>
                <View style={styles.flagTopRow}>
                  <View style={styles.flagBadge}>
                    <Text style={[typography.caption, styles.flagBadgeText]}>
                      {flag.targetType.toUpperCase()} · PENDING REVIEW
                    </Text>
                  </View>
                  <Text style={[typography.caption, styles.rowMeta]}>
                    {formatRelativeTime(flag.flaggedAt)}
                  </Text>
                </View>
                <Text style={[typography.label, styles.rowTitle]}>
                  {flag.targetLabel}
                </Text>
                <Text style={[typography.caption, styles.rowMeta]}>
                  Reason: {flag.reason}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Card>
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
  rulesList: {
    gap: spacing.md,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  ruleIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleTextCol: {
    flex: 1,
    gap: 2,
  },
  ruleTitle: {
    color: colors.textPrimary,
  },
  ruleBody: {
    color: colors.textSecondary,
  },
  emptySub: {
    color: colors.textMuted,
  },
  listStack: {
    gap: spacing.sm,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  rowTextCol: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: colors.textPrimary,
  },
  rowMeta: {
    color: colors.textMuted,
  },
  flagItem: {
    gap: 4,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  flagTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flagBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  flagBadgeText: {
    color: colors.warningText,
    fontWeight: '700',
    fontSize: 10,
  },
});
