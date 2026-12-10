import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { displayName } from "@/lib/auth";
import { CARD_SELECT, PUBLIC_CAR } from "@/lib/search";
import { formatDate } from "@/lib/text";
import { CarCard } from "@/components/CarCard";
import { Avatar, Empty } from "@/components/bits";
import { Icon, Stars } from "@/components/Icon";

async function load(id: string) {
  return db.user.findFirst({ where: { id, hostStatus: "ACTIVE", status: "ACTIVE" }, select: { id: true, name: true, businessName: true, avatarUrl: true, bio: true, city: true, province: true, createdAt: true, responseHours: true } });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const h = await load((await params).id);
  return h ? { title: `${displayName(h)}, car hire in ${h.city ?? "Zimbabwe"}` } : { title: "Host not found" };
}

export default async function HostProfile({ params }: { params: Promise<{ id: string }> }) {
  const h = await load((await params).id);
  if (!h) notFound();
  const [cars, reviews, agg, trips] = await Promise.all([
    db.car.findMany({ where: { ...PUBLIC_CAR, hostId: h.id }, select: CARD_SELECT, orderBy: { tripCount: "desc" } }),
    db.review.findMany({ where: { subjectId: h.id, carId: { not: null }, hidden: false }, include: { author: { select: { name: true, avatarUrl: true } }, car: { select: { make: true, model: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.review.aggregate({ where: { subjectId: h.id, carId: { not: null }, hidden: false }, _avg: { rating: true }, _count: true }),
    db.booking.count({ where: { hostId: h.id, status: "COMPLETED" } }),
  ]);
  return (
    <div className="wrap">
      <div className="page-head">
        <div className="host-card">
          <Avatar user={h} lg />
          <div>
            <h1 className="mb0">{displayName(h)}</h1>
            <div className="row small soft">
              <span><Icon name="pin" className="tiny" /> {h.city}{h.province ? `, ${h.province}` : ""}</span>
              {agg._count > 0 && <span><Stars value={agg._avg.rating ?? 0} /> {(agg._avg.rating ?? 0).toFixed(1)} from {agg._count} review{agg._count === 1 ? "" : "s"}</span>}
              <span>{trips} completed trip{trips === 1 ? "" : "s"}</span>
              <span>Host since {formatDate(h.createdAt)}</span>
              <span>Answers within {h.responseHours} hours</span>
            </div>
          </div>
        </div>
        {h.bio && <p className="soft pre mt">{h.bio}</p>}
      </div>
      <h2>Cars</h2>
      {cars.length ? <div className="cars">{cars.map((c) => <CarCard key={c.id} car={c} />)}</div> : <div className="card"><Empty title="No cars listed right now" /></div>}
      <h2 className="mt">Reviews</h2>
      {reviews.length === 0 ? <p className="muted">No reviews yet.</p> : (
        <div className="card pad">
          {reviews.map((r) => (
            <div className="review" key={r.id}>
              <div className="row"><Avatar user={r.author} /><strong className="strong">{r.author.name.split(" ")[0]}</strong><Stars value={r.rating} /><span className="tiny muted">{r.car ? `${r.car.make} ${r.car.model}, ` : ""}{formatDate(r.createdAt)}</span></div>
              <p className="soft">{r.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
