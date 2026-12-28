import assert from 'node:assert/strict';
import { before, it } from 'node:test';

import { createDatabase, createUser, queryAs } from './harness.mjs';

let db, ana, ben;
const add = (as, name, bucket = 'avatars') =>
  queryAs(db, as, 'insert into storage.objects (bucket_id, name) values ($1, $2) returning name', [bucket, name]);

before(async () => {
  db = await createDatabase();
  ana = await createUser(db, 'ana@example.com');
  ben = await createUser(db, 'ben@example.com');
  await db.query("insert into storage.buckets (id, name) values ('other', 'other')");
  await add(ana, `${ana}/avatar.jpg`);
});

it('keeps photos private, small, and JPEG only', async () => {
  const { rows } = await db.query("select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'avatars'");
  assert.equal(rows[0].public, false);
  assert.equal(Number(rows[0].file_size_limit), 1048576);
  assert.deepEqual(rows[0].allowed_mime_types, ['image/jpeg']);
});

it('lets only the owner see, replace or remove a photo', async () => {
  const one = `'${ana}/avatar.jpg'`;
  assert.equal((await queryAs(db, ana, 'select 1 from storage.objects')).rows.length, 1);
  for (const stranger of [ben, null]) {
    assert.equal((await queryAs(db, stranger, 'select 1 from storage.objects')).rows.length, 0);
    assert.equal((await queryAs(db, stranger, `update storage.objects set owner_id = 'x' where name = ${one} returning 1`)).rows.length, 0);
    assert.equal((await queryAs(db, stranger, `delete from storage.objects where name = ${one} returning 1`)).rows.length, 0);
    await assert.rejects(add(stranger, `${ana}/avatar.jpg`), { code: '42501' });
  }
  assert.equal((await queryAs(db, ana, `update storage.objects set owner_id = 'x' where name = ${one} returning 1`)).rows.length, 1);
});

it('allows one photo each, under its fixed name, in this bucket only', async () => {
  for (const name of [`${ana}/second.jpg`, `${ana}/more/avatar.jpg`, 'avatar.jpg']) {
    await assert.rejects(add(ana, name), { code: '42501' });
  }
  await assert.rejects(add(ana, `${ana}/avatar.jpg`, 'other'), { code: '42501' });
  await assert.rejects(queryAs(db, ana, `update storage.objects set name = '${ben}/avatar.jpg' returning 1`), { code: '42501' });
});

it('points a profile only at its own photo', async () => {
  const point = (value) => queryAs(db, ana, 'update profiles set avatar_url = $1 where id = $2', [value, ana]);
  await point(`${ana}/avatar.jpg`);
  await point(null);
  for (const value of [`${ben}/avatar.jpg`, 'https://example.com/tracker.jpg']) {
    await assert.rejects(point(value), { code: '23514' });
  }
});
