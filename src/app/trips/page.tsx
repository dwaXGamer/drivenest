import type { Metadata } from "next";
import type { BookingStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/auth";
import { sweepSoon } from "@/lib/sweep";
import { BookingRow, ROW_INCLUDE } from "@/components/BookingRow";
import { Empty, PageHead, Tabs } from "@/components/bits";

export const metadata: Metadata = { title: "My trips" };

const TABS: { key: string; label: string; statuses: BookingStatus[] }[] = [
  { key: "upcoming", label: "Upcoming", statuses: ["REQUESTED", "CONFIRMED", "ACTIVE"] },
  { key: "past", label: "Past", statuses: ["COMPLETED"] },
  { key: "closed", label: "Cancelled and declined", statuses: ["DECLINED", "CANCELLED", "EXPIRED"] },
];

export default async function Trips({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireRenter("/trips");
  sweepSoon();
  const want = (await searchParams).tab;
  const tab = TABS.find((t) => t.key === want) ?? TABS[0]!;
  const [me, counts, list] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { licenceStatus: true, dateOfBirth: true, licenceNote: true } }),
    db.booking.groupBy({ by: ["status"], where: { renterId: user.id }, _count: true }),
    db.booking.findMany({ where: { renterId: user.id, status: { in: tab.statuses } }, include: { ...ROW_INCLUDE, host: { select: { name: true, businessName: true } } }, orderBy: { startDate: tab.key === "upcoming" ? "asc" : "desc" }, take: 100 }),
  ]);
  const n = (s: BookingStatus[]) => counts.filter((c) => s.includes(c.status)).reduce((a, c) => a + c._count, 0);
  return (
    <>
      <PageHead title="My trips" sub="Requests, bookings and past trips."><a className="btn amber" href="/cars">Find a car</a></PageHead>
      {(me.licenceStatus === "NONE" || !me.dateOfBirth) && <p className="notice info">Planning to drive yourself? <a href="/account#licence">Add your date of birth and driver&apos;s licence</a> so hosts can accept you quickly.</p>}
      {me.licenceStatus === "REJECTED" && <p className="notice warn">Please send your licence again{me.licenceNote ? `: ${me.licenceNote}` : "."} <a href="/account#licence">Update it</a></p>}
      <Tabs active={tab.key} tabs={TABS.map((t) => ({ key: t.key, label: t.label, href: `/trips?tab=${t.key}`, n: n(t.statuses) }))} />
      <div className="card">
        {list.length ? list.map((b) => <BookingRow key={b.id} b={{ ...b, who: b.host.businessName || b.host.name }} href={`/trips/${b.id}`} />) : (
          <Empty icon="key" title={tab.key === "upcoming" ? "No trips planned" : "Nothing here yet"}>
            {tab.key === "upcoming" && <a className="btn amber" href="/cars">Find a car</a>}
          </Empty>
        )}
      </div>
    </>
  );
}
