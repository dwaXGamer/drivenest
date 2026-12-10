import { expect, test } from "@playwright/test";
import { CRON_SECRET } from "../../playwright.config";
import { db } from "./helpers";

test("unanswered requests expire through the daily sweep", async ({ request }) => {
  const car = await db.car.findFirstOrThrow({ where: { status: "LISTED" } });
  const renter = await db.user.findFirstOrThrow({ where: { email: "nyasha@test.local" } });
  const start = new Date(Date.now() + 40 * 86400_000);
  start.setUTCHours(0, 0, 0, 0);
  const b = await db.booking.create({
    data: {
      number: "DN-SWEEP2", carId: car.id, renterId: renter.id, hostId: car.hostId, startDate: start, endDate: new Date(start.getTime() + 2 * 86400_000),
      respondBy: new Date(Date.now() - 60_000), currency: "USD", days: 2, dayCents: car.dayCents, subtotalCents: 2 * car.dayCents, totalCents: 2 * car.dayCents,
    },
  });
  expect((await request.get("/api/cron/sweep")).status()).toBe(401);
  const res = await request.get("/api/cron/sweep", { headers: { Authorization: `Bearer ${CRON_SECRET}` } });
  expect(res.status()).toBe(200);
  expect((await res.json()).expired).toBeGreaterThanOrEqual(1);
  expect((await db.booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("EXPIRED");
  expect(await db.notification.count({ where: { userId: renter.id, title: "Request DN-SWEEP2 expired" } })).toBe(1);
});
