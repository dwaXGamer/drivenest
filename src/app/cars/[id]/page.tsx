import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { currentUser, displayName } from "@/lib/auth";
import { bodyLabel, carTitle, featureLabel, fuelLabel, rating, transmissionLabel } from "@/lib/cars";
import { addDays, parseISODate, todayISO } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { takenRanges } from "@/lib/bookings";
import { WEEK_DAYS } from "@/lib/pricing";
import { formatDate } from "@/lib/text";
import { toggleFavourite } from "@/actions/account";
import { Icon, Stars } from "@/components/Icon";
import { Avatar } from "@/components/bits";
import { Calendar } from "@/components/Calendar";
import { BookingForm } from "@/components/BookingForm";

const load = cache((id: string) =>
  db.car.findUnique({
    where: { id },
    include: {
      photos: { orderBy: { sort: "asc" } },
      host: { select: { id: true, name: true, businessName: true, avatarUrl: true, bio: true, hostStatus: true, status: true, createdAt: true, responseHours: true, city: true } },
    },
  }),
);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const car = await load((await params).id);
  if (!car || car.status !== "LISTED") return { title: "Car not found" };
  return {
    title: `${carTitle(car)} for hire in ${car.city}`,
    description: `${carTitle(car)}, ${car.seats} seats, ${transmissionLabel(car.transmission).toLowerCase()}. ${formatMoney(car.dayCents, car.currency)} a day from ${displayName(car.host)} in ${car.city}.`,
    openGraph: car.photos[0] ? { images: [{ url: car.photos[0].url }] } : undefined,
  };
}

