import { onlineManager, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/hooks/use-session';
import { addPendingPrayer, listPendingPrayers, removePendingPrayer } from '@/lib/pending-prayers';
import {
  countSessions,
  getActivity,
  getStreak,
  listSessions,
  recordPrayer,
  SESSIONS_PER_PAGE,
  type Completion,
  type StreakReading,
} from '@/services/session.service';
import { isConnectionError } from '@/utils/friendly-error';

const streakKey = ['streak'];
const sessionsKey = ['sessions'];
const pendingKey = ['pending-prayers'];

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

/** Shows what the server said about a prayer it has just recorded. */
function useShowRecorded() {
  const queryClient = useQueryClient();
  return (streak: StreakReading) => {
    queryClient.setQueryData(streakKey, streak);
    void queryClient.invalidateQueries({ queryKey: sessionsKey });
    void queryClient.invalidateQueries({ queryKey: ['prayer-requests'] });
  };
}

/** Resolves to "pending" when there was no connection and the prayer is kept on this phone. */
export function useRecordPrayer() {
  const userId = useSession()?.user.id;
  const queryClient = useQueryClient();
  const showRecorded = useShowRecorded();
  return useMutation({
    mutationFn: async (prayer: Completion) => {
      if (onlineManager.isOnline()) {
        try {
          return await recordPrayer(prayer);
        } catch (error) {
          if (!isConnectionError(error)) throw error;
        }
      }
      await addPendingPrayer(userId!, prayer);
      return 'pending' as const;
    },
    onSuccess: (result) => {
      if (result === 'pending') void queryClient.invalidateQueries({ queryKey: pendingKey });
      else showRecorded(result.streak);
    },
  });
}

export function usePendingPrayers() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: [...pendingKey, userId],
    queryFn: () => listPendingPrayers(userId!),
    enabled: userId !== undefined,
    staleTime: Infinity,
  });
}

/** Sends every kept prayer, stopping at the first failure. Each stays kept until the server has it. */
export function useSendPendingPrayers() {
  const userId = useSession()?.user.id;
  const queryClient = useQueryClient();
  const showRecorded = useShowRecorded();
  return useMutation({
    // Runs one at a time, wherever it was started from.
    scope: { id: 'pending-prayers' },
    mutationFn: async () => {
      for (const prayer of await listPendingPrayers(userId!)) {
        const { streak } = await recordPrayer(prayer);
        await removePendingPrayer(userId!, prayer.eventId);
        showRecorded(streak);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: pendingKey }),
  });
}
