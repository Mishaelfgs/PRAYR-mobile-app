-- The owner's choice: prayers count when at least 18 hours apart, and a streak lasts 28 hours,
-- so praying a little later than yesterday does not end it.
create or replace function public.streak_window() returns interval
language sql immutable set search_path = '' as $$ select interval '28 hours' $$;

create or replace function public.streak_minimum_gap() returns interval
language sql immutable set search_path = '' as $$ select interval '18 hours' $$;

-- Streaks already begun get the extra time too.
update public.prayer_streaks
  set streak_expires_at = last_completed_at + public.streak_window()
  where last_completed_at is not null;