export default async function CarPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ start?: string; end?: string; driver?: string }> }) {
  const [{ id }, sp, user] = await Promise.all([params, searchParams, currentUser()]);
  const car = await load(id);
  if (!car) notFound();
  const isOwner = user?.id === car.hostId;
  const isPublic = car.status === "LISTED" && car.host.hostStatus === "ACTIVE" && car.host.status === "ACTIVE";
  if (!isPublic && !isOwner && user?.role !== "ADMIN") notFound();

  const today = todayISO();
  const [taken, reviews, fav, me] = await Promise.all([
    takenRanges(car.id, parseISODate(today)!),
    db.review.findMany({ where: { carId: car.id, hidden: false }, include: { author: { select: { name: true, avatarUrl: true } } }, orderBy: { createdAt: "desc" }, take: 12 }),
    user ? db.favourite.findUnique({ where: { userId_carId: { userId: user.id, carId: car.id } } }) : null,
    user ? db.user.findUnique({ where: { id: user.id }, select: { dateOfBirth: true, licenceStatus: true } }) : null,
  ]);

  const start = parseISODate(sp.start) && sp.start! >= today ? sp.start! : addDays(today, 1);
  const end = parseISODate(sp.end) && sp.end! > start ? sp.end! : addDays(start, Math.max(car.minDays, 3));
  const r = rating(car);
  const m = (c: number) => formatMoney(c, car.currency);

  let blocker: React.ReactNode | null = null;
  if (!user) blocker = <a className="btn amber block lg" href={`/login?next=${encodeURIComponent(`/cars/${car.id}`)}`}>Sign in to book</a>;
  else if (isOwner) blocker = <a className="btn block" href={`/hosting/cars/${car.id}`}>This is your car. Edit it</a>;
  else if (user.role === "ADMIN") blocker = <p className="notice info small">Admin accounts cannot book.</p>;
  else if (!isPublic) blocker = <p className="notice warn small">This car is not taking bookings right now.</p>;

  let selfDriveWarning: string | null = null;
  if (me && !isOwner) {
    if (!me.dateOfBirth || me.licenceStatus === "NONE" || me.licenceStatus === "REJECTED") selfDriveWarning = "For self drive, add your date of birth and driver's licence under Account first.";
  }

  const photos = car.photos;
  const galleryClass = photos.length >= 3 ? "gallery" : photos.length === 2 ? "gallery two" : "gallery one";

  return (
    <div className="wrap">
      <div className="page-head">
        <div className="crumbs"><a href="/cars">Cars</a> / <a href={`/cars?province=${encodeURIComponent(car.province)}`}>{car.province}</a> / {car.city}</div>
        {!isPublic && <p className="notice warn">Only you and the DriveNest team can see this page. {car.host.hostStatus !== "ACTIVE" ? "Your host account is waiting for approval." : car.status !== "LISTED" ? "The car is not listed." : ""}</p>}
        <div className="row between top">
          <div>
            <h1>{carTitle(car)}</h1>
            <div className="row small soft">
              {r !== null ? <span className="rate"><Icon name="star" />{r.toFixed(1)} ({car.ratingCount} review{car.ratingCount === 1 ? "" : "s"})</span> : <span className="badge teal">New on DriveNest</span>}
              <span>{car.tripCount} trip{car.tripCount === 1 ? "" : "s"}</span>
              <span className="row"><Icon name="pin" className="tiny" />{car.pickupArea}, {car.city}</span>
            </div>
          </div>
          {user && !isOwner && user.role !== "ADMIN" && isPublic && (
            <form action={toggleFavourite}>
              <input type="hidden" name="carId" value={car.id} />
              <button className="btn ghost sm" aria-pressed={!!fav}><Icon name="heart" />{fav ? "Saved" : "Save"}</button>
            </form>
          )}
        </div>
      </div>

      {photos.length > 0 ? (
        <>
          <div className={galleryClass}>
            {photos.slice(0, 3).map((p, i) => <img key={p.id} className={`g${i}`} src={p.url} alt={i === 0 ? carTitle(car) : ""} width={1200} height={900} />)}
          </div>
          {photos.length > 3 && <div className="thumbs">{photos.map((p) => <a key={p.id} href={p.url} target="_blank" rel="noopener"><img src={p.url} alt="" loading="lazy" width={92} height={66} /></a>)}</div>}
        </>
      ) : <div className="gallery one"><div className="empty"><Icon name="image" /><p>No photos yet</p></div></div>}

      <a className="btn amber block show-sm mt" href="#book">Check the price and book</a>

      <div className="car-layout">
        <div>
          <div className="specs">
            <div className="spec"><Icon name="car" /><strong>{bodyLabel(car.bodyType)}</strong><span>{car.year}{car.colour ? `, ${car.colour}` : ""}</span></div>
            <div className="spec"><Icon name="seat" /><strong>{car.seats} seats</strong><span>Passengers</span></div>
            <div className="spec"><Icon name="gear" /><strong>{transmissionLabel(car.transmission)}</strong><span>Gearbox</span></div>
            <div className="spec"><Icon name="fuel" /><strong>{fuelLabel(car.fuel)}</strong><span>Return with the same level</span></div>
          </div>

          <h2>About this car</h2>
          <p className="soft pre">{car.description}</p>

          {car.features.length > 0 && (
            <>
              <h3>Features</h3>
              <ul className="features">{car.features.map((k) => <li key={k}><Icon name="check" />{featureLabel(k)}</li>)}</ul>
            </>
          )}

          <hr />
          <h2>Rules and costs</h2>
          <dl className="kv rules">
            <dt>Price</dt><dd>{m(car.dayCents)} a day{car.weekDiscountPct > 0 ? `, ${car.weekDiscountPct}% off for ${WEEK_DAYS}+ days` : ""}</dd>
            <dt>Deposit</dt><dd>{car.depositCents > 0 ? `${m(car.depositCents)}, refundable, paid at pick up (none with a driver)` : "None"}</dd>
            <dt>Distance</dt><dd>{car.kmPerDay ? `${car.kmPerDay} km a day included${car.extraKmCents ? `, then ${m(car.extraKmCents)} per km` : ""}` : "Unlimited km"}</dd>
            <dt>Trip length</dt><dd>{car.minDays} to {car.maxDays} days</dd>
            <dt>Driver</dt><dd>{car.driverDayCents === null ? "Self drive only" : car.driverOnly ? `Only with the host's driver, ${m(car.driverDayCents)} a day` : `Optional, ${m(car.driverDayCents)} a day`}</dd>
            {!car.driverOnly && <><dt>Self drive</dt><dd>Drivers aged {car.minAge}+ with a valid licence</dd></>}
            <dt>Pick up</dt><dd>{car.pickupArea}, {car.city}{car.deliveryCents !== null ? `. Delivery for ${m(car.deliveryCents)}` : ""}</dd>
            <dt>Cross border</dt><dd>{car.crossBorder ? "Allowed. Tell the host your route when you request." : "Zimbabwe only"}</dd>
          </dl>

          <hr />
          <h2>Availability</h2>
          <Calendar taken={taken} />

          <hr />
          <h2>Your host</h2>
          <div className="host-card">
            <Avatar user={car.host} lg />
            <div className="grow">
              <strong className="strong"><a href={`/hosts/${car.host.id}`}>{displayName(car.host)}</a></strong>
              <div className="small muted">On DriveNest since {formatDate(car.host.createdAt)}. Usually answers within {car.host.responseHours} hours.</div>
              {car.host.bio && <p className="small soft mb0">{car.host.bio}</p>}
            </div>
            {user && !isOwner && <a className="btn ghost sm" href={`/messages/${car.host.id}?car=${car.id}`}><Icon name="chat" />Message</a>}
          </div>

          <hr />
          <h2 id="reviews">Reviews</h2>
          {reviews.length === 0 ? <p className="muted">No reviews yet. Reviews come only from renters who completed a trip in this car.</p> : reviews.map((rv) => (
            <div className="review" key={rv.id}>
              <div className="row"><Avatar user={rv.author} /><strong className="strong">{rv.author.name.split(" ")[0]}</strong><Stars value={rv.rating} /><span className="tiny muted">{formatDate(rv.createdAt)}</span></div>
              <p className="soft">{rv.body}</p>
            </div>
          ))}
        </div>

        <aside className="book-box card" id="book">
          <div className="card-top">
            <span className="price">{m(car.dayCents)}<small> / day</small></span>
            {r !== null && <span className="rate"><Icon name="star" />{r.toFixed(1)}</span>}
          </div>
          <BookingForm
            carId={car.id}
            rules={{ currency: car.currency, dayCents: car.dayCents, weekDiscountPct: car.weekDiscountPct, depositCents: car.depositCents, driverDayCents: car.driverDayCents, driverOnly: car.driverOnly, deliveryCents: car.deliveryCents, minDays: car.minDays, maxDays: car.maxDays, crossBorder: car.crossBorder }}
            today={today} start={start} end={end} driver={sp.driver === "1"} blocker={blocker} selfDriveWarning={selfDriveWarning}
          />
        </aside>
      </div>
    </div>
  );
}
