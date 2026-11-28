import { describe, expect, it } from 'vitest';
import { today, bundled, isoDate, nextFestivals } from './today';
import categories from '../../data/categories.json';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9, 0, 0);

describe('today()', () => {
  it('2026-11-08 is Diwali', () => {
    const t = today(at(2026, 11, 8));
    expect(t.festivalsToday.map((f) => f.id)).toContain('diwali-2026');
    expect(t.weekday.day).toBe(0);
  });
  it('a Tuesday maps to Hanuman', () => {
    const t = today(at(2026, 12, 1));
    expect(t.weekday.deity).toBe('hanuman');
    expect(t.weekday.name.en).toBe('Tuesday');
  });
  it('shows Diwali as upcoming inside its lead days, with a countdown', () => {
    const t = today(at(2026, 11, 4));
    const d = t.upcoming.find((u) => u.festival.id === 'diwali-2026');
    expect(d?.daysAway).toBe(4);
  });
  it('does not show Diwali upcoming before its lead window', () => {
    const t = today(at(2026, 10, 25));
    expect(t.upcoming.find((u) => u.festival.id === 'diwali-2026')).toBeUndefined();
  });
  it('multi-day festivals are active on every day of the range', () => {
    expect(today(at(2026, 10, 14)).festivalsToday.map((f) => f.id)).toContain('sharad-navratri-2026');
    expect(today(at(2026, 10, 20)).festivalsToday.map((f) => f.id)).not.toContain('sharad-navratri-2026');
  });
  it('returns the tithi observance for the day', () => {
    const t = today(at(2026, 11, 20));
    expect(t.observances.map((o) => o.type)).toContain('ekadashi');
  });
  it('quiet day has no festival', () => {
    expect(today(at(2026, 6, 6)).festivalsToday).toEqual([]);
  });
  it('isoDate is timezone independent', () => {
    expect(isoDate(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01');
  });
});

describe('nextFestivals', () => {
  it('finds the next festivals even when none is inside its lead window', () => {
    const n = nextFestivals(3, at(2026, 11, 28));
    expect(n.length).toBe(3);
    expect(n.map((u) => u.festival.id)).toEqual(['gita-jayanti-2026', 'makar-sankranti-2027', 'vasant-panchami-2027']);
    expect(n[0].daysAway).toBe(22);
  });
  it('excludes today', () => {
    expect(nextFestivals(5, at(2026, 11, 8)).every((u) => u.daysAway > 0)).toBe(true);
  });
});

describe('data integrity', () => {
  const ids = new Set(categories.map((c) => c.id));
  it('weekday deities and festival categories exist', () => {
    for (const w of bundled.weekdays) {
      expect(ids.has(w.deity)).toBe(true);
      w.also.forEach((a) => expect(ids.has(a)).toBe(true));
    }
    for (const f of bundled.festivals) f.categoryIds.forEach((c) => expect(ids.has(c), `${f.id}:${c}`).toBe(true));
    for (const o of bundled.observances) o.categoryIds.forEach((c) => expect(ids.has(c), `${o.id}:${c}`).toBe(true));
  });
  it('ids are unique and dates are valid', () => {
    const all = [...bundled.festivals, ...bundled.observances].map((x) => x.id);
    expect(new Set(all).size).toBe(all.length);
    for (const x of [...bundled.festivals, ...bundled.observances]) {
      expect(Number.isNaN(Date.parse(x.date))).toBe(false);
    }
  });
  it('every dated data file names its sources', async () => {
    const files = await Promise.all([
      import('../../data/festivals/2026.json'), import('../../data/festivals/2027.json'),
      import('../../data/observances/2026.json'), import('../../data/observances/2027.json'),
    ]);
    for (const f of files) {
      const src = (f as unknown as { _source: string[] })._source;
      expect(src.length).toBeGreaterThanOrEqual(2);
      expect(src.join(' ')).toMatch(/drikpanchang\.com/);
    }
  });
  it('has the seed deities and content types', () => {
    expect(categories.filter((c) => c.kind === 'deity').length).toBe(23);
    expect(categories.filter((c) => c.kind === 'content').length).toBe(9);
    for (const c of categories) for (const t of (c as { contentTypes?: string[] }).contentTypes ?? []) {
      expect(ids.has(t) || t in c.queries, `${c.id}:${t}`).toBe(true);
    }
  });
});
