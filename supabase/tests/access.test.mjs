import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';

import { createDatabase, createUser, queryAs } from './harness.mjs';

const tables = [
  'profiles', 'prayer_requests', 'prayer_sessions', 'prayer_streaks',
  'prayer_journal', 'answered_prayers', 'notification_preferences', 'push_subscriptions',
];
const denied = { code: '42501' };

let db, ana, ben, anaRequest;
const as = (user, sql, params) => queryAs(db, user, sql, params);

before(async () => {
  db = await createDatabase();
  ana = await createUser(db, 'ana@example.com', { full_name: '  Ana  ' });
  ben = await createUser(db, 'ben@example.com', { name: 'B'.repeat(200) });
  anaRequest = (await as(ana, "insert into prayer_requests (title) values ('Exams') returning id")).rows[0].id;
  // One row per user in every table, so an empty result below means "hidden", not "missing".
  for (const user of [ana, ben]) {
    await db.query("insert into prayer_journal (user_id, title) values ($1, 'Private')", [user]);
    await db.query('insert into answered_prayers (user_id) values ($1)', [user]);
    await db.query('insert into prayer_sessions (user_id, client_event_id) values ($1, gen_random_uuid())', [user]);
    await db.query("insert into push_subscriptions (user_id, expo_push_token, device_platform) values ($1, $1::uuid::text, 'ios')", [user]);
  }
  await db.query("insert into prayer_requests (user_id, title) values ($1, 'Ben only')", [ben]);
});

describe('new accounts', () => {
  it('get a profile, streak and preferences', async () => {
    const { rows } = await as(ana, `select full_name, email, onboarding_completed, current_streak, enabled
      from profiles p join prayer_streaks s on s.user_id = p.id join notification_preferences n on n.user_id = p.id`);
    assert.deepEqual(rows, [{ full_name: 'Ana', email: 'ana@example.com', onboarding_completed: false, current_streak: 0, enabled: false }]);
  });

  it('do not name prayers on the lock screen until asked', async () => {
    assert.equal((await as(ana, 'select prayer_request_reminders as named from notification_preferences')).rows[0].named, false);
    assert.equal((await as(ana, 'update notification_preferences set prayer_request_reminders = true, streak_alerts = false')).affectedRows, 1);
  });

  it('are not blocked by an over-long name', async () => {
    assert.equal((await as(ben, 'select full_name from profiles')).rows[0].full_name.length, 80);
  });

  it('keep the profile email in step with auth', async () => {
    const id = await createUser(db, 'old@example.com');
    await db.query("update auth.users set email = 'new@example.com' where id = $1", [id]);
    assert.equal((await as(id, 'select email from profiles')).rows[0].email, 'new@example.com');
  });
});

describe('privacy', () => {
  it('has row level security on every public table', async () => {
    const { rows } = await db.query(
      "select relname, relrowsecurity from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace");
    assert.deepEqual(rows.map((r) => r.relname).sort(), [...tables].sort());
    assert.ok(rows.every((r) => r.relrowsecurity));
  });

  for (const table of tables) {
    it(`${table}: users see only their own rows, signed-out visitors nothing`, async () => {
      const owner = table === 'profiles' ? 'id' : 'user_id';
      for (const user of [ana, ben]) {
        const { rows } = await as(user, `select ${owner} as owner from ${table}`);
        assert.ok(rows.length > 0);
        assert.ok(rows.every((r) => r.owner === user));
      }
      await assert.rejects(as(null, `select * from ${table}`), denied);
    });
  }

  it("cannot change or delete another user's rows", async () => {
    assert.equal((await as(ben, "update prayer_requests set title = 'x' where id = $1", [anaRequest])).affectedRows, 0);
    assert.equal((await as(ben, 'delete from prayer_requests where id = $1', [anaRequest])).affectedRows, 0);
    assert.equal((await as(ben, "update profiles set full_name = 'x' where id = $1", [ana])).affectedRows, 0);
  });

  it('cannot create rows in another name', async () => {
    await assert.rejects(as(ben, "insert into prayer_requests (user_id, title) values ($1, 'x')", [ana]), denied);
  });

  it("cannot link a journal entry to another user's request", async () => {
    await assert.rejects(
      as(ben, "insert into prayer_journal (title, prayer_request_id) values ('x', $1)", [anaRequest]), { code: '23503' });
  });
});

