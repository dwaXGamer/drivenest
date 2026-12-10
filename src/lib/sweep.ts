import "server-only";
import { after } from "next/server";
import { db } from "./db";
import { hit } from "./ratelimit";
import { notify } from "./notify";
import { flushOutbox } from "./messaging";
import { moveBooking } from "./bookings";
import { NO_SHOW_DAYS } from "./bookingflow";
import { addDays, todayISO } from "./dates";

/**
 * Housekeeping that would otherwise need someone to remember it:
 *  - requests the host never answered expire, so renters can book elsewhere
 *  - confirmed cars never collected are released NO_SHOW_DAYS after the pick up day
 *  - failed SMS, WhatsApp and email messages are retried
 * Runs from the daily cron (/api/cron/sweep) and, at most every 10 minutes, after booking pages load.
 */
export async function sweep(now = new Date()): Promise<{ expired: number; released: number }> {
  const noShowBefore = new Date(`${addDays(todayISO(now), -NO_SHOW_DAYS)}T00:00:00.000Z`);
  const [stale, noShows] = await Promise.all([
    db.booking.findMany({ where: { status: "REQUESTED", respondBy: { lt: now } }, select: { id: true, number: true, renterId: true, hostId: true }, take: 200 }),
    db.booking.findMany({ where: { status: "CONFIRMED", startDate: { lt: noShowBefore } }, select: { id: true, number: true, renterId: true, hostId: true }, take: 200 }),
  ]);
  let expired = 0;
  for (const b of stale) {
    if ((await moveBooking(b.id, "REQUESTED", "EXPIRED", { userId: null, note: "The host did not answer in time." })) !== "ok") continue;
    expired++;
    await notify(b.renterId, `Request ${b.number} expired`, "The host did not answer in time. Nothing is owed. Try another car for the same dates.", `/trips/${b.id}`, { alert: true });
    await notify(b.hostId, `Request ${b.number} expired`, "You did not answer in time, so the request closed. Quick answers help your cars rank higher.", `/hosting/bookings/${b.id}`);
  }
  let released = 0;
  for (const b of noShows) {
    if ((await moveBooking(b.id, "CONFIRMED", "CANCELLED", { userId: null, note: `Released automatically. The car was not collected within ${NO_SHOW_DAYS} days of the pick up day.`, data: { cancelReason: "Not collected" } })) !== "ok") continue;
    released++;
    await notify(b.renterId, `Booking ${b.number} released`, `The car was not marked as collected within ${NO_SHOW_DAYS} days of pick up, so the dates were released. Message the host if this is wrong.`, `/trips/${b.id}`, { alert: true });
    await notify(b.hostId, `Booking ${b.number} released`, "The car was never marked as collected, so the dates are free again. If the renter did collect it, contact support.", `/hosting/bookings/${b.id}`);
  }
  await flushOutbox();
  return { expired, released };
}

/** Cheap trigger for pages: runs the sweep after the response, at most once every 10 minutes. */
export function sweepSoon(): void {
  try {
    after(async () => {
      if (await hit("sweep:run", 1, 600)) await sweep();
    });
  } catch {
    /* outside a request, nothing to do */
  }
}
