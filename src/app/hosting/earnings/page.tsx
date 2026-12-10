import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { monthlyTotals } from "@/lib/reports";
import { carTitle } from "@/lib/cars";
import { formatDay } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { Bars } from "@/components/Bars";
import { Empty, PageHead, Plate } from "@/components/bits";

export const metadata: Metadata = { title: "Earnings" };

export default async function Earnings() {
  const user = await requireHost("/hosting/earnings");
  const [series, trips, perCar] = await Promise.all([
    monthlyTotals({ hostId: user.id }),
    db.booking.findMany({ where: { hostId: user.id, status: "COMPLETED" }, include: { car: { select: { make: true, model: true, year: true } }, renter: { select: { name: true } } }, orderBy: { endDate: "desc" }, take: 50 }),
    db.booking.groupBy({ by: ["carId", "currency"], where: { hostId: user.id, status: "COMPLETED" }, _sum: { totalCents: true, days: true }, _count: true }),
  ]);
  const cars = await db.car.findMany({ where: { id: { in: perCar.map((p) => p.carId) } }, select: { id: true, make: true, model: true, year: true } });
  return (
    <div className="stack">
      <PageHead title="Earnings" sub="Completed trips, counted in the month the car came back. Deposits are not included."><a className="btn ghost sm" href="/hosting/earnings/csv">Download CSV</a></PageHead>
      {series.map((s) => (
        <div className="card pad" key={s.currency}>
          <div className="row between"><h2 className="mb0">Last 12 months ({s.currency === "ZWG" ? "ZiG" : "USD"})</h2><strong className="price">{formatMoney(s.data.reduce((a, d) => a + d.value, 0), s.currency)}</strong></div>
          <Bars data={s.data} format={(n) => formatMoney(n, s.currency)} />
        </div>
      ))}
      {perCar.length > 0 && (
        <div className="card">
          <div className="card-head"><h2>By car</h2></div>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Car</th><th className="num">Trips</th><th className="num">Days rented</th><th className="num">Earned</th></tr></thead>
            <tbody>{perCar.map((p) => { const c = cars.find((x) => x.id === p.carId); return <tr key={p.carId + p.currency}><td>{c ? carTitle(c) : "Removed car"}</td><td className="num">{p._count}</td><td className="num">{p._sum.days ?? 0}</td><td className="num">{formatMoney(p._sum.totalCents ?? 0, p.currency)}</td></tr>; })}</tbody>
          </table></div>
        </div>
      )}
      <div className="card">
        <div className="card-head"><h2>Recent completed trips</h2></div>
        {trips.length === 0 ? <Empty icon="chart" title="No completed trips yet" /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Booking</th><th>Car</th><th>Renter</th><th>Returned</th><th className="num">Total</th><th>Paid</th></tr></thead>
            <tbody>{trips.map((b) => (
              <tr key={b.id}><td><a href={`/hosting/bookings/${b.id}`}><Plate>{b.number}</Plate></a></td><td>{carTitle(b.car)}</td><td>{b.renter.name}</td><td className="nowrap">{formatDay(b.endDate)}</td><td className="num">{formatMoney(b.totalCents, b.currency)}</td><td>{b.paymentStatus === "PAID" ? <span className="badge green">Paid</span> : <span className="badge amber">Not marked</span>}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
