import { supabase } from '@/lib/supabase';
import type { Profile, ProfileUpdate } from '@/types/database';

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, change: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update(change).eq('id', userId).select('*').single();
  if (error) throw error;
  return data;
}
