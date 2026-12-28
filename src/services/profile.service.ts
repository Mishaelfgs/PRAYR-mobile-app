import { policyVersion } from '@/constants/policy';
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

/** Someone has said they are 18 or over and agreed to the policy. The server notes the time. */
export async function acceptPolicy(userId: string): Promise<Profile> {
  const { error } = await supabase.rpc('accept_policy', { p_version: policyVersion });
  if (error) throw error;
  return getProfile(userId);
}

// One photo per person, in private storage that only they can open.
const photos = () => supabase.storage.from('avatars');
const photoPath = (userId: string) => `${userId}/avatar.jpg`;

export async function savePhoto(userId: string, base64: string): Promise<Profile> {
  const path = photoPath(userId);
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  const { error } = await photos().upload(path, bytes.buffer, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return updateProfile(userId, { avatar_url: path });
}

export async function deletePhotoFile(userId: string): Promise<void> {
  const { error } = await photos().remove([photoPath(userId)]);
  if (error) throw error;
}

export async function removePhoto(userId: string): Promise<Profile> {
  await deletePhotoFile(userId);
  return updateProfile(userId, { avatar_url: null });
}

/** The photo itself rather than a link to it, so no address that opens it ever exists. */
export async function getPhoto(path: string): Promise<string> {
  const { data, error } = await photos().download(path);
  if (error) throw error;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(data);
  });
}
