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
import { INITIAL_REPORTS } from './mockReports';
import {
  AbuseReason,
  CreateReportInput,
  LostFoundReport,
  ReportTip,
} from './types';

const SAVED_REPORTS_KEY = 'findora_saved_reports_v1';

interface ReportsContextValue {
  reports: LostFoundReport[];
  savedReportIds: string[];
  tipsByReportId: Record<string, ReportTip[]>;
  flaggedReportIds: Record<string, AbuseReason>;
  isLoading: boolean;
  feedError: string | null;
  refreshFeed: () => Promise<void>;
  retryFeed: () => Promise<void>;
  addReport: (input: CreateReportInput) => LostFoundReport;
  toggleResolveReport: (id: string) => void;
  toggleSaveReport: (id: string) => void;
  isReportSaved: (id: string) => boolean;
  addReportTip: (reportId: string, senderName: string, message: string) => void;
  flagReport: (reportId: string, reason: AbuseReason) => void;
  getReportById: (id: string) => LostFoundReport | undefined;
}

const ReportsContext = createContext<ReportsContextValue | undefined>(undefined);

export function ReportsProvider({ children }: { children: React.ReactNode }) {
  const [reports, setReports] = useState<LostFoundReport[]>([]);
  const [savedReportIds, setSavedReportIds] = useState<string[]>([]);
  const [tipsByReportId, setTipsByReportId] = useState<
    Record<string, ReportTip[]>
  >({});
  const [flaggedReportIds, setFlaggedReportIds] = useState<
    Record<string, AbuseReason>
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

  useEffect(() => {
    void loadReports();
    (async () => {
      try {
        const rawSaved = await AsyncStorage.getItem(SAVED_REPORTS_KEY);
        if (rawSaved) {
          const parsed = JSON.parse(rawSaved) as string[];
          if (Array.isArray(parsed)) {
            setSavedReportIds(parsed);
          }
        }
      } catch {
        // Ignore non-fatal saved-list read error
      }
    })();
  }, [loadReports]);

  const toggleSaveReport = useCallback((id: string) => {
    setSavedReportIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
      void AsyncStorage.setItem(SAVED_REPORTS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const addReportTip = useCallback(
    (reportId: string, senderName: string, message: string) => {
      const tip: ReportTip = {
        id: `tip_${Date.now()}`,
        reportId,
        senderName: senderName.trim() || 'Neighbour',
        message: message.trim(),
        createdAt: new Date().toISOString(),
      };
      setTipsByReportId((prev) => ({
        ...prev,
        [reportId]: [tip, ...(prev[reportId] ?? [])],
      }));
    },
    []
  );

  const flagReport = useCallback((reportId: string, reason: AbuseReason) => {
    setFlaggedReportIds((prev) => ({
      ...prev,
      [reportId]: reason,
    }));
  }, []);

  const value = useMemo<ReportsContextValue>(
    () => ({
      reports,
      savedReportIds,
      tipsByReportId,
      flaggedReportIds,
      isLoading,
      feedError,
      refreshFeed: loadReports,
      retryFeed: loadReports,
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

        const newReport: LostFoundReport = {
          ...input,
          locationHint: safeLocationHint || 'Nearby neighbourhood area',
          approxCoordinates: safeCoords,
          privacySettings: {
            ...input.privacySettings,
            hideExactAddress,
          },
          id: `rep-${Date.now()}`,
          status: 'open',
          reportedAt: new Date().toISOString(),
        };
        setReports((prev) => [newReport, ...prev]);
        return newReport;
      },
      toggleResolveReport: (id: string) => {
        setReports((prev) =>
          prev.map((report) =>
            report.id === id
              ? {
                  ...report,
                  status: report.status === 'open' ? 'resolved' : 'open',
                }
              : report
          )
        );
      },
      toggleSaveReport,
      isReportSaved: (id: string) => savedReportIds.includes(id),
      addReportTip,
      flagReport,
      getReportById: (id: string) => reports.find((report) => report.id === id),
    }),
    [
      reports,
      savedReportIds,
      tipsByReportId,
      flaggedReportIds,
      isLoading,
      feedError,
      loadReports,
      toggleSaveReport,
      addReportTip,
      flagReport,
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
