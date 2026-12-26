import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  MatchDecision,
  MatchSuggestion,
} from '../features/reports/matchingEngine';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

const INCORRECT_REASONS = [
  'Different item type or brand',
  'Colour or size does not match',
  'Location or date is unrelated',
];

interface MatchSuggestionCardProps {
  suggestion: MatchSuggestion;
  decision?: MatchDecision;
  showSourceContext?: boolean;
  onOpenCandidate: () => void;
  onOpenSource?: () => void;
  onConfirm: () => void;
  onDismiss: () => void;
  onReportIncorrect: (reason: string) => void;
  onMessage?: () => void;
}

export function MatchSuggestionCard({
  suggestion,
  decision,
  showSourceContext = false,
  onOpenCandidate,
  onOpenSource,
  onConfirm,
  onDismiss,
  onReportIncorrect,
  onMessage,
}: MatchSuggestionCardProps) {
  const [isIncorrectModalOpen, setIsIncorrectModalOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState(INCORRECT_REASONS[0]);

  const { candidateReport, sourceReport, score, confidenceTier, confidenceLabel, reasons } =
    suggestion;

  const badgeColors =
    confidenceTier === 'high'
      ? { bg: colors.foundBg, border: colors.foundBorder, text: colors.foundText }
      : confidenceTier === 'possible'
        ? { bg: colors.infoBg, border: colors.infoBorder, text: colors.infoText }
        : {
            bg: colors.warningBg,
            border: colors.warningBorder,
            text: colors.warningText,
          };

  return (
    <Card variant="elevated" style={styles.card}>
      <View style={styles.topRow}>
        <View
          style={[
            styles.confidencePill,
            { backgroundColor: badgeColors.bg, borderColor: badgeColors.border },
          ]}
        >
          <AppIcon name="sparkles" size="xs" color={badgeColors.text} />
          <Text
            style={[
              typography.caption,
              styles.confidenceText,
              { color: badgeColors.text },
            ]}
          >
            {confidenceLabel} (~{score}%)
          </Text>
        </View>

        {decision === 'confirmed' ? (
          <View style={styles.confirmedBadge}>
            <AppIcon
              name="checkmark-circle"
              size="xs"
              color={colors.foundText}
            />
            <Text style={[typography.caption, styles.confirmedText]}>
              Confirmed
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={[typography.caption, styles.cautionText]}>
        Suggested from shared traits — always verify a private detail before
        handoff.
      </Text>

      {showSourceContext ? (
        <Pressable
          onPress={onOpenSource}
          style={styles.pairSourceBox}
          accessibilityRole="button"
        >
          <StatusBadge type={sourceReport.type} status={sourceReport.status} />
          <Text
            style={[typography.caption, styles.pairSourceTitle]}
            numberOfLines={1}
          >
            {sourceReport.title}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={onOpenCandidate}
        style={styles.candidateBox}
        accessibilityRole="button"
        accessibilityLabel={`Open matched report: ${candidateReport.title}`}
      >
        <View style={styles.candidateHeader}>
          <StatusBadge
            type={candidateReport.type}
            status={candidateReport.status}
          />
          <Text style={[typography.caption, styles.dateText]}>
            {candidateReport.dateOccurred}
          </Text>
        </View>

        <Text style={[typography.cardTitle, styles.candidateTitle]}>
          {candidateReport.title}
        </Text>
        <Text
          style={[typography.body, styles.candidateDesc]}
          numberOfLines={2}
        >
          {candidateReport.description}
        </Text>
        <View style={styles.locationRow}>
          <AppIcon
            name="location-outline"
            size="xs"
            color={colors.textMuted}
          />
          <Text style={[typography.caption, styles.locationText]} numberOfLines={1}>
            {candidateReport.neighbourhood} · {candidateReport.locationHint}
          </Text>
        </View>
      </Pressable>

      <View style={styles.reasonsWrap}>
        {reasons.map((reason) => (
          <View key={reason} style={styles.reasonChip}>
            <Text style={[typography.caption, styles.reasonText]}>
              {reason}
            </Text>
          </View>
        ))}
      </View>

      {decision === 'confirmed' ? (
        <View style={styles.actionsRow}>
          <View style={styles.actionFlex}>
            <Button
              label="Message Neighbour"
              leftIcon="chatbubbles-outline"
              size="sm"
              onPress={onMessage ?? onOpenCandidate}
            />
          </View>
          <View style={styles.actionAuto}>
            <Button
              label="View Report"
              variant="outline"
              size="sm"
              onPress={onOpenCandidate}
            />
          </View>
        </View>
      ) : (
        <View style={styles.actionsColumn}>
          <View style={styles.actionsRow}>
            <View style={styles.actionFlex}>
              <Button
                label="Confirm Match"
                leftIcon="checkmark-circle-outline"
                size="sm"
                onPress={onConfirm}
              />
            </View>
            <View style={styles.actionAuto}>
              <Button
                label="Dismiss"
                variant="outline"
                size="sm"
                onPress={onDismiss}
              />
            </View>
          </View>

          <Button
            label="Report Incorrect Match"
            leftIcon="alert-circle-outline"
            variant="ghost"
            size="sm"
            onPress={() => setIsIncorrectModalOpen(true)}
          />
        </View>
      )}

      <Modal
        visible={isIncorrectModalOpen}
        transparent
        animationType="slide"
        accessibilityViewIsModal
        onRequestClose={() => setIsIncorrectModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text
                accessibilityRole="header"
                style={[typography.sectionTitle, styles.modalTitle]}
              >
                Why is this match incorrect?
              </Text>
              <Pressable
                onPress={() => setIsIncorrectModalOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close incorrect match dialog"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.modalReasons}>
              {INCORRECT_REASONS.map((reason) => {
                const active = selectedReason === reason;
                return (
                  <Pressable
                    key={reason}
                    onPress={() => setSelectedReason(reason)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={reason}
                    style={[
                      styles.modalReasonRow,
                      active && styles.modalReasonActive,
                    ]}
                  >
                    <AppIcon
                      name={
                        active ? 'radio-button-on' : 'radio-button-off-outline'
                      }
                      size="sm"
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <Text style={[typography.body, styles.modalReasonText]}>
                      {reason}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.actionsRow}>
              <View style={styles.actionAuto}>
                <Button
                  label="Cancel"
                  variant="outline"
                  onPress={() => setIsIncorrectModalOpen(false)}
                />
              </View>
              <View style={styles.actionFlex}>
                <Button
                  label="Submit Feedback"
                  onPress={() => {
                    setIsIncorrectModalOpen(false);
                    onReportIncorrect(selectedReason);
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  confidencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  confidenceText: {
    fontWeight: '700',
  },
  confirmedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.foundBg,
  },
  confirmedText: {
    color: colors.foundText,
    fontWeight: '700',
  },
  cautionText: {
    color: colors.textMuted,
  },
  pairSourceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  pairSourceTitle: {
    color: colors.textSecondary,
    fontWeight: '600',
    flex: 1,
  },
  candidateBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.background,
    gap: spacing.xs,
  },
  candidateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    color: colors.textMuted,
  },
  candidateTitle: {
    color: colors.textPrimary,
  },
  candidateDesc: {
    color: colors.textSecondary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  locationText: {
    color: colors.textMuted,
    flex: 1,
  },
  reasonsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  reasonChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  reasonText: {
    color: colors.primaryDark,
    fontWeight: '600',
    fontSize: 11,
  },
  actionsColumn: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionFlex: {
    flex: 1.4,
  },
  actionAuto: {
    flex: 1,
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
  modalTitle: {
    color: colors.textPrimary,
  },
  modalReasons: {
    gap: spacing.sm,
  },
  modalReasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  modalReasonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  modalReasonText: {
    color: colors.textPrimary,
    flex: 1,
  },
});
