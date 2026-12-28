import { supabase } from '@/lib/supabase';
import type { AnsweredPrayer, PrayerRequest, PrayerRequestInsert, PrayerRequestUpdate, Testimony } from '@/types/database';

const UNIQUE_VIOLATION = '23505';

export async function listPrayerRequests(): Promise<PrayerRequest[]> {
  const { data, error } = await supabase
    .from('prayer_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

/** The caller supplies the id, so retrying after a lost response cannot save it twice. */
export async function createPrayerRequest(request: PrayerRequestInsert & { id: string }) {
  const { error } = await supabase.from('prayer_requests').insert(request);
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

/** Asks for the row back, so changing a request that no longer exists is an error, not a silent success. */
export async function updatePrayerRequest(id: string, changes: PrayerRequestUpdate) {
  const { error } = await supabase.from('prayer_requests').update(changes).eq('id', id).select('id').single();
  if (error) throw error;
}

export async function deletePrayerRequest(id: string) {
  const { error } = await supabase.from('prayer_requests').delete().eq('id', id);
  if (error) throw error;
}

/** Newest first. Includes testimonies whose prayer has since been deleted. */
export async function listTestimonies(): Promise<AnsweredPrayer[]> {
  const { data, error } = await supabase
    .from('answered_prayers')
    .select('*')
    .order('answered_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function deleteTestimony(id: string) {
  const { error } = await supabase.from('answered_prayers').delete().eq('id', id);
  if (error) throw error;
}

export async function getTestimony(requestId: string): Promise<AnsweredPrayer | null> {
  const { data, error } = await supabase
    .from('answered_prayers')
    .select('*')
    .eq('prayer_request_id', requestId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * The testimony is saved before the status changes. If the second step fails the request
 * stays active, and trying again updates the same testimony rather than adding another.
 */
export async function markAnswered(requestId: string, testimony: Testimony) {
  const { error } = await supabase.from('answered_prayers').insert({ prayer_request_id: requestId, ...testimony });
  if (error?.code === UNIQUE_VIOLATION) {
    const { error: updateError } = await supabase
      .from('answered_prayers')
      .update(testimony)
      .eq('prayer_request_id', requestId)
      .select('id')
      .single();
    if (updateError) throw updateError;
  } else if (error) {
    throw error;
  }
  await updatePrayerRequest(requestId, { status: 'answered' });
}
