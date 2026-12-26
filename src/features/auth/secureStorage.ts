import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const memoryFallback = new Map<string, string>();

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

function getWebStorage(): Storage | null {
  if (Platform.OS !== 'web') {
    return null;
  }
  try {
    return typeof window !== 'undefined' && window.sessionStorage
      ? window.sessionStorage
      : null;
  } catch {
    return null;
  }
}

export async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    const storage = getWebStorage();
    if (storage) {
      storage.setItem(key, value);
    } else {
      memoryFallback.set(key, value);
    }
    return;
  }

  await SecureStore.setItemAsync(key, value, SECURE_STORE_OPTIONS);
}

export async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    const storage = getWebStorage();
    if (storage) {
      return storage.getItem(key);
    }
    return memoryFallback.get(key) ?? null;
  }

  return SecureStore.getItemAsync(key, SECURE_STORE_OPTIONS);
}

export async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    const storage = getWebStorage();
    if (storage) {
      storage.removeItem(key);
    } else {
      memoryFallback.delete(key);
    }
    return;
  }

  await SecureStore.deleteItemAsync(key, SECURE_STORE_OPTIONS);
}
