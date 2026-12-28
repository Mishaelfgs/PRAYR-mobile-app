-- These reminders put a prayer's title on the lock screen, so they must be chosen, not assumed.
-- No version of the app has offered the choice yet, so no one's decision is overwritten.
alter table public.notification_preferences alter column prayer_request_reminders set default false;
update public.notification_preferences set prayer_request_reminders = false;
