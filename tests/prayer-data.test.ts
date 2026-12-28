import { testimonySchema } from '@/lib/validation';
import { markAnswered, updatePrayerRequest } from '@/services/prayer.service';
import type { PrayerRequest } from '@/types/database';
import { daysAgo, fromDay, toDay } from '@/utils/dates';
import { allCategories, filterRequests, matchCategory, pickTodaysPrayer } from '@/utils/prayers';

const mockFetch = jest.fn();
jest.mock('@/lib/supabase', () => ({
  supabase: jest.requireActual('@supabase/supabase-js').createClient('https://example.supabase.co', 'key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (...args: unknown[]) => mockFetch(...args) },
  }),
}));

const make = (changes: Partial<PrayerRequest>) =>
  ({ title: 'x', description: '', category: 'Others', priority: 'normal', status: 'active', scripture_reference: null, ...changes }) as PrayerRequest;
const reply = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status });

describe('markAnswered', () => {
  const testimony = { title: 'Passed', testimony: 'Thankful', answered_at: '2026-01-02T12:00:00.000Z' };
  beforeEach(() => mockFetch.mockReset());
  const calls = () => mockFetch.mock.calls.map(([url, init]) => `${init.method} ${new URL(url).pathname.split('/').pop()}`);

  it('saves the testimony, then the status', async () => {
    mockFetch.mockResolvedValueOnce(reply(201)).mockResolvedValueOnce(reply(200, { id: 'r1' }));
    await markAnswered('r1', testimony);
    expect(calls()).toEqual(['POST answered_prayers', 'PATCH prayer_requests']);
  });

  it('updates the testimony already there when retried', async () => {
    mockFetch
      .mockResolvedValueOnce(reply(409, { code: '23505', message: 'duplicate' }))
      .mockResolvedValueOnce(reply(200, { id: 't1' }))
      .mockResolvedValueOnce(reply(200, { id: 'r1' }));
    await markAnswered('r1', testimony);
    expect(calls()).toEqual(['POST answered_prayers', 'PATCH answered_prayers', 'PATCH prayer_requests']);
  });

  it('leaves the status alone when the testimony was not saved', async () => {
    mockFetch.mockResolvedValueOnce(reply(403, { code: '42501', message: 'denied' }));
    await expect(markAnswered('r1', testimony)).rejects.toMatchObject({ code: '42501' });
    expect(calls()).toEqual(['POST answered_prayers']);
  });

  it('treats a change to a missing request as a failure', async () => {
    mockFetch.mockResolvedValueOnce(reply(406, { code: 'PGRST116', message: 'no rows' }));
    await expect(updatePrayerRequest('gone', { status: 'archived' })).rejects.toMatchObject({ code: 'PGRST116' });
  });
});

it('searches every field, needing all the words', () => {
  const list = [make({ title: 'Exams', category: 'Education' }), make({ title: 'Mum', scripture_reference: 'Psalm 23' }), make({ title: 'Exams', status: 'archived' })];
  expect(filterRequests(list, 'active', ' EXAMS educ ')).toEqual([list[0]]);
  expect(filterRequests(list, 'active', 'psalm')).toEqual([list[1]]);
  expect(filterRequests(list, 'active', 'exams psalm')).toEqual([]);
});

it("picks today's prayer by priority, then newest, and only from active ones", () => {
  const list = [make({ title: 'a', status: 'answered', priority: 'high' }), make({ title: 'b' }), make({ title: 'c', priority: 'high' }), make({ title: 'd', priority: 'high' })];
  expect(pickTodaysPrayer(list)?.title).toBe('c');
  expect(pickTodaysPrayer([list[0]])).toBeUndefined();
});

it('remembers made-up categories without near-duplicates', () => {
  const options = allCategories([make({ category: 'Church' }), make({ category: 'church' }), make({ category: 'family' })]);
  expect(options.filter((name) => /church|family/i.test(name))).toEqual(['Family', 'Church']);
  expect(matchCategory(' CHURCH ', options)).toBe('Church');
  expect(matchCategory(' Music ', options)).toBe('Music');
});

it('accepts real days up to today', () => {
  const check = (answeredOn: string) => testimonySchema.safeParse({ title: '', testimony: '', answeredOn }).success;
  expect(fromDay('2026-02-30')).toBeNull();
  expect(check('2024-02-29')).toBe(true);
  expect(check(toDay(new Date()))).toBe(true);
  expect(check(toDay(daysAgo(-1)))).toBe(false);
  expect(check('yesterday')).toBe(false);
});
