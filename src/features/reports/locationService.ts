import * as Location from 'expo-location';
import { ApproxCoordinates } from './types';

export const DEFAULT_PRIVACY_RADIUS_METERS = 250;

export interface MapLandmark {
  id: string;
  name: string;
  neighbourhood: string;
  xPercent: number; // 0..100 on interactive map canvas
  yPercent: number; // 0..100 on interactive map canvas
  latitude: number;
  longitude: number;
}

export const MAP_LANDMARKS: MapLandmark[] = [
  {
    id: 'lm-oakwood-bakery',
    name: 'Elm St & 4th Ave Bakery',
    neighbourhood: 'Oakwood Park',
    xPercent: 26,
    yPercent: 30,
    latitude: 37.775,
    longitude: -122.419,
  },
  {
    id: 'lm-playground',
    name: 'North Playground Gate',
    neighbourhood: 'Oakwood Park',
    xPercent: 62,
    yPercent: 24,
    latitude: 37.777,
    longitude: -122.415,
  },
  {
    id: 'lm-maple-market',
    name: 'Maple Market Bike Rack',
    neighbourhood: 'Maple Grove',
    xPercent: 34,
    yPercent: 68,
    latitude: 37.771,
    longitude: -122.421,
  },
  {
    id: 'lm-central-library',
    name: 'Central Library Bus Stop',
    neighbourhood: 'Cedar Lane',
    xPercent: 74,
    yPercent: 64,
    latitude: 37.772,
    longitude: -122.412,
  },
];

// Matches leading street numbers (e.g. "142 Elm St") or unit numbers ("Apt 4B", "#204")
const LEADING_STREET_NUMBER_REGEX = /^\s*\d+[a-zA-Z]?\s+(?=[A-Za-z])/;
const UNIT_DESIGNATOR_REGEX = /\b(?:apt|apartment|unit|suite|ste|flat|room)\s*#?\s*[a-zA-Z0-9-]+\b/gi;
const HASH_NUMBER_REGEX = /#\s*\d+[a-zA-Z]?/g;

export function hasExactAddressPattern(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }
  return (
    LEADING_STREET_NUMBER_REGEX.test(trimmed) ||
    UNIT_DESIGNATOR_REGEX.test(trimmed) ||
    HASH_NUMBER_REGEX.test(trimmed)
  );
}

/**
 * Strips exact street/apartment numbers so only approximate street or landmark
 * information is stored and shown publicly by default.
 */
export function sanitizePublicLocationHint(
  rawHint: string,
  hideExactAddress = true
): string {
  const trimmed = rawHint.trim();
  if (!trimmed) {
    return '';
  }

  if (!hideExactAddress) {
    return trimmed;
  }

  let sanitized = trimmed
    .replace(LEADING_STREET_NUMBER_REGEX, '')
    .replace(UNIT_DESIGNATOR_REGEX, '')
    .replace(HASH_NUMBER_REGEX, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[,.\-\s]+|[,.\-\s]+$/g, '')
    .trim();

  if (!sanitized) {
    return 'Nearby neighbourhood intersection';
  }

  if (hasExactAddressPattern(trimmed) && !/\b(near|area|around|intersection|corner)\b/i.test(sanitized)) {
    sanitized = `Near ${sanitized}`;
  }

  return sanitized;
}

/**
 * Rounds coordinates to ~110 m precision (3 decimal places) so exact GPS
 * house locations are never exposed publicly.
 */
export function fuzzCoordinates(
  latitude: number,
  longitude: number,
  radiusMeters = DEFAULT_PRIVACY_RADIUS_METERS
): ApproxCoordinates {
  return {
    latitude: Number(latitude.toFixed(3)),
    longitude: Number(longitude.toFixed(3)),
    radiusMeters,
  };
}

export function mapPointToCoordinates(
  xPercent: number,
  yPercent: number
): ApproxCoordinates {
  // Maps interactive canvas percent (0..100) onto neighbourhood bounding box
  const clampedX = Math.max(0, Math.min(100, xPercent));
  const clampedY = Math.max(0, Math.min(100, yPercent));
  const lat = 37.78 - (clampedY / 100) * 0.014;
  const lng = -122.426 + (clampedX / 100) * 0.02;
  return fuzzCoordinates(lat, lng, DEFAULT_PRIVACY_RADIUS_METERS);
}

export function findNearestLandmark(
  xPercent: number,
  yPercent: number
): MapLandmark {
  let closest = MAP_LANDMARKS[0];
  let bestDistance = Infinity;

  for (const landmark of MAP_LANDMARKS) {
    const dx = landmark.xPercent - xPercent;
    const dy = landmark.yPercent - yPercent;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      closest = landmark;
    }
  }

  return closest;
}

export interface CurrentLocationOutcome {
  success: boolean;
  neighbourhood?: string;
  locationHint?: string;
  approxCoordinates?: ApproxCoordinates;
  error?: string;
}

export async function requestAndGetCurrentLocation(
  fallbackNeighbourhood = 'Oakwood Park'
): Promise<CurrentLocationOutcome> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        success: false,
        error:
          'Location permission was denied. You can pick a spot on the map or enter your neighbourhood manually.',
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const approxCoordinates = fuzzCoordinates(
      position.coords.latitude,
      position.coords.longitude,
      DEFAULT_PRIVACY_RADIUS_METERS
    );

    let neighbourhood = fallbackNeighbourhood;
    let publicStreetHint = 'Near current neighbourhood area';

    try {
      const geocoded = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });

      const first = geocoded[0];
      if (first) {
        neighbourhood =
          first.district ||
          first.subregion ||
          first.city ||
          fallbackNeighbourhood;

        // Deliberately omit first.streetNumber to never expose exact address
        if (first.street) {
          publicStreetHint = sanitizePublicLocationHint(
            `Near ${first.street}`,
            true
          );
        } else if (first.name && !hasExactAddressPattern(first.name)) {
          publicStreetHint = sanitizePublicLocationHint(
            `Near ${first.name}`,
            true
          );
        } else if (first.city) {
          publicStreetHint = `${first.city} area`;
        }
      }
    } catch {
      // Reverse geocoding can fail on simulators or offline; keep fuzzed coords
    }

    return {
      success: true,
      neighbourhood,
      locationHint: publicStreetHint,
      approxCoordinates,
    };
  } catch {
    return {
      success: false,
      error:
        'Unable to read your current location right now. Try selecting an area on the map or entering it manually.',
    };
  }
}
