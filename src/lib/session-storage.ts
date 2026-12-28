import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * Keeps the signed-in session, and anything private saved for offline use, encrypted on
 * the device. These can exceed what the keychain accepts, so only the AES key goes there
 * and the ciphertext goes in AsyncStorage.
 */
const KEY_NAME = 'prayr.session-key';

let keyPromise: Promise<AESEncryptionKey> | null = null;

async function loadOrCreateKey() {
  const saved = await SecureStore.getItemAsync(KEY_NAME);
  if (saved) return AESEncryptionKey.import(saved, 'hex');
  const key = await AESEncryptionKey.generate();
  await SecureStore.setItemAsync(KEY_NAME, await key.encoded('hex'), {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
  return key;
}

/** Shared so two early calls cannot each create a key. A failure is not cached. */
function getKey() {
  keyPromise ??= loadOrCreateKey().catch((error: unknown) => {
    keyPromise = null;
    throw error;
  });
  return keyPromise;
}

export const sessionStorage = {
  async getItem(name: string): Promise<string | null> {
    const sealed = await AsyncStorage.getItem(name);
    if (!sealed) return null;
    const key = await getKey();
    try {
      const bytes = await aesDecryptAsync(AESSealedData.fromCombined(sealed), key);
      return new TextDecoder().decode(bytes);
    } catch {
      // Unreadable, for example after a restore onto a new phone. Start fresh.
      await AsyncStorage.removeItem(name);
      return null;
    }
  },
  async setItem(name: string, value: string): Promise<void> {
    const sealed = await aesEncryptAsync(new TextEncoder().encode(value), await getKey());
    await AsyncStorage.setItem(name, await sealed.combined('base64'));
  },
  removeItem: (name: string): Promise<void> => AsyncStorage.removeItem(name),
};
