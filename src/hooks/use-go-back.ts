import { usePathname, useRouter } from 'expo-router';

const tabs = { settings: '/profile', journal: '/journal', history: '/progress', 'answered-prayers': '/progress' } as const;

/** Back to the previous screen, or to the nearest tab when this one was opened directly. */
export function useGoBack() {
  const router = useRouter();
  const section = usePathname().split('/')[1];
  const nearestTab = section in tabs ? tabs[section as keyof typeof tabs] : '/prayers';
  return () => (router.canGoBack() ? router.back() : router.replace(nearestTab));
}
