import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/hooks/use-session';
import { getProfile, updateProfile } from '@/services/profile.service';
import type { ProfileUpdate } from '@/types/database';

const profileKey = (userId: string | undefined) => ['profile', userId];

export function useProfile() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: profileKey(userId),
    queryFn: () => getProfile(userId!),
    enabled: userId !== undefined,
  });
}

export function useUpdateProfile() {
  const userId = useSession()?.user.id;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: ProfileUpdate) => updateProfile(userId!, change),
    onSuccess: (profile) => queryClient.setQueryData(profileKey(userId), profile),
  });
}
