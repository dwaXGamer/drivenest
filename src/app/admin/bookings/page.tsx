import type { Metadata } from "next";
import type { BookingStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { STATUS_LABEL } from "@/lib/cars";
import { BookingRow, ROW_INCLUDE } from "@/components/BookingRow";
import { Empty, PageHead, Tabs } from "@/components/bits";

export const metadata: Metadata = { title: "Bookings" };
const ALL: BookingStatus[] = ["REQUESTED", "CONFIRMED", "ACTIVE", "COMPLETED", "DECLINED", "CANCELLED", "EXPIRED"];

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = ALL.find((s) => s === sp.s);
  const q = (sp.q ?? "").trim().toUpperCase().slice(0, 12);
  const [counts, list] = await Promise.all([
    db.booking.groupBy({ by: ["status"], _count: true }),
    db.booking.findMany({ where: { ...(status ? { status } : {}), ...(q ? { number: { contains: q } } : {}) }, include: { ...ROW_INCLUDE, renter: { select: { name: true } }, host: { select: { name: true, businessName: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <>
      <PageHead title="Bookings" />
      <form className="row mt" action="/admin/bookings"><label htmlFor="bq" className="sr-only">Booking number</label><input id="bq" name="q" defaultValue={q} placeholder="Booking number, e.g. DN-7K3M9Q" className="grow" /><button className="btn">Find</button></form>
      <Tabs active={status ?? "all"} tabs={[{ key: "all", label: "All", href: "/admin/bookings" }, ...ALL.map((s) => ({ key: s, label: STATUS_LABEL[s], href: `/admin/bookings?s=${s}`, n: counts.find((c) => c.status === s)?._count ?? 0 }))]} />
      <div className="card">{list.length ? list.map((b) => <BookingRow key={b.id} b={{ ...b, who: `${b.renter.name} from ${b.host.businessName || b.host.name}` }} href={`/admin/bookings/${b.id}`} />) : <Empty icon="calendar" title="No bookings" />}</div>
    </>
  );
}
