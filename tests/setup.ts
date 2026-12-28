// The library's own mock is made of jest.fn, which resetAllMocks would empty between tests.
jest.mock('@react-native-async-storage/async-storage', () => {
  const items = new Map<string, string>();
  return {
    getItem: async (key: string) => items.get(key) ?? null,
    setItem: async (key: string, value: string) => void items.set(key, value),
    removeItem: async (key: string) => void items.delete(key),
    clear: async () => items.clear(),
  };
});

// The same goes for React Native's.
jest.mock('react-native/Libraries/AppState/AppState', () => ({
  __esModule: true,
  default: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
}));

// Screens never reach the phone's real scheduler in tests. notifications.test.ts covers it.
jest.mock('@/lib/notifications', () => ({
  getPermission: async () => 'granted',
  requestPermission: async () => 'granted',
  replaceSchedule: async () => undefined,
  onNotificationOpened: () => () => undefined,
}));

// The preset's stand-in returns no id at all, which would hide mistakes with ids.
jest.mock('expo-crypto', () => ({
  ...jest.requireActual('expo-crypto'),
  randomUUID: () => jest.requireActual('node:crypto').randomUUID(),
}));

jest.mock('expo-network', () => ({
  addNetworkStateListener: () => ({ remove: () => undefined }),
  getNetworkStateAsync: async () => ({ isConnected: true, isInternetReachable: true }),
}));

// Encryption needs the phone's keychain, so tests use the plain version.
jest.mock('@/lib/session-storage', () => jest.requireActual('@/lib/session-storage.web'));
