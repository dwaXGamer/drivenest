import "server-only";
import type { BookingStatus, Prisma } from "@prisma/client";
import { db } from "./db";
import { HOLDING } from "./bookingflow";

/** Is the car free for [start, end)? Checks holding bookings and the host's closed dates. */
export async function isFree(carId: string, start: Date, end: Date, ignoreBookingId?: string): Promise<boolean> {
  const [b, k] = await Promise.all([
    db.booking.count({ where: { carId, status: { in: HOLDING }, startDate: { lt: end }, endDate: { gt: start }, ...(ignoreBookingId ? { NOT: { id: ignoreBookingId } } : {}) } }),
    db.carBlock.count({ where: { carId, startDate: { lt: end }, endDate: { gt: start } } }),
  ]);
  return b === 0 && k === 0;
}

/** Taken day ranges for a car from a given day, for the calendar. */
export async function takenRanges(carId: string, from: Date) {
  const [b, k] = await Promise.all([
    db.booking.findMany({ where: { carId, status: { in: HOLDING }, endDate: { gt: from } }, select: { startDate: true, endDate: true }, orderBy: { startDate: "asc" } }),
    db.carBlock.findMany({ where: { carId, endDate: { gt: from } }, select: { startDate: true, endDate: true }, orderBy: { startDate: "asc" } }),
  ]);
  return [...b, ...k].sort((x, y) => x.startDate.getTime() - y.startDate.getTime());
}

function isOverlapError(e: unknown): boolean {
  const s = String(e instanceof Error ? e.message : e);
  return s.includes("Booking_no_overlap") || s.includes("23P01");
}

/**
 * Moves a booking from one status to another, only if it is still in the expected status
 * (two people pressing buttons at once cannot both win). Writes the timeline event in the same transaction.
 * Returns "ok", "stale" (someone else moved it first) or "taken" (the dates were taken meanwhile).
 */
export async function moveBooking(
  id: string,
  from: BookingStatus,
  to: BookingStatus,
  opts: { userId: string | null; note?: string; data?: Prisma.BookingUpdateManyMutationInput },
): Promise<"ok" | "stale" | "taken"> {
  try {
    return await db.$transaction(async (tx) => {
      const r = await tx.booking.updateMany({ where: { id, status: from }, data: { ...opts.data, status: to, statusAt: new Date() } });
      if (r.count !== 1) return "stale" as const;
      await tx.bookingEvent.create({ data: { bookingId: id, status: to, note: opts.note?.slice(0, 500), userId: opts.userId } });
      return "ok" as const;
    });
  } catch (e) {
    if (isOverlapError(e)) return "taken";
    throw e;
  }
}
