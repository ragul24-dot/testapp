import { ApproxCoordinates, LostFoundReport, ReportCategory } from './types';

export type FeedStatusFilter = 'all' | 'lost' | 'found' | 'resolved';
export type CategoryFilter = 'all' | ReportCategory;
export type DateRangeFilter = 'all' | 'today' | '7d' | '30d';
export type DistanceFilter = 'all' | '1' | '3' | '5';

export interface FeedFilterCriteria {
  status: FeedStatusFilter;
  category: CategoryFilter;
  dateRange: DateRangeFilter;
  distanceKm: DistanceFilter;
  neighbourhood: string; // 'all' or neighbourhood name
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

export interface ReportWithDistance {
  report: LostFoundReport;
  distanceKm?: number;
}

export function filterAndMeasureReports(
  reports: LostFoundReport[],
  criteria: FeedFilterCriteria,
  userCoords: ApproxCoordinates
): ReportWithDistance[] {
  const query = criteria.searchQuery.trim().toLowerCase();
  const maxDistance =
    criteria.distanceKm === 'all' ? undefined : Number(criteria.distanceKm);

  const results: ReportWithDistance[] = [];

  for (const report of reports) {
    const matchesStatus =
      criteria.status === 'all'
        ? true
        : criteria.status === 'resolved'
          ? report.status === 'resolved'
          : report.type === criteria.status && report.status === 'open';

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

    if (query) {
      const hay = [
        report.title,
        report.description,
        report.neighbourhood,
        report.locationHint,
      ]
        .join(' ')
        .toLowerCase();

      if (!hay.includes(query)) {
        continue;
      }
    }

    results.push({ report, distanceKm });
  }

  return results;
}
