import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { countSessions, getActivity, getStreak, listSessions, recordPrayer, SESSIONS_PER_PAGE } from '@/services/session.service';

const streakKey = ['streak'];
const sessionsKey = ['sessions'];

/** Always refreshed when a screen showing it opens or the app returns to the front. */
export function useStreak() {
  return useQuery({ queryKey: streakKey, queryFn: getStreak, staleTime: 0 });
}

export function useSessionCount() {
  return useQuery({ queryKey: [...sessionsKey, 'count'], queryFn: countSessions });
}

export function useActivity() {
  return useQuery({ queryKey: [...sessionsKey, 'activity'], queryFn: getActivity });
}

export function useSessionHistory() {
  return useInfiniteQuery({
    queryKey: [...sessionsKey, 'list'],
    queryFn: ({ pageParam }) => listSessions(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === SESSIONS_PER_PAGE ? pages.length : undefined),
  });
}

export function useRecordPrayer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordPrayer,
    onSuccess: ({ streak }) => {
      queryClient.setQueryData(streakKey, streak);
      void queryClient.invalidateQueries({ queryKey: sessionsKey });
      void queryClient.invalidateQueries({ queryKey: ['prayer-requests'] });
    },
  });
}
