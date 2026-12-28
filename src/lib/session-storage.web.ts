import AsyncStorage from '@react-native-async-storage/async-storage';

/** Browsers have no keychain. The web build is a development preview only. */
export const sessionStorage = AsyncStorage;
