import "server-only";
import type { Currency } from "@prisma/client";
import { db } from "./db";

/** Completed trip totals per month for the last `months` months, per currency. Month of return. */
export async function monthlyTotals(where: { hostId?: string; renterId?: string }, months = 12) {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const rows = await db.booking.findMany({ where: { ...where, status: "COMPLETED", endDate: { gte: from } }, select: { endDate: true, totalCents: true, currency: true } });
  const keys = Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 1));
    return { key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) };
  });
  const currencies = [...new Set(rows.map((r) => r.currency))] as Currency[];
  if (currencies.length === 0) currencies.push("USD");
  return currencies.map((currency) => ({
    currency,
    data: keys.map((k) => ({ label: k.label, value: rows.filter((r) => r.currency === currency && r.endDate.toISOString().slice(0, 7) === k.key).reduce((a, r) => a + r.totalCents, 0) })),
  }));
}

export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  // Stop spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
