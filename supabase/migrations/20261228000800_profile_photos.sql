-- One private photo per person, at <their id>/avatar.jpg. The fixed name means nobody can store
-- more than one, and the limits here hold whatever an app sends.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 1048576, array['image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- "for all", because replacing a photo needs reading, adding and changing together.
drop policy if exists "Own profile photo" on storage.objects;
create policy "Own profile photo" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg')
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.jpg');

-- The profile only ever points at its own photo, never at an outside address.
alter table public.profiles drop constraint if exists profiles_avatar_is_own;
alter table public.profiles add constraint profiles_avatar_is_own
  check (avatar_url is null or avatar_url = id::text || '/avatar.jpg');
