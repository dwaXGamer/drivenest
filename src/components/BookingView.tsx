import { db } from "@/lib/db";
import { displayName } from "@/lib/auth";
import { carTitle } from "@/lib/cars";
import { formatDay, todayISO } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatDateTime } from "@/lib/text";
import { canHandOverOn, REVIEW_DAYS, FREE_CANCEL_HOURS } from "@/lib/bookingflow";
import { STATUS_LABEL } from "@/lib/cars";
import { Avatar, Plate, StatusBadge } from "./bits";
import { Icon, Stars } from "./Icon";
import { CancelForm, PaymentForm, PickupForm, RespondForm, ReturnForm, ReviewForm } from "./BookingForms";

export type Viewer = "renter" | "host" | "admin";

export async function loadBooking(id: string) {
  return db.booking.findUnique({
    where: { id },
    include: {
      car: { include: { photos: { orderBy: { sort: "asc" }, take: 1 } } },
      renter: { select: { id: true, name: true, phone: true, email: true, avatarUrl: true, licenceStatus: true, licenceExpiry: true, dateOfBirth: true, createdAt: true } },
      host: { select: { id: true, name: true, businessName: true, phone: true, avatarUrl: true, payEcocash: true, payBank: true } },
      events: { orderBy: { createdAt: "asc" } },
      reviews: true,
    },
  });
}

type B = NonNullable<Awaited<ReturnType<typeof loadBooking>>>;

const PAY_LABEL = { CASH: "cash", ECOCASH: "EcoCash", BANK_TRANSFER: "bank transfer", OTHER: "other" } as const;

