-- PRAYR core tables. Access rules are in the next migration; both must be applied.

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Rejects names Postgres does not know, so later reminder maths can trust the value.
create function public.check_timezone() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone' using errcode = '22023';
  end if;
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  email text,
  avatar_url text,
  timezone text not null default 'UTC',
  prayer_times text[] not null default '{}' check (
    prayer_times <@ array['early_morning', 'morning', 'afternoon', 'evening', 'night', 'multiple']
  ),
  onboarding_step smallint not null default 0 check (onboarding_step between 0 and 4),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null default 'Others' check (char_length(btrim(category)) between 1 and 40),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'active' check (status in ('active', 'answered', 'archived')),
  scripture_reference text check (char_length(scripture_reference) <= 80),
  last_prayed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Target for the composite keys below, which stop a row linking to someone else's request.
  unique (id, user_id)
);

create table public.prayer_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  prayer_request_id uuid,
  -- Made by the app once per completion, so a retried request cannot record twice.
  client_event_id uuid not null,
  completed_at timestamptz not null default now(),
  duration_seconds integer check (duration_seconds between 0 and 86400),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  unique (user_id, client_event_id),
  foreign key (prayer_request_id, user_id) references public.prayer_requests (id, user_id)
    on delete set null (prayer_request_id)
);

create table public.prayer_streaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= current_streak),
  last_completed_at timestamptz,
  streak_expires_at timestamptz,
  total_completed_periods integer not null default 0 check (total_completed_periods >= 0),
  updated_at timestamptz not null default now()
);

create table public.prayer_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  content text not null default '' check (char_length(content) <= 20000),
  mood text check (char_length(mood) <= 40),
  prayer_request_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (prayer_request_id, user_id) references public.prayer_requests (id, user_id)
    on delete set null (prayer_request_id)
);

create table public.answered_prayers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Kept as null if the request is deleted, so the testimony survives.
  prayer_request_id uuid unique,
  title text not null default '' check (char_length(title) <= 120),
  testimony text not null default '' check (char_length(testimony) <= 5000),
  answered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (prayer_request_id, user_id) references public.prayer_requests (id, user_id)
    on delete set null (prayer_request_id)
);

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  enabled boolean not null default false,
  reminder_times time[] not null default '{}' check (cardinality(reminder_times) <= 24),
  frequency text not null default 'daily' check (frequency in ('daily', 'weekdays', 'weekends')),
  streak_alerts boolean not null default true,
  prayer_request_reminders boolean not null default true,
  timezone text not null default 'UTC',
  updated_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  expo_push_token text not null unique,
  device_platform text not null check (device_platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index prayer_requests_user_status_idx on public.prayer_requests (user_id, status, created_at desc);
create index prayer_sessions_user_completed_idx on public.prayer_sessions (user_id, completed_at desc);
create index prayer_sessions_request_idx on public.prayer_sessions (prayer_request_id);
create index prayer_journal_user_created_idx on public.prayer_journal (user_id, created_at desc);
create index prayer_journal_request_idx on public.prayer_journal (prayer_request_id);
create index answered_prayers_user_answered_idx on public.answered_prayers (user_id, answered_at desc);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.prayer_requests
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.prayer_streaks
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.prayer_journal
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.notification_preferences
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.push_subscriptions
  for each row execute function public.set_updated_at();

create trigger check_timezone before insert or update of timezone on public.profiles
  for each row execute function public.check_timezone();
create trigger check_timezone before insert or update of timezone on public.notification_preferences
  for each row execute function public.check_timezone();
