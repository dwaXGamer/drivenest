import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { carTitle } from "@/lib/cars";
import { formatMoney } from "@/lib/money";
import { Empty, PageHead } from "@/components/bits";

export const metadata: Metadata = { title: "My cars" };

const LABEL = { DRAFT: ["Draft", ""], LISTED: ["Listed", "green"], PAUSED: ["Paused", "amber"], SUSPENDED: ["Hidden by DriveNest", "red"] } as const;

export default async function HostCars() {
  const user = await requireHost("/hosting/cars");
  const cars = await db.car.findMany({
    where: { hostId: user.id },
    include: { photos: { orderBy: { sort: "asc" }, take: 1 }, _count: { select: { photos: true, documents: { where: { kind: "VEHICLE_REGISTRATION" } }, bookings: { where: { status: { in: ["REQUESTED", "CONFIRMED", "ACTIVE"] } } } } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageHead title="My cars" sub="Listings, photos, papers and closed dates."><a className="btn amber" href="/hosting/cars/new">Add a car</a></PageHead>
      <div className="card">
        {cars.length === 0 ? <Empty title="No cars yet"><a className="btn amber" href="/hosting/cars/new">Add your first car</a></Empty> : cars.map((c) => {
          const [label, tone] = LABEL[c.status];
          const todo = [c._count.photos === 0 && "add photos", c._count.documents === 0 && "upload the registration book"].filter(Boolean);
          return (
            <a key={c.id} className="list-row" href={`/hosting/cars/${c.id}`}>
              {c.photos[0] ? <img className="thumb" src={c.photos[0].url} alt="" width={84} height={62} /> : <span className="thumb" />}
              <div className="main">
                <strong>{carTitle(c)}</strong>
                <span className="small soft">{c.pickupArea}, {c.city} &middot; {formatMoney(c.dayCents, c.currency)} a day &middot; {c.tripCount} trips</span>
                {todo.length > 0 && <span className="tiny block">To list it: {todo.join(" and ")}</span>}
              </div>
              <div className="side-r"><span className={`badge ${tone}`}>{label}</span>{c._count.bookings > 0 && <div className="tiny muted">{c._count.bookings} open booking{c._count.bookings === 1 ? "" : "s"}</div>}</div>
            </a>
          );
        })}
      </div>
    </>
  );
}
