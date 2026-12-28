import { useRouter } from 'expo-router';

/** Back to the previous screen, or to My Prayers when this one was opened directly. */
export function useGoBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/prayers'));
}
