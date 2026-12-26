import { getCategoryMeta } from '../../constants/categories';
import {
  calculateDistanceKm,
  NEIGHBOURHOOD_REFERENCE_COORDS,
} from './feedFilters';
import { isActiveReportStatus } from './statusWorkflow';
import { LostFoundReport } from './types';

export type MatchConfidenceTier = 'high' | 'possible' | 'low';

export type MatchDecision = 'confirmed' | 'dismissed' | 'incorrect';

export interface MatchFeedbackEntry {
  pairKey: string;
  decision: MatchDecision;
  incorrectReason?: string;
  updatedAt: string;
}

export interface MatchSuggestion {
  pairKey: string;
  sourceReport: LostFoundReport;
  candidateReport: LostFoundReport;
  score: number; // 0..100 conservative heuristic score
  confidenceTier: MatchConfidenceTier;
  confidenceLabel: string;
  reasons: string[];
  matchedColors: string[];
  matchedKeywords: string[];
  distanceKm?: number;
}

const COLOR_WORDS = new Set([
  'black',
  'white',
  'brown',
  'blue',
  'red',
  'green',
  'yellow',
  'gold',
  'golden',
  'silver',
  'grey',
  'gray',
  'navy',
  'olive',
  'orange',
  'pink',
  'purple',
  'tan',
  'beige',
  'brass',
  'tortoise',
  'tabby',
]);

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'near',
  'around',
  'about',
  'into',
  'onto',
  'your',
  'have',
  'has',
  'had',
  'was',
  'were',
  'are',
  'lost',
  'found',
  'item',
  'please',
  'help',
  'park',
  'street',
  'lane',
  'ave',
  'road',
  'outside',
  'inside',
  'morning',
  'afternoon',
  'evening',
  'night',
]);

export function buildMatchPairKey(idA: string, idB: string): string {
  return [idA, idB].sort().join('::');
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

function extractColors(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/);
  const found = new Set<string>();
  for (const token of tokens) {
    const normalized = token === 'gray' ? 'grey' : token;
    if (COLOR_WORDS.has(normalized)) {
      found.add(normalized);
    }
  }
  return Array.from(found);
}

function getDateDifferenceDays(a: LostFoundReport, b: LostFoundReport): number {
  const timeA = new Date(
    a.dateOccurred ? `${a.dateOccurred}T12:00:00` : a.reportedAt
  ).getTime();
  const timeB = new Date(
    b.dateOccurred ? `${b.dateOccurred}T12:00:00` : b.reportedAt
  ).getTime();
  if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
    return 99;
  }
  return Math.abs(timeA - timeB) / (24 * 60 * 60 * 1000);
}

