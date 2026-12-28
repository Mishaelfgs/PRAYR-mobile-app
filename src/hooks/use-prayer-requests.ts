import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createPrayerRequest,
  deletePrayerRequest,
  deleteTestimony,
  getTestimony,
  listPrayerRequests,
  listTestimonies,
  markAnswered,
  updatePrayerRequest,
} from '@/services/prayer.service';
import type { PrayerRequestUpdate, Testimony } from '@/types/database';

const prayerRequestsKey = ['prayer-requests'];
const testimoniesKey = ['testimonies'];
const testimonyKey = (requestId: string) => ['testimony', requestId];

export function usePrayerRequests() {
  return useQuery({ queryKey: prayerRequestsKey, queryFn: listPrayerRequests });
}

/** One request from the list. `data` is null once the list has loaded without it. */
export function usePrayerRequest(id: string) {
  return useQuery({
    queryKey: prayerRequestsKey,
    queryFn: listPrayerRequests,
    select: (requests) => requests.find((request) => request.id === id) ?? null,
  });
}

export function useTestimony(requestId: string, enabled = true) {
  return useQuery({ queryKey: testimonyKey(requestId), queryFn: () => getTestimony(requestId), enabled });
}

export function useTestimonies() {
  return useQuery({ queryKey: testimoniesKey, queryFn: listTestimonies });
}

export function useDeleteTestimony() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTestimony,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: testimoniesKey }),
  });
}

export function useCreatePrayerRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPrayerRequest,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: prayerRequestsKey }),
  });
}

export function useUpdatePrayerRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: PrayerRequestUpdate) => updatePrayerRequest(id, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: prayerRequestsKey }),
  });
}

export function useDeletePrayerRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deletePrayerRequest(id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: testimonyKey(id) });
      void queryClient.invalidateQueries({ queryKey: testimoniesKey });
      return queryClient.invalidateQueries({ queryKey: prayerRequestsKey });
    },
  });
}

export function useMarkAnswered(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (testimony: Testimony) => markAnswered(id, testimony),
    // Also after a failure: the testimony may have been saved even if the status was not.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: prayerRequestsKey }),
        queryClient.invalidateQueries({ queryKey: testimonyKey(id) }),
        queryClient.invalidateQueries({ queryKey: testimoniesKey }),
      ]),
  });
}