describe('managing prayer requests', () => {
  it('owners can edit, answer once per request, change the testimony, and delete', async () => {
    const id = (await as(ana, "insert into prayer_requests (title, category, priority, scripture_reference) values ('Rest', 'Church', 'high', 'Psalm 23') returning id")).rows[0].id;
    await as(ana, "update prayer_requests set title = 'Deep rest', scripture_reference = null, status = 'archived' where id = $1", [id]);
    const answer = "insert into answered_prayers (prayer_request_id, title, testimony, answered_at) values ($1, 'T', 'S', '2026-01-02T12:00:00Z')";
    await as(ana, answer, [id]);
    await assert.rejects(as(ana, answer, [id]), { code: '23505' });
    assert.equal((await as(ana, "update answered_prayers set testimony = 'New' where prayer_request_id = $1", [id])).affectedRows, 1);
    assert.equal((await as(ben, "update answered_prayers set testimony = 'x' where prayer_request_id = $1", [id])).affectedRows, 0);
    assert.equal((await as(ana, 'delete from prayer_requests where id = $1', [id])).affectedRows, 1);
  });

  it("nobody can answer another user's request", async () => {
    await assert.rejects(as(ben, 'insert into answered_prayers (prayer_request_id) values ($1)', [anaRequest]), { code: '23503' });
  });
});

describe('server-only data', () => {
  for (const sql of [
    'update prayer_streaks set current_streak = 99, longest_streak = 99',
    'insert into prayer_sessions (user_id, client_event_id) values (auth.uid(), gen_random_uuid())',
    'update prayer_requests set last_prayed_at = now()',
    "update profiles set email = 'x@example.com'",
    'select handle_new_user()',
  ]) {
    it(`the app cannot run: ${sql}`, () => assert.rejects(as(ana, sql), denied));
  }
});

describe('validation', () => {
  for (const [name, sql, code] of [
    ['blank titles', "insert into prayer_requests (title) values ('   ')", '23514'],
    ['unknown statuses', "insert into prayer_requests (title, status) values ('x', 'nope')", '23514'],
    ['unknown prayer times', "update profiles set prayer_times = '{brunch}'", '23514'],
    ['unknown timezones', "update profiles set timezone = 'Mars/Base'", '22023'],
  ]) {
    it(`rejects ${name}`, () => assert.rejects(as(ana, sql), { code }));
  }
});

describe('functions', () => {
  it('save_reminders updates both tables for the caller only', async () => {
    await as(ana, "select save_reminders(true, '{07:00,21:30}', 'weekdays', 'Africa/Lagos')");
    const read = `select enabled, reminder_times::text[] as times, frequency, n.timezone, p.timezone as profile_timezone
      from notification_preferences n join profiles p on p.id = n.user_id`;
    assert.deepEqual((await as(ana, read)).rows[0], {
      enabled: true, times: ['07:00:00', '21:30:00'], frequency: 'weekdays', timezone: 'Africa/Lagos', profile_timezone: 'Africa/Lagos',
    });
    assert.equal((await as(ben, read)).rows[0].enabled, false);
  });

  it('save_reminders changes nothing if any part is invalid', async () => {
    await assert.rejects(as(ben, "select save_reminders(true, '{07:00}', 'daily', 'Mars/Base')"), { code: '22023' });
    assert.equal((await as(ben, 'select enabled from notification_preferences')).rows[0].enabled, false);
  });

  it('list_timezones returns names that save_reminders accepts', async () => {
    const zones = (await as(ana, 'select list_timezones() as zones')).rows[0].zones;
    assert.ok(zones.length > 300);
    assert.ok(zones.includes('Africa/Lagos') && zones.includes('UTC'));
  });

  it('are closed to signed-out visitors', async () => {
    for (const call of ['delete_account()', 'list_timezones()', "save_reminders(true, '{}', 'daily', 'UTC')"]) {
      await assert.rejects(as(null, `select ${call}`), denied);
    }
  });

  it('deleting a request keeps its testimony', async () => {
    const { rows } = await as(ana, "insert into prayer_requests (title) values ('Job') returning id");
    await as(ana, "insert into answered_prayers (prayer_request_id, testimony) values ($1, 'Kept')", [rows[0].id]);
    await as(ana, 'delete from prayer_requests where id = $1', [rows[0].id]);
    const kept = await as(ana, "select prayer_request_id from answered_prayers where testimony = 'Kept'");
    assert.deepEqual(kept.rows, [{ prayer_request_id: null }]);
  });

  it("delete_account removes all of the caller's data and nobody else's", async () => {
    await as(ana, 'select delete_account()');
    for (const table of tables) {
      const owner = table === 'profiles' ? 'id' : 'user_id';
      const { rows } = await db.query(`select distinct ${owner} as owner from ${table}`);
      assert.ok(!rows.some((r) => r.owner === ana), `${table} still has the deleted user`);
      assert.ok(rows.some((r) => r.owner === ben), `${table} lost another user`);
    }
  });
});
