import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  fuzzCoordinates,
  sanitizePublicLocationHint,
} from './locationService';
import { INITIAL_REPORTS } from './mockReports';
import { CreateReportInput, LostFoundReport } from './types';

interface ReportsContextValue {
  reports: LostFoundReport[];
  isLoading: boolean;
  feedError: string | null;
  refreshFeed: () => Promise<void>;
  retryFeed: () => Promise<void>;
  addReport: (input: CreateReportInput) => LostFoundReport;
  toggleResolveReport: (id: string) => void;
  getReportById: (id: string) => LostFoundReport | undefined;
}

const ReportsContext = createContext<ReportsContextValue | undefined>(undefined);

export function ReportsProvider({ children }: { children: React.ReactNode }) {
  const [reports, setReports] = useState<LostFoundReport[]>([]);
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
  }, [loadReports]);

  const value = useMemo<ReportsContextValue>(
    () => ({
      reports,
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
      getReportById: (id: string) => reports.find((report) => report.id === id),
    }),
    [reports, isLoading, feedError, loadReports]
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
