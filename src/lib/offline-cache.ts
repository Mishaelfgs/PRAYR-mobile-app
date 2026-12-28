import { dehydrate, hydrate, type Query, type QueryClient } from '@tanstack/react-query';

import { sessionStorage } from '@/lib/session-storage';

/** What stays readable without a connection. Journals and testimonies are left out on purpose. */
const KEPT = new Set<unknown>(['profile', 'prayer-requests', 'streak', 'sessions', 'notification-preferences']);
const isKept = ({ queryKey }: Pick<Query, 'queryKey'>) => KEPT.has(queryKey[0]);

const nameFor = (userId: string) => `prayr.cache.v1.${userId}`;

// One write at a time, so a slow save can never land after the copy was deleted.
let writes: Promise<unknown> = Promise.resolve();
function write(task: () => Promise<void>): Promise<void> {
  const run = writes.then(task).catch(() => undefined);
  writes = run;
  return run;
}

/** Fills the client with this person's saved copy. Without one, everything simply loads as usual. */
export async function restoreCache(client: QueryClient, userId: string): Promise<void> {
  try {
    const saved = await sessionStorage.getItem(nameFor(userId));
    if (saved) hydrate(client, JSON.parse(saved));
  } catch {
    // An unreadable copy is no loss: the server has the original.
  }
}

/** Saves an encrypted copy shortly after each change. Returns a function that stops doing so. */
export function keepCacheSaved(client: QueryClient, userId: string): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => {
    timer = undefined;
    const { queries } = dehydrate(client, {
      shouldDehydrateMutation: () => false,
      shouldDehydrateQuery: (query) => isKept(query) && query.state.data !== undefined,
    });
    // Saved as loaded but out of date, whatever became of the latest refresh.
    const copy = queries.map(({ queryKey, queryHash, state }) => ({
      queryKey,
      queryHash,
      state: { ...state, status: 'success', error: null, fetchStatus: 'idle', fetchFailureCount: 0, fetchFailureReason: null, isInvalidated: true },
    }));
    void write(() => sessionStorage.setItem(nameFor(userId), JSON.stringify({ mutations: [], queries: copy })));
  };
  const unsubscribe = client.getQueryCache().subscribe(({ type, query }) => {
    if ((type === 'updated' || type === 'removed') && isKept(query)) timer ??= setTimeout(save, 1000);
  });
  return () => {
    clearTimeout(timer);
    unsubscribe();
  };
}

export const deleteCache = (userId: string) => write(() => sessionStorage.removeItem(nameFor(userId)));
