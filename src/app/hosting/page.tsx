import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { sweepSoon } from "@/lib/sweep";
import { formatMoney } from "@/lib/money";
import { addDays, parseISODate, todayISO } from "@/lib/dates";
import { BookingRow, ROW_INCLUDE } from "@/components/BookingRow";
import { Empty } from "@/components/bits";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Hosting" };

export default async function HostingHome() {
  const user = await requireHost("/hosting");
  sweepSoon();
  const today = parseISODate(todayISO())!;
  const weekAhead = parseISODate(addDays(todayISO(), 7))!;
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const [me, requests, pickups, onRoad, earned, cars, listed, noDocs] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { hostStatus: true, hostNote: true } }),
    db.booking.findMany({ where: { hostId: user.id, status: "REQUESTED" }, include: { ...ROW_INCLUDE, renter: { select: { name: true } } }, orderBy: { respondBy: "asc" } }),
    db.booking.findMany({ where: { hostId: user.id, status: "CONFIRMED", startDate: { lt: weekAhead } }, include: { ...ROW_INCLUDE, renter: { select: { name: true } } }, orderBy: { startDate: "asc" } }),
    db.booking.findMany({ where: { hostId: user.id, status: "ACTIVE" }, include: { ...ROW_INCLUDE, renter: { select: { name: true } } }, orderBy: { endDate: "asc" } }),
    db.booking.groupBy({ by: ["currency"], where: { hostId: user.id, status: "COMPLETED", statusAt: { gte: monthStart } }, _sum: { totalCents: true } }),
    db.car.count({ where: { hostId: user.id } }),
    db.car.count({ where: { hostId: user.id, status: "LISTED" } }),
    db.car.count({ where: { hostId: user.id, documents: { none: { kind: "VEHICLE_REGISTRATION" } } } }),
  ]);
  const earnedText = earned.length ? earned.map((e) => formatMoney(e._sum.totalCents ?? 0, e.currency)).join(" + ") : formatMoney(0);
  const row = (b: (typeof requests)[number]) => <BookingRow key={b.id} b={{ ...b, who: b.renter.name }} href={`/hosting/bookings/${b.id}`} />;

  return (
    <div className="stack">
      <div className="page-head"><h1>Hosting</h1><p>What needs you today, and what is coming up.</p></div>
      {me.hostStatus === "PENDING" && <p className="notice warn">We are checking your ID. You can add and list cars now; renters will see them once you are approved, usually within a day.</p>}
      {me.hostStatus === "SUSPENDED" && <p className="notice err">Your hosting is suspended{me.hostNote ? `: ${me.hostNote}` : "."} Your cars are hidden. Contact support.</p>}
      <div className="stats">
        <a className={requests.length ? "stat hl" : "stat"} href="/hosting/bookings?tab=requests"><span className="stat-icon"><Icon name="clock" /></span><span>Requests waiting</span><strong>{requests.length}</strong><small>{requests.length ? "Answer before they expire" : "All answered"}</small></a>
        <a className="stat" href="/hosting/bookings"><span className="stat-icon"><Icon name="key" /></span><span>Pick ups this week</span><strong>{pickups.length}</strong><small>Next 7 days</small></a>
        <a className="stat" href="/hosting/bookings"><span className="stat-icon"><Icon name="road" /></span><span>On the road</span><strong>{onRoad.length}</strong><small>{listed} of {cars} car{cars === 1 ? "" : "s"} listed</small></a>
        <a className="stat" href="/hosting/earnings"><span className="stat-icon"><Icon name="money" /></span><span>Earned this month</span><strong>{earnedText}</strong><small>Completed trips</small></a>
      </div>
      {cars === 0 ? (
        <div className="card"><Empty title="Add your first car">
          <p>Good photos, a fair price and clear rules get the first booking fastest.</p>
          <a className="btn amber" href="/hosting/cars/new">Add a car</a>
        </Empty></div>
      ) : (listed === 0 || noDocs > 0) && (
        <p className="notice info">{listed === 0 ? "None of your cars are listed yet. " : ""}{noDocs > 0 ? `${noDocs} car${noDocs === 1 ? " needs" : "s need"} the registration book before listing. ` : ""}<a href="/hosting/cars">Go to my cars</a></p>
      )}
      <div className="card">
        <div className="card-head"><h2>Answer these requests{requests.length > 0 && <span className="count-pill">{requests.length}</span>}</h2><a className="small" href="/hosting/bookings?tab=requests">All bookings</a></div>
        {requests.length ? requests.map(row) : <p className="quiet mb0"><Icon name="check" />No requests waiting. New ones show here and come to you by SMS.</p>}
      </div>
      <div className="grid2 dash-pair">
        <div className="card">
          <div className="card-head"><h2>Pick ups in the next 7 days</h2></div>
          {pickups.length ? pickups.map(row) : <p className="quiet mb0"><Icon name="calendar" />None this week.</p>}
        </div>
        <div className="card">
          <div className="card-head"><h2>On the road</h2></div>
          {onRoad.length ? onRoad.map(row) : <p className="quiet mb0"><Icon name="car" />No cars out right now.</p>}
        </div>
      </div>
    </div>
  );
}
