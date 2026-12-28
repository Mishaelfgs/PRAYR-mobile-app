# Morning notes, 28 December 2026

## Questions for you

Nothing critical stopped the work, so nothing is blocked on these. When you have a moment:

1. **How far apart must two prayers be for the streak to grow?** I used **12 hours**. The other
   sensible choice is 18, which is closer to "once a day".
2. **Should there be a grace period?** Someone who prays at 7:00 one day and 7:05 the next loses
   their streak, because your rule says exactly 24 hours. A few spare hours would be kinder. I
   kept your rule as written.
3. **What should the app's permanent id be?** Something like `com.yourname.prayr`. It is only
   needed for the first installable build, and can never change once PRAYR is in a store.

## Start here (one coffee)

**Run the database update.** Until then the new screens say "PRAYR's database needs its latest
update".

1. Open `prayr-database-update.sql`, next to the `prayr` folder, and copy all of it.
2. In Supabase: SQL Editor, New query, paste, Run. If it warns about changing data, confirm.
   The script only adds things, and changes one reminder setting nobody has used yet.
3. "Success. No rows returned" means it worked. Refresh PRAYR and press **Start Praying**.

Run it once. A second run stops with an error and changes nothing.

## Finished

All on `main` in GitHub, one commit per phase.

- **Phase 4:** praying with an optional timer, the 24-hour streak, live countdown, celebration,
  history.
- **Phase 5:** reminders that work with the app closed, streak alerts, and settings for
  reminders, profile and password.
- **Phase 6:** the journal (write, edit, delete, search, browse by month, mood, link to a
  prayer), the answered prayers timeline, the activity calendar and milestones.
- **Phase 7:** opening the app without a connection, and keeping a prayer made offline until it
  can be sent.
- **Phase 8, the part I could do:** build settings and a release guide in `docs/RELEASE.md`.

Checks: 87 app tests and 55 database tests pass, and the Android and iPhone code both bundle. I
also used the app in a browser against a practice copy of your database.

## What broke, and is fixed

- On phones, a lost connection would have said "Something went wrong" instead of "Check your
  connection". Phones word that error differently from browsers.
- Opening the app offline after an hour would have shown the login screen.

No unfinished code was left on a branch. The unfinished parts below were never started.

## Not done, or not checked

- **Never run on a real phone.** Reminders, vibration and encrypted storage can only be proved
  there. This is the biggest unknown. Trying it is free on Android (Expo Go); on an iPhone it needs a
  paid Apple Developer account.
- **Your live database was not touched**, so the new features have not run against it.
- **Push notifications from a server** need an Expo account, Firebase and a paid Apple account.
  The reminders above do not need them.
- **Store builds** need your accounts. Profile pictures and AI features are not built.
- Two prayers sent at the very same instant were only tested as repeats of one prayer.

## Decisions I made, and why

| Decision | Why |
| --- | --- |
| Prayers must be 12 hours apart to grow the streak; all are recorded | Your rules say another prayer within 24 hours adds one, but also that three in a day count as one. This satisfies all ten of your tests. |
| Reminders are scheduled on the phone, not sent by a server | They work with the app closed and need no accounts. |
| Prayer titles stay out of notifications unless switched on | Others may see a locked phone. |
| No streak alerts between 10 pm and 7 am; they come at 9 pm instead | Nobody wants waking for a streak. |
| An offline prayer counts from when it reaches the server | You asked that phone times cannot be used to cheat a streak. Someone offline past their deadline does lose the streak. |
| The journal is never saved for offline use | It is the most private part. The cost is that it needs a connection. |
| Leaving a half-written journal entry asks first | Losing private writing to a stray swipe is awful. |
| Changing a password needs the current one | An unlocked phone should not be enough to take over an account. |
