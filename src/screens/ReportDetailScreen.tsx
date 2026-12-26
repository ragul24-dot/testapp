import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  EmptyState,
  FormField,
  MatchSuggestionCard,
  PhotoGallery,
  SafetyBanner,
  StatusBadge,
} from '../components';
import { getCategoryMeta } from '../constants/categories';
import { useAuth } from '../features/auth/AuthContext';
import { useMessaging } from '../features/messaging/MessagingContext';
import { useNotifications } from '../features/notifications/NotificationsContext';
import { findMatchesForReport } from '../features/reports/matchingEngine';
import { detectSensitiveInfo } from '../features/reports/reportValidation';
import { useReports } from '../features/reports/ReportsContext';
import {
  isActiveReportStatus,
  isReportOwnedByUser,
  REPORT_STATUS_META,
  REPORT_STATUS_OPTIONS,
} from '../features/reports/statusWorkflow';
import { useSafety } from '../features/safety/SafetyContext';
import { analyzeSuspiciousContent } from '../features/safety/safetyService';
import {
  AbuseReason,
  ContactPreference,
  ReportStatus,
  SafeStorageStatus,
} from '../features/reports/types';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type ReportDetailScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'ReportDetail'
>;

const STORAGE_LABELS: Record<SafeStorageStatus, string> = {
  with_finder: 'Kept safely with finder',
  local_business: 'Stored at local shop / cafe',
  community_desk: 'Dropped at community / security desk',
  police_station: 'Handed to local police station',
};

const CONTACT_LABELS: Record<ContactPreference, string> = {
  in_app_message: 'In-App Findora Message',
  phone_masked: 'Phone / Text Note',
  community_desk: 'Community Desk',
};

