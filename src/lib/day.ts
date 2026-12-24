// Day boundaries in one fixed timezone (open question Q11).
//
// "Today" is the owner's local day, not the server's: Vercel runs in UTC, so
// without this a todo completed at 9pm in Manila would land on tomorrow.
// The zone comes from APP_TIMEZONE (an IANA name such as "Asia/Manila") and is
// required, so a missing value fails loudly instead of silently using UTC.
//
// Pure functions (no Next imports) so scripts and tests can use them too.

/** The app's timezone, validated. Throws if APP_TIMEZONE is unset or unknown. */
export function appTimeZone(): string {
  const tz = process.env.APP_TIMEZONE;
  if (!tz) throw new Error("APP_TIMEZONE is not set (an IANA name such as Asia/Manila)");
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    throw new Error(`APP_TIMEZONE is not a valid IANA timezone: ${tz}`);
  }
  return tz;
}

/** The local calendar date of an instant, as YYYY-MM-DD. */
export function localDate(timeZone: string, at: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** Minutes since local midnight at an instant. */
export function localMinutes(timeZone: string, at: Date = new Date()): number {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit" })
    .format(at)
    .split(":")
    .map(Number);
  return h * 60 + m;
}

/** Whether a string is a calendar date that exists, as YYYY-MM-DD. */
export function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Minutes the zone is ahead of UTC at an instant (negative when behind). */
function offsetMinutes(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  const wallClockAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return Math.round((wallClockAsUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

/** The instant local midnight starts on a YYYY-MM-DD date in the zone. */
export function startOfLocalDay(date: string, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const midnightAsUtc = Date.UTC(y, m - 1, d);
  // Correct once more in case the first guess crossed a DST change.
  const first = midnightAsUtc - offsetMinutes(timeZone, new Date(midnightAsUtc)) * 60000;
  return new Date(midnightAsUtc - offsetMinutes(timeZone, new Date(first)) * 60000);
}

/** Eyebrow date for the Today screen, e.g. "Sunday 20 December". */
export function formatEyebrowDate(timeZone: string, at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(at);
}

/** The calendar date `days` after a YYYY-MM-DD date (negative for before). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Day of week of a YYYY-MM-DD date, 0 = Sunday … 6 = Saturday (matches workout_schedule). */
export function dayOfWeek(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
