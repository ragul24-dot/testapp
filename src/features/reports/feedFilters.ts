import { getCategoryMeta } from '../../constants/categories';
import { getLocalIsoDate } from './reportValidation';
import { isActiveReportStatus } from './statusWorkflow';
import {
  ApproxCoordinates,
  LostFoundReport,
  ReportCategory,
  ReportStatus,
} from './types';

export type FeedStatusFilter = 'all' | 'lost' | 'found' | ReportStatus;
export type CategoryFilter = 'all' | ReportCategory;
export type DateRangeFilter = 'all' | 'today' | '7d' | '30d';
export type DistanceFilter = 'all' | '1' | '3' | '5';
export type SortOption = 'newest' | 'oldest' | 'nearest' | 'reward_first';

export const SORT_OPTION_LABELS: Record<SortOption, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  nearest: 'Nearest first',
  reward_first: 'Reward first',
};

export interface FeedFilterCriteria {
  status: FeedStatusFilter;
  category: CategoryFilter;
  dateRange: DateRangeFilter;
  distanceKm: DistanceFilter;
  neighbourhood: string; // 'all' or neighbourhood name
  sortBy: SortOption;
  searchQuery: string;
}

export const DEFAULT_REFERENCE_COORDS: ApproxCoordinates = {
  latitude: 37.775,
  longitude: -122.418,
  radiusMeters: 250,
};

export const NEIGHBOURHOOD_REFERENCE_COORDS: Record<string, ApproxCoordinates> = {
  'Oakwood Park': { latitude: 37.775, longitude: -122.418, radiusMeters: 250 },
  'Maple Grove': { latitude: 37.771, longitude: -122.421, radiusMeters: 250 },
  'Cedar Lane': { latitude: 37.772, longitude: -122.412, radiusMeters: 250 },
  'Willow Creek': { latitude: 37.786, longitude: -122.404, radiusMeters: 250 },
};

export function getReferenceCoordsForNeighbourhood(
  neighbourhood?: string
): ApproxCoordinates {
  if (neighbourhood && NEIGHBOURHOOD_REFERENCE_COORDS[neighbourhood]) {
    return NEIGHBOURHOOD_REFERENCE_COORDS[neighbourhood];
  }
  return DEFAULT_REFERENCE_COORDS;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function calculateDistanceKm(
  a?: ApproxCoordinates,
  b?: ApproxCoordinates
): number | undefined {
  if (!a || !b) {
    return undefined;
  }

  const earthRadiusKm = 6371;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLon = Math.sin(dLon / 2);

  const h =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLon * sinHalfLon;

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return earthRadiusKm * c;
}

export function formatDistanceLabel(distanceKm?: number): string | undefined {
  if (typeof distanceKm !== 'number' || Number.isNaN(distanceKm)) {
    return undefined;
  }
  if (distanceKm < 1) {
    const meters = Math.max(50, Math.round((distanceKm * 1000) / 50) * 50);
    return `${meters} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

function matchesDateRange(
  report: LostFoundReport,
  range: DateRangeFilter
): boolean {
  if (range === 'all') {
    return true;
  }

  const referenceMs = new Date(
    report.dateOccurred ? `${report.dateOccurred}T12:00:00` : report.reportedAt
  ).getTime();
  if (Number.isNaN(referenceMs)) {
    return true;
  }

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();

  if (range === 'today') {
    return referenceMs >= startOfToday;
  }

  const days = range === '7d' ? 7 : 30;
  const cutoff = startOfToday - (days - 1) * 24 * 60 * 60 * 1000;
  return referenceMs >= cutoff;
}

function buildSearchableText(report: LostFoundReport): string {
  const categoryMeta = getCategoryMeta(report.category);
  const todayIso = getLocalIsoDate(0);
  const yesterdayIso = getLocalIsoDate(-1);

  const dateAliases: string[] = [report.dateOccurred];
  if (report.dateOccurred === todayIso) {
    dateAliases.push('today');
  } else if (report.dateOccurred === yesterdayIso) {
    dateAliases.push('yesterday');
  }

  if (report.dateOccurred) {
    const parsed = new Date(`${report.dateOccurred}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      dateAliases.push(
        parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      );
      dateAliases.push(
        parsed.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
      );
    }
  }

  return [
    report.title,
    report.type,
    report.status,
    report.category,
    categoryMeta.label,
    report.description,
    report.neighbourhood,
    report.locationHint,
    report.timeOfDay ?? '',
    report.rewardAmount ?? '',
    report.pickupInstructions ?? '',
    ...dateAliases,
  ]
    .join(' ')
    .toLowerCase();
}

export interface ReportWithDistance {
  report: LostFoundReport;
  distanceKm?: number;
}

export function filterAndMeasureReports(
  reports: LostFoundReport[],
  criteria: FeedFilterCriteria,
  userCoords: ApproxCoordinates
): ReportWithDistance[] {
  const tokens = criteria.searchQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const maxDistance =
    criteria.distanceKm === 'all' ? undefined : Number(criteria.distanceKm);

  const results: ReportWithDistance[] = [];

  for (const report of reports) {
    const matchesStatus =
      criteria.status === 'all'
        ? true
        : criteria.status === 'lost' || criteria.status === 'found'
          ? report.type === criteria.status && isActiveReportStatus(report.status)
          : report.status === criteria.status;

    if (!matchesStatus) {
      continue;
    }

    if (
      criteria.category !== 'all' &&
      report.category !== criteria.category
    ) {
      continue;
    }

    if (
      criteria.neighbourhood !== 'all' &&
      report.neighbourhood.toLowerCase() !== criteria.neighbourhood.toLowerCase()
    ) {
      continue;
    }

    if (!matchesDateRange(report, criteria.dateRange)) {
      continue;
    }

    const reportCoords =
      report.approxCoordinates ??
      NEIGHBOURHOOD_REFERENCE_COORDS[report.neighbourhood];
    const distanceKm = calculateDistanceKm(userCoords, reportCoords);

    if (
      typeof maxDistance === 'number' &&
      typeof distanceKm === 'number' &&
      distanceKm > maxDistance
    ) {
      continue;
    }

    if (tokens.length > 0) {
      const searchable = buildSearchableText(report);
      const allMatched = tokens.every((token) => searchable.includes(token));
      if (!allMatched) {
        continue;
      }
    }

    results.push({ report, distanceKm });
  }

  results.sort((a, b) => {
    switch (criteria.sortBy) {
      case 'oldest':
        return (
          new Date(a.report.reportedAt).getTime() -
          new Date(b.report.reportedAt).getTime()
        );
      case 'nearest': {
        const distA = a.distanceKm ?? Number.MAX_SAFE_INTEGER;
        const distB = b.distanceKm ?? Number.MAX_SAFE_INTEGER;
        if (distA !== distB) {
          return distA - distB;
        }
        return (
          new Date(b.report.reportedAt).getTime() -
          new Date(a.report.reportedAt).getTime()
        );
      }
      case 'reward_first': {
        const rewardDiff =
          Number(Boolean(b.report.rewardOffered)) -
          Number(Boolean(a.report.rewardOffered));
        if (rewardDiff !== 0) {
          return rewardDiff;
        }
        return (
          new Date(b.report.reportedAt).getTime() -
          new Date(a.report.reportedAt).getTime()
        );
      }
      case 'newest':
      default:
        return (
          new Date(b.report.reportedAt).getTime() -
          new Date(a.report.reportedAt).getTime()
        );
    }
  });

  return results;
}
