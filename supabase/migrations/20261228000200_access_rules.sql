-- Two layers: grants decide which operations and columns the app may touch at all,
-- and row level security limits every one of them to the signed-in user's rows.

alter table public.profiles enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.prayer_sessions enable row level security;
alter table public.prayer_streaks enable row level security;
alter table public.prayer_journal enable row level security;
alter table public.answered_prayers enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.push_subscriptions enable row level security;

-- Start from nothing: hosted projects may grant everything on new tables by default.
revoke all on public.profiles, public.prayer_requests, public.prayer_sessions, public.prayer_streaks,
  public.prayer_journal, public.answered_prayers, public.notification_preferences, public.push_subscriptions
  from public, anon, authenticated;
grant all on public.profiles, public.prayer_requests, public.prayer_sessions, public.prayer_streaks,
  public.prayer_journal, public.answered_prayers, public.notification_preferences, public.push_subscriptions
  to service_role;

-- Rows are created by the sign-up trigger. Email is copied from auth, never edited here.
grant select on public.profiles to authenticated;
grant update (full_name, avatar_url, timezone, prayer_times, onboarding_step, onboarding_completed)
  on public.profiles to authenticated;

-- last_prayed_at is absent on purpose: only the server records a prayer.
grant select, delete on public.prayer_requests to authenticated;
grant insert (id, title, description, category, priority, status, scripture_reference)
  on public.prayer_requests to authenticated;
grant update (title, description, category, priority, status, scripture_reference)
  on public.prayer_requests to authenticated;

-- Read-only: sessions and streaks are written by server functions.
grant select on public.prayer_sessions, public.prayer_streaks to authenticated;

grant select, delete on public.prayer_journal, public.answered_prayers to authenticated;
grant insert (id, title, content, mood, prayer_request_id), update (title, content, mood, prayer_request_id)
  on public.prayer_journal to authenticated;
grant insert (id, prayer_request_id, title, testimony, answered_at), update (title, testimony, answered_at)
  on public.answered_prayers to authenticated;

grant select on public.notification_preferences to authenticated;
grant update (enabled, reminder_times, frequency, streak_alerts, prayer_request_reminders, timezone)
  on public.notification_preferences to authenticated;

-- Registering a token arrives with notifications, through a server function.
grant select, delete on public.push_subscriptions to authenticated;

create policy "Own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Own prayer requests" on public.prayer_requests for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Read own sessions" on public.prayer_sessions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Read own streak" on public.prayer_streaks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own journal" on public.prayer_journal for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own answered prayers" on public.answered_prayers for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own notification preferences" on public.notification_preferences for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own devices" on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
