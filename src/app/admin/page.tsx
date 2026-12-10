import type { Metadata } from "next";
import { db } from "@/lib/db";
import { monthlyTotals } from "@/lib/reports";
import { formatMoney } from "@/lib/money";
import { Bars } from "@/components/Bars";
import { PageHead } from "@/components/bits";
import { Icon } from "@/components/Icon";
import { BookingRow, ROW_INCLUDE } from "@/components/BookingRow";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminHome() {
  const since = new Date(Date.now() - 30 * 86400_000);
  const [members, hosts, cars, open, requests30, completed30, hostWait, licWait, series, recent] = await Promise.all([
    db.user.count({ where: { role: "MEMBER" } }),
    db.user.count({ where: { hostStatus: "ACTIVE" } }),
    db.car.count({ where: { status: "LISTED", host: { hostStatus: "ACTIVE" } } }),
    db.booking.count({ where: { status: { in: ["REQUESTED", "CONFIRMED", "ACTIVE"] } } }),
    db.booking.count({ where: { createdAt: { gte: since } } }),
    db.booking.count({ where: { status: "COMPLETED", statusAt: { gte: since } } }),
    db.user.count({ where: { hostStatus: "PENDING" } }),
    db.user.count({ where: { licenceStatus: "PENDING" } }),
    monthlyTotals({}),
    db.booking.findMany({ include: { ...ROW_INCLUDE, renter: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  return (
    <div className="stack">
      <PageHead title="Overview" sub="The whole of DriveNest at a glance." />
      {(hostWait > 0 || licWait > 0) && <p className="notice warn">{hostWait > 0 && <><a href="/admin/hosts">{hostWait} host{hostWait === 1 ? "" : "s"}</a> waiting. </>}{licWait > 0 && <><a href="/admin/licences">{licWait} licence{licWait === 1 ? "" : "s"}</a> to check.</>}</p>}
      <div className="stats">
        <a className="stat hl" href="/admin/bookings"><span className="stat-icon"><Icon name="calendar" /></span><span>Open bookings</span><strong>{open}</strong><small>{requests30} request{requests30 === 1 ? "" : "s"} in the last 30 days</small></a>
        <a className="stat" href="/admin/cars"><span className="stat-icon"><Icon name="car" /></span><span>Listed cars</span><strong>{cars}</strong><small>Visible to renters</small></a>
        <a className="stat" href="/admin/hosts"><span className="stat-icon"><Icon name="shield" /></span><span>Approved hosts</span><strong>{hosts}</strong><small>{hostWait ? `${hostWait} waiting for a check` : "None waiting"}</small></a>
        <a className="stat" href="/admin/users"><span className="stat-icon"><Icon name="users" /></span><span>Members</span><strong>{members}</strong><small>{completed30} trip{completed30 === 1 ? "" : "s"} done in 30 days</small></a>
      </div>
      {series.map((s) => (
        <div className="card" key={s.currency}>
          <div className="card-head"><h2>Completed trip value, last 12 months</h2><span className="small muted">{s.currency === "ZWG" ? "ZiG" : "USD"}</span></div>
          <div className="pad"><Bars data={s.data} format={(n) => formatMoney(n, s.currency)} /></div>
        </div>
      ))}
      <div className="card">
        <div className="card-head"><h2>Latest bookings</h2><a className="small" href="/admin/bookings">All</a></div>
        {recent.length ? recent.map((b) => <BookingRow key={b.id} b={{ ...b, who: b.renter.name }} href={`/admin/bookings/${b.id}`} />) : <p className="quiet mb0"><Icon name="calendar" />No bookings yet.</p>}
      </div>
    </div>
  );
}