export async function BookingView({ b, viewer }: { b: B; viewer: Viewer }) {
  const m = (c: number) => formatMoney(c, b.currency);
  const confirmed = ["CONFIRMED", "ACTIVE", "COMPLETED"].includes(b.status);
  const startISO = b.startDate.toISOString().slice(0, 10);
  const mine = b.reviews.find((r) => r.authorId === (viewer === "host" ? b.hostId : b.renterId));
  const theirs = b.reviews.find((r) => r.authorId === (viewer === "host" ? b.renterId : b.hostId));
  const reviewOpen = b.status === "COMPLETED" && Date.now() - b.statusAt.getTime() < REVIEW_DAYS * 86400_000;
  const renterStats = viewer !== "renter" ? await db.booking.count({ where: { renterId: b.renterId, status: "COMPLETED" } }) : 0;
  const renterRating = viewer !== "renter" ? await db.review.aggregate({ where: { subjectId: b.renterId, carId: null, hidden: false }, _avg: { rating: true }, _count: true }) : null;
  const hoursToPickup = (b.startDate.getTime() + 6 * 3600_000 - Date.now()) / 3600_000;
  const overdue = b.status === "ACTIVE" && b.endDate.toISOString().slice(0, 10) < todayISO();

  const other = viewer === "renter"
    ? { id: b.host.id, name: displayName(b.host), user: b.host, role: "Host" }
    : { id: b.renter.id, name: b.renter.name, user: b.renter, role: "Renter" };

  return (
    <div className="stack">
      <div className="trip-head">
        {b.car.photos[0] && <img src={b.car.photos[0].url} alt="" width={140} height={100} />}
        <div className="grow">
          <div className="row"><Plate amber>{b.number}</Plate><StatusBadge status={b.status} />{overdue && <span className="badge red">Overdue</span>}</div>
          <h1 className="mb0">{carTitle(b.car)}</h1>
          <a className="small" href={`/cars/${b.carId}`}>View the car</a>
        </div>
      </div>

      <div className="trip-grid">
        <div className="stack">
          {/* What happens next, and the buttons for it */}
          {viewer === "host" && b.status === "REQUESTED" && (
            <div className="card pad action-card warn">
              <h2>Accept this request?</h2>
              <p className="soft">Answer by <strong>{formatDateTime(b.respondBy)}</strong> or it expires. Accepting holds the dates and declines any other requests for them.</p>
              <RespondForm id={b.id} />
            </div>
          )}
          {viewer === "renter" && b.status === "REQUESTED" && (
            <div className="card pad action-card">
              <h2>Waiting for the host</h2>
              <p className="soft mb0">The host has until {formatDateTime(b.respondBy)} to answer. You will get an SMS or WhatsApp and an email. Nothing is owed yet.</p>
            </div>
          )}
          {viewer === "renter" && b.status === "CONFIRMED" && (
            <div className="card pad action-card">
              <h2>You are booked. Next: pay the host</h2>
              <p className="soft">Pay <strong>{m(b.totalCents)}</strong> to {displayName(b.host)} directly{b.depositCents > 0 ? `, and bring the ${m(b.depositCents)} refundable deposit to pick up` : ""}.</p>
              {(b.host.payEcocash || b.host.payBank) && <dl className="kv">{b.host.payEcocash && <><dt>EcoCash</dt><dd>{b.host.payEcocash}</dd></>}{b.host.payBank && <><dt>Bank</dt><dd>{b.host.payBank}</dd></>}</dl>}
              <p className="small muted">Bring your driver&apos;s licence and ID. The host records the km and fuel when you collect, so check them together.</p>
              {b.paymentStatus === "UNPAID" && !b.paymentRef && <PaymentForm id={b.id} asHost={false} />}
              {b.paymentRef && b.paymentStatus === "UNPAID" && <p className="notice info small mb0">You sent reference {b.paymentRef}. Waiting for the host to confirm.</p>}
            </div>
          )}
          {viewer === "host" && b.status === "CONFIRMED" && (
            <div className="card pad action-card">
              <h2>Hand over the car</h2>
              {canHandOverOn(startISO, todayISO()) ? (
                <PickupForm id={b.id} selfDrive={!b.withDriver} deposit={b.depositCents > 0 ? m(b.depositCents) : null} />
              ) : <p className="soft mb0">You can record the hand over from {formatDay(new Date(b.startDate.getTime() - 86_400_000))}.</p>}
            </div>
          )}
          {viewer === "host" && b.status === "ACTIVE" && (
            <div className="card pad action-card">
              <h2>When the car is back</h2>
              <p className="soft">Due back {formatDay(b.endDate)}. Picked up at {b.pickupKm?.toLocaleString("en-US")} km, fuel {b.pickupFuel}%.</p>
              <ReturnForm id={b.id} depositHeld={b.depositStatus === "HELD"} deposit={m(b.depositCents)} />
            </div>
          )}
          {viewer === "host" && confirmed && b.paymentStatus === "UNPAID" && (
            <div className="card pad">
              <h3>Payment</h3>
              {b.paymentRef && <p className="notice info small">The renter says they paid by {b.paymentMethod ? PAY_LABEL[b.paymentMethod] : "transfer"}, reference <strong>{b.paymentRef}</strong>. Check before marking it received.</p>}
              <PaymentForm id={b.id} asHost />
            </div>
          )}
          {reviewOpen && viewer !== "admin" && !mine && (
            <div className="card pad" id="review">
              <h2>Leave a review</h2>
              <ReviewForm id={b.id} about={viewer === "renter" ? `the car and ${displayName(b.host)}` : b.renter.name.split(" ")[0]!} />
            </div>
          )}
          {(mine || theirs) && (
            <div className="card pad">
              <h3>Reviews</h3>
              {mine && <div className="review"><strong className="strong">You</strong> <Stars value={mine.rating} /><p className="soft">{mine.body}</p></div>}
              {theirs && <div className="review"><strong className="strong">{other.name}</strong> <Stars value={theirs.rating} /><p className="soft">{theirs.body}</p></div>}
            </div>
          )}

          <div className="card pad">
            <div className="route">
              <div className="leg"><span>Pick up</span><strong>{formatDay(b.startDate)}</strong><div className="small soft">{b.delivery ? `Delivered to ${b.deliveryAddress}` : `${b.car.pickupArea}, ${b.car.city}`}</div></div>
              <div className="mid" aria-hidden="true" />
              <div className="leg"><span>Return</span><strong>{formatDay(b.endDate)}</strong><div className="small soft">{b.days} day{b.days === 1 ? "" : "s"}{b.withDriver ? ", with driver" : ", self drive"}</div></div>
            </div>
            {b.crossBorder && <p className="notice info small mt">Cross border trip to {b.destination}. The host will give you the papers needed at the border.</p>}
            {b.renterNote && <p className="small soft mt"><strong>Renter&apos;s note:</strong> {b.renterNote}</p>}
          </div>

          <div className="card pad">
            <h3>Price</h3>
            <div className="quote mt0">
              <div><span>{m(b.dayCents)} x {b.days} day{b.days === 1 ? "" : "s"}</span><span>{m(b.subtotalCents)}</span></div>
              {b.discountCents > 0 && <div className="minus"><span>Weekly discount</span><span>-{m(b.discountCents)}</span></div>}
              {b.driverCents > 0 && <div><span>Driver</span><span>{m(b.driverCents)}</span></div>}
              {b.deliveryCents > 0 && <div><span>Delivery</span><span>{m(b.deliveryCents)}</span></div>}
              <div className="total"><span>Total</span><span>{m(b.totalCents)}</span></div>
            </div>
            <dl className="kv mt">
              <dt>Payment</dt><dd>{b.paymentStatus === "PAID" ? `Received${b.paymentMethod ? ` by ${PAY_LABEL[b.paymentMethod]}` : ""}${b.paidAt ? `, ${formatDateTime(b.paidAt)}` : ""}` : b.paymentStatus === "REFUNDED" ? "Refunded" : "Not yet paid"}</dd>
              {b.depositCents > 0 && <><dt>Deposit</dt><dd>{m(b.depositCents)}: {b.depositStatus === "NONE" ? "paid at pick up" : b.depositStatus === "HELD" ? "held by the host" : b.depositStatus === "RETURNED" ? "returned in full" : `${m(b.depositKeptCents)} kept (${b.depositNote})`}</dd></>}
              {b.kmPerDay && <><dt>Distance</dt><dd>{(b.kmPerDay * b.days).toLocaleString("en-US")} km included{b.extraKmCents ? `, then ${m(b.extraKmCents)} per km` : ""}</dd></>}
              {b.pickupKm !== null && <><dt>At pick up</dt><dd>{b.pickupKm.toLocaleString("en-US")} km, fuel {b.pickupFuel}%</dd></>}
              {b.returnKm !== null && <><dt>At return</dt><dd>{b.returnKm.toLocaleString("en-US")} km, fuel {b.returnFuel}%{b.pickupKm !== null ? ` (${(b.returnKm - b.pickupKm).toLocaleString("en-US")} km driven)` : ""}</dd></>}
            </dl>
          </div>
        </div>

        <aside className="stack">
          <div className="card pad">
            <span className="tiny muted">{other.role}</span>
            <div className="host-card">
              <Avatar user={other.user} />
              <div className="grow">
                <strong className="strong">{viewer === "renter" ? <a href={`/hosts/${b.hostId}`}>{other.name}</a> : other.name}</strong>
                {viewer !== "renter" && renterRating && (
                  <div className="tiny muted">{renterStats} completed trip{renterStats === 1 ? "" : "s"}{renterRating._count > 0 ? `, rated ${(renterRating._avg.rating ?? 0).toFixed(1)} by hosts` : ""}</div>
                )}
              </div>
            </div>
            {viewer !== "renter" && !b.withDriver && (
              <p className="small mt">
                <Icon name="shield" className="tiny" /> Licence: {b.renter.licenceStatus === "VERIFIED" ? <span className="badge green">Checked by DriveNest</span> : b.renter.licenceStatus === "PENDING" ? <span className="badge amber">Sent, not yet checked</span> : <span className="badge red">Not on file</span>}
                {b.renter.licenceExpiry && <span className="tiny muted block">Expires {formatDay(b.renter.licenceExpiry)}</span>}
              </p>
            )}
            {confirmed && viewer !== "admin" && <p className="small mb0 mt"><Icon name="phone" className="tiny" /> <a href={`tel:${viewer === "renter" ? b.host.phone : b.renter.phone}`}>{viewer === "renter" ? b.host.phone : b.renter.phone}</a></p>}
            {viewer === "admin" && <p className="small mt">Renter: {b.renter.name}, {b.renter.phone}<br />Host: {displayName(b.host)}, {b.host.phone}</p>}
            {viewer !== "admin" && <a className="btn ghost block mt" href={`/messages/${other.id}?booking=${b.id}`}><Icon name="chat" />Message</a>}
          </div>
          {viewer === "renter" && confirmed && b.car.plate && <div className="card pad"><span className="tiny muted">Number plate</span><div><Plate>{b.car.plate}</Plate></div></div>}

          {(b.status === "REQUESTED" && viewer !== "host") || (b.status === "CONFIRMED") ? (
            <div className="card pad">
              <h3>Need to cancel?</h3>
              {viewer === "renter" && b.status === "CONFIRMED" && (
                <p className="small soft">{hoursToPickup > FREE_CANCEL_HOURS ? `Cancelling now, more than ${FREE_CANCEL_HOURS} hours before pick up, should be free. Agree any refund with the host.` : `Pick up is less than ${FREE_CANCEL_HOURS} hours away. The host may keep part of what you paid. Message them first.`}</p>
              )}
              {viewer === "host" && <p className="small soft">Cancelling a confirmed booking leaves the renter stranded. Do it only if you must, and refund anything paid.</p>}
              <CancelForm id={b.id} needReason={viewer !== "renter"} label={b.status === "REQUESTED" ? "Withdraw request" : "Cancel booking"} />
            </div>
          ) : null}

          <div className="card pad">
            <h3>Timeline</h3>
            <ul className="timeline">
              {b.events.map((e) => (
                <li key={e.id}><strong>{STATUS_LABEL[e.status]}</strong> <span className="tiny muted">{formatDateTime(e.createdAt)}</span>{e.note && <div className="small soft">{e.note}</div>}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
