import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fuzzCoordinates,
  sanitizePublicLocationHint,
} from './locationService';
import { MatchFeedbackEntry } from './matchingEngine';
import { INITIAL_REPORTS } from './mockReports';
import { REPORT_STATUS_META } from './statusWorkflow';
import {
  AbuseReason,
  CreateReportInput,
  LostFoundReport,
  ReportActivityEntry,
  ReportStatus,
  ReportTip,
} from './types';

const SAVED_REPORTS_KEY = 'findora_saved_reports_v1';
const SAVED_UPDATES_KEY = 'findora_saved_updates_v1';
const MATCH_FEEDBACK_KEY = 'findora_match_feedback_v1';

export interface SavedReportStatusUpdate {
  reportId: string;
  previousStatus: ReportStatus;
  currentStatus: ReportStatus;
  updatedAt: string;
}

interface ReportsContextValue {
  reports: LostFoundReport[];
  savedReportIds: string[];
  savedReportUpdates: Record<string, SavedReportStatusUpdate>;
  savedReportsLoading: boolean;
  savedReportsError: string | null;
  isLoading: boolean;
  feedError: string | null;
  refreshFeed: () => Promise<void>;
  retryFeed: () => Promise<void>;
  refreshSavedReports: () => Promise<void>;
  retrySavedReports: () => Promise<void>;
  addReport: (input: CreateReportInput) => LostFoundReport;
  updateReportStatus: (
    id: string,
    nextStatus: ReportStatus,
    actorName: string,
    note?: string
  ) => void;
  recordReportActivity: (id: string, actorName: string, note: string) => void;
  toggleSaveReport: (id: string) => void;
  acknowledgeSavedUpdate: (id: string) => void;
  isReportSaved: (id: string) => boolean;
  tipsByReportId: Record<string, ReportTip[]>;
  flaggedReportIds: Record<string, AbuseReason>;
  matchFeedbackByPairKey: Record<string, MatchFeedbackEntry>;
  addReportTip: (reportId: string, senderName: string, message: string) => void;
  flagReport: (reportId: string, reason: AbuseReason) => void;
  confirmMatch: (pairKey: string) => void;
  dismissMatch: (pairKey: string) => void;
  reportIncorrectMatch: (pairKey: string, reason?: string) => void;
  getReportById: (id: string) => LostFoundReport | undefined;
}

const ReportsContext = createContext<ReportsContextValue | undefined>(undefined);

