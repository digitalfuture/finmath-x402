import type { BusinessCalendar, BusinessDaysInput, RollConvention } from "../types.js";

function iso(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseIsoDate(raw: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || "").trim());
  if (!m) throw new Error(`Invalid date '${raw}' (expected YYYY-MM-DD)`);
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (
    d.getUTCFullYear() !== Number(m[1]) ||
    d.getUTCMonth() !== Number(m[2]) - 1 ||
    d.getUTCDate() !== Number(m[3])
  ) {
    throw new Error(`Non-existent calendar date '${raw}'`);
  }
  return d;
}

function formatDate(d: Date): string {
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

function addCalendarDays(d: Date, delta: number): Date {
  const next = new Date(d.getTime());
  next.setUTCDate(next.getUTCDate() + delta);
  return next;
}

// Meeus/Jones/Butcher Gregorian Easter algorithm
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function nthWeekday(year: number, month1: number, weekday: number, n: number): Date {
  const d = new Date(Date.UTC(year, month1 - 1, 1));
  const diff = (weekday - d.getUTCDay() + 7) % 7;
  return addCalendarDays(d, diff + (n - 1) * 7);
}

function lastWeekday(year: number, month1: number, weekday: number): Date {
  const d = new Date(Date.UTC(year, month1, 0)); // last day of month1
  const diff = (d.getUTCDay() - weekday + 7) % 7;
  return addCalendarDays(d, -diff);
}

function observedUsHoliday(d: Date): Date {
  const wd = d.getUTCDay();
  if (wd === 6) return addCalendarDays(d, -1); // Saturday -> Friday
  if (wd === 0) return addCalendarDays(d, 1); // Sunday -> Monday
  return d;
}

function observedUkHoliday(d: Date): Date {
  const wd = d.getUTCDay();
  if (wd === 6) return addCalendarDays(d, 2); // Saturday -> Monday
  if (wd === 0) return addCalendarDays(d, 1); // Sunday -> Monday
  return d;
}

function getHolidaysForYear(year: number, calendar: BusinessCalendar): Set<string> {
  const set = new Set<string>();
  const easter = easterSunday(year);

  if (calendar === "US") {
    // NYSE / US Federal holidays
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 0, 1))))); // New Year's Day
    set.add(formatDate(nthWeekday(year, 1, 1, 3))); // MLK Day
    set.add(formatDate(nthWeekday(year, 2, 1, 3))); // Presidents' Day
    set.add(formatDate(addCalendarDays(easter, -2))); // Good Friday
    set.add(formatDate(lastWeekday(year, 5, 1))); // Memorial Day
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 5, 19))))); // Juneteenth
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 6, 4))))); // Independence Day
    set.add(formatDate(nthWeekday(year, 9, 1, 1))); // Labor Day
    set.add(formatDate(nthWeekday(year, 11, 4, 4))); // Thanksgiving
    set.add(formatDate(observedUsHoliday(new Date(Date.UTC(year, 11, 25))))); // Christmas
  } else if (calendar === "UK") {
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 0, 1))))); // New Year's Day
    set.add(formatDate(addCalendarDays(easter, -2))); // Good Friday
    set.add(formatDate(addCalendarDays(easter, 1))); // Easter Monday
    set.add(formatDate(nthWeekday(year, 5, 1, 1))); // Early May bank holiday
    set.add(formatDate(lastWeekday(year, 5, 1))); // Spring bank holiday
    set.add(formatDate(lastWeekday(year, 8, 1))); // Summer bank holiday
    const xmas = new Date(Date.UTC(year, 11, 25));
    const boxing = new Date(Date.UTC(year, 11, 26));
    const obsXmas = observedUkHoliday(xmas);
    let obsBoxing = observedUkHoliday(boxing);
    if (formatDate(obsBoxing) === formatDate(obsXmas)) obsBoxing = addCalendarDays(obsBoxing, 1);
    set.add(formatDate(obsXmas));
    set.add(formatDate(obsBoxing));
  } else if (calendar === "EU_TARGET") {
    // ECB TARGET2 settlement calendar (fixed global closure days)
    set.add(iso(year, 1, 1)); // New Year's Day
    set.add(formatDate(addCalendarDays(easter, -2))); // Good Friday
    set.add(formatDate(addCalendarDays(easter, 1))); // Easter Monday
    set.add(iso(year, 5, 1)); // Labour Day
    set.add(iso(year, 12, 25)); // Christmas Day
    set.add(iso(year, 12, 26)); // Christmas Holiday
  } else if (calendar === "SG") {
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 0, 1))))); // New Year's Day
    set.add(formatDate(addCalendarDays(easter, -2))); // Good Friday
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 4, 1))))); // Labour Day
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 7, 9))))); // National Day
    set.add(formatDate(observedUkHoliday(new Date(Date.UTC(year, 11, 25))))); // Christmas
  } else if (calendar === "JP") {
    set.add(iso(year, 1, 1)); // New Year's Day
    set.add(formatDate(nthWeekday(year, 1, 1, 2))); // Coming of Age Day
    set.add(iso(year, 2, 11)); // National Foundation Day
    set.add(iso(year, 2, 23)); // Emperor's Birthday
    set.add(iso(year, 4, 29)); // Showa Day
    set.add(iso(year, 5, 3)); // Constitution Memorial Day
    set.add(iso(year, 5, 4)); // Greenery Day
    set.add(iso(year, 5, 5)); // Children's Day
    set.add(formatDate(nthWeekday(year, 7, 1, 3))); // Marine Day
    set.add(iso(year, 8, 11)); // Mountain Day
    set.add(formatDate(nthWeekday(year, 9, 1, 3))); // Respect for the Aged Day
    set.add(formatDate(nthWeekday(year, 10, 1, 2))); // Sports Day
    set.add(iso(year, 11, 3)); // Culture Day
    set.add(iso(year, 11, 23)); // Labor Thanksgiving Day
  }

  return set;
}

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export interface BusinessDaysResult {
  mode: "add" | "diff" | "check";
  calendar: BusinessCalendar;
  startDate: string;
  endDate?: string;
  resultDate?: string;
  businessDays?: number;
  calendarDays?: number;
  isBusinessDay?: boolean;
  isWeekend?: boolean;
  isHoliday?: boolean;
  weekday?: string;
  rolledDate?: string;
  convention?: RollConvention;
}

