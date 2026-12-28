# Releasing PRAYR

Nothing here has been run yet. Building needs an Expo account, and the stores need paid
developer accounts, which only the project owner can create.

## A test build for Android

This makes an installable file for your own phone. No Google account is needed.

1. Create a free account at <https://expo.dev/signup>.
2. In the project folder, run `npx eas-cli login`, then `npx eas-cli init`. The second links
   the project and adds its id to `app.json`; commit that change.
3. Give the build its settings, with the values from `.env.local`:

   ```
   npx eas-cli env:set --name EXPO_PUBLIC_SUPABASE_URL --value <url> --environment preview --visibility plaintext
   npx eas-cli env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value <key> --environment preview --visibility plaintext
   ```

   Both are public by design. Never add a secret or service-role key.
4. Run `npx eas-cli build --platform android --profile preview`. It asks for an application
   id such as `com.yourname.prayr`. **This can never change once the app is in a store.**

## Before the stores

- [ ] Apply every file in `supabase/migrations` to the live project.
- [ ] In Supabase, Authentication, URL Configuration: add `prayr://**` to the redirect URLs.
      Without it, email links cannot open the installed app.
- [ ] Set up your own email sender (Authentication, Emails, SMTP). Supabase's built-in one is
      only meant for testing and sends very few emails an hour.
- [ ] Publish a privacy policy on a web page. Both stores require its address. It should
      cover what is stored (name, email, prayers, journal, prayer times), where (Supabase),
      that it is not end-to-end encrypted, and how to delete it.
- [ ] Publish a web page where someone can ask for their account to be deleted. Google Play
      requires this as well as the button in the app.
- [ ] If Google sign-in is switched on, add Sign in with Apple before submitting to Apple,
      which asks apps offering one to offer an equivalent.
- [ ] Answer Apple's encryption question. PRAYR encrypts saved data on the phone and uses
      HTTPS; check which exemption applies.
- [ ] Fill in each store's privacy form. Religious belief counts as sensitive information.
- [ ] Try the real build on a real Android phone and iPhone: reminders with the app closed, a
      restart, a timezone change, aeroplane mode, large text, and a screen reader.
- [ ] Repeat the `env:set` commands with `--environment production`.

## Store builds

```
npx eas-cli build --platform all --profile production
npx eas-cli submit --platform all --profile production
```

Google Play costs $25 once, and Apple's developer programme $99 a year; check current prices.
