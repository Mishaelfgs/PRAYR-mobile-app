-- Gives every new account its profile, streak and notification rows.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 80)
  );
  insert into public.prayer_streaks (user_id) values (new.id);
  insert into public.notification_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Saves reminder choices and the profile timezone together, so the two never disagree.
-- Runs with the caller's own rights: row level security still applies.
create function public.save_reminders(
  p_enabled boolean, p_times time[], p_frequency text, p_timezone text
) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  update public.notification_preferences
    set enabled = p_enabled, reminder_times = p_times, frequency = p_frequency, timezone = p_timezone
    where user_id = (select auth.uid());
  update public.profiles set timezone = p_timezone where id = (select auth.uid());
end;
$$;

create function public.list_timezones() returns text[]
language sql stable security invoker set search_path = '' as $$
  select array_agg(name order by name) from pg_catalog.pg_timezone_names
  where name = 'UTC'
    or name ~ '^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)/';
$$;

-- Deletes the caller's account. Every table above cascades from auth.users.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke execute on function public.set_updated_at(), public.check_timezone(), public.handle_new_user(),
  public.handle_user_email_change(), public.save_reminders(boolean, time[], text, text),
  public.list_timezones(), public.delete_account() from public, anon, authenticated;
grant execute on function public.save_reminders(boolean, time[], text, text),
  public.list_timezones(), public.delete_account() to authenticated;
