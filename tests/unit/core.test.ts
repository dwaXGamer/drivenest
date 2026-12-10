import { describe, expect, it } from "vitest";
import { quote, tripProblem, type PriceRules } from "@/lib/pricing";
import { addDays, ageOn, daysBetween, overlaps, parseISODate, todayISO } from "@/lib/dates";
import { canHandOverOn, canMove, respondByFor } from "@/lib/bookingflow";
import { formatMoney, parseMoney } from "@/lib/money";
import { normalisePhone } from "@/lib/form";
import { bookingNumber, safeNext } from "@/lib/text";

const car: PriceRules = { currency: "USD", dayCents: 5000, weekDiscountPct: 10, depositCents: 10000, driverDayCents: 2000, driverOnly: false, deliveryCents: 1500, minDays: 2, maxDays: 30 };

describe("pricing", () => {
  it("prices a short self drive trip with the deposit outside the total", () => {
    const q = quote(car, 3, { withDriver: false, delivery: false });
    expect(q).toMatchObject({ subtotalCents: 15000, discountCents: 0, driverCents: 0, totalCents: 15000, depositCents: 10000 });
  });
  it("applies the weekly discount from 7 days, adds driver and delivery, drops the deposit with a driver", () => {
    const q = quote(car, 7, { withDriver: true, delivery: true });
    expect(q.subtotalCents).toBe(35000);
    expect(q.discountCents).toBe(3500);
    expect(q.driverCents).toBe(14000);
    expect(q.deliveryCents).toBe(1500);
    expect(q.totalCents).toBe(35000 - 3500 + 14000 + 1500);
    expect(q.depositCents).toBe(0);
  });
  it("rejects bad trips", () => {
    const t = "2026-12-01";
    expect(tripProblem(car, "2026-11-30", "2026-12-03", t, { withDriver: false, delivery: false })).toMatch(/passed/);
    expect(tripProblem(car, t, t, t, { withDriver: false, delivery: false })).toMatch(/after/);
    expect(tripProblem(car, t, "2026-12-02", t, { withDriver: false, delivery: false })).toMatch(/at least 2/);
    expect(tripProblem(car, t, "2027-01-15", t, { withDriver: false, delivery: false })).toMatch(/at most 30/);
    expect(tripProblem({ ...car, driverOnly: true }, t, "2026-12-04", t, { withDriver: false, delivery: false })).toMatch(/only rented with/);
    expect(tripProblem({ ...car, driverDayCents: null }, t, "2026-12-04", t, { withDriver: true, delivery: false })).toMatch(/does not offer a driver/);
    expect(tripProblem({ ...car, deliveryCents: null }, t, "2026-12-04", t, { withDriver: false, delivery: true })).toMatch(/does not deliver/);
    expect(tripProblem(car, "2027-12-01", "2027-12-04", t, { withDriver: false, delivery: false })).toMatch(/9 months/);
    expect(tripProblem(car, t, "2026-12-04", t, { withDriver: false, delivery: false })).toBeNull();
  });
});

describe("dates", () => {
  it("uses Zimbabwe time for today", () => {
    expect(todayISO(new Date("2026-11-15T22:30:00Z"))).toBe("2026-11-16");
    expect(todayISO(new Date("2026-11-15T21:30:00Z"))).toBe("2026-11-15");
  });
  it("parses only real dates", () => {
    expect(parseISODate("2026-02-30")).toBeNull();
    expect(parseISODate("2026-2-3")).toBeNull();
    expect(parseISODate("2028-02-29")?.toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });
  it("counts days and ages", () => {
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(ageOn(new Date("2000-06-15"), new Date("2026-06-14"))).toBe(25);
    expect(ageOn(new Date("2000-06-15"), new Date("2026-06-15"))).toBe(26);
  });
  it("lets the return day be the next pick up day", () => {
    const d = (s: string) => new Date(s);
    expect(overlaps(d("2026-12-01"), d("2026-12-04"), d("2026-12-04"), d("2026-12-06"))).toBe(false);
    expect(overlaps(d("2026-12-01"), d("2026-12-05"), d("2026-12-04"), d("2026-12-06"))).toBe(true);
  });
});

describe("booking rules", () => {
  it("only lets the right person make each move", () => {
    expect(canMove("REQUESTED", "CONFIRMED", "host")).toBe(true);
    expect(canMove("REQUESTED", "CONFIRMED", "renter")).toBe(false);
    expect(canMove("REQUESTED", "CANCELLED", "renter")).toBe(true);
    expect(canMove("REQUESTED", "CANCELLED", "host")).toBe(false);
    expect(canMove("CONFIRMED", "ACTIVE", "host")).toBe(true);
    expect(canMove("ACTIVE", "CANCELLED", "renter")).toBe(false);
    expect(canMove("COMPLETED", "CANCELLED", "admin")).toBe(false);
    expect(canMove("REQUESTED", "EXPIRED", "system")).toBe(true);
  });
  it("expires requests by the host's window, the pick up morning, but not too soon", () => {
    const now = new Date("2026-11-15T10:00:00Z");
    expect(respondByFor(now, new Date("2026-12-01"), 24).toISOString()).toBe("2026-11-16T10:00:00.000Z");
    expect(respondByFor(now, new Date("2026-11-16"), 24).toISOString()).toBe("2026-11-16T06:00:00.000Z");
    expect(respondByFor(now, new Date("2026-11-15"), 24).toISOString()).toBe("2026-11-15T12:00:00.000Z");
  });
  it("allows hand over from the day before pick up", () => {
    expect(canHandOverOn("2026-12-05", "2026-12-04")).toBe(true);
    expect(canHandOverOn("2026-12-05", "2026-12-03")).toBe(false);
  });
});

describe("helpers", () => {
  it("handles money", () => {
    expect(parseMoney("$1,200.5")).toBe(120050);
    expect(parseMoney("12.345")).toBeNull();
    expect(formatMoney(4500, "ZWG")).toBe("ZiG 45.00");
  });
  it("normalises Zimbabwe phone numbers", () => {
    expect(normalisePhone("077 123 4567")).toBe("+263771234567");
    expect(normalisePhone("abc")).toBeNull();
  });
  it("makes readable booking numbers and safe redirects", () => {
    expect(bookingNumber(() => 0)).toBe("DN-222222");
    expect(bookingNumber()).toMatch(/^DN-[2-9A-HJ-NP-Z]{6}$/);
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("/trips")).toBe("/trips");
  });
});
