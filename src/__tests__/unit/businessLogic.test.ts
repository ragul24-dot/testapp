import {
  calculateDistanceKm,
  DEFAULT_REFERENCE_COORDS,
  FeedFilterCriteria,
  filterAndMeasureReports,
  formatDistanceLabel,
} from '../../features/reports/feedFilters';
import {
  fuzzCoordinates,
  hasExactAddressPattern,
  mapPointToCoordinates,
  sanitizePublicLocationHint,
} from '../../features/reports/locationService';
import {
  evaluateMatchPair,
  findAllMatchSuggestions,
  findMatchesForReport,
} from '../../features/reports/matchingEngine';
import { getLocalIsoDate } from '../../features/reports/reportValidation';
import {
  isActiveReportStatus,
  isReportOwnedByUser,
  REPORT_STATUS_OPTIONS,
} from '../../features/reports/statusWorkflow';
import { LostFoundReport } from '../../features/reports/types';

function makeReport(overrides: Partial<LostFoundReport> = {}): LostFoundReport {
  return {
    id: 'rep_1',
    type: 'lost',
    category: 'keys',
    title: 'Silver house keys with teal lanyard',
    description: 'Three silver house keys on a teal cloth lanyard near bakery.',
    dateOccurred: getLocalIsoDate(0),
    neighbourhood: 'Oakwood Park',
    locationHint: 'Near Elm St & 4th Ave Bakery',
    approxCoordinates: {
      latitude: 37.775,
      longitude: -122.418,
      radiusMeters: 250,
    },
    reportedAt: new Date().toISOString(),
    reporterId: 'user_1',
    reporterName: 'Ananya Rao',
    status: 'open',
    contactPreference: 'in_app_message',
    contactHint: '',
    rewardOffered: false,
    privacySettings: {
      hideExactAddress: true,
      showReporterName: true,
      allowPublicComments: true,
    },
    activityHistory: [],
    imageUris: [],
    ...overrides,
  };
}

describe('Location Privacy & Distance Unit Tests', () => {
  it('strips exact street numbers and apartment units from public hints', () => {
    expect(hasExactAddressPattern('142 Elm St Apt 4B')).toBe(true);
    const sanitized = sanitizePublicLocationHint('142 Elm St Apt 4B', true);
    expect(sanitized).not.toContain('142');
    expect(sanitized).not.toContain('Apt');
    expect(sanitized).toBe('Near Elm St');
  });

  it('fuzzes GPS coordinates to 3 decimals and calculates readable distance labels', () => {
    const fuzzed = fuzzCoordinates(37.774929, -122.419416);
    expect(fuzzed).toEqual({
      latitude: 37.775,
      longitude: -122.419,
      radiusMeters: 250,
    });

    const mapped = mapPointToCoordinates(50, 50);
    expect(mapped.radiusMeters).toBe(250);

    expect(formatDistanceLabel(0.42)).toBe('400 m away');
    expect(formatDistanceLabel(2.34)).toBe('2.3 km away');
    expect(
      calculateDistanceKm(DEFAULT_REFERENCE_COORDS, DEFAULT_REFERENCE_COORDS)
    ).toBe(0);
  });
});