export function calculateBusinessDays(input: BusinessDaysInput): BusinessDaysResult {
  const calendar: BusinessCalendar = (["US", "UK", "EU_TARGET", "SG", "JP"].includes(
    String(input.calendar || "US").toUpperCase()
  )
    ? String(input.calendar || "US").toUpperCase()
    : "US") as BusinessCalendar;
  const convention: RollConvention =
    input.convention === "preceding" || input.convention === "modified_following"
      ? input.convention
      : "following";
  const customSet = new Set(
    Array.isArray(input.customHolidays) ? input.customHolidays.map((s) => String(s).trim()) : []
  );

  const cache = new Map<number, Set<string>>();
  const isHoliday = (d: Date): boolean => {
    const str = formatDate(d);
    if (customSet.has(str)) return true;
    const y = d.getUTCFullYear();
    if (!cache.has(y)) cache.set(y, getHolidaysForYear(y, calendar));
    return cache.get(y)!.has(str);
  };
  const isBizDay = (d: Date): boolean => {
    const wd = d.getUTCDay();
    return wd !== 0 && wd !== 6 && !isHoliday(d);
  };

  const roll = (d: Date): Date => {
    if (isBizDay(d)) return d;
    const origMonth = d.getUTCMonth();
    if (convention === "preceding") {
      let cur = d;
      while (!isBizDay(cur)) cur = addCalendarDays(cur, -1);
      return cur;
    }
    let cur = d;
    while (!isBizDay(cur)) cur = addCalendarDays(cur, 1);
    if (convention === "modified_following" && cur.getUTCMonth() !== origMonth) {
      cur = d;
      while (!isBizDay(cur)) cur = addCalendarDays(cur, -1);
    }
    return cur;
  };

  const start = parseIsoDate(input.startDate);

  if (input.mode === "check") {
    const wd = start.getUTCDay();
    const weekend = wd === 0 || wd === 6;
    const hol = isHoliday(start);
    return {
      mode: "check",
      calendar,
      startDate: formatDate(start),
      isBusinessDay: !weekend && !hol,
      isWeekend: weekend,
      isHoliday: hol,
      weekday: WEEKDAY_NAMES[wd],
      rolledDate: formatDate(roll(start)),
      convention,
    };
  }

  if (input.mode === "add") {
    const days = Math.trunc(Number(input.days ?? 0));
    if (!Number.isFinite(days) || Math.abs(days) > 3650) {
      throw new Error("Field 'days' must be an integer between -3650 and 3650");
    }
    let cur = start;
    if (days === 0) {
      cur = roll(cur);
    } else {
      const step = days > 0 ? 1 : -1;
      let remaining = Math.abs(days);
      while (remaining > 0) {
        cur = addCalendarDays(cur, step);
        if (isBizDay(cur)) remaining -= 1;
      }
    }
    const calDays = Math.round((cur.getTime() - start.getTime()) / 86_400_000);
    return {
      mode: "add",
      calendar,
      startDate: formatDate(start),
      resultDate: formatDate(cur),
      businessDays: days,
      calendarDays: calDays,
      weekday: WEEKDAY_NAMES[cur.getUTCDay()],
      convention,
    };
  }

  if (input.mode === "diff") {
    if (!input.endDate) throw new Error("Field 'endDate' is required for mode='diff'");
    const end = parseIsoDate(input.endDate);
    const sign = end.getTime() >= start.getTime() ? 1 : -1;
    const [from, to] = sign === 1 ? [start, end] : [end, start];
    let cur = from;
    let count = 0;
    while (cur.getTime() < to.getTime()) {
      cur = addCalendarDays(cur, 1);
      if (isBizDay(cur)) count += 1;
    }
    const calDays = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    return {
      mode: "diff",
      calendar,
      startDate: formatDate(start),
      endDate: formatDate(end),
      businessDays: count * sign,
      calendarDays: calDays,
    };
  }

  throw new Error("Field 'mode' must be 'add', 'diff', or 'check'");
}
