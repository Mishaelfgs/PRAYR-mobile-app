import { usePathname, useRouter } from 'expo-router';

/** Back to the previous screen, or to the nearest tab when this one was opened directly. */
export function useGoBack() {
  const router = useRouter();
  const nearestTab = usePathname().startsWith('/settings') ? '/profile' : '/prayers';
  return () => (router.canGoBack() ? router.back() : router.replace(nearestTab));
}
