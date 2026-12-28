-- The streak engine. A streak lasts 24 hours from the last prayer that counted. A prayer
-- counts when none has counted in the past 12 hours, so praying often is recorded in full
-- but cannot raise the streak several times a day. Every time used here is the server's.

-- The streak this prayer reached, or null when it was recorded without counting.
alter table public.prayer_sessions add column streak_count integer check (streak_count > 0);

create function public.streak_window() returns interval
language sql immutable set search_path = '' as $$ select interval '24 hours' $$;

create function public.streak_minimum_gap() returns interval
language sql immutable set search_path = '' as $$ select interval '12 hours' $$;

-- An expired streak is reported as zero without waiting for anything to reset it.
create function public.read_streak(p_user uuid, p_at timestamptz) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'current', case when p_at < streak_expires_at then current_streak else 0 end,
    'longest', longest_streak,
    'total_periods', total_completed_periods,
    'last_completed_at', last_completed_at,
    'expires_at', streak_expires_at,
    'next_counts_at', last_completed_at + public.streak_minimum_gap(),
    'is_active', coalesce(p_at < streak_expires_at, false),
    'server_now', p_at
  )
  from public.prayer_streaks where user_id = p_user;
$$;

-- p_at exists for tests. The app cannot call this function, only record_prayer below.
create function public.record_prayer_at(
  p_user uuid, p_client_event_id uuid, p_prayer_request_id uuid, p_duration_seconds integer, p_at timestamptz
) returns json
language plpgsql set search_path = '' as $$
declare
  streak public.prayer_streaks;
  request_id uuid;
  reached integer;
  at timestamptz;
begin
  -- Held until commit, so simultaneous completions by one person wait their turn here.
  select * into strict streak from public.prayer_streaks where user_id = p_user for update;
  -- Read after waiting for the lock, so times never run backwards.
  at := coalesce(p_at, clock_timestamp());

  select streak_count into reached from public.prayer_sessions
    where user_id = p_user and client_event_id = p_client_event_id;
  if found then
    return json_build_object('counted', reached is not null, 'streak', public.read_streak(p_user, at));
  end if;

  -- A request deleted in the meantime must not lose the prayer itself.
  update public.prayer_requests set last_prayed_at = at
    where id = p_prayer_request_id and user_id = p_user returning id into request_id;

  if streak.last_completed_at is null or at >= streak.last_completed_at + public.streak_minimum_gap() then
    reached := case when at < streak.streak_expires_at then streak.current_streak + 1 else 1 end;
    update public.prayer_streaks set
      current_streak = reached,
      longest_streak = greatest(longest_streak, reached),
      last_completed_at = at,
      streak_expires_at = at + public.streak_window(),
      total_completed_periods = total_completed_periods + 1,
      updated_at = at
      where user_id = p_user;
  end if;

  insert into public.prayer_sessions
    (user_id, prayer_request_id, client_event_id, completed_at, duration_seconds, streak_count)
    values (p_user, request_id, p_client_event_id, at, p_duration_seconds, reached);

  return json_build_object('counted', reached is not null, 'streak', public.read_streak(p_user, at));
end;
$$;

-- Records a prayer the person has confirmed. Safe to retry with the same event id.
create function public.record_prayer(
  p_client_event_id uuid, p_prayer_request_id uuid default null, p_duration_seconds integer default null
) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  return public.record_prayer_at(
    (select auth.uid()), p_client_event_id, p_prayer_request_id, p_duration_seconds, null);
end;
$$;

create function public.get_streak() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  return public.read_streak((select auth.uid()), clock_timestamp());
end;
$$;

revoke execute on function public.streak_window(), public.streak_minimum_gap(),
  public.read_streak(uuid, timestamptz), public.record_prayer_at(uuid, uuid, uuid, integer, timestamptz),
  public.record_prayer(uuid, uuid, integer), public.get_streak() from public, anon, authenticated;
grant execute on function public.record_prayer(uuid, uuid, integer), public.get_streak() to authenticated;