export function ReportsProvider({ children }: { children: React.ReactNode }) {
  const [reports, setReports] = useState<LostFoundReport[]>([]);
  const [savedReportIds, setSavedReportIds] = useState<string[]>([]);
  const [savedReportUpdates, setSavedReportUpdates] = useState<
    Record<string, SavedReportStatusUpdate>
  >({});
  const [savedReportsLoading, setSavedReportsLoading] = useState(true);
  const [savedReportsError, setSavedReportsError] = useState<string | null>(
    null
  );

  const [tipsByReportId, setTipsByReportId] = useState<
    Record<string, ReportTip[]>
  >({});
  const [flaggedReportIds, setFlaggedReportIds] = useState<
    Record<string, AbuseReason>
  >({});
  const [matchFeedbackByPairKey, setMatchFeedbackByPairKey] = useState<
    Record<string, MatchFeedbackEntry>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setFeedError(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, 450));
      setReports((prev) => (prev.length > 0 ? prev : INITIAL_REPORTS));
    } catch {
      setFeedError('Could not load nearby neighbourhood reports.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadSavedReports = useCallback(async () => {
    setSavedReportsLoading(true);
    setSavedReportsError(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      const [rawSaved, rawUpdates, rawMatchFeedback] = await Promise.all([
        AsyncStorage.getItem(SAVED_REPORTS_KEY),
        AsyncStorage.getItem(SAVED_UPDATES_KEY),
        AsyncStorage.getItem(MATCH_FEEDBACK_KEY),
      ]);

      if (rawSaved) {
        const parsed = JSON.parse(rawSaved) as string[];
        if (Array.isArray(parsed)) {
          setSavedReportIds(parsed);
        }
      }

      if (rawUpdates) {
        const parsedUpdates = JSON.parse(rawUpdates) as Record<
          string,
          SavedReportStatusUpdate
        >;
        if (parsedUpdates && typeof parsedUpdates === 'object') {
          setSavedReportUpdates(parsedUpdates);
        }
      }

      if (rawMatchFeedback) {
        const parsedFeedback = JSON.parse(rawMatchFeedback) as Record<
          string,
          MatchFeedbackEntry
        >;
        if (parsedFeedback && typeof parsedFeedback === 'object') {
          setMatchFeedbackByPairKey(parsedFeedback);
        }
      }
    } catch {
      setSavedReportsError(
        'Could not load your saved reports. Please try again.'
      );
    } finally {
      setSavedReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
    void loadSavedReports();
  }, [loadReports, loadSavedReports]);

  const toggleSaveReport = useCallback((id: string) => {
    setSavedReportIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
      void AsyncStorage.setItem(SAVED_REPORTS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const acknowledgeSavedUpdate = useCallback((id: string) => {
    setSavedReportUpdates((prev) => {
      if (!prev[id]) {
        return prev;
      }
      const next = { ...prev };
      delete next[id];
      void AsyncStorage.setItem(SAVED_UPDATES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const updateReportStatus = useCallback(
    (
      id: string,
      nextStatus: ReportStatus,
      actorName: string,
      note?: string
    ) => {
      setReports((prev) =>
        prev.map((report) => {
          if (report.id !== id) {
            return report;
          }

          const nowIso = new Date().toISOString();
          const statusLabel = REPORT_STATUS_META[nextStatus].label;
          const entry: ReportActivityEntry = {
            id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            reportId: id,
            fromStatus: report.status,
            toStatus: nextStatus,
            actorName: actorName.trim() || 'Report Owner',
            note: note?.trim() || `Status updated to ${statusLabel}`,
            createdAt: nowIso,
          };

          if (savedReportIds.includes(id) && report.status !== nextStatus) {
            const updateEntry: SavedReportStatusUpdate = {
              reportId: id,
              previousStatus: report.status,
              currentStatus: nextStatus,
              updatedAt: nowIso,
            };
            setSavedReportUpdates((prevUpdates) => {
              const nextUpdates = { ...prevUpdates, [id]: updateEntry };
              void AsyncStorage.setItem(
                SAVED_UPDATES_KEY,
                JSON.stringify(nextUpdates)
              );
              return nextUpdates;
            });
          }

          return {
            ...report,
            status: nextStatus,
            activityHistory: [entry, ...report.activityHistory],
          };
        })
      );
    },
    [savedReportIds]
  );

  const recordReportActivity = useCallback(
    (id: string, actorName: string, note: string) => {
      setReports((prev) =>
        prev.map((report) => {
          if (report.id !== id) {
            return report;
          }
          const entry: ReportActivityEntry = {
            id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            reportId: id,
            toStatus: report.status,
            actorName: actorName.trim() || 'Neighbour',
            note: note.trim(),
            createdAt: new Date().toISOString(),
          };
          return {
            ...report,
            activityHistory: [entry, ...report.activityHistory],
          };
        })
      );
    },
    []
  );

  const addReportTip = useCallback(
    (reportId: string, senderName: string, message: string) => {
      const cleanSender = senderName.trim() || 'Neighbour';
      const cleanMsg = message.trim();
      const tip: ReportTip = {
        id: `tip_${Date.now()}`,
        reportId,
        senderName: cleanSender,
        message: cleanMsg,
        createdAt: new Date().toISOString(),
      };
      setTipsByReportId((prev) => ({
        ...prev,
        [reportId]: [tip, ...(prev[reportId] ?? [])],
      }));
      recordReportActivity(
        reportId,
        cleanSender,
        `Shared a community tip: "${cleanMsg.slice(0, 60)}${cleanMsg.length > 60 ? '...' : ''}"`
      );
    },
    [recordReportActivity]
  );

  const flagReport = useCallback((reportId: string, reason: AbuseReason) => {
    setFlaggedReportIds((prev) => ({
      ...prev,
      [reportId]: reason,
    }));
  }, []);

  const recordMatchDecision = useCallback(
    (
      pairKey: string,
      decision: MatchFeedbackEntry['decision'],
      incorrectReason?: string
    ) => {
      const entry: MatchFeedbackEntry = {
        pairKey,
        decision,
        incorrectReason,
        updatedAt: new Date().toISOString(),
      };
      setMatchFeedbackByPairKey((prev) => {
        const next = { ...prev, [pairKey]: entry };
        void AsyncStorage.setItem(MATCH_FEEDBACK_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const confirmMatch = useCallback(
    (pairKey: string) => recordMatchDecision(pairKey, 'confirmed'),
    [recordMatchDecision]
  );

  const dismissMatch = useCallback(
    (pairKey: string) => recordMatchDecision(pairKey, 'dismissed'),
    [recordMatchDecision]
  );

  const reportIncorrectMatch = useCallback(
    (pairKey: string, reason?: string) =>
      recordMatchDecision(pairKey, 'incorrect', reason),
    [recordMatchDecision]
  );

  const value = useMemo<ReportsContextValue>(
    () => ({
      reports,
      savedReportIds,
      savedReportUpdates,
      savedReportsLoading,
      savedReportsError,
      isLoading,
      feedError,
      refreshFeed: loadReports,
      retryFeed: loadReports,
      refreshSavedReports: loadSavedReports,
      retrySavedReports: loadSavedReports,
      addReport: (input: CreateReportInput) => {
        const hideExactAddress = input.privacySettings?.hideExactAddress ?? true;
        const safeLocationHint = sanitizePublicLocationHint(
          input.locationHint,
          hideExactAddress
        );
        const safeCoords = input.approxCoordinates
          ? fuzzCoordinates(
              input.approxCoordinates.latitude,
              input.approxCoordinates.longitude,
              input.approxCoordinates.radiusMeters
            )
          : undefined;

        const nowIso = new Date().toISOString();
        const uniqueSuffix = Math.random().toString(36).slice(2, 6);
        const reportId = `rep-${Date.now()}-${uniqueSuffix}`;
        const createdEntry: ReportActivityEntry = {
          id: `act_${Date.now()}_${uniqueSuffix}`,
          reportId,
          toStatus: 'open',
          actorName: input.reporterName || 'Report Owner',
          note: 'Report published to neighbourhood feed',
          createdAt: nowIso,
        };

        const newReport: LostFoundReport = {
          ...input,
          locationHint: safeLocationHint || 'Nearby neighbourhood area',
          approxCoordinates: safeCoords,
          privacySettings: {
            ...input.privacySettings,
            hideExactAddress,
          },
          id: reportId,
          status: 'open',
          reportedAt: nowIso,
          activityHistory: [createdEntry],
        };
        setReports((prev) => [newReport, ...prev]);
        return newReport;
      },
      updateReportStatus,
      recordReportActivity,
      toggleSaveReport,
      acknowledgeSavedUpdate,
      isReportSaved: (id: string) => savedReportIds.includes(id),
      tipsByReportId,
      flaggedReportIds,
      matchFeedbackByPairKey,
      addReportTip,
      flagReport,
      confirmMatch,
      dismissMatch,
      reportIncorrectMatch,
      getReportById: (id: string) => reports.find((report) => report.id === id),
    }),
    [
      reports,
      savedReportIds,
      savedReportUpdates,
      savedReportsLoading,
      savedReportsError,
      isLoading,
      feedError,
      loadReports,
      loadSavedReports,
      updateReportStatus,
      recordReportActivity,
      toggleSaveReport,
      acknowledgeSavedUpdate,
      tipsByReportId,
      flaggedReportIds,
      matchFeedbackByPairKey,
      addReportTip,
      flagReport,
      confirmMatch,
      dismissMatch,
      reportIncorrectMatch,
    ]
  );

  return (
    <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>
  );
}

export function useReports(): ReportsContextValue {
  const context = useContext(ReportsContext);
  if (!context) {
    throw new Error('useReports must be used within a ReportsProvider');
  }
  return context;
}
