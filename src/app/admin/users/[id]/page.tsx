import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { carTitle, DOC_LABEL } from "@/lib/cars";
import { formatDay } from "@/lib/dates";
import { formatDate, formatDateTime } from "@/lib/text";
import { setUserStatus } from "@/actions/admin";
import { PageHead } from "@/components/bits";
import { HostDecision, LicenceDecision } from "@/components/AdminForms";
import { BookingRow, ROW_INCLUDE } from "@/components/BookingRow";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Member" };

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const u = await db.user.findUnique({ where: { id }, include: { documents: { orderBy: { createdAt: "desc" } }, cars: { select: { id: true, make: true, model: true, year: true, status: true } } } });
  if (!u) notFound();
  const [bookings, log, cancels] = await Promise.all([
    db.booking.findMany({ where: { OR: [{ renterId: u.id }, { hostId: u.id }] }, include: { ...ROW_INCLUDE, renter: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.auditLog.findMany({ where: { OR: [{ userId: u.id }, { target: u.id }] }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.bookingEvent.count({ where: { userId: u.id, status: "CANCELLED", booking: { hostId: u.id } } }),
  ]);
  return (
    <div className="stack">
      <PageHead title={u.name} sub={`${u.email} · ${u.phone}${u.phoneVerifiedAt ? " (verified)" : ""}`} crumbs={[{ href: "/admin/users", label: "Members" }]}>
        {u.id !== admin.id && (
          <form action={setUserStatus}>
            <input type="hidden" name="userId" value={u.id} />
            {u.status === "ACTIVE" ? <button className="btn danger ghost sm" name="to" value="SUSPENDED">Suspend account</button> : <button className="btn sm" name="to" value="ACTIVE">Restore account</button>}
          </form>
        )}
      </PageHead>
      <div className="grid2">
        <div className="card pad">
          <h3>Account</h3>
          <dl className="kv small">
            <dt>Status</dt><dd>{u.status.toLowerCase()}{u.role === "ADMIN" ? ", admin" : ""}</dd>
            <dt>Joined</dt><dd>{formatDate(u.createdAt)}</dd>
            <dt>Lives in</dt><dd>{[u.city, u.province].filter(Boolean).join(", ") || "Not given"}</dd>
            <dt>Born</dt><dd>{u.dateOfBirth ? formatDay(u.dateOfBirth) : "Not given"}</dd>
            <dt>Licence</dt><dd>{u.licenceStatus.toLowerCase()}{u.licenceNumber ? `, ${u.licenceNumber}` : ""}{u.licenceExpiry ? `, expires ${formatDay(u.licenceExpiry)}` : ""}</dd>
            <dt>Host</dt><dd>{u.hostStatus.toLowerCase()}{u.businessName ? `, ${u.businessName}` : ""}</dd>
            {cancels > 0 && <><dt>Host cancellations</dt><dd>{cancels}</dd></>}
          </dl>
          {u.licenceStatus === "PENDING" && <div className="mt"><LicenceDecision userId={u.id} /></div>}
          {u.hostStatus !== "NONE" && <div className="mt"><HostDecision userId={u.id} status={u.hostStatus} /></div>}
        </div>
        <div className="card pad">
          <h3>Documents</h3>
          <div className="doc-list">
            {u.documents.length === 0 && <p className="small muted">None.</p>}
            {u.documents.map((d) => <a key={d.id} className="doc small" href={`/doc/${d.id}`} target="_blank" rel="noopener"><Icon name="doc" />{DOC_LABEL[d.kind]}{d.carId ? ` (${carTitle(u.cars.find((c) => c.id === d.carId) ?? { make: "car", model: "" })})` : ""} <span className="tiny muted">{formatDate(d.createdAt)}</span></a>)}
          </div>
          {u.cars.length > 0 && <><h3 className="mt">Cars</h3><ul className="small">{u.cars.map((c) => <li key={c.id}><a href={`/cars/${c.id}`}>{carTitle(c)}</a> ({c.status.toLowerCase()})</li>)}</ul></>}
        </div>
      </div>
      <div className="card"><div className="card-head"><h2>Bookings</h2></div>{bookings.length ? bookings.map((b) => <BookingRow key={b.id} b={{ ...b, who: b.renterId === u.id ? "as renter" : `host, renter ${b.renter.name}` }} href={`/admin/bookings/${b.id}`} />) : <p className="pad muted mb0">None.</p>}</div>
      <div className="card pad"><h2>Activity</h2><ul className="timeline">{log.map((l) => <li key={l.id}><strong>{l.action}</strong> <span className="tiny muted">{formatDateTime(l.createdAt)}</span></li>)}</ul></div>
    </div>
  );
}
