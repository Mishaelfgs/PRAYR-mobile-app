import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';

import { createDatabase, createUser, queryAs } from './harness.mjs';

let db, ana, ben;
const as = (user, sql, params) => queryAs(db, user, sql, params);
const search = async (user, { text = '', from = null, to = null, offset = 0 } = {}) =>
  (await as(user, 'select search_journal($1, $2, $3, $4) as found', [text, from, to, offset])).rows[0].found;
const titles = async (...args) => (await search(...args)).map(({ title }) => title);
const write = (user, title, content, day, mood = null) =>
  as(user, 'insert into prayer_journal (title, content, entry_date, mood) values ($1, $2, $3, $4)', [title, content, day, mood]);

before(async () => {
  db = await createDatabase();
  ana = await createUser(db, 'ana@example.com');
  ben = await createUser(db, 'ben@example.com');
  await write(ana, 'First', 'Thankful for a 100% calm morning', '2026-01-31');
  await write(ana, 'Second', 'A hard day', '2026-02-01', 'Heavy');
  await write(ana, 'Third', 'Calm again', '2026-02-28');
  await write(ben, 'Private to Ben', 'calm', '2026-02-02');
});

describe('the journal', () => {
  it('lists only your own entries, newest day first', async () => {
    assert.deepEqual(await titles(ana), ['Third', 'Second', 'First']);
    assert.deepEqual(await titles(ben), ['Private to Ben']);
    await assert.rejects(search(null), { code: '42501' });
  });

  it('finds entries containing every word, treating symbols as plain text', async () => {
    assert.deepEqual(await titles(ana, { text: ' CALM ' }), ['Third', 'First']);
    assert.deepEqual(await titles(ana, { text: 'morning calm' }), ['First']);
    assert.deepEqual(await titles(ana, { text: '100%' }), ['First']);
    assert.deepEqual(await titles(ana, { text: 'heavy' }), ['Second']);
    assert.deepEqual(await titles(ana, { text: '%' }), ['First']);
  });

  it('filters by day, including both ends', async () => {
    assert.deepEqual(await titles(ana, { from: '2026-02-01', to: '2026-02-28' }), ['Third', 'Second']);
  });

  it('returns thirty at a time', async () => {
    const cara = await createUser(db, 'cara@example.com');
    for (let i = 0; i < 31; i++) await write(cara, 'Day', '', '2026-03-01');
    const first = await search(cara);
    const rest = await search(cara, { offset: 30 });
    assert.deepEqual([first.length, rest.length], [30, 1]);
    assert.equal(new Set([...first, ...rest].map(({ id }) => id)).size, 31);
  });

  it('keeps an entry when its linked prayer is deleted, and cannot link to someone else\'s', async () => {
    const id = (await as(ana, "insert into prayer_requests (title) values ('Exams') returning id")).rows[0].id;
    await assert.rejects(as(ben, "insert into prayer_journal (title, prayer_request_id) values ('x', $1)", [id]), { code: '23503' });
    await as(ana, "insert into prayer_journal (title, prayer_request_id) values ('Linked', $1)", [id]);
    await as(ana, 'delete from prayer_requests where id = $1', [id]);
    assert.equal((await search(ana, { text: 'linked' }))[0].prayer_request_id, null);
  });
});

describe('activity', () => {
  const activity = async (user, zone) => (await as(user, 'select get_activity($1) as a', [zone])).rows[0].a;

  it('counts prayers on the local day they happened', async () => {
    for (const at of ['2026-03-01T23:30:00Z', '2026-03-02T10:00:00Z', '2026-03-02T11:00:00Z']) {
      await db.query('insert into prayer_sessions (user_id, client_event_id, completed_at) values ($1, gen_random_uuid(), $2)', [ana, at]);
    }
    assert.deepEqual(await activity(ana, 'UTC'), [{ day: '2026-03-01', count: 1 }, { day: '2026-03-02', count: 2 }]);
    assert.deepEqual(await activity(ana, 'Africa/Lagos'), [{ day: '2026-03-02', count: 3 }]);
  });

  it('shows nobody else\'s', async () => {
    assert.deepEqual(await activity(ben, 'UTC'), []);
    await assert.rejects(activity(null, 'UTC'), { code: '42501' });
  });
});
