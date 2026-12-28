import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/hooks/use-session';
import { choosePhoto } from '@/lib/photo';
import { acceptPolicy, getPhoto, getProfile, removePhoto, savePhoto, updateProfile } from '@/services/profile.service';
import type { Profile, ProfileUpdate } from '@/types/database';

const profileKey = (userId: string | undefined) => ['profile', userId];

export function useProfile() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: profileKey(userId),
    queryFn: () => getProfile(userId!),
    enabled: userId !== undefined,
  });
}

/** Every way of changing the profile answers with the new one, or null when nothing changed. */
function useProfileMutation<Input>(change: (userId: string, input: Input) => Promise<Profile | null>) {
  const userId = useSession()?.user.id;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Input) => change(userId!, input),
    onSuccess: (profile) => {
      if (profile) queryClient.setQueryData(profileKey(userId), profile);
    },
  });
}

export const useUpdateProfile = () => useProfileMutation<ProfileUpdate>(updateProfile);
export const useAcceptPolicy = () => useProfileMutation<void>(acceptPolicy);
export const useRemovePhoto = () => useProfileMutation<void>(removePhoto);
export const useChangePhoto = () =>
  useProfileMutation<void>(async (userId) => {
    const photo = await choosePhoto();
    return photo ? savePhoto(userId, photo) : null;
  });

/** A new photo keeps the same path, so the time of the change is what marks it as new. */
export function usePhoto({ avatar_url: path, updated_at: changed }: Profile) {
  const query = useQuery({
    queryKey: ['photo', path, changed],
    queryFn: () => getPhoto(path!),
    enabled: path !== null,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
  return path ? query : { ...query, data: undefined };
}
