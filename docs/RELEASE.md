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

## A test build for an iPhone

This works from Windows, because Expo builds it on its own computers. It needs the paid Apple
Developer Program, even for your own phone.

1. Join at <https://developer.apple.com/programs/> and wait for Apple to approve it.
2. Do steps 1 to 3 of the Android test build above, if you have not already.
3. Run `npx eas-cli device:create` and open the link it gives on the iPhone, to register it.
4. Run `npx eas-cli build --platform ios --profile preview`. Sign in to Apple when it asks, and
   choose the app id (**permanent once in a store**).
5. Open the finished build's link on the iPhone and install it. If iOS asks, turn on Developer
   Mode in Settings, Privacy & Security.

## Before the stores

- [ ] Apply every file in `supabase/migrations` to the live project.
- [ ] In Supabase, Authentication, URL Configuration: add `prayr://**` to the redirect URLs.
      Without it, email links cannot open the installed app.
- [ ] Set up your own email sender (Authentication, Emails, SMTP). Supabase's built-in one is
      only meant for testing and sends very few emails an hour.
- [ ] Finish and publish `docs/privacy.html` and `docs/delete-account.html`. Both stores ask for a
      privacy policy, and Google Play also asks for the deletion page. Set the
      date, delete the draft box, and make sure every promise is one you will keep. They are
      drafts, not legal advice.
- [ ] Then link the policy from the sign-up and Profile screens, and ask for consent to store
      religious content, and that the person is 18 or over, at sign-up. The policy says both.
- [ ] Ask a Nigerian data protection adviser about registering with the NDPC, storing data in
      Ireland, and how firmly age must be checked. Nigerian law treats under-18s as children.
- [ ] When someone asks by email to be deleted, check that they own the address, delete their
      photo (Storage, `avatars`), then the user (Authentication, Users).
- [ ] Update the policy whenever PRAYR stores something new or uses another company, such as an
      email sender, Google sign-in or push notifications.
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
