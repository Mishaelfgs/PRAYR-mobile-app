import { scriptures } from '@/constants/scriptures';
import { scriptureFor } from '@/lib/daily-scripture';
import { defaultPreferences, parsePreferences } from '@/lib/storage';
import { greetingFor } from '@/utils/greeting';

const at = (hour: number, minute = 0) => new Date(2026, 0, 5, hour, minute);

describe('greetingFor', () => {
  it.each([
    [3, 59, 'Good evening'],
    [4, 0, 'Good morning'],
    [11, 59, 'Good morning'],
    [12, 0, 'Good afternoon'],
    [17, 0, 'Good evening'],
  ])('at %i:%i says %s', (hour, minute, expected) => {
    expect(greetingFor(at(hour, minute))).toBe(expected);
  });
});

it('greets by first name', () => {
  expect(greetingFor(at(9), ' Ana Silva ')).toBe('Good morning, Ana');
});

describe('scriptureFor', () => {
  it('keeps one verse for the whole local day, then moves on', () => {
    expect(scriptureFor(at(0, 1))).toBe(scriptureFor(at(23, 59)));
    expect(scriptureFor(new Date(2026, 0, 6))).not.toBe(scriptureFor(at(12)));
  });

  it('visits every verse in one cycle', () => {
    const seen = new Set(scriptures.map((_, i) => scriptureFor(new Date(2026, 0, 1 + i)).reference));
    expect(seen.size).toBe(scriptures.length);
  });
});

describe('parsePreferences', () => {
  it('falls back to defaults for missing, corrupt or null data', () => {
    for (const raw of [null, '{oops', 'null']) expect(parsePreferences(raw)).toEqual(defaultPreferences);
  });

  it('keeps valid fields and drops an unknown theme', () => {
    expect(parsePreferences('{"theme":"neon"}')).toEqual({ theme: 'system' });
    expect(parsePreferences('{"theme":"dark"}')).toEqual({ theme: 'dark' });
  });
});
