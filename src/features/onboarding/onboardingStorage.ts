import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ONBOARDING_KEY_PREFIX = 'findora_onboarding_done_v1_';
const memoryStore = new Map<string, string>();

function getWebLocalStorage(): Storage | null {
  if (Platform.OS !== 'web') {
    return null;
  }
  try {
    return typeof window !== 'undefined' && window.localStorage
      ? window.localStorage
      : null;
  } catch {
    return null;
  }
}

export async function loadOnboardingCompleted(userId: string): Promise<boolean> {
  const key = `${ONBOARDING_KEY_PREFIX}${userId}`;
  if (Platform.OS === 'web') {
    const storage = getWebLocalStorage();
    const raw = storage ? storage.getItem(key) : memoryStore.get(key);
    return raw === 'true';
  }

  const raw = await SecureStore.getItemAsync(key);
  return raw === 'true';
}

export async function saveOnboardingCompleted(
  userId: string,
  completed: boolean
): Promise<void> {
  const key = `${ONBOARDING_KEY_PREFIX}${userId}`;
  const value = completed ? 'true' : 'false';

  if (Platform.OS === 'web') {
    const storage = getWebLocalStorage();
    if (storage) {
      storage.setItem(key, value);
    } else {
      memoryStore.set(key, value);
    }
    return;
  }

  await SecureStore.setItemAsync(key, value);
}
