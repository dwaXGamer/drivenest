import type { Currency } from "@prisma/client";

export type PriceRules = {
  currency: Currency;
  dayCents: number;
  weekDiscountPct: number;
  depositCents: number;
  driverDayCents: number | null;
  driverOnly: boolean;
  deliveryCents: number | null;
  minDays: number;
  maxDays: number;
};

export type Quote = {
  currency: Currency;
  days: number;
  dayCents: number;
  subtotalCents: number;
  discountCents: number;
  driverCents: number;
  deliveryCents: number;
  totalCents: number;
  depositCents: number;
};

/** Trips this long or longer get the car's weekly discount. */
export const WEEK_DAYS = 7;
/** Bookings open this far ahead. */
export const MAX_AHEAD_DAYS = 270;

/**
 * The full price of a trip. Pure, so the booking form, the server and the tests all agree.
 * The deposit is not part of the total: it is paid at pick up and given back at return.
 * Trips with the host's driver carry no deposit, because the renter never drives.
 */
export function quote(car: PriceRules, days: number, opts: { withDriver: boolean; delivery: boolean }): Quote {
  const subtotalCents = days * car.dayCents;
  const discountCents = days >= WEEK_DAYS ? Math.round((subtotalCents * car.weekDiscountPct) / 100) : 0;
  const driverCents = opts.withDriver && car.driverDayCents !== null ? days * car.driverDayCents : 0;
  const deliveryCents = opts.delivery && car.deliveryCents !== null ? car.deliveryCents : 0;
  return {
    currency: car.currency,
    days,
    dayCents: car.dayCents,
    subtotalCents,
    discountCents,
    driverCents,
    deliveryCents,
    totalCents: subtotalCents - discountCents + driverCents + deliveryCents,
    depositCents: opts.withDriver ? 0 : car.depositCents,
  };
}

/** Why these trip details cannot be booked, or null when they can. Dates are YYYY-MM-DD. */
export function tripProblem(car: PriceRules, start: string, end: string, today: string, opts: { withDriver: boolean; delivery: boolean }): string | null {
  if (start < today) return "The pick up date has already passed.";
  if (end <= start) return "The return date must be after the pick up date.";
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
  const ahead = Math.round((Date.parse(start) - Date.parse(today)) / 86_400_000);
  if (ahead > MAX_AHEAD_DAYS) return "Bookings open up to 9 months ahead.";
  if (days < car.minDays) return `This car is rented for at least ${car.minDays} day${car.minDays === 1 ? "" : "s"}.`;
  if (days > car.maxDays) return `This car is rented for at most ${car.maxDays} days. Ask the host about longer trips.`;
  if (car.driverOnly && !opts.withDriver) return "This car is only rented with the host's driver.";
  if (opts.withDriver && car.driverDayCents === null) return "This host does not offer a driver.";
  if (opts.delivery && car.deliveryCents === null) return "This host does not deliver. Collect the car at the pick up area.";
  return null;
}
