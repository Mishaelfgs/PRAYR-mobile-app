jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// React Native's own mock here is a jest.fn, which resetAllMocks would empty between tests.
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
