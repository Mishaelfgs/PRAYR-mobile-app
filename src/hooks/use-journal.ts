import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createJournalEntry,
  deleteJournalEntry,
  ENTRIES_PER_PAGE,
  getJournalEntry,
  searchJournal,
  updateJournalEntry,
  type JournalFilter,
} from '@/services/journal.service';

const journalKey = ['journal'];

export function useJournal(filter: JournalFilter) {
  return useInfiniteQuery({
    queryKey: [...journalKey, 'list', filter],
    queryFn: ({ pageParam }) => searchJournal(filter, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === ENTRIES_PER_PAGE ? pages.length : undefined),
    // Keeps the list steady while a new search loads.
    placeholderData: keepPreviousData,
  });
}

/** `data` is null when the entry does not exist. */
export function useJournalEntry(id: string) {
  return useQuery({ queryKey: [...journalKey, 'entry', id], queryFn: () => getJournalEntry(id) });
}

function useJournalMutation<T>(mutationFn: (value: T) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: journalKey }) });
}

export const useCreateJournalEntry = () => useJournalMutation(createJournalEntry);
export const useUpdateJournalEntry = () => useJournalMutation(updateJournalEntry);
export const useDeleteJournalEntry = () => useJournalMutation(deleteJournalEntry);
