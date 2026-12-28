import { sessionStorage } from '@/lib/session-storage';
import type { Completion } from '@/services/session.service';

/**
 * Prayers confirmed without a connection, kept encrypted until the server has them.
 * No time is kept: the server decides when a prayer counts, and it counts when it arrives.
 */
const nameFor = (userId: string) => `prayr.pending.v1.${userId}`;

let changes: Promise<unknown> = Promise.resolve();

/** Reads, changes and writes as one step, so two changes at once cannot lose a prayer. */
function change(userId: string, update: (pending: Completion[]) => Completion[]): Promise<void> {
  const run = changes.then(async () => {
    await sessionStorage.setItem(nameFor(userId), JSON.stringify(update(await listPendingPrayers(userId))));
  });
  changes = run.catch(() => undefined);
  return run;
}

export async function listPendingPrayers(userId: string): Promise<Completion[]> {
  return JSON.parse((await sessionStorage.getItem(nameFor(userId))) ?? '[]') as Completion[];
}

export const addPendingPrayer = (userId: string, prayer: Completion) =>
  change(userId, (pending) => [...pending.filter(({ eventId }) => eventId !== prayer.eventId), prayer]);

export const removePendingPrayer = (userId: string, eventId: string) =>
  change(userId, (pending) => pending.filter((prayer) => prayer.eventId !== eventId));
