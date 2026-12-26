import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_SEARCHES_KEY_PREFIX = 'findora_recent_searches_v1_';
const MAX_RECENT_SEARCHES = 6;

function getKey(userId?: string): string {
  return `${RECENT_SEARCHES_KEY_PREFIX}${userId ?? 'guest'}`;
}

export async function loadRecentSearches(userId?: string): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(getKey(userId));
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addRecentSearch(
  query: string,
  userId?: string
): Promise<string[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return loadRecentSearches(userId);
  }

  const existing = await loadRecentSearches(userId);
  const filtered = existing.filter(
    (item) => item.toLowerCase() !== trimmed.toLowerCase()
  );
  const next = [trimmed, ...filtered].slice(0, MAX_RECENT_SEARCHES);
  await AsyncStorage.setItem(getKey(userId), JSON.stringify(next));
  return next;
}

export async function removeRecentSearch(
  query: string,
  userId?: string
): Promise<string[]> {
  const existing = await loadRecentSearches(userId);
  const next = existing.filter((item) => item !== query);
  await AsyncStorage.setItem(getKey(userId), JSON.stringify(next));
  return next;
}

export async function clearRecentSearches(userId?: string): Promise<string[]> {
  await AsyncStorage.removeItem(getKey(userId));
  return [];
}