describe('Feed Filtering, Sorting, and Search Unit Tests', () => {
  const reports: LostFoundReport[] = [
    makeReport({
      id: 'rep_lost_keys',
      type: 'lost',
      category: 'keys',
      title: 'Lost brass house keys',
      rewardOffered: true,
      rewardAmount: '$25',
      reportedAt: '2026-12-26T09:00:00.000Z',
    }),
    makeReport({
      id: 'rep_found_bike',
      type: 'found',
      category: 'other',
      title: 'Found blue commuter bicycle',
      neighbourhood: 'Willow Creek',
      approxCoordinates: {
        latitude: 37.786,
        longitude: -122.404,
        radiusMeters: 250,
      },
      reportedAt: '2026-12-26T11:00:00.000Z',
    }),
    makeReport({
      id: 'rep_recovered_wallet',
      type: 'lost',
      category: 'wallet',
      title: 'Recovered brown wallet',
      status: 'recovered',
      reportedAt: '2026-12-25T10:00:00.000Z',
    }),
  ];

  const baseCriteria: FeedFilterCriteria = {
    status: 'all',
    category: 'all',
    dateRange: 'all',
    distanceKm: 'all',
    neighbourhood: 'all',
    sortBy: 'newest',
    searchQuery: '',
  };

  it('filters by status, category, neighbourhood, search tokens, and distance', () => {
    const activeLost = filterAndMeasureReports(
      reports,
      { ...baseCriteria, status: 'lost' },
      DEFAULT_REFERENCE_COORDS
    );
    // Excludes 'recovered' when filtering specifically for 'lost' active reports
    expect(activeLost.map((r) => r.report.id)).toEqual(['rep_lost_keys']);

    const keywordHit = filterAndMeasureReports(
      reports,
      { ...baseCriteria, searchQuery: 'blue bicycle' },
      DEFAULT_REFERENCE_COORDS
    );
    expect(keywordHit.map((r) => r.report.id)).toEqual(['rep_found_bike']);

    const within1Km = filterAndMeasureReports(
      reports,
      { ...baseCriteria, distanceKm: '1' },
      DEFAULT_REFERENCE_COORDS
    );
    expect(within1Km.map((r) => r.report.id)).not.toContain(
      'rep_found_bike'
    );
  });

  it('sorts reports by reward_first and nearest', () => {
    const rewardSorted = filterAndMeasureReports(
      reports,
      { ...baseCriteria, sortBy: 'reward_first' },
      DEFAULT_REFERENCE_COORDS
    );
    expect(rewardSorted[0].report.id).toBe('rep_lost_keys');

    const nearestSorted = filterAndMeasureReports(
      reports,
      { ...baseCriteria, sortBy: 'nearest' },
      DEFAULT_REFERENCE_COORDS
    );
    expect(nearestSorted[nearestSorted.length - 1].report.id).toBe(
      'rep_found_bike'
    );
  });
});

describe('Smart Matching Engine & Status Workflow Unit Tests', () => {
  it('scores strong lost/found matches and rejects non-complementary pairs', () => {
    const lostWallet = makeReport({
      id: 'lost_wallet',
      type: 'lost',
      category: 'wallet',
      title: 'Lost brown leather bifold wallet',
      description: 'Brown leather wallet with brass snap near Elm St cafe.',
      neighbourhood: 'Oakwood Park',
    });
    const foundWallet = makeReport({
      id: 'found_wallet',
      type: 'found',
      category: 'wallet',
      title: 'Found brown leather wallet near Elm St',
      description: 'Brown leather wallet with brass button found by cafe.',
      neighbourhood: 'Oakwood Park',
    });
    const unrelatedPet = makeReport({
      id: 'found_cat',
      type: 'found',
      category: 'pets',
      title: 'Found orange tabby cat',
      description: 'Friendly orange cat near Willow Creek trail.',
      neighbourhood: 'Willow Creek',
      dateOccurred: '2026-11-01',
    });

    const match = evaluateMatchPair(lostWallet, foundWallet);
    expect(match).not.toBeNull();
    expect(match?.confidenceTier).toBe('high');
    expect(match?.matchedColors).toContain('brown');
    expect(match?.matchedKeywords).toEqual(
      expect.arrayContaining(['leather', 'wallet'])
    );

    expect(evaluateMatchPair(lostWallet, lostWallet)).toBeNull();
    expect(evaluateMatchPair(lostWallet, unrelatedPet)).toBeNull();

    const perReport = findMatchesForReport(lostWallet, [
      lostWallet,
      foundWallet,
      unrelatedPet,
    ]);
    expect(perReport).toHaveLength(1);
    expect(
      findAllMatchSuggestions([lostWallet, foundWallet, unrelatedPet])
    ).toHaveLength(1);
  });

  it('tracks active vs resolved workflow statuses and report ownership', () => {
    expect(REPORT_STATUS_OPTIONS).toHaveLength(6);
    expect(isActiveReportStatus('open')).toBe(true);
    expect(isActiveReportStatus('potential_match')).toBe(true);
    expect(isActiveReportStatus('contacted')).toBe(true);
    expect(isActiveReportStatus('recovered')).toBe(false);
    expect(isActiveReportStatus('closed')).toBe(false);
    expect(isActiveReportStatus('expired')).toBe(false);

    const owned = makeReport({ reporterId: 'user_abc', reporterName: 'Maya' });
    expect(isReportOwnedByUser(owned, 'user_abc', 'Other')).toBe(true);
    expect(isReportOwnedByUser(owned, 'other_id', 'maya')).toBe(true);
    expect(isReportOwnedByUser(owned, 'other_id', 'Stranger')).toBe(false);
  });
});
