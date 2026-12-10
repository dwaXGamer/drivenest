import type { Metadata } from "next";
import type { BookingStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { sweepSoon } from "@/lib/sweep";
import { BookingRow, ROW_INCLUDE } from "@/components/BookingRow";
import { Empty, PageHead, Tabs } from "@/components/bits";

export const metadata: Metadata = { title: "Bookings" };

const TABS: { key: string; label: string; statuses: BookingStatus[] }[] = [
  { key: "requests", label: "Requests", statuses: ["REQUESTED"] },
  { key: "upcoming", label: "Upcoming", statuses: ["CONFIRMED"] },
  { key: "active", label: "On the road", statuses: ["ACTIVE"] },
  { key: "past", label: "Past", statuses: ["COMPLETED", "DECLINED", "CANCELLED", "EXPIRED"] },
];

export default async function HostBookings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireHost("/hosting/bookings");
  sweepSoon();
  const want = (await searchParams).tab;
  const tab = TABS.find((t) => t.key === want) ?? TABS[0]!;
  const counts = await db.booking.groupBy({ by: ["status"], where: { hostId: user.id }, _count: true });
  const n = (s: BookingStatus[]) => counts.filter((c) => s.includes(c.status)).reduce((a, c) => a + c._count, 0);
  const orderBy: Prisma.BookingOrderByWithRelationInput = tab.key === "past" ? { startDate: "desc" } : { startDate: "asc" };
  const list = await db.booking.findMany({ where: { hostId: user.id, status: { in: tab.statuses } }, include: { ...ROW_INCLUDE, renter: { select: { name: true } } }, orderBy, take: 100 });
  return (
    <>
      <PageHead title="Bookings" sub="Every request and trip for your cars." />
      <Tabs active={tab.key} tabs={TABS.map((t) => ({ key: t.key, label: t.label, href: `/hosting/bookings?tab=${t.key}`, n: n(t.statuses) }))} />
      <div className="card">
        {list.length ? list.map((b) => <BookingRow key={b.id} b={{ ...b, who: b.renter.name }} href={`/hosting/bookings/${b.id}`} />) : <Empty icon="calendar" title="Nothing here" />}
      </div>
    </>
  );
}
