import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { before, beforeEach, describe, it } from 'node:test';

import { createDatabase, createUser, queryAs } from './harness.mjs';

const HOUR = 3_600_000;
const start = Date.parse('2026-03-02T07:00:00Z');
let db, user, users = 0;

before(async () => { db = await createDatabase(); });
beforeEach(async () => { user = await createUser(db, `streak${users++}@example.com`); });

/** Records a prayer the given number of hours after the start. */
const pray = async (hours, event = randomUUID(), request = null) =>
  (await db.query('select record_prayer_at($1, $2, $3, null, $4) as r',
    [user, event, request, new Date(start + hours * HOUR).toISOString()])).rows[0].r;
const streakAt = async (hours) =>
  (await db.query('select read_streak($1, $2) as s', [user, new Date(start + hours * HOUR).toISOString()])).rows[0].s;
const sessions = async () =>
  (await db.query('select * from prayer_sessions where user_id = $1 order by completed_at', [user])).rows;

// The brief says 24 hours. The owner has since chosen 28, with 18 hours between counted prayers.
describe('the ten streak tests from the brief', () => {
  it('1: the first prayer starts a streak of 1', async () => {
    assert.equal((await streakAt(0)).current, 0);
    const { counted, streak } = await pray(0);
    assert.ok(counted);
    assert.deepEqual([streak.current, streak.longest, streak.total_periods, streak.is_active], [1, 1, 1, true]);
    assert.equal(Date.parse(streak.expires_at), start + 28 * HOUR);
  });

  it('2: a second prayer after 23 hours makes 2, and restarts the 28 hours', async () => {
    await pray(0);
    const { streak } = await pray(23);
    assert.equal(streak.current, 2);
    assert.equal(Date.parse(streak.expires_at), start + 51 * HOUR);
  });

  it('3: a second prayer after 29 hours begins again at 1', async () => {
    await pray(0);
    assert.equal((await pray(29)).streak.current, 1);
  });

  it('4: three prayers close together count once, and all are recorded', async () => {
    await pray(0);
    assert.equal((await pray(1)).counted, false);
    const { counted, streak } = await pray(6);
    assert.deepEqual([counted, streak.current, streak.total_periods], [false, 1, 1]);
    assert.equal(Date.parse(streak.expires_at), start + 28 * HOUR);
    assert.deepEqual((await sessions()).map((s) => s.streak_count), [1, null, null]);
  });

  it('5 and 9: with no prayer after 28 hours the streak reads 0, whenever it is opened', async () => {
    await pray(0);
    await pray(20);
    assert.equal((await streakAt(47.9)).current, 2);
    const later = await streakAt(48);
    assert.deepEqual([later.current, later.is_active, later.longest], [0, false, 2]);
  });

  it('6: a prayer after expiry begins again at 1 and keeps the longest', async () => {
    await pray(0);
    await pray(20);
    const { streak } = await pray(100);
    assert.deepEqual([streak.current, streak.longest, streak.total_periods], [1, 2, 3]);
  });

  it('7: changing timezone changes nothing', async () => {
    await pray(0);
    const before = await streakAt(10);
    await queryAs(db, user, "select save_reminders(true, '{07:00}', 'daily', 'Pacific/Kiritimati')");
    await db.query("set timezone = 'America/New_York'");
    const after = await streakAt(10);
    await db.query("set timezone = 'UTC'");
    assert.equal(after.current, before.current);
    assert.equal(Date.parse(after.expires_at), Date.parse(before.expires_at));
  });

  it('8: the same completion sent twice is recorded once and answers the same', async () => {
    const event = randomUUID();
    assert.equal((await pray(0, event)).counted, true);
    const again = await pray(13, event);
    assert.deepEqual([again.counted, again.streak.current, again.streak.total_periods], [true, 1, 1]);
    assert.equal((await sessions()).length, 1);
  });

  it('10: extra prayers do not stop the next one counting exactly once', async () => {
    for (const hour of [0, 1, 5, 20, 21]) await pray(hour);
    assert.equal((await streakAt(21)).current, 2);
    assert.equal((await sessions()).length, 5);
  });
});

it('counts again from exactly 18 hours, and until just before 28', async () => {
  await pray(0);
  assert.equal((await pray(17.99)).counted, false);
  assert.equal((await pray(18)).streak.current, 2);
  assert.equal((await pray(45.99)).streak.current, 3);
  assert.equal((await pray(73.99)).streak.current, 1);
});

it('follows the example in the brief', async () => {
  await pray(0); // Monday 7:00
  assert.equal((await pray(23.5)).streak.current, 2); // Tuesday 6:30
  assert.equal((await pray(49)).streak.current, 3); // Wednesday 8:00, kept by the spare hours
  assert.equal((await pray(78)).streak.current, 1); // Thursday 13:00
});

describe('what the app may do', () => {
  it('records through record_prayer with the server time, and updates the request', async () => {
    const id = (await queryAs(db, user, "insert into prayer_requests (title) values ('Exams') returning id")).rows[0].id;
    const { r } = (await queryAs(db, user, 'select record_prayer($1, $2, 90) as r', [randomUUID(), id])).rows[0];
    assert.equal(r.streak.current, 1);
    assert.ok(Math.abs(Date.parse(r.streak.last_completed_at) - Date.now()) < 60_000);
    const { rows } = await queryAs(db, user, 'select last_prayed_at from prayer_requests');
    assert.equal(new Date(rows[0].last_prayed_at).getTime(), new Date((await sessions())[0].completed_at).getTime());
    assert.equal((await sessions())[0].duration_seconds, 90);
    assert.equal((await queryAs(db, user, 'select get_streak() as s')).rows[0].s.current, 1);
  });

  it("neither touches nor reveals another person's request, and keeps the prayer", async () => {
    const other = await createUser(db, `other${users}@example.com`);
    const id = (await queryAs(db, other, "insert into prayer_requests (title) values ('Private') returning id")).rows[0].id;
    await queryAs(db, user, 'select record_prayer($1, $2)', [randomUUID(), id]);
    assert.equal((await sessions())[0].prayer_request_id, null);
    assert.equal((await queryAs(db, other, 'select last_prayed_at from prayer_requests')).rows[0].last_prayed_at, null);
  });

  it('cannot choose the time, reach the internals, or use them signed out', async () => {
    for (const call of [
      `record_prayer_at('${user}', gen_random_uuid(), null, null, now())`,
      `read_streak('${user}', now())`,
    ]) await assert.rejects(queryAs(db, user, `select ${call}`), { code: '42501' });
    for (const call of ['record_prayer(gen_random_uuid())', 'get_streak()']) {
      await assert.rejects(queryAs(db, null, `select ${call}`), { code: '42501' });
    }
  });

  it('rejects an impossible duration without changing the streak', async () => {
    await assert.rejects(queryAs(db, user, 'select record_prayer(gen_random_uuid(), null, -5)'), { code: '23514' });
    assert.equal((await streakAt(0)).total_periods, 0);
  });
});