const ABUSE_REASONS: { id: AbuseReason; label: string }[] = [
  { id: 'spam', label: 'Spam, scam, or commercial post' },
  { id: 'sensitive_info', label: 'Exposes sensitive personal information' },
  { id: 'unsafe_content', label: 'Inappropriate or unsafe content' },
  { id: 'already_resolved', label: 'Duplicate or already resolved' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) {
    return 'FN';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ReportDetailScreen({
  route,
  navigation,
}: ReportDetailScreenProps) {
  const { reportId } = route.params;
  const { user } = useAuth();
  const { openOrCreateConversationForReport } = useMessaging();
  const { pushNotification } = useNotifications();
  const {
    isUserBlocked,
    blockUser,
    isReportHidden,
    submitModerationFlag,
    hasModerationFlag,
  } = useSafety();
  const {
    reports,
    getReportById,
    updateReportStatus,
    recordReportActivity,
    toggleSaveReport,
    isReportSaved,
    acknowledgeSavedUpdate,
    tipsByReportId,
    addReportTip,
    flaggedReportIds,
    flagReport,
    matchFeedbackByPairKey,
    confirmMatch,
    dismissMatch,
    reportIncorrectMatch,
  } = useReports();

  useEffect(() => {
    acknowledgeSavedUpdate(reportId);
  }, [reportId, acknowledgeSavedUpdate]);

  const report = getReportById(reportId);

  const reportMatches = useMemo(() => {
    if (!report || !isActiveReportStatus(report.status)) {
      return [];
    }
    return findMatchesForReport(report, reports).filter((item) => {
      const decision = matchFeedbackByPairKey[item.pairKey]?.decision;
      return decision !== 'dismissed' && decision !== 'incorrect';
    });
  }, [report, reports, matchFeedbackByPairKey]);

  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [tipMessage, setTipMessage] = useState('');
  const [tipError, setTipError] = useState<string | undefined>();

  const [isAbuseModalOpen, setIsAbuseModalOpen] = useState(false);
  const [selectedAbuseReason, setSelectedAbuseReason] =
    useState<AbuseReason>('spam');

  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<ReportStatus>(
    report?.status ?? 'open'
  );
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    if (report) {
      setSelectedStatus(report.status);
    }
  }, [report]);

  if (!report) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Report not found"
          subtitle="This neighbourhood report may have been removed."
          iconName="alert-circle-outline"
          actionLabel="Back to Feed"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  const categoryMeta = getCategoryMeta(report.category);
  const statusMeta = REPORT_STATUS_META[report.status];
  const isOwner = isReportOwnedByUser(report, user?.id, user?.fullName);
  const isSaved = isReportSaved(report.id);
  const reportTips = tipsByReportId[report.id] ?? [];
  const moderationFlag = hasModerationFlag(report.id);
  const flaggedReason = flaggedReportIds[report.id] ?? moderationFlag?.reason;
  const isReporterBlocked = isUserBlocked(
    report.reporterId,
    report.reporterName
  );
  const isHiddenByAdmin = isReportHidden(report.id);
  const suspicion = analyzeSuspiciousContent(
    `${report.title} ${report.description} ${report.pickupInstructions ?? ''}`
  );

  const displayReporter = report.privacySettings.showReporterName
    ? report.reporterName
    : 'Verified Neighbour';

  const executeShare = async () => {
    const typeLabel = report.type === 'lost' ? 'Lost Item' : 'Found Item';
    const message = [
      `[Findora · ${typeLabel}] ${report.title}`,
      `Category: ${categoryMeta.label}`,
      `Area: ${report.neighbourhood} (${report.locationHint})`,
      `Date: ${report.dateOccurred}`,
      '',
      report.description,
    ].join('\n');

    try {
      await Share.share({
        title: `${typeLabel}: ${report.title}`,
        message,
      });
    } catch {
      Alert.alert(
        'Share unavailable',
        'Could not open the share sheet on this device.'
      );
    }
  };

  const handleShare = () => {
    Alert.alert(
      'Confirm Public Share',
      `Share approximate details for "${report.title}"? Personal phone numbers, emails, and exact addresses are not included.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Share Safely',
          onPress: () => {
            void executeShare();
          },
        },
      ]
    );
  };

  const handleSendTip = () => {
    const trimmed = tipMessage.trim();
    if (trimmed.length < 8) {
      setTipError(
        'Please enter at least 8 characters describing what you saw or found.'
      );
      return;
    }

    const sensitive = detectSensitiveInfo(trimmed);
    if (sensitive) {
      setTipError(sensitive);
      return;
    }

    addReportTip(report.id, user?.fullName ?? 'Neighbour', trimmed);
    pushNotification({
      category: 'community_response',
      title: `New community tip on "${report.title}"`,
      body: trimmed,
      reportId: report.id,
    });
    setTipMessage('');
    setTipError(undefined);
    setIsTipModalOpen(false);
    Alert.alert(
      'Information Sent',
      'Your message has been safely attached to this report.'
    );
  };

  const handleSubmitAbuse = () => {
    const reasonLabel =
      ABUSE_REASONS.find((r) => r.id === selectedAbuseReason)?.label ??
      selectedAbuseReason;
    flagReport(report.id, selectedAbuseReason);
    submitModerationFlag({
      targetId: report.id,
      targetType: 'report',
      targetLabel: report.title,
      reason: reasonLabel,
    });
    setIsAbuseModalOpen(false);
    Alert.alert(
      'Moderation Flag Submitted',
      'Thank you for helping keep Findora safe. Our moderation queue has flagged this post for review.'
    );
  };

  const handleBlockReporter = () => {
    Alert.alert(
      'Block User',
      `Block ${displayReporter}? Their reports will be hidden from your feed and they will not be able to message you.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block User',
          style: 'destructive',
          onPress: () => {
            blockUser({
              userId: report.reporterId,
              displayName: report.reporterName,
            });
            Alert.alert(
              'User Blocked',
              `${displayReporter} has been blocked. You can manage blocked users anytime in the Trust & Safety Center.`
            );
          },
        },
      ]
    );
  };

  const handleSaveStatusUpdate = () => {
    const cleanNote = statusNote.trim();
    updateReportStatus(
      report.id,
      selectedStatus,
      user?.fullName ?? 'Report Owner',
      cleanNote || undefined
    );

    const nextLabel = REPORT_STATUS_META[selectedStatus].label;
    pushNotification({
      category: isSaved ? 'saved_update' : 'status_change',
      title: `Report marked ${nextLabel}`,
      body: `"${report.title}" status updated to ${nextLabel}.`,
      reportId: report.id,
    });

    setStatusNote('');
    setIsStatusModalOpen(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topMetaRow}>
        <View style={styles.badgesGroup}>
          <StatusBadge type={report.type} status={report.status} />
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

        <Text style={[typography.caption, styles.timeText]}>
          {formatRelativeTime(report.reportedAt)}
        </Text>
      </View>

      <Text style={[typography.screenTitle, styles.title]}>{report.title}</Text>

      {isHiddenByAdmin ? (
        <SafetyBanner
          title="Hidden From Public Feed"
          description="This report has been hidden by Findora moderation."
          tone="warning"
          iconName="eye-off-outline"
        />
      ) : null}

      {flaggedReason ? (
        <SafetyBanner
          title="Moderation Flag: Pending Review"
          description="This post has been flagged for community moderation review."
          tone="warning"
          iconName="flag-outline"
        />
      ) : null}

      {suspicion.level !== 'none' ? (
        <SafetyBanner
          title="Suspicious Content Caution"
          description={suspicion.warnings[0]}
          tone="warning"
          iconName="warning-outline"
        />
      ) : null}

      {isReporterBlocked ? (
        <SafetyBanner
          title="Reporter Blocked"
          description="You blocked this user. Manage blocked accounts in the Trust & Safety Center."
          tone="info"
          iconName="ban-outline"
        />
      ) : null}

      {report.imageUris.length > 0 ? (
        <View style={styles.sectionBlock}>
          <PhotoGallery uris={report.imageUris} thumbnailSize={140} />
        </View>
      ) : (
        <Card variant="subtle" style={styles.noPhotoCard}>
          <AppIcon name="image-outline" size="md" color={colors.textMuted} />
          <Text style={[typography.caption, styles.noPhotoText]}>
            No photos attached · Use description and safe verification questions
          </Text>
        </Card>
      )}

      <View style={styles.sectionBlock}>
        <Text style={[typography.sectionTitle, styles.sectionTitle]}>
          Description
        </Text>
        <Text style={[typography.body, styles.description]}>
          {report.description}
        </Text>
      </View>

      <Card variant="elevated" style={styles.infoCard}>
        <View style={styles.infoRow}>
          <AppIcon name="calendar-outline" size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            Date {report.type === 'lost' ? 'lost' : 'found'}:{' '}
            {report.dateOccurred}
            {report.timeOfDay ? ` (${report.timeOfDay})` : ''}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <AppIcon name="location-outline" size="sm" color={colors.primary} />
          <Text style={[typography.body, styles.infoText]}>
            {report.neighbourhood} · {report.locationHint}
            {report.approxCoordinates
              ? ` (~${report.approxCoordinates.radiusMeters}m approximate zone)`
              : ''}
          </Text>
        </View>
        {report.type === 'found' && report.safeStorageStatus ? (
          <View style={styles.infoRow}>
            <AppIcon
              name="shield-checkmark-outline"
              size="sm"
              color={colors.primary}
            />
            <Text style={[typography.body, styles.infoText]}>
              Storage: {STORAGE_LABELS[report.safeStorageStatus]}
            </Text>
          </View>
        ) : null}
        {report.rewardOffered && report.rewardAmount ? (
          <View style={styles.rewardBanner}>
            <AppIcon name="gift-outline" size="sm" color={colors.warningText} />
            <Text style={[typography.label, styles.rewardText]}>
              Reward Offered: {report.rewardAmount}
            </Text>
          </View>
        ) : null}
      </Card>

      {report.type === 'found' && report.pickupInstructions ? (
        <Card variant="subtle" style={styles.pickupCard}>
          <Text style={[typography.cardTitle, styles.pickupTitle]}>
            Pickup Instructions
          </Text>
          <Text style={[typography.body, styles.description]}>
            {report.pickupInstructions}
          </Text>
        </Card>
      ) : null}

      <Card variant="elevated" style={styles.reporterCard}>
        <Text style={[typography.sectionTitle, styles.sectionTitle]}>
          Reporter Profile Summary
        </Text>
        <View style={styles.reporterRow}>
          <View style={styles.avatarCircle}>
            <Text style={[typography.cardTitle, styles.avatarInitials]}>
              {getInitials(displayReporter)}
            </Text>
          </View>
          <View style={styles.reporterMeta}>
            <Text style={[typography.cardTitle, styles.reporterName]}>
              {displayReporter}
            </Text>
            <Text style={[typography.caption, styles.reporterZone]}>
              Verified {report.neighbourhood} neighbour
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <AppIcon
            name="chatbubble-ellipses-outline"
            size="sm"
            color={colors.primary}
          />
          <Text style={[typography.body, styles.infoText]}>
            Preferred contact: {CONTACT_LABELS[report.contactPreference]}
            {report.contactHint ? ` · ${report.contactHint}` : ''}
          </Text>
        </View>
      </Card>

      <SafetyBanner
        title="Safe Contact & Meetup"
        description="Verify one unique item detail first and choose busy, well-lit public places for any handoff."
        tone="info"
      />

      <Button
        label="Read Safe Meetup Guidance"
        leftIcon="shield-checkmark-outline"
        variant="ghost"
        size="sm"
        onPress={() => navigation.navigate('SafetyCenter')}
      />

      <View style={styles.primaryActions}>
        <Button
          label="Message Neighbour Safely"
          leftIcon="chatbubbles-outline"
          size="lg"
          onPress={() => {
            const conv = openOrCreateConversationForReport(report);
            recordReportActivity(
              report.id,
              user?.fullName ?? 'Neighbour',
              'Started a safe in-app conversation'
            );
            navigation.navigate('ChatThread', { conversationId: conv.id });
          }}
        />

        <Button
          label="I May Have Information"
          leftIcon="chatbubble-ellipses-outline"
          variant="outline"
          onPress={() => setIsTipModalOpen(true)}
        />

        <View style={styles.secondaryActionsRow}>
          <View style={styles.actionHalf}>
            <Button
              label={isSaved ? 'Saved' : 'Save Report'}
              leftIcon={isSaved ? 'bookmark' : 'bookmark-outline'}
              variant={isSaved ? 'secondary' : 'outline'}
              onPress={() => toggleSaveReport(report.id)}
            />
          </View>
          <View style={styles.actionHalf}>
            <Button
              label="Share"
              leftIcon="share-social-outline"
              variant="outline"
              onPress={handleShare}
            />
          </View>
        </View>

        <Card variant="outlined" style={styles.workflowCard}>
          <View style={styles.workflowHeader}>
            <View style={styles.workflowLeft}>
              <Text style={[typography.label, styles.workflowTitle]}>
                Workflow Status: {statusMeta.label}
              </Text>
              <Text style={[typography.caption, styles.workflowDesc]}>
                {statusMeta.description}
              </Text>
            </View>
            <AppIcon
              name={statusMeta.icon}
              size="md"
              color={statusMeta.text}
            />
          </View>

          {isOwner ? (
            <Button
              label="Update Report Status"
              leftIcon="swap-horizontal-outline"
              variant="secondary"
              size="sm"
              onPress={() => {
                setSelectedStatus(report.status);
                setIsStatusModalOpen(true);
              }}
            />
          ) : (
            <Text style={[typography.caption, styles.ownerOnlyNote]}>
              Only the report owner ({displayReporter}) can change workflow
              status.
            </Text>
          )}
        </Card>

        <View style={styles.secondaryActionsRow}>
          <View style={styles.actionHalf}>
            <Button
              label={flaggedReason ? 'Flagged' : 'Report Abuse'}
              leftIcon="flag-outline"
              variant="ghost"
              disabled={Boolean(flaggedReason)}
              onPress={() => setIsAbuseModalOpen(true)}
            />
          </View>
          {!isOwner ? (
            <View style={styles.actionHalf}>
              <Button
                label={isReporterBlocked ? 'Blocked' : 'Block User'}
                leftIcon="ban-outline"
                variant="ghost"
                disabled={isReporterBlocked}
                onPress={handleBlockReporter}
              />
            </View>
          ) : null}
        </View>
      </View>

      {reportMatches.length > 0 ? (
        <View style={styles.sectionBlock}>
          <Text style={[typography.sectionTitle, styles.sectionTitle]}>
            Possible Matching Reports ({reportMatches.length})
          </Text>
          <View style={styles.matchesStack}>
            {reportMatches.map((suggestion) => {
              const decision =
                matchFeedbackByPairKey[suggestion.pairKey]?.decision;
              return (
                <MatchSuggestionCard
                  key={suggestion.pairKey}
                  suggestion={suggestion}
                  decision={decision}
                  onOpenCandidate={() =>
                    navigation.push('ReportDetail', {
                      reportId: suggestion.candidateReport.id,
                    })
                  }
                  onConfirm={() => {
                    confirmMatch(suggestion.pairKey);
                    pushNotification({
                      category: 'report_match',
                      title: 'Match confirmed!',
                      body: `You confirmed a possible match with "${suggestion.candidateReport.title}".`,
                      reportId: suggestion.candidateReport.id,
                    });
                  }}
                  onDismiss={() => dismissMatch(suggestion.pairKey)}
                  onReportIncorrect={(reason) => {
                    reportIncorrectMatch(suggestion.pairKey, reason);
                    Alert.alert(
                      'Feedback Recorded',
                      'Thanks! This suggestion was removed.'
                    );
                  }}
                  onMessage={() => {
                    const conv = openOrCreateConversationForReport(
                      suggestion.candidateReport
                    );
                    navigation.navigate('ChatThread', {
                      conversationId: conv.id,
                    });
                  }}
                />
              );
            })}
          </View>
        </View>
      ) : null}

      {reportTips.length > 0 ? (
        <Card variant="outlined" style={styles.tipsCard}>
          <Text style={[typography.sectionTitle, styles.sectionTitle]}>
            Submitted Tips ({reportTips.length})
          </Text>
          {reportTips.map((tip) => (
            <View key={tip.id} style={styles.tipItem}>
              <View style={styles.tipHeader}>
                <Text style={[typography.label, styles.tipSender]}>
                  {tip.senderName}
                </Text>
                <Text style={[typography.caption, styles.timeText]}>
                  {formatRelativeTime(tip.createdAt)}
                </Text>
              </View>
              <Text style={[typography.body, styles.description]}>
                {tip.message}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      {report.activityHistory.length > 0 ? (
        <Card variant="outlined" style={styles.historyCard}>
          <Text style={[typography.sectionTitle, styles.sectionTitle]}>
            Activity History ({report.activityHistory.length})
          </Text>
          {report.activityHistory.map((entry, index) => {
            const meta = REPORT_STATUS_META[entry.toStatus];
            return (
              <View
                key={entry.id}
                style={[
                  styles.historyItem,
                  index === 0 && styles.historyItemFirst,
                ]}
              >
                <View
                  style={[
                    styles.historyDot,
                    { backgroundColor: meta.text },
                  ]}
                />
                <View style={styles.historyContent}>
                  <View style={styles.historyHeader}>
                    <View
                      style={[
                        styles.historyStatusPill,
                        { backgroundColor: meta.bg, borderColor: meta.border },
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
                    <Text style={[typography.caption, styles.timeText]}>
                      {formatRelativeTime(entry.createdAt)}
                    </Text>
                  </View>
                  <Text style={[typography.body, styles.historyNote]}>
                    {entry.note}
                  </Text>
                  <Text style={[typography.caption, styles.historyActor]}>
                    By {entry.actorName}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      <Modal
        visible={isStatusModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsStatusModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={[typography.sectionTitle, styles.sectionTitle]}>
                Update Report Status
              </Text>
              <Pressable
                onPress={() => setIsStatusModalOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close status modal"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.statusOptionsList}
            >
              {REPORT_STATUS_OPTIONS.map((option) => {
                const active = selectedStatus === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setSelectedStatus(option.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.statusOptionCard,
                      active && {
                        borderColor: option.border,
                        backgroundColor: option.bg,
                      },
                    ]}
                  >
                    <AppIcon
                      name={option.icon}
                      size="sm"
                      color={active ? option.text : colors.textMuted}
                    />
                    <View style={styles.statusOptionTextCol}>
                      <Text
                        style={[
                          typography.label,
                          { color: active ? option.text : colors.textPrimary },
                        ]}
                      >
                        {option.label}
                      </Text>
                      <Text style={[typography.caption, styles.statusOptionDesc]}>
                        {option.description}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}

              <FormField
                label="Activity Note (Optional)"
                leftIcon="create-outline"
                value={statusNote}
                maxLength={140}
                onChangeText={setStatusNote}
                placeholder="e.g. Met owner at park kiosk and verified ID"
              />
            </ScrollView>

            <View style={styles.modalButtons}>
              <View style={styles.actionHalf}>
                <Button
                  label="Cancel"
                  variant="outline"
                  onPress={() => setIsStatusModalOpen(false)}
                />
              </View>
              <View style={styles.actionConfirm}>
                <Button
                  label="Save Status"
                  leftIcon="checkmark-circle-outline"
                  onPress={handleSaveStatusUpdate}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isTipModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsTipModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={[typography.sectionTitle, styles.sectionTitle]}>
                Share Information Safely
              </Text>
              <Pressable
                onPress={() => setIsTipModalOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close tip modal"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>

            <Text style={[typography.body, styles.description]}>
              Send a sighting note or ownership verification detail without
              sharing private card, ID, or password details.
            </Text>

            <FormField
              label="Your Message"
              required
              multiline
              value={tipMessage}
              maxLength={300}
              showCharCount
              onChangeText={(value) => {
                setTipMessage(value);
                if (tipError) setTipError(undefined);
              }}
              placeholder="e.g. I saw a matching item near the bakery bench at 9 AM..."
              errorText={tipError}
            />

            <View style={styles.modalButtons}>
              <View style={styles.actionHalf}>
                <Button
                  label="Cancel"
                  variant="outline"
                  onPress={() => setIsTipModalOpen(false)}
                />
              </View>
              <View style={styles.actionConfirm}>
                <Button
                  label="Send Message"
                  leftIcon="paper-plane-outline"
                  onPress={handleSendTip}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isAbuseModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsAbuseModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={[typography.sectionTitle, styles.sectionTitle]}>
                Report Abuse or Concern
              </Text>
              <Pressable
                onPress={() => setIsAbuseModalOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close report abuse modal"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.reasonsList}>
              {ABUSE_REASONS.map((reason) => {
                const active = selectedAbuseReason === reason.id;
                return (
                  <Pressable
                    key={reason.id}
                    onPress={() => setSelectedAbuseReason(reason.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.reasonCard,
                      active && styles.reasonCardActive,
                    ]}
                  >
                    <AppIcon
                      name={
                        active ? 'radio-button-on' : 'radio-button-off-outline'
                      }
                      size="sm"
                      color={active ? colors.errorText : colors.textMuted}
                    />
                    <Text style={[typography.body, styles.reasonText]}>
                      {reason.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.modalButtons}>
              <View style={styles.actionHalf}>
                <Button
                  label="Cancel"
                  variant="outline"
                  onPress={() => setIsAbuseModalOpen(false)}
                />
              </View>
              <View style={styles.actionConfirm}>
                <Button
                  label="Submit Report"
                  leftIcon="flag-outline"
                  variant="danger"
                  onPress={handleSubmitAbuse}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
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
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  badgesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  timeText: {
    color: colors.textMuted,
  },
  title: {
    color: colors.textPrimary,
  },
  sectionBlock: {
    gap: spacing.xs,
  },
  noPhotoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  noPhotoText: {
    color: colors.textMuted,
    flex: 1,
  },
  sectionTitle: {
    color: colors.textPrimary,
  },
  description: {
    color: colors.textSecondary,
  },
  infoCard: {
    gap: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    color: colors.textPrimary,
    flex: 1,
  },
  rewardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  rewardText: {
    color: colors.warningText,
    flex: 1,
  },
  pickupCard: {
    gap: spacing.xs,
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryLight,
  },
  pickupTitle: {
    color: colors.primaryDark,
  },
  reporterCard: {
    gap: spacing.md,
  },
  reporterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: colors.primaryDark,
  },
  reporterMeta: {
    flex: 1,
    gap: 2,
  },
  reporterName: {
    color: colors.textPrimary,
  },
  reporterZone: {
    color: colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  primaryActions: {
    gap: spacing.sm,
  },
  workflowCard: {
    gap: spacing.md,
    padding: spacing.md,
  },
  workflowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  workflowLeft: {
    flex: 1,
    gap: 2,
  },
  workflowTitle: {
    color: colors.textPrimary,
  },
  workflowDesc: {
    color: colors.textSecondary,
  },
  ownerOnlyNote: {
    color: colors.textMuted,
  },
  historyCard: {
    gap: spacing.md,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  historyItemFirst: {
    borderTopWidth: 0,
    paddingTop: 0,
  },
  historyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  historyContent: {
    flex: 1,
    gap: 3,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyStatusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  historyNote: {
    color: colors.textPrimary,
  },
  historyActor: {
    color: colors.textMuted,
  },
  statusOptionsList: {
    gap: spacing.sm,
    maxHeight: 360,
  },
  statusOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  statusOptionTextCol: {
    flex: 1,
    gap: 2,
  },
  statusOptionDesc: {
    color: colors.textSecondary,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionHalf: {
    flex: 1,
  },
  actionConfirm: {
    flex: 1.5,
  },
  matchesStack: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  tipsCard: {
    gap: spacing.md,
  },
  tipItem: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  tipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tipSender: {
    color: colors.textPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: touchTarget.min,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  reasonsList: {
    gap: spacing.sm,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  reasonCardActive: {
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorBg,
  },
  reasonText: {
    color: colors.textPrimary,
    flex: 1,
  },
});
