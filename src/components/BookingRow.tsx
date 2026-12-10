import type { Booking } from "@prisma/client";
import { carTitle } from "@/lib/cars";
import { formatRange, todayISO } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/text";
import { Plate, StatusBadge } from "./bits";

export type RowBooking = Pick<Booking, "id" | "number" | "status" | "startDate" | "endDate" | "totalCents" | "currency" | "days" | "respondBy" | "paymentStatus" | "withDriver"> & {
  car: { make: string; model: string; year: number; photos: { url: string }[] };
  who?: string;
};

export function BookingRow({ b, href }: { b: RowBooking; href: string }) {
  const today = todayISO();
  const overdue = b.status === "ACTIVE" && b.endDate.toISOString().slice(0, 10) < today;
  return (
    <a className="list-row" href={href}>
      {b.car.photos[0] ? <img className="thumb" src={b.car.photos[0].url} alt="" width={84} height={62} /> : <span className="thumb" />}
      <div className="main">
        <strong>{carTitle(b.car)}</strong>
        <span className="small soft">{formatRange(b.startDate, b.endDate)} &middot; {b.days} day{b.days === 1 ? "" : "s"}{b.withDriver ? " with driver" : ""}{b.who ? ` · ${b.who}` : ""}</span>
        {b.status === "REQUESTED" && <span className="tiny muted block">Answer by {formatDateTime(b.respondBy)}</span>}
      </div>
      <div className="side-r">
        <div className="row"><Plate>{b.number}</Plate><StatusBadge status={b.status} />{overdue && <span className="badge red">Overdue</span>}</div>
        <div className="small strong">{formatMoney(b.totalCents, b.currency)} {b.paymentStatus === "PAID" && <span className="badge green">Paid</span>}</div>
      </div>
    </a>
  );
}

export const ROW_INCLUDE = { car: { select: { make: true, model: true, year: true, photos: { select: { url: true }, orderBy: { sort: "asc" as const }, take: 1 } } } };
