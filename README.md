# PRAYR

A private prayer companion for Android and iOS. _Consistency in prayer, one moment at a time._

## Run it

```
npm install
npm start
```

Scan the QR code with Expo Go (it must support Expo SDK 58). `npm run web` is a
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

## Status

Phases 1 to 3 are built: design foundation, accounts, onboarding, database and access
rules, and prayer requests (add, edit, search, archive, answer with a testimony, delete).
Prayer sessions and streaks are Phase 4, sending reminders Phase 5, and the journal,
answered prayers timeline and progress Phase 6.
