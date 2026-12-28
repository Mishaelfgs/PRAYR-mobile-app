import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/hooks/use-session';
import { getNotificationPreferences, listTimezones, saveReminders } from '@/services/notification.service';

const preferencesKey = ['notification-preferences'];

export function useNotificationPreferences() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: preferencesKey,
    queryFn: () => getNotificationPreferences(userId!),
    enabled: userId !== undefined,
  });
}

export function useSaveReminders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveReminders,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: preferencesKey }),
  });
}

export function useTimezones(enabled: boolean) {
  return useQuery({ queryKey: ['timezones'], queryFn: listTimezones, staleTime: Infinity, enabled });
}
