"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma, type PaymentMethod } from "@prisma/client";
import { db } from "@/lib/db";
import { displayName, requireRenter, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { hit } from "@/lib/ratelimit";
import { notify } from "@/lib/notify";
import { int, str, type FormState } from "@/lib/form";
import { quote, tripProblem } from "@/lib/pricing";
import { ageOn, daysBetween, formatDay, formatRange, parseISODate, todayISO } from "@/lib/dates";
import { isFree, moveBooking } from "@/lib/bookings";
import { canHandOverOn, canMove, respondByFor, REVIEW_DAYS } from "@/lib/bookingflow";
import { formatMoney, parseMoney } from "@/lib/money";
import { carTitle } from "@/lib/cars";
import { bookingNumber } from "@/lib/text";

const fail = (message: string, fields?: Record<string, string>): FormState => ({ ok: false, message, fields });
const MAX_OPEN_REQUESTS = 5;

export async function requestBooking(_prev: FormState, form: FormData): Promise<FormState> {
  const carId = str(form, "carId", 40);
  const user = await requireRenter(`/cars/${carId}`);
  const startISO = str(form, "start", 10);
  const endISO = str(form, "end", 10);
  const withDriver = form.get("withDriver") === "on";
  const delivery = form.get("delivery") === "on";
  const crossBorder = form.get("crossBorder") === "on";
  const deliveryAddress = str(form, "deliveryAddress", 300);
  const destination = str(form, "destination", 200);
  const renterNote = str(form, "note", 1000);
  const fields = { start: startISO, end: endISO, withDriver: withDriver ? "on" : "", delivery: delivery ? "on" : "", crossBorder: crossBorder ? "on" : "", deliveryAddress, destination, note: renterNote };

  const car = await db.car.findUnique({ where: { id: carId }, include: { host: { select: { id: true, status: true, hostStatus: true, responseHours: true, name: true, businessName: true } } } });
  if (!car || car.status !== "LISTED" || car.host.hostStatus !== "ACTIVE" || car.host.status !== "ACTIVE") return fail("This car is not taking bookings right now.", fields);
  if (car.hostId === user.id) return fail("This is your own car.", fields);

  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  if (!start || !end) return fail("Choose your pick up and return dates.", fields);
  const problem = tripProblem(car, startISO, endISO, todayISO(), { withDriver, delivery });
  if (problem) return fail(problem, fields);
  if (delivery && deliveryAddress.length < 5) return fail("Enter where the host should bring the car.", fields);
  if (crossBorder && !car.crossBorder) return fail("This host does not allow trips outside Zimbabwe.", fields);
  if (crossBorder && destination.length < 3) return fail("Say which country you are driving to.", fields);

  const me = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { dateOfBirth: true, licenceStatus: true, licenceExpiry: true } });
  if (!withDriver) {
    if (!me.dateOfBirth) return fail("Add your date of birth under Account before booking a self drive trip.", fields);
    if (ageOn(me.dateOfBirth, start) < car.minAge) return fail(`Drivers must be at least ${car.minAge} for this car. You can still book it with the host's driver if they offer one.`, fields);
    if (me.licenceStatus === "NONE" || me.licenceStatus === "REJECTED") return fail("Add your driver's licence under Account first. Hosts need it for self drive trips.", fields);
    if (!me.licenceExpiry || me.licenceExpiry <= end) return fail("Your licence expires before this trip ends. Update it under Account.", fields);
  }
  if (form.get("agree") !== "on") return fail("Please confirm you have read the host's rules.", fields);

  if (!(await hit(`book:${user.id}`, 12, 3600))) return fail("You have sent a lot of requests. Wait a little and try again.", fields);
  const open = await db.booking.count({ where: { renterId: user.id, status: "REQUESTED" } });
  if (open >= MAX_OPEN_REQUESTS) return fail(`You already have ${open} requests waiting. Cancel one you no longer need first.`, fields);
  const dup = await db.booking.count({ where: { renterId: user.id, carId, status: { in: ["REQUESTED", "CONFIRMED"] }, startDate: { lt: end }, endDate: { gt: start } } });
  if (dup) return fail("You already have a request for this car on those dates.", fields);
  if (!(await isFree(car.id, start, end))) return fail("Those dates are taken. Pick other dates in the calendar.", fields);

  const q = quote(car, daysBetween(start, end), { withDriver, delivery });
  const now = new Date();
  let id = "";
  for (let i = 0; i < 4 && !id; i++) {
    try {
      const b = await db.booking.create({
        data: {
          number: bookingNumber(), carId: car.id, renterId: user.id, hostId: car.hostId, startDate: start, endDate: end,
          respondBy: respondByFor(now, start, car.host.responseHours),
          withDriver, delivery, deliveryAddress: delivery ? deliveryAddress : null, crossBorder, destination: crossBorder ? destination : null, renterNote: renterNote || null,
          ...q, kmPerDay: withDriver ? null : car.kmPerDay, extraKmCents: withDriver ? null : car.extraKmCents,
          events: { create: { status: "REQUESTED", userId: user.id } },
        },
      });
      id = b.id;
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  if (!id) return fail("Something went wrong. Please try again.", fields);
  const b = await db.booking.findUniqueOrThrow({ where: { id }, select: { number: true, respondBy: true } });
  await audit(user.id, "booking.request", id);
  await notify(car.hostId, `New request ${b.number}`,
    `${user.name} wants your ${carTitle(car)} ${formatRange(start, end)} (${q.days} day${q.days === 1 ? "" : "s"}, ${formatMoney(q.totalCents, q.currency)}${withDriver ? ", with driver" : ""}). Please answer soon.`,
    `/hosting/bookings/${id}`, { alert: true });
  redirect(`/trips/${id}?sent=1`);
}

async function loadForHost(userId: string, id: string) {
  const b = await db.booking.findUnique({ where: { id }, include: { car: true, renter: { select: { id: true, name: true } }, host: { select: { name: true, businessName: true, payEcocash: true, payBank: true, phone: true } } } });
  if (!b || b.hostId !== userId) redirect("/hosting/bookings");
  return b;
}

export async function respondToRequest(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const b = await loadForHost(user.id, str(form, "id", 40));
  const decision = str(form, "decision", 10);
  const reason = str(form, "reason", 500);
  const path = `/hosting/bookings/${b.id}`;
  if (decision === "accept") {
    if (!canMove(b.status, "CONFIRMED", "host")) return fail("This request is no longer waiting.");
    const blocked = await db.carBlock.count({ where: { carId: b.carId, startDate: { lt: b.endDate }, endDate: { gt: b.startDate } } });
    if (blocked) return fail("You closed some of these dates. Open them again under the car's calendar, or decline.");
    const r = await moveBooking(b.id, "REQUESTED", "CONFIRMED", { userId: user.id, note: reason || undefined });
    if (r === "taken") return fail("Another booking already holds some of these days. Decline this request.");
    if (r === "stale") return fail("This request changed meanwhile. Refresh the page.");
    // Other requests for the same days can no longer be accepted.
    const clashing = await db.booking.findMany({ where: { carId: b.carId, status: "REQUESTED", id: { not: b.id }, startDate: { lt: b.endDate }, endDate: { gt: b.startDate } }, select: { id: true, number: true, renterId: true } });
    for (const c of clashing) {
      if ((await moveBooking(c.id, "REQUESTED", "DECLINED", { userId: null, note: "The car was booked by someone else for these days.", data: { cancelReason: "Dates taken" } })) === "ok") {
        await notify(c.renterId, `Request ${c.number} declined`, "The car was booked by someone else for these days. Try another car for the same dates.", `/trips/${c.id}`, { alert: true });
      }
    }
    const pay = [b.host.payEcocash && `EcoCash: ${b.host.payEcocash}`, b.host.payBank && `Bank: ${b.host.payBank}`].filter(Boolean).join(". ");
    await notify(b.renterId, `Booking ${b.number} confirmed`,
      `${displayName(b.host)} accepted. Your ${carTitle(b.car)} is held ${formatRange(b.startDate, b.endDate)}. ${pay ? `Pay the host directly. ${pay}.` : "Agree on payment with the host in messages."}`,
      `/trips/${b.id}`, { alert: true });
    await audit(user.id, "booking.accept", b.id);
    revalidatePath(path);
    return { ok: true, message: "Accepted. The renter has been told and the dates are held." };
  }
  if (decision === "decline") {
    if (!canMove(b.status, "DECLINED", "host")) return fail("This request is no longer waiting.");
    if (reason.length < 3) return fail("Give the renter a short reason, for example 'the car is in service that week'.");
    const r = await moveBooking(b.id, "REQUESTED", "DECLINED", { userId: user.id, note: reason, data: { cancelReason: reason } });
    if (r !== "ok") return fail("This request changed meanwhile. Refresh the page.");
    await notify(b.renterId, `Request ${b.number} declined`, `${displayName(b.host)} could not take this booking: ${reason}`, `/trips/${b.id}`, { alert: true });
    await audit(user.id, "booking.decline", b.id);
    revalidatePath(path);
    return { ok: true, message: "Declined. The renter has been told." };
  }
  return fail("Choose accept or decline.");
}

/** Renter, host or admin cancels before the car is collected. */
export async function cancelBooking(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const b = await db.booking.findUnique({ where: { id: str(form, "id", 40) }, include: { car: true, host: { select: { name: true, businessName: true } }, renter: { select: { name: true } } } });
  if (!b) return fail("Booking not found.");
  const actor = user.role === "ADMIN" ? "admin" : b.renterId === user.id ? "renter" : b.hostId === user.id ? "host" : null;
  if (!actor) return fail("Booking not found.");
  if (!canMove(b.status, "CANCELLED", actor)) return fail("This booking can no longer be cancelled here. Message the other side or contact support.");
  const reason = str(form, "reason", 500);
  if (actor !== "renter" && reason.length < 3) return fail("Give a short reason. The other side will see it.");
  const who = actor === "renter" ? "the renter" : actor === "host" ? "the host" : "DriveNest support";
  const r = await moveBooking(b.id, b.status, "CANCELLED", { userId: user.id, note: `Cancelled by ${who}${reason ? `: ${reason}` : "."}`, data: { cancelReason: reason || `Cancelled by ${who}` } });
  if (r !== "ok") return fail("This booking changed meanwhile. Refresh the page.");
  const body = `${b.number} for the ${carTitle(b.car)} (${formatRange(b.startDate, b.endDate)}) was cancelled by ${who}.${reason ? ` Reason: ${reason}` : ""}`;
  if (actor !== "renter") await notify(b.renterId, `Booking ${b.number} cancelled`, `${body} If you paid anything, the host must refund it.`, `/trips/${b.id}`, { alert: true });
  if (actor !== "host") await notify(b.hostId, `Booking ${b.number} cancelled`, `${body} The dates are free again.`, `/hosting/bookings/${b.id}`, { alert: true });
  await audit(user.id, "booking.cancel", b.id, { actor });
  revalidatePath(`/trips/${b.id}`);
  revalidatePath(`/hosting/bookings/${b.id}`);
  return { ok: true, message: "Cancelled." };
}

const METHODS: PaymentMethod[] = ["CASH", "ECOCASH", "BANK_TRANSFER", "OTHER"];

/** Host records that they were paid (money is paid to hosts directly), or the renter adds their payment reference. */
export async function recordPayment(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const b = await db.booking.findUnique({ where: { id: str(form, "id", 40) } });
  if (!b || (b.hostId !== user.id && b.renterId !== user.id)) return fail("Booking not found.");
  if (!["CONFIRMED", "ACTIVE", "COMPLETED"].includes(b.status)) return fail("Payment is recorded once the booking is confirmed.");
  const ref = str(form, "ref", 120);
  const method = str(form, "method", 20) as PaymentMethod;
  if (!METHODS.includes(method)) return fail("Choose how it was paid.");
  if (b.renterId === user.id) {
    if (b.paymentStatus === "PAID") return fail("The host already marked this as paid.");
    if (ref.length < 3) return fail("Enter the transaction reference from your EcoCash or bank message.");
    await db.booking.update({ where: { id: b.id }, data: { paymentMethod: method, paymentRef: ref } });
    await db.bookingEvent.create({ data: { bookingId: b.id, status: b.status, userId: user.id, note: `Renter says they paid by ${method.replace("_", " ").toLowerCase()}, reference ${ref}.` } });
    await notify(b.hostId, `Payment sent for ${b.number}`, `The renter says they paid ${formatMoney(b.totalCents, b.currency)}, reference ${ref}. Check and mark it as received.`, `/hosting/bookings/${b.id}`, { alert: true });
  } else {
    if (b.paymentStatus === "PAID") return fail("Already marked as paid.");
    await db.booking.update({ where: { id: b.id }, data: { paymentMethod: method, paymentRef: ref || b.paymentRef, paymentStatus: "PAID", paidAt: new Date() } });
    await db.bookingEvent.create({ data: { bookingId: b.id, status: b.status, userId: user.id, note: `Host received payment (${method.replace("_", " ").toLowerCase()}).` } });
    await notify(b.renterId, `Payment received for ${b.number}`, `The host confirmed your payment of ${formatMoney(b.totalCents, b.currency)}.`, `/trips/${b.id}`);
  }
  await audit(user.id, "booking.payment", b.id);
  revalidatePath(`/trips/${b.id}`);
  revalidatePath(`/hosting/bookings/${b.id}`);
  return { ok: true, message: "Saved." };
}

function fuelLevel(form: FormData, key: string): number | null {
  const v = int(form, key);
  return v !== null && [0, 25, 50, 75, 100].includes(v) ? v : null;
}

export async function recordPickup(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const b = await loadForHost(user.id, str(form, "id", 40));
  if (!canMove(b.status, "ACTIVE", "host")) return fail("Only confirmed bookings can be handed over.");
  if (!canHandOverOn(b.startDate.toISOString().slice(0, 10), todayISO())) return fail("You can record the hand over from the day before pick up.");
  const km = int(form, "km");
  const fuel = fuelLevel(form, "fuel");
  if (km === null || km > 2_000_000) return fail("Enter the odometer reading in km.");
  if (fuel === null) return fail("Choose the fuel level.");
  if (!b.withDriver && form.get("checked") !== "on") return fail("Confirm you checked the renter's licence and ID in person.");
  const depositHeld = b.depositCents > 0 && form.get("deposit") === "on";
  const r = await moveBooking(b.id, "CONFIRMED", "ACTIVE", {
    userId: user.id,
    note: `Handed over at ${km.toLocaleString("en-US")} km, fuel ${fuel}%.${depositHeld ? ` Deposit of ${formatMoney(b.depositCents, b.currency)} received.` : ""}`,
    data: { pickupKm: km, pickupFuel: fuel, ...(depositHeld ? { depositStatus: "HELD" } : {}) },
  });
  if (r !== "ok") return fail("This booking changed meanwhile. Refresh the page.");
  await notify(b.renterId, `Enjoy the drive (${b.number})`, `The host recorded the hand over: ${km.toLocaleString("en-US")} km, fuel ${fuel}%. Check these match the car. Return it on ${formatDay(b.endDate)}.`, `/trips/${b.id}`, { alert: true });
  await audit(user.id, "booking.pickup", b.id);
  revalidatePath(`/hosting/bookings/${b.id}`);
  return { ok: true, message: "Hand over recorded. Have a good trip." };
}

export async function recordReturn(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const b = await loadForHost(user.id, str(form, "id", 40));
  if (!canMove(b.status, "COMPLETED", "host")) return fail("Only cars on the road can be returned.");
  const km = int(form, "km");
  const fuel = fuelLevel(form, "fuel");
  const note = str(form, "note", 500);
  if (km === null || (b.pickupKm !== null && km < b.pickupKm)) return fail(`Enter the odometer reading. It cannot be below the pick up reading (${b.pickupKm?.toLocaleString("en-US")} km).`);
  if (fuel === null) return fail("Choose the fuel level.");
  let depositStatus = b.depositStatus;
  let kept = 0;
  let depositNote: string | null = null;
  if (b.depositStatus === "HELD") {
    const outcome = str(form, "depositOutcome", 10);
    if (outcome === "returned") depositStatus = "RETURNED";
    else if (outcome === "part") {
      const c = parseMoney(str(form, "keptAmount", 20));
      if (!c || c > b.depositCents) return fail(`Enter how much of the ${formatMoney(b.depositCents, b.currency)} deposit you are keeping.`);
      depositNote = str(form, "depositNote", 300);
      if (depositNote.length < 5) return fail("Explain what the kept amount covers (fuel, extra km, damage). The renter will see it.");
      depositStatus = "PART_KEPT";
      kept = c;
    } else return fail("Say what happens to the deposit.");
  }
  const driven = b.pickupKm !== null ? km - b.pickupKm : null;
  const r = await moveBooking(b.id, "ACTIVE", "COMPLETED", {
    userId: user.id,
    note: `Returned at ${km.toLocaleString("en-US")} km${driven !== null ? ` (${driven.toLocaleString("en-US")} km driven)` : ""}, fuel ${fuel}%.${note ? ` ${note}` : ""}`,
    data: { returnKm: km, returnFuel: fuel, returnNote: note || null, depositStatus, depositKeptCents: kept, depositNote },
  });
  if (r !== "ok") return fail("This booking changed meanwhile. Refresh the page.");
  await db.car.update({ where: { id: b.carId }, data: { tripCount: { increment: 1 } } });
  const dep = depositStatus === "RETURNED" ? " Your deposit was returned in full." : depositStatus === "PART_KEPT" ? ` The host kept ${formatMoney(kept, b.currency)} of the deposit: ${depositNote}` : "";
  await notify(b.renterId, `Trip ${b.number} complete`, `Thanks for driving with DriveNest.${dep} Please leave a review for the host.`, `/trips/${b.id}#review`, { alert: true });
  await audit(user.id, "booking.return", b.id);
  revalidatePath(`/hosting/bookings/${b.id}`);
  return { ok: true, message: "Return recorded. Please review the renter." };
}

export async function leaveReview(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const b = await db.booking.findUnique({ where: { id: str(form, "id", 40) } });
  if (!b || (b.renterId !== user.id && b.hostId !== user.id)) return fail("Booking not found.");
  if (b.status !== "COMPLETED") return fail("Reviews open once the car is returned.");
  if (Date.now() - b.statusAt.getTime() > REVIEW_DAYS * 86400_000) return fail(`Reviews close ${REVIEW_DAYS} days after the trip.`);
  const rating = int(form, "rating");
  const body = str(form, "body", 1500);
  if (!rating || rating < 1 || rating > 5) return fail("Choose a rating from 1 to 5 stars.");
  if (body.length < 10) return fail("Write a sentence or two about the trip.");
  const asRenter = b.renterId === user.id;
  try {
    await db.$transaction(async (tx) => {
      await tx.review.create({ data: { bookingId: b.id, authorId: user.id, subjectId: asRenter ? b.hostId : b.renterId, carId: asRenter ? b.carId : null, rating, body } });
      if (asRenter) await tx.car.update({ where: { id: b.carId }, data: { ratingSum: { increment: rating }, ratingCount: { increment: 1 } } });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("You already reviewed this trip.");
    throw e;
  }
  await notify(asRenter ? b.hostId : b.renterId, "You have a new review", `${rating} star${rating === 1 ? "" : "s"} for trip ${b.number}.`, asRenter ? `/hosts/${b.hostId}` : `/trips/${b.id}`);
  revalidatePath(asRenter ? `/trips/${b.id}` : `/hosting/bookings/${b.id}`);
  revalidatePath(`/cars/${b.carId}`);
  return { ok: true, message: "Thanks for your review." };
}
