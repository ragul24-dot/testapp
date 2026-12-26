import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { AuthProvider } from '../../features/auth/AuthContext';
import {
  MessagingProvider,
  useMessaging,
} from '../../features/messaging/MessagingContext';
import { findMatchesForReport } from '../../features/reports/matchingEngine';
import {
  ReportsProvider,
  useReports,
} from '../../features/reports/ReportsContext';
import { getLocalIsoDate } from '../../features/reports/reportValidation';
import { SafetyProvider, useSafety } from '../../features/safety/SafetyContext';

function ReportingWorkflowHarness() {
  const {
    reports,
    isLoading,
    savedReportUpdates,
    matchFeedbackByPairKey,
    addReport,
    toggleSaveReport,
    updateReportStatus,
    confirmMatch,
  } = useReports();
  const {
    moderationFlags,
    hiddenReportIds,
    auditHistory,
    submitModerationFlag,
    resolveModerationFlag,
    hideReport,
    blockUser,
    isUserBlocked,
    isReportHidden,
  } = useSafety();
  const { openOrCreateConversationForReport, sendMessage, getMessages } =
    useMessaging();

  const [createdId, setCreatedId] = useState('');
  const [matchedId, setMatchedId] = useState('');
  const [activeConvId, setActiveConvId] = useState('');
  const chatMessageCount = activeConvId ? getMessages(activeConvId).length : 0;

  const visibleReports = reports.filter(
    (r) =>
      !isReportHidden(r.id) && !isUserBlocked(r.reporterId, r.reporterName)
  );
  const createdReport = reports.find((r) => r.id === createdId);
  const matches = createdReport
    ? findMatchesForReport(createdReport, reports)
    : [];

  return (
    <View>
      <Text testID="reports-loading">{isLoading ? 'loading' : 'ready'}</Text>
      <Text testID="visible-count">{visibleReports.length}</Text>
      <Text testID="created-hint">{createdReport?.locationHint ?? ''}</Text>
      <Text testID="created-lat">
        {createdReport?.approxCoordinates?.latitude ?? ''}
      </Text>
      <Text testID="created-status">{createdReport?.status ?? ''}</Text>
      <Text testID="activity-count">
        {createdReport?.activityHistory?.length ?? 0}
      </Text>
      <Text testID="saved-update-status">
        {savedReportUpdates[createdId]?.currentStatus ?? 'none'}
      </Text>
      <Text testID="match-count">{matches.length}</Text>
      <Text testID="match-decision">
        {matches[0]
          ? matchFeedbackByPairKey[matches[0].pairKey]?.decision ?? 'pending'
          : 'none'}
      </Text>
      <Text testID="chat-msg-count">{chatMessageCount}</Text>
      <Text testID="flag-count">{moderationFlags.length}</Text>
      <Text testID="flag-status">{moderationFlags[0]?.status ?? 'none'}</Text>
      <Text testID="hidden-count">{hiddenReportIds.length}</Text>
      <Text testID="audit-count">{auditHistory.length}</Text>

      <Pressable
        testID="btn-add-pair"
        onPress={() => {
          const lost = addReport({
            type: 'lost',
            category: 'wallet',
            title: 'Lost brown leather cardholder',
            description: 'Brown leather cardholder dropped near Maple Bakery.',
            dateOccurred: getLocalIsoDate(0),
            neighbourhood: 'Oakwood Park',
            locationHint: '142 Elm St Apt 4B',
            approxCoordinates: {
              latitude: 37.774987,
              longitude: -122.418881,
              radiusMeters: 250,
            },
            reporterId: 'user_ananya',
            reporterName: 'Ananya Rao',
            contactPreference: 'in_app_message',
            contactHint: '',
            privacySettings: {
              hideExactAddress: true,
              showReporterName: true,
              allowPublicComments: true,
            },
            rewardOffered: false,
            imageUris: [],
          });
          const found = addReport({
            type: 'found',
            category: 'wallet',
            title: 'Found brown leather cardholder by Elm St',
            description: 'Picked up a brown leather cardholder near Elm Bakery.',
            dateOccurred: getLocalIsoDate(0),
            neighbourhood: 'Oakwood Park',
            locationHint: 'Elm St & 4th Ave crosswalk',
            reporterId: 'user_carlos',
            reporterName: 'Carlos Mendez',
            contactPreference: 'in_app_message',
            contactHint: '',
            privacySettings: {
              hideExactAddress: true,
              showReporterName: true,
              allowPublicComments: true,
            },
            rewardOffered: false,
            pickupInstructions: 'Verify cardholder brand via Findora chat.',
            imageUris: [],
          });
          setCreatedId(lost.id);
          setMatchedId(found.id);
        }}
      />

      <Pressable
        testID="btn-save-report"
        onPress={() => {
          if (!createdId) return;
          toggleSaveReport(createdId);
        }}
      />

      <Pressable
        testID="btn-update-status"
        onPress={() => {
          if (!createdId) return;
          updateReportStatus(
            createdId,
            'contacted',
            'Ananya Rao',
            'Started safe chat coordination'
          );
        }}
      />

      <Pressable
        testID="btn-open-chat"
        onPress={() => {
          if (matches[0]) {
            confirmMatch(matches[0].pairKey);
          }
          const found = reports.find((r) => r.id === matchedId);
          if (found) {
            const conv = openOrCreateConversationForReport(found);
            setActiveConvId(conv.id);
          }
        }}
      />

      <Pressable
        testID="btn-send-chat"
        onPress={() => {
          if (!activeConvId) return;
          sendMessage(
            activeConvId,
            'Hi Carlos, I can describe the receipt tucked inside.'
          );
        }}
      />

      <Pressable
        testID="btn-moderate"
        onPress={() => {
          if (!matchedId) return;
          submitModerationFlag({
            targetType: 'report',
            targetId: matchedId,
            targetLabel: 'Suspicious listing',
            reason: 'Spam',
          });
          hideReport(
            matchedId,
            'Found brown leather cardholder by Elm St',
            'Verified policy violation'
          );
          blockUser({ userId: 'user_spam', displayName: 'Spam User' });
        }}
      />

      <Pressable
        testID="btn-resolve-flag"
        onPress={() => {
          if (moderationFlags[0]) {
            resolveModerationFlag(
              moderationFlags[0].id,
              'resolved',
              'Removed offending report'
            );
          }
        }}
      />
    </View>
  );
}

