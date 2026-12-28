import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/hooks/use-session';
import { getPermission, requestPermission } from '@/lib/notifications';
import {
  getNotificationPreferences,
  listTimezones,
  saveReminders,
  updateNotificationChoices,
  type NotificationChoices,
} from '@/services/notification.service';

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

export function useUpdateNotificationChoices() {
  const userId = useSession()?.user.id;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (choices: NotificationChoices) => updateNotificationChoices(userId!, choices),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: preferencesKey }),
  });
}

const permissionKey = ['notification-permission'];

/** Read again whenever the app returns, because it can be changed in the phone's settings. */
export function useNotificationPermission() {
  return useQuery({ queryKey: permissionKey, queryFn: getPermission, staleTime: 0 });
}

export function useRequestNotificationPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestPermission,
    onSuccess: (permission) => queryClient.setQueryData(permissionKey, permission),
  });
}