export function evaluateMatchPair(
  source: LostFoundReport,
  candidate: LostFoundReport
): MatchSuggestion | null {
  if (
    source.id === candidate.id ||
    source.type === candidate.type ||
    !isActiveReportStatus(source.status) ||
    !isActiveReportStatus(candidate.status)
  ) {
    return null;
  }

  let score = 0;
  const reasons: string[] = [];

  // 1. Category (up to 32 pts)
  if (source.category === candidate.category) {
    score += 32;
    reasons.push(`Same category (${getCategoryMeta(source.category).label})`);
  }

  // 2. Colour signals (up to 16 pts)
  const sourceColors = extractColors(`${source.title} ${source.description}`);
  const candidateColorSet = new Set(
    extractColors(`${candidate.title} ${candidate.description}`)
  );
  const matchedColors = sourceColors.filter((c) => candidateColorSet.has(c));
  if (matchedColors.length > 0) {
    score += Math.min(16, matchedColors.length * 10);
    reasons.push(`Matching colour: ${matchedColors.join(', ')}`);
  }

  // 3. Keywords & Description overlap (up to 26 pts)
  const sourceTokens = new Set(
    tokenize(`${source.title} ${source.description} ${source.locationHint}`)
  );
  const candidateTokens = new Set(
    tokenize(
      `${candidate.title} ${candidate.description} ${candidate.locationHint}`
    )
  );
  const matchedKeywords: string[] = [];
  for (const token of sourceTokens) {
    if (candidateTokens.has(token) && !COLOR_WORDS.has(token)) {
      matchedKeywords.push(token);
    }
  }
  if (matchedKeywords.length > 0) {
    score += Math.min(26, matchedKeywords.length * 7);
    reasons.push(
      `Shared keywords: ${matchedKeywords.slice(0, 3).join(', ')}`
    );
  }

  // 4. Location & distance proximity (up to 16 pts)
  const coordsA =
    source.approxCoordinates ??
    NEIGHBOURHOOD_REFERENCE_COORDS[source.neighbourhood];
  const coordsB =
    candidate.approxCoordinates ??
    NEIGHBOURHOOD_REFERENCE_COORDS[candidate.neighbourhood];
  const distanceKm = calculateDistanceKm(coordsA, coordsB);

  if (
    source.neighbourhood.trim().toLowerCase() ===
    candidate.neighbourhood.trim().toLowerCase()
  ) {
    score += 12;
    reasons.push(`Same neighbourhood (${source.neighbourhood})`);
  } else if (typeof distanceKm === 'number' && distanceKm <= 1.5) {
    score += 10;
    reasons.push(`Nearby (${distanceKm.toFixed(1)} km apart)`);
  } else if (typeof distanceKm === 'number' && distanceKm <= 4) {
    score += 5;
    reasons.push(`Within ${distanceKm.toFixed(1)} km`);
  }

  if (
    typeof distanceKm === 'number' &&
    distanceKm <= 1.0 &&
    source.neighbourhood.toLowerCase() === candidate.neighbourhood.toLowerCase()
  ) {
    score += 4;
  }

  // 5. Date proximity (up to 10 pts)
  const dayDiff = getDateDifferenceDays(source, candidate);
  if (dayDiff <= 1.5) {
    score += 10;
    reasons.push(dayDiff < 0.6 ? 'Same day' : 'Within 1 day');
  } else if (dayDiff <= 4) {
    score += 6;
    reasons.push(`Within ${Math.ceil(dayDiff)} days`);
  } else if (dayDiff <= 10) {
    score += 2;
  }

  // Conservative threshold: require meaningful multi-signal overlap
  if (score < 32 || reasons.length < 2) {
    return null;
  }

  const cappedScore = Math.min(95, Math.round(score));
  const confidenceTier: MatchConfidenceTier =
    cappedScore >= 70 ? 'high' : cappedScore >= 50 ? 'possible' : 'low';

  const confidenceLabel =
    confidenceTier === 'high'
      ? 'Strong Possible Match'
      : confidenceTier === 'possible'
        ? 'Possible Match'
        : 'Worth Checking';

  return {
    pairKey: buildMatchPairKey(source.id, candidate.id),
    sourceReport: source,
    candidateReport: candidate,
    score: cappedScore,
    confidenceTier,
    confidenceLabel,
    reasons,
    matchedColors,
    matchedKeywords,
    distanceKm,
  };
}

export function findMatchesForReport(
  source: LostFoundReport,
  allReports: LostFoundReport[]
): MatchSuggestion[] {
  const matches: MatchSuggestion[] = [];
  for (const candidate of allReports) {
    const evaluated = evaluateMatchPair(source, candidate);
    if (evaluated) {
      matches.push(evaluated);
    }
  }
  return matches.sort((a, b) => b.score - a.score);
}

export function findAllMatchSuggestions(
  allReports: LostFoundReport[]
): MatchSuggestion[] {
  const lostReports = allReports.filter(
    (r) => r.type === 'lost' && isActiveReportStatus(r.status)
  );
  const foundReports = allReports.filter(
    (r) => r.type === 'found' && isActiveReportStatus(r.status)
  );

  const suggestions: MatchSuggestion[] = [];
  for (const lost of lostReports) {
    for (const found of foundReports) {
      const evaluated = evaluateMatchPair(lost, found);
      if (evaluated) {
        suggestions.push(evaluated);
      }
    }
  }

  return suggestions.sort((a, b) => b.score - a.score);
}
