import { supabase } from '@/lib/supabase';
import type { JournalDetails, JournalEntry } from '@/types/database';

const UNIQUE_VIOLATION = '23505';

/** Set by search_journal in the database. */
export const ENTRIES_PER_PAGE = 30;

export interface JournalFilter {
  search: string;
  /** First and last day to include, as "YYYY-MM-DD". */
  from: string | null;
  to: string | null;
}

export async function searchJournal({ search, from, to }: JournalFilter, page: number): Promise<JournalEntry[]> {
  const { data, error } = await supabase.rpc('search_journal', {
    p_search: search,
    p_from: from,
    p_to: to,
    p_offset: page * ENTRIES_PER_PAGE,
  });
  if (error) throw error;
  return data;
}

export async function getJournalEntry(id: string): Promise<JournalEntry | null> {
  const { data, error } = await supabase.from('prayer_journal').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

/** The caller supplies the id, so retrying after a lost response cannot save it twice. */
export async function createJournalEntry(entry: JournalDetails & { id: string }) {
  const { error } = await supabase.from('prayer_journal').insert(entry);
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
  // Already saved by an earlier try, but the words may have been edited since.
  if (error) await updateJournalEntry(entry);
}

export async function updateJournalEntry({ id, ...changes }: JournalDetails & { id: string }) {
  const { error } = await supabase.from('prayer_journal').update(changes).eq('id', id).select('id').single();
  if (error) throw error;
}

export async function deleteJournalEntry(id: string) {
  const { error } = await supabase.from('prayer_journal').delete().eq('id', id);
  if (error) throw error;
}
