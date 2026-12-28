-- When someone said they are 18 or over and agreed to the privacy policy, and which version.
-- The app can read these but not write them: only the functions below do, with the server's time.
alter table public.profiles
  add column if not exists policy_version text check (policy_version ~ '^\d{4}-\d{2}-\d{2}$'),
  add column if not exists policy_accepted_at timestamptz;

create or replace function public.accept_policy(p_version text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_version is null then
    raise exception 'A policy version is required' using errcode = '22004';
  end if;
  update public.profiles set policy_version = p_version, policy_accepted_at = now()
    where id = (select auth.uid());
end;
$$;
revoke execute on function public.accept_policy(text) from public, anon, authenticated;
grant execute on function public.accept_policy(text) to authenticated;

-- As before, and also records the agreement given on the sign-up form.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  agreed text := substring(new.raw_user_meta_data ->> 'policy_version' from '^\d{4}-\d{2}-\d{2}$');
begin
  insert into public.profiles (id, email, full_name, policy_version, policy_accepted_at)
  values (
    new.id,
    new.email,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 80),
    agreed,
    case when agreed is not null then now() end
  );
  insert into public.prayer_streaks (user_id) values (new.id);
  insert into public.notification_preferences (user_id) values (new.id);
  return new;
end;
$$;
