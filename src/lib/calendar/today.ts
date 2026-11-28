import weekdays from '../../data/weekdays.json';
import f2026 from '../../data/festivals/2026.json';
import f2027 from '../../data/festivals/2027.json';
import o2026 from '../../data/observances/2026.json';
import o2027 from '../../data/observances/2027.json';

export interface Localized { en: string; hi: string }
export interface Festival {
  id: string; date: string; endDate: string | null; name: Localized;
  categoryIds: string[]; regions: string[]; leadDays: number;
}
export interface Observance {
  id: string; type: string; date: string; name: Localized; categoryIds: string[];
}
export interface WeekdayTheme { day: number; name: Localized; deity: string; also: string[] }

export interface TodayInfo {
  date: string;
  weekday: WeekdayTheme;
  /** Festivals running today (date <= today <= endDate or date). */
  festivalsToday: Festival[];
  /** Upcoming festivals within their own leadDays, soonest first, with day counts. */
  upcoming: { festival: Festival; daysAway: number }[];
  observances: Observance[];
}

export interface CalendarData {
  festivals: Festival[];
  observances: Observance[];
  weekdays: WeekdayTheme[];
}

export const bundled: CalendarData = {
  festivals: [...f2026.festivals, ...f2027.festivals] as Festival[],
  observances: [...o2026.observances, ...o2027.observances] as Observance[],
  weekdays: weekdays.days as WeekdayTheme[],
};

/** Local calendar date as YYYY-MM-DD (no timezone shifts). */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function today(now: Date = new Date(), data: CalendarData = bundled): TodayInfo {
  const iso = isoDate(now);
  const n = dayNumber(iso);
  const weekday = data.weekdays.find((w) => w.day === now.getDay())!;

  const festivalsToday = data.festivals.filter((f) => {
    const start = dayNumber(f.date);
    const end = dayNumber(f.endDate ?? f.date);
    return n >= start && n <= end;
  });

  const upcoming = data.festivals
    .map((festival) => ({ festival, daysAway: dayNumber(festival.date) - n }))
    .filter((u) => u.daysAway > 0 && u.daysAway <= u.festival.leadDays)
    .sort((a, b) => a.daysAway - b.daysAway);

  const observances = data.observances.filter((o) => o.date === iso);
  return { date: iso, weekday, festivalsToday, upcoming, observances };
}

/** The next `n` festivals after today (any distance away), soonest first, with a day count. */
export function nextFestivals(n: number, now: Date = new Date(), data: CalendarData = bundled): { festival: Festival; daysAway: number }[] {
  const today0 = dayNumber(isoDate(now));
  return data.festivals
    .map((festival) => ({ festival, daysAway: dayNumber(festival.date) - today0 }))
    .filter((u) => u.daysAway > 0)
    .sort((a, b) => a.daysAway - b.daysAway)
    .slice(0, n);
}
