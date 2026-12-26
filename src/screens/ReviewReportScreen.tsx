import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  PhotoGallery,
  SafetyBanner,
  StatusBadge,
} from '../components';
import { getCategoryMeta } from '../constants/categories';
import { useAuth } from '../features/auth/AuthContext';
import { useNotifications } from '../features/notifications/NotificationsContext';
import { clearReportDraft } from '../features/reports/reportDraftStorage';
import { useReports } from '../features/reports/ReportsContext';
import { isActiveReportStatus } from '../features/reports/statusWorkflow';
import { ContactPreference, SafeStorageStatus } from '../features/reports/types';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type ReviewReportScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'ReviewReport'
>;

const CONTACT_LABELS: Record<ContactPreference, string> = {
  in_app_message: 'In-App Findora Message',
  phone_masked: 'Phone / Text Note',
  community_desk: 'Local Community Desk',
};

const STORAGE_LABELS: Record<SafeStorageStatus, string> = {
  with_finder: 'Kept safely with finder',
  local_business: 'Stored at local shop / cafe',
  community_desk: 'Dropped at community / security desk',
  police_station: 'Handed to local police station',
};

export function ReviewReportScreen({
  route,
  navigation,
}: ReviewReportScreenProps) {
  const { draft } = route.params;
  const { user } = useAuth();
  const { pushNotification } = useNotifications();
  const { reports, addReport } = useReports();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryMeta = getCategoryMeta(draft.category);
  const displayReporter = draft.privacySettings.showReporterName
    ? draft.reporterName || 'Neighbour'
    : 'Verified Neighbour (Hidden)';

  const executeSubmit = async () => {
    setIsSubmitting(true);
    try {
      const created = addReport(draft);
      await clearReportDraft(draft.type, user?.id);

      const oppositeType = draft.type === 'lost' ? 'found' : 'lost';
      const potentialMatch = reports.find(
        (existing) =>
          isActiveReportStatus(existing.status) &&
          existing.type === oppositeType &&
          existing.category === draft.category &&
          existing.neighbourhood.toLowerCase() ===
            draft.neighbourhood.trim().toLowerCase()
      );
      if (potentialMatch) {
        pushNotification({
          category: 'report_match',
          title: `Possible ${oppositeType} match in ${draft.neighbourhood}`,
          body: `"${potentialMatch.title}" matches your ${draft.category} report.`,
          reportId: potentialMatch.id,
        });
      } else {
        pushNotification({
          category: 'status_change',
          title: 'Report published to Findora',
          body: `"${created.title}" is now visible to ${created.neighbourhood} neighbours.`,
          reportId: created.id,
        });
      }
      Alert.alert(
        'Report Published',
        'Your neighbourhood report is now live on the Findora feed.',
        [
          {
            text: 'View Feed',
            onPress: () =>
              navigation.navigate('MainTabs', { screen: 'Feed' }),
          },
        ]
      );
      navigation.navigate('MainTabs', { screen: 'Feed' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmSubmit = () => {
    const sharesPhoneOrExactAddress =
      !draft.privacySettings.hideExactAddress ||
      draft.contactPreference === 'phone_masked';

    if (sharesPhoneOrExactAddress) {
      Alert.alert(
        'Confirm Sensitive Details',
        'You chose to include contact details or disable approximate-only address hiding. Continue publishing this report?',
        [
          { text: 'Review & Edit', style: 'cancel' },
          {
            text: 'Publish Report',
            onPress: () => {
              void executeSubmit();
            },
          },
        ]
      );
      return;
    }

    void executeSubmit();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <SafetyBanner
        title="Review Before Submitting"
        description="Double-check your item details, approximate location, and privacy preferences before posting to neighbours."
        tone="info"
      />

      <Card variant="elevated" style={styles.previewCard}>
        <View style={styles.topRow}>
          <StatusBadge type={draft.type} status="open" />
          <View style={styles.categoryChip}>
            <AppIcon
              name={categoryMeta.iconName}
              size="xs"
              color={colors.primaryDark}
            />
            <Text style={[typography.caption, styles.categoryText]}>
              {categoryMeta.label}
            </Text>
          </View>
        </View>

        <Text style={[typography.screenTitle, styles.title]}>{draft.title}</Text>

        <Text style={[typography.body, styles.description]}>
          {draft.description}
        </Text>

        {draft.imageUris.length > 0 ? (
          <View style={styles.imagesSection}>
            <Text style={[typography.label, styles.subLabel]}>
              Attached Photos ({draft.imageUris.length}) · Tap to preview
            </Text>
            <PhotoGallery uris={draft.imageUris} thumbnailSize={96} />
          </View>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.metaList}>
          <View style={styles.metaRow}>
            <AppIcon
              name="calendar-outline"
              size="sm"
              color={colors.primary}
            />
            <Text style={[typography.body, styles.metaText]}>
              Date {draft.type === 'lost' ? 'lost' : 'found'}:{' '}
              {draft.dateOccurred}
              {draft.timeOfDay ? ` (${draft.timeOfDay})` : ''}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <AppIcon
              name="location-outline"
              size="sm"
              color={colors.primary}
            />
            <Text style={[typography.body, styles.metaText]}>
              {draft.neighbourhood} · {draft.locationHint}
              {draft.approxCoordinates
                ? ` (~${draft.approxCoordinates.radiusMeters}m area)`
                : ''}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <AppIcon name="person-outline" size="sm" color={colors.primary} />
            <Text style={[typography.body, styles.metaText]}>
              Reporter: {displayReporter}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <AppIcon
              name="chatbubble-outline"
              size="sm"
              color={colors.primary}
            />
            <Text style={[typography.body, styles.metaText]}>
              {CONTACT_LABELS[draft.contactPreference]}
              {draft.contactHint ? ` · ${draft.contactHint}` : ''}
            </Text>
          </View>

          {draft.type === 'found' && draft.safeStorageStatus ? (
            <View style={styles.metaRow}>
              <AppIcon
                name="shield-checkmark-outline"
                size="sm"
                color={colors.primary}
              />
              <Text style={[typography.body, styles.metaText]}>
                Storage: {STORAGE_LABELS[draft.safeStorageStatus]}
              </Text>
            </View>
          ) : null}

          {draft.type === 'found' && draft.pickupInstructions ? (
            <View style={styles.pickupBox}>
              <Text style={[typography.label, styles.pickupTitle]}>
                Pickup Instructions
              </Text>
              <Text style={[typography.body, styles.pickupBody]}>
                {draft.pickupInstructions}
              </Text>
            </View>
          ) : null}

          {draft.rewardOffered ? (
            <View style={styles.rewardBox}>
              <AppIcon name="gift-outline" size="sm" color={colors.warningText} />
              <Text style={[typography.label, styles.rewardText]}>
                Reward Offered: {draft.rewardAmount}
              </Text>
            </View>
          ) : null}
        </View>
      </Card>

      <Card variant="outlined" style={styles.privacyCard}>
        <Text style={[typography.cardTitle, styles.privacyTitle]}>
          Privacy Summary
        </Text>
        <View style={styles.privacyRow}>
          <AppIcon
            name={
              draft.privacySettings.hideExactAddress
                ? 'checkmark-circle'
                : 'alert-circle-outline'
            }
            size="sm"
            color={
              draft.privacySettings.hideExactAddress
                ? colors.foundText
                : colors.warningText
            }
          />
          <Text style={[typography.body, styles.privacyItem]}>
            {draft.privacySettings.hideExactAddress
              ? 'Approximate area only (exact address hidden)'
              : 'Exact location note visible'}
          </Text>
        </View>
        <View style={styles.privacyRow}>
          <AppIcon
            name="person-circle-outline"
            size="sm"
            color={colors.primary}
          />
          <Text style={[typography.body, styles.privacyItem]}>
            {draft.privacySettings.showReporterName
              ? `Display name shown (${draft.reporterName || 'Neighbour'})`
              : 'Display name hidden from public feed'}
          </Text>
        </View>
        <View style={styles.privacyRow}>
          <AppIcon
            name="chatbubbles-outline"
            size="sm"
            color={colors.primary}
          />
          <Text style={[typography.body, styles.privacyItem]}>
            {draft.privacySettings.allowPublicComments
              ? 'Neighbour sightings & tips enabled'
              : 'Public comments disabled (direct contact only)'}
          </Text>
        </View>
      </Card>

      <View style={styles.actionsRow}>
        <View style={styles.editCol}>
          <Button
            label="Edit"
            leftIcon="create-outline"
            variant="outline"
            disabled={isSubmitting}
            onPress={() => navigation.goBack()}
          />
        </View>
        <View style={styles.submitCol}>
          <Button
            label="Submit Report"
            leftIcon="paper-plane-outline"
            loading={isSubmitting}
            onPress={() => {
              void handleConfirmSubmit();
            }}
          />
        </View>
      </View>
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
  previewCard: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  categoryText: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  title: {
    color: colors.textPrimary,
  },
  description: {
    color: colors.textSecondary,
  },
  imagesSection: {
    gap: spacing.xs,
  },
  subLabel: {
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  metaList: {
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metaText: {
    color: colors.textPrimary,
    flex: 1,
  },
  rewardBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    marginTop: spacing.xs,
  },
  pickupBox: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    marginTop: spacing.xs,
  },
  pickupTitle: {
    color: colors.primaryDark,
  },
  pickupBody: {
    color: colors.textSecondary,
  },
  rewardText: {
    color: colors.warningText,
    flex: 1,
  },
  privacyCard: {
    gap: spacing.sm,
  },
  privacyTitle: {
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  privacyItem: {
    color: colors.textSecondary,
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  editCol: {
    flex: 1,
  },
  submitCol: {
    flex: 2,
  },
});
