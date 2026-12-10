import type { Prisma } from "@prisma/client";
import { isBodyType, isTransmission } from "./cars";
import { HOLDING } from "./bookingflow";
import { daysBetween, parseISODate, todayISO } from "./dates";
import { parseMoney } from "./money";
import { isProvince } from "./zw";

export type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 80) ?? "";

/** Only cars renters may see: listed, with an approved, active host. */
export const PUBLIC_CAR: Prisma.CarWhereInput = { status: "LISTED", host: { hostStatus: "ACTIVE", status: "ACTIVE" } };

export function readSearch(sp: SearchParams) {
  const f = {
    q: one(sp.q),
    province: one(sp.province),
    city: one(sp.city),
    type: one(sp.type),
    gear: one(sp.gear),
    seats: Number(one(sp.seats)) || 0,
    max: one(sp.max),
    start: one(sp.start),
    end: one(sp.end),
    driver: one(sp.driver) === "1",
    delivery: one(sp.delivery) === "1",
    sort: one(sp.sort) || "best",
    page: Math.max(1, Math.min(200, Number(one(sp.page)) || 1)),
  };
  const and: Prisma.CarWhereInput[] = [PUBLIC_CAR];
  if (f.q) {
    for (const word of f.q.split(/\s+/).slice(0, 4)) {
      and.push({ OR: [{ make: { contains: word, mode: "insensitive" } }, { model: { contains: word, mode: "insensitive" } }, { city: { contains: word, mode: "insensitive" } }, { pickupArea: { contains: word, mode: "insensitive" } }] });
    }
  }
  if (isProvince(f.province)) and.push({ province: f.province });
  if (f.city) and.push({ city: { contains: f.city, mode: "insensitive" } });
  if (isBodyType(f.type)) and.push({ bodyType: f.type });
  if (isTransmission(f.gear)) and.push({ transmission: f.gear });
  if (f.seats > 0) and.push({ seats: { gte: Math.min(30, f.seats) } });
  const max = f.max ? parseMoney(f.max) : null;
  if (max) and.push({ currency: "USD", dayCents: { lte: max } });
  if (f.driver) and.push({ driverDayCents: { not: null } });
  if (f.delivery) and.push({ deliveryCents: { not: null } });

  let dates: { start: Date; end: Date; days: number } | null = null;
  const s = parseISODate(f.start);
  const e = parseISODate(f.end);
  if (s && e && e > s && f.start >= todayISO()) {
    const days = daysBetween(s, e);
    dates = { start: s, end: e, days };
    and.push(
      { minDays: { lte: days }, maxDays: { gte: days } },
      { bookings: { none: { status: { in: HOLDING }, startDate: { lt: e }, endDate: { gt: s } } } },
      { blocks: { none: { startDate: { lt: e }, endDate: { gt: s } } } },
    );
  }
  const orderBy: Prisma.CarOrderByWithRelationInput[] =
    f.sort === "price" ? [{ dayCents: "asc" }] : f.sort === "price-desc" ? [{ dayCents: "desc" }] : f.sort === "new" ? [{ createdAt: "desc" }] : [{ tripCount: "desc" }, { ratingCount: "desc" }, { createdAt: "desc" }];
  return { f, where: { AND: and } as Prisma.CarWhereInput, orderBy, dates };
}

/** Rebuilds the query string, e.g. to keep dates when opening a car. */
export function toQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "" && v !== false) u.set(k, v === true ? "1" : String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
}

export const CARD_SELECT = {
  id: true, make: true, model: true, year: true, bodyType: true, transmission: true, seats: true, city: true, currency: true, dayCents: true,
  ratingSum: true, ratingCount: true, tripCount: true, driverDayCents: true, driverOnly: true, deliveryCents: true,
  photos: { select: { url: true }, orderBy: { sort: "asc" }, take: 1 },
} satisfies Prisma.CarSelect;
