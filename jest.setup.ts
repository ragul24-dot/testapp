// Global Jest setup for Findora unit, component, integration, and E2E tests

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockAsyncStoreMap = new Map<string, string>();
const mockSecureStoreMap = new Map<string, string>();

export function __resetTestStorage() {
  mockAsyncStoreMap.clear();
  mockSecureStoreMap.clear();
}

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockAsyncStoreMap.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockAsyncStoreMap.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockAsyncStoreMap.delete(key);
    }),
    clear: jest.fn(async () => {
      mockAsyncStoreMap.clear();
    }),
    getAllKeys: jest.fn(async () => Array.from(mockAsyncStoreMap.keys())),
  },
}));

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureStoreMap.set(key, value);
  }),
  getItemAsync: jest.fn(
    async (key: string) => mockSecureStoreMap.get(key) ?? null
  ),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureStoreMap.delete(key);
  }),
}));

jest.mock('expo-crypto', () => {
  let counter = 0;
  return {
    CryptoDigestAlgorithm: {
      SHA256: 'SHA-256',
    },
    getRandomBytesAsync: jest.fn(async (length: number) => {
      counter += 1;
      const bytes = new Uint8Array(length);
      for (let i = 0; i < length; i += 1) {
        bytes[i] = (i + counter) % 256;
      }
      return bytes;
    }),
    digestStringAsync: jest.fn(async (_algorithm: string, input: string) => {
      let hash = 2166136261;
      for (let i = 0; i < input.length; i += 1) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return `mock_sha256_${(hash >>> 0).toString(16)}`;
    }),
  };
});

jest.mock('expo-location', () => ({
  Accuracy: {
    Balanced: 3,
  },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: {
      latitude: 37.774929,
      longitude: -122.419416,
    },
  })),
  reverseGeocodeAsync: jest.fn(async () => [
    {
      district: 'Oakwood Park',
      street: 'Elm St',
      city: 'San Francisco',
    },
  ]),
}));

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  scheduleNotificationAsync: jest.fn(async () => 'notif_id_1'),
}));

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name, ...props }: { name: string }) =>
      React.createElement(Text, props, name),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      React.createElement(View, null, children),
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) =>
      React.createElement(View, props, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

beforeEach(() => {
  __resetTestStorage();
});
