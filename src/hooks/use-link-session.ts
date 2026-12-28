import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';

import { exchangeCode } from '@/services/auth.service';

/** Signs in with the one-time code carried by an email or Google link. */
export function useLinkSession() {
  const { code, error_code: errorCode } = useLocalSearchParams<{ code?: string; error_code?: string }>();
  return useQuery({
    queryKey: ['link-session', code, errorCode],
    queryFn: async () => {
      if (!code) throw Object.assign(new Error('The link carried no code'), { code: errorCode ?? 'otp_expired' });
      await exchangeCode(code);
      return true;
    },
    retry: false,
    staleTime: Infinity,
  });
}
