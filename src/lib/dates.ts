/**
 * Rental days are plain calendar dates ("2026-12-01"), always in Zimbabwe time.
 * In the database they are DATE columns, which Prisma hands back as midnight UTC.
 */
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export function todayISO(now = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return now.toLocaleDateString("en-CA", { timeZone: "Africa/Harare" });
}

export function parseISODate(v: unknown): Date | null {
  if (typeof v !== "string" || !ISO.test(v)) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || toISO(d) !== v ? null : d;
}

export function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number): string {
  return toISO(new Date(new Date(`${iso}T00:00:00.000Z`).getTime() + n * DAY));
}

/** Whole days from a to b (b after a gives a positive number). */
export function daysBetween(a: string | Date, b: string | Date): number {
  const x = typeof a === "string" ? new Date(`${a}T00:00:00.000Z`) : a;
  const y = typeof b === "string" ? new Date(`${b}T00:00:00.000Z`) : b;
  return Math.round((y.getTime() - x.getTime()) / DAY);
}

export function formatDay(d: Date | string, withYear = true): string {
  const x = typeof d === "string" ? new Date(`${d}T00:00:00.000Z`) : d;
  return x.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" });
}

export function formatRange(a: Date, b: Date): string {
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  return `${formatDay(a, !sameYear)} to ${formatDay(b)}`;
}

/** Age in whole years on a given day. */
export function ageOn(dob: Date, on: Date): number {
  let age = on.getUTCFullYear() - dob.getUTCFullYear();
  const m = on.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && on.getUTCDate() < dob.getUTCDate())) age--;
  return age;
}

/** Do [a1, a2) and [b1, b2) share a day? End dates are the free return day. */
export function overlaps(a1: Date, a2: Date, b1: Date, b2: Date): boolean {
  return a1 < b2 && b1 < a2;
}
