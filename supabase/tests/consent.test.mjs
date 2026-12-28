import assert from 'node:assert/strict';
import { before, it } from 'node:test';

import { createDatabase, createUser, queryAs } from './harness.mjs';

let db;
const consentOf = async (id) => (await queryAs(db, id, 'select policy_version, policy_accepted_at from profiles')).rows[0];
before(async () => { db = await createDatabase(); });

it('records an agreement given at sign-up, with the server time', async () => {
  const id = await createUser(db, 'new@example.com', { full_name: 'New', policy_version: '2026-12-28' });
  const { policy_version, policy_accepted_at } = await consentOf(id);
  assert.equal(policy_version, '2026-12-28');
  assert.ok(Math.abs(Date.parse(policy_accepted_at) - Date.now()) < 60_000);
});

it('does not assume agreement, or let an odd value block an account', async () => {
  for (const [email, metadata] of [['google@example.com', { name: 'G' }], ['odd@example.com', { policy_version: 'yes please' }]]) {
    assert.deepEqual(await consentOf(await createUser(db, email, metadata)), { policy_version: null, policy_accepted_at: null });
  }
});

it('lets someone agree later, for themselves only, and not write the record directly', async () => {
  const [ana, ben] = [await createUser(db, 'ana@example.com'), await createUser(db, 'ben@example.com')];
  await assert.rejects(queryAs(db, ana, "update profiles set policy_accepted_at = '2020-01-01'"), { code: '42501' });
  await assert.rejects(queryAs(db, null, "select accept_policy('2026-12-28')"), { code: '42501' });
  await assert.rejects(queryAs(db, ana, 'select accept_policy(null)'), { code: '22004' });
  await assert.rejects(queryAs(db, ana, "select accept_policy('anything')"), { code: '23514' });
  await queryAs(db, ana, "select accept_policy('2026-12-28')");
  assert.ok((await consentOf(ana)).policy_accepted_at);
  assert.equal((await consentOf(ben)).policy_accepted_at, null);
});
