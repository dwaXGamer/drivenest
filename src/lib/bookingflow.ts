import type { BookingStatus } from "@prisma/client";

/** Statuses that hold the car's dates. */
export const HOLDING: BookingStatus[] = ["CONFIRMED", "ACTIVE"];
/** Statuses where the booking is still open. */
export const OPEN: BookingStatus[] = ["REQUESTED", "CONFIRMED", "ACTIVE"];
export const FINAL: BookingStatus[] = ["COMPLETED", "DECLINED", "CANCELLED", "EXPIRED"];

/** Shortest and longest time a host gets to answer a request. */
export const MIN_RESPONSE_HOURS = 2;
export const RESPONSE_HOURS = [2, 6, 12, 24];
/** A confirmed car not collected this many days after the pick up day is released. */
export const NO_SHOW_DAYS = 2;
/** Reviews can be written for this long after the car is returned. */
export const REVIEW_DAYS = 14;
/** Renters cancel free of charge until this many hours before pick up (the host's policy shown to them). */
export const FREE_CANCEL_HOURS = 48;

type Actor = "renter" | "host" | "admin" | "system";

const MOVES: Record<BookingStatus, Partial<Record<BookingStatus, Actor[]>>> = {
  REQUESTED: { CONFIRMED: ["host"], DECLINED: ["host"], CANCELLED: ["renter", "admin"], EXPIRED: ["system"] },
  CONFIRMED: { ACTIVE: ["host"], CANCELLED: ["renter", "host", "admin", "system"] },
  ACTIVE: { COMPLETED: ["host", "admin"] },
  COMPLETED: {},
  DECLINED: {},
  CANCELLED: {},
  EXPIRED: {},
};

export function canMove(from: BookingStatus, to: BookingStatus, actor: Actor): boolean {
  return MOVES[from][to]?.includes(actor) ?? false;
}

/**
 * When an unanswered request expires: after the host's response window, but never later than
 * 08:00 on the pick up day (Harare, UTC+2), and never sooner than 2 hours from now.
 */
export function respondByFor(now: Date, startDate: Date, responseHours: number): Date {
  const windowEnd = now.getTime() + responseHours * 3600_000;
  const pickupMorning = startDate.getTime() + 6 * 3600_000; // 08:00 in Harare
  return new Date(Math.max(now.getTime() + MIN_RESPONSE_HOURS * 3600_000, Math.min(windowEnd, pickupMorning)));
}

/** Pick up can be recorded from the day before the pick up day. */
export function canHandOverOn(startISO: string, todayISO: string): boolean {
  return Date.parse(todayISO) >= Date.parse(startISO) - 86_400_000;
}
