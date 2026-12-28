# PRAYR

A private prayer companion for Android and iOS. _Consistency in prayer, one moment at a time._

## Run it

```
npm install
npm start
```

On Android, scan the QR code with Expo Go (it must support Expo SDK 58). On an iPhone, Expo Go
needs a paid Apple Developer account. `npm run web` is a
quick layout preview for development only; web is not a release target.

| Check | Command |
| --- | --- |
| Types | `npm run typecheck` |
| Lint | `npm run lint` |
| Tests | `npm test` (app and database) |
| Database tests only | `npm run test:db` |
| Dependencies | `npx expo-doctor` |

Add packages with `npx expo install <package>` so versions match the SDK.

## Connect Supabase

1. Create a project at https://supabase.com/dashboard.
2. Copy `.env.example` to `.env.local`. Fill in the Project URL and the **publishable**
   key from Project Settings. Never use the secret or service-role key.
3. Apply the migrations:

   ```
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote
   ```

   If the tables were created by pasting the SQL into the SQL Editor instead, run this
   once after linking and before the first `db push`, so they are not applied twice:

   ```
   npx supabase migration repair --status applied 20261228000100 20261228000200 20261228000300 --remote
   ```

4. Under Authentication > URL Configuration > Redirect URLs, add `prayr://**`. For
   testing in Expo Go also add `exp://**`, and remove it before release.
5. Restart the dev server.

Before real users sign up, set up custom SMTP under Authentication. Supabase's built-in
email is for testing: it is heavily rate limited and only reaches your project's team.

Google sign-in is optional: enable the provider in Supabase, then set
`EXPO_PUBLIC_GOOGLE_SIGN_IN=true`. The button stays hidden until then.

## Structure

- `src/app` – routes only (Expo Router)
- `src/components` – UI; `common/` is the shared kit
- `src/constants` – colour, type and spacing tokens, and the scripture list
- `src/hooks`, `src/lib`, `src/utils` – state, device storage, pure logic
- `src/services` – the only code that calls Supabase
- `supabase/migrations` – tables, access rules and account functions
- `supabase/tests` – runs the migrations in PGlite and checks privacy rules
- `tests` – Jest tests and setup

## Conventions

- Take colours from `useTheme()`, never from hex values in a screen.
- Import icons one at a time: `lucide-react-native/icons/<name>`. The package
  root bundles every icon, and lint blocks it.
- Scripture is the World English Bible (public domain), copied from a source.
  Never type a verse from memory.
- AsyncStorage is unencrypted. Keep tokens and prayer content out of `lib/storage.ts`.
- Streaks, sessions and `last_prayed_at` are read-only to the app. Only server
  functions may write them.
- A new table needs row level security, explicit grants, and a line in
  `supabase/tests/access.test.mjs`.
- Applied migrations are never edited; add a new one.
- `tests/resolver.js` works around a Jest gap in Reanimated 4.7.1.

## The streak engine

`supabase/migrations/20261228000400_prayer_sessions.sql` holds all of it, and
`20261228000700_streak_rules.sql` the current hours. The app sends "I
prayed" with an id made once per prayer; the server decides the time and the streak.

- A streak lasts **28 hours** from the last prayer that counted: a day, and some spare time.
- A prayer counts when none has counted in the past **18 hours**. Others are recorded in
  history without changing the streak. To change the gap or the 28 hours, add a migration
  that replaces `streak_minimum_gap()` or `streak_window()`.
- An expired streak reads as zero straight away. Nothing has to run to reset it.
- The countdown on the phone is only a display, corrected to the server's clock.

## Reminders

Reminders are scheduled on the phone itself, so they arrive with the app closed and need no
server. `src/utils/reminder-plan.ts` decides what to schedule, and `NotificationSync` replaces
the whole schedule whenever the person's choices, streak or prayers change.

- Times follow the phone's own clock, like an alarm.
- The streak alert comes two hours before the end, or at 9 pm the evening before when that
  would fall between 10 pm and 7 am.
- Prayer titles appear in notifications only if the person switches that on.
- Praying on one phone does not update alerts on a second phone until PRAYR is opened there.

**Push notifications from a server are not built.** They need things only the project owner
can create: an Expo account and EAS project, a development build (Expo Go on Android cannot
receive them), Firebase credentials for Android, and a paid Apple Developer account for iOS.
The `push_subscriptions` table is ready for them. Turning them on also means removing
`enableRemoteNotifications: false` from `app.json`.

## Profile photos

One photo per person, in a private Supabase Storage bucket at `<user id>/avatar.jpg`. The bucket,
its limits (1 MB, JPEG) and its access rules are in `20261228000800_profile_photos.sql`. The app
crops and redraws the photo to 512 by 512 first, which drops hidden details such as location.
Deleting an account from the app removes the photo first, because the database cannot remove
stored files. **If you delete a user from the Supabase dashboard, delete their photo too.**

## Consent

Prayers can show religious beliefs, so sign-up asks for age (18 or over) and consent. Anyone
without a recorded agreement (older accounts, Google sign-in) sees `src/app/consent.tsx` first.
The server records the time and the policy version. `docs/privacy.html` is the published policy;
change its date and `src/constants/policy.ts` together, which a test checks.

## Working offline

- The profile, prayers, streak, history and reminder settings are saved on the phone,
  encrypted, and deleted at log out. Journal entries and testimonies are never saved there.
- A prayer confirmed offline is kept, encrypted, and shown as waiting. It is sent with the
  same id once connected. **It counts from when the server receives it**, because a time
  claimed by a phone could be used to fake a streak.
- Other changes need a connection, and say so.

## Releasing

See [docs/RELEASE.md](docs/RELEASE.md) for test builds and what the app stores require.

## Status

All eight phases of the plan are built except two parts that need the owner's accounts:
push notifications from a server, and the store builds themselves. AI
features are not built. PRAYR has been tested automatically and in a browser, but not yet
on a real phone.
