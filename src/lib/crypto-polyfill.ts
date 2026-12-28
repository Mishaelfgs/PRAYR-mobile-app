import * as Crypto from 'expo-crypto';

/**
 * Supabase uses the web crypto API to protect email and Google sign-in links.
 * Without it, it silently falls back to Math.random and an unhashed challenge.
 */
const existing = globalThis.crypto as { subtle?: unknown } | undefined;

if (!existing?.subtle) {
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues: Crypto.getRandomValues,
      randomUUID: Crypto.randomUUID,
      subtle: {
        digest: (algorithm: string, data: BufferSource) =>
          Crypto.digest(algorithm as Crypto.CryptoDigestAlgorithm, data),
      },
    },
  });
}