describe('Reporting, Matching, Messaging, and Moderation Integration Tests', () => {
  it('sanitizes private locations, tracks status/saved updates, confirms matches, chats safely, and hides moderated reports', async () => {
    await render(
      <AuthProvider>
        <SafetyProvider>
          <ReportsProvider>
            <MessagingProvider>
              <ReportingWorkflowHarness />
            </MessagingProvider>
          </ReportsProvider>
        </SafetyProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('reports-loading').props.children).toBe(
        'ready'
      );
    });

    const initialCount = Number(
      screen.getByTestId('visible-count').props.children
    );

    await fireEvent.press(screen.getByTestId('btn-add-pair'));
    await waitFor(() => {
      expect(screen.getByTestId('visible-count').props.children).toBe(
        initialCount + 2
      );
    });

    expect(screen.getByTestId('created-hint').props.children).toBe(
      'Near Elm St'
    );
    expect(screen.getByTestId('created-lat').props.children).toBe(37.775);
    expect(screen.getByTestId('match-count').props.children).toBeGreaterThanOrEqual(
      1
    );

    await fireEvent.press(screen.getByTestId('btn-save-report'));
    await fireEvent.press(screen.getByTestId('btn-update-status'));
    await waitFor(() => {
      expect(screen.getByTestId('created-status').props.children).toBe(
        'contacted'
      );
    });
    expect(screen.getByTestId('saved-update-status').props.children).toBe(
      'contacted'
    );
    expect(screen.getByTestId('activity-count').props.children).toBe(2);

    await fireEvent.press(screen.getByTestId('btn-open-chat'));
    await waitFor(() => {
      expect(screen.getByTestId('match-decision').props.children).toBe(
        'confirmed'
      );
    });
    await fireEvent.press(screen.getByTestId('btn-send-chat'));
    await waitFor(() => {
      expect(screen.getByTestId('chat-msg-count').props.children).toBe(1);
    });

    await fireEvent.press(screen.getByTestId('btn-moderate'));
    await waitFor(() => {
      expect(screen.getByTestId('hidden-count').props.children).toBe(1);
    });
    expect(screen.getByTestId('visible-count').props.children).toBe(
      initialCount + 1
    );
    expect(screen.getByTestId('flag-count').props.children).toBeGreaterThanOrEqual(
      1
    );

    await fireEvent.press(screen.getByTestId('btn-resolve-flag'));
    await waitFor(() => {
      expect(screen.getByTestId('flag-status').props.children).toBe(
        'resolved'
      );
    });
    expect(screen.getByTestId('audit-count').props.children).toBeGreaterThanOrEqual(
      2
    );
  });
});
