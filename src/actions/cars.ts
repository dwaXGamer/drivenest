"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { DocKind } from "@prisma/client";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { hit } from "@/lib/ratelimit";
import { imageFiles, oneFile, saveDocument, saveImage } from "@/lib/storage";
import { int, str, type FormState } from "@/lib/form";
import { isCurrency, parseMoney } from "@/lib/money";
import { FEATURES, MAX_PHOTOS, isBodyType, isFuel, isTransmission } from "@/lib/cars";
import { addDays, parseISODate, todayISO } from "@/lib/dates";
import { isProvince } from "@/lib/zw";


const fail = (message: string, fields?: Record<string, string>): FormState => ({ ok: false, message, fields });

async function ownCar(hostId: string, carId: string) {
  const car = await db.car.findFirst({ where: { id: carId, hostId }, include: { photos: { select: { id: true } }, documents: { select: { kind: true } } } });
  if (!car) redirect("/hosting/cars");
  return car;
}

/** Optional money field: empty means "not offered". */
function optMoney(form: FormData, key: string): number | null | "bad" {
  const v = str(form, key, 20);
  if (!v) return null;
  const c = parseMoney(v);
  return c === null ? "bad" : c;
}

/** Create or update a car's details. New cars start as drafts until they have photos and papers. */
export async function saveCar(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireHost();
  const id = str(form, "id", 40);
  const fields: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string" && k !== "features") fields[k] = v;

  const make = str(form, "make", 40);
  const model = str(form, "model", 60);
  const year = int(form, "year");
  const bodyType = str(form, "bodyType", 20);
  const transmission = str(form, "transmission", 20);
  const fuel = str(form, "fuel", 20);
  const seats = int(form, "seats");
  const province = str(form, "province", 60);
  const city = str(form, "city", 80);
  const pickupArea = str(form, "pickupArea", 120);
  const description = str(form, "description", 3000);
  const currency = str(form, "currency", 5);
  const day = parseMoney(str(form, "dayPrice", 20));
  const deposit = optMoney(form, "deposit");
  const driver = optMoney(form, "driverPrice");
  const delivery = optMoney(form, "deliveryPrice");
  const extraKm = optMoney(form, "extraKmPrice");
  const kmRaw = str(form, "kmPerDay", 6);
  const kmPerDay = kmRaw ? int(form, "kmPerDay") : null;
  const weekDiscountPct = int(form, "weekDiscountPct") ?? 0;
  const minDays = int(form, "minDays") ?? 1;
  const maxDays = int(form, "maxDays") ?? 30;
  const minAge = int(form, "minAge") ?? 23;
  const features = form.getAll("features").filter((f): f is string => typeof f === "string" && FEATURES.some((x) => x.key === f));
  const thisYear = new Date().getFullYear();

  if (make.length < 2 || model.length < 1) return fail("Enter the make and model, for example Toyota Hilux.", fields);
  if (!year || year < 1980 || year > thisYear + 1) return fail("Enter the year the car was made.", fields);
  if (!isBodyType(bodyType)) return fail("Choose the type of vehicle.", fields);
  if (!isTransmission(transmission)) return fail("Choose the gearbox.", fields);
  if (!isFuel(fuel)) return fail("Choose the fuel type.", fields);
  if (!seats || seats < 1 || seats > 30) return fail("Enter the number of seats.", fields);
  if (!isProvince(province) || city.length < 2) return fail("Choose the province and enter the town where renters collect the car.", fields);
  if (pickupArea.length < 2) return fail("Enter the suburb or landmark for pick up, for example Avondale or RGM Airport.", fields);
  if (description.length < 30) return fail("Describe the car in a few sentences (at least 30 characters): its condition, what it is good for, anything renters should know.", fields);
  if (!isCurrency(currency)) return fail("Choose a currency.", fields);
  if (!day || day < 100) return fail("Enter the price per day.", fields);
  if (deposit === "bad" || driver === "bad" || delivery === "bad" || extraKm === "bad") return fail("Check the prices. Use numbers like 50 or 12.50.", fields);
  if (kmRaw && (kmPerDay === null || kmPerDay < 50)) return fail("Free km per day must be at least 50, or leave it empty for unlimited.", fields);
  if (weekDiscountPct < 0 || weekDiscountPct > 60) return fail("The weekly discount must be between 0 and 60 percent.", fields);
  if (minDays < 1 || maxDays < minDays || maxDays > 90) return fail("Check the shortest and longest trip lengths.", fields);
  if (minAge < 18 || minAge > 30) return fail("The minimum driver age must be between 18 and 30.", fields);
  const driverOnly = form.get("driverOnly") === "on";
  if (driverOnly && driver === null) return fail("Set a driver price per day, or untick 'Only with my driver'.", fields);

  const data = {
    make, model, year, bodyType, transmission, fuel, seats,
    colour: str(form, "colour", 30) || null,
    plate: str(form, "plate", 20).toUpperCase() || null,
    description, features, province, city, pickupArea, currency,
    dayCents: day, weekDiscountPct, depositCents: deposit ?? 0,
    kmPerDay, extraKmCents: kmPerDay === null ? null : extraKm,
    driverDayCents: driver, driverOnly, deliveryCents: delivery,
    minDays, maxDays, minAge, crossBorder: form.get("crossBorder") === "on",
  };

  if (id) {
    await ownCar(user.id, id);
    await db.car.update({ where: { id }, data });
    await audit(user.id, "car.update", id);
    revalidatePath(`/hosting/cars/${id}`);
    revalidatePath(`/cars/${id}`);
    return { ok: true, message: "Saved." };
  }
  if (!(await hit(`car:new:${user.id}`, 30, 86400))) return fail("You have added a lot of cars today. Try again tomorrow.", fields);
  const car = await db.car.create({ data: { ...data, hostId: user.id } });
  await audit(user.id, "car.create", car.id);
  redirect(`/hosting/cars/${car.id}?added=1#photos`);
}

export async function addPhotos(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireHost();
  const car = await ownCar(user.id, str(form, "carId", 40));
  const files = imageFiles(form, "photos");
  if (files.length === 0) return fail("Choose one or more photos.");
  if (car.photos.length + files.length > MAX_PHOTOS) return fail(`A car can have up to ${MAX_PHOTOS} photos.`);
  if (!(await hit(`upload:${user.id}`, 80, 3600))) return fail("Too many uploads. Try later.");
  try {
    let sort = car.photos.length;
    for (const f of files) {
      const url = await saveImage(f, "cars");
      await db.carPhoto.create({ data: { carId: car.id, url, sort: sort++ } });
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed.");
  }
  revalidatePath(`/hosting/cars/${car.id}`);
  return { ok: true, message: `${files.length} photo${files.length === 1 ? "" : "s"} added.` };
}

export async function photoAction(form: FormData): Promise<void> {
  const user = await requireHost();
  const car = await ownCar(user.id, str(form, "carId", 40));
  const photoId = str(form, "photoId", 40);
  const op = str(form, "op", 10);
  const photos = await db.carPhoto.findMany({ where: { carId: car.id }, orderBy: { sort: "asc" } });
  const target = photos.find((p) => p.id === photoId);
  if (!target) return;
  if (op === "delete") {
    if (car.status === "LISTED" && photos.length === 1) return; // a listed car keeps at least one photo
    await db.carPhoto.delete({ where: { id: target.id } });
  } else if (op === "cover") {
    const order = [target, ...photos.filter((p) => p.id !== target.id)];
    await db.$transaction(order.map((p, i) => db.carPhoto.update({ where: { id: p.id }, data: { sort: i } })));
  }
  revalidatePath(`/hosting/cars/${car.id}`);
  revalidatePath(`/cars/${car.id}`);
}

const CAR_DOCS: DocKind[] = ["VEHICLE_REGISTRATION", "INSURANCE"];

export async function addCarDocument(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireHost();
  const car = await ownCar(user.id, str(form, "carId", 40));
  const kind = str(form, "kind", 30) as DocKind;
  const file = oneFile(form, "file");
  if (!CAR_DOCS.includes(kind)) return fail("Choose which document this is.");
  if (!file) return fail("Choose a photo or PDF.");
  if (!(await hit(`doc:${user.id}`, 20, 3600))) return fail("Too many uploads. Try later.");
  try {
    const saved = await saveDocument(file);
    await db.$transaction([
      db.document.deleteMany({ where: { carId: car.id, kind } }),
      db.document.create({ data: { userId: user.id, carId: car.id, kind, ...saved } }),
    ]);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed.");
  }
  await audit(user.id, "car.document", car.id, { kind });
  revalidatePath(`/hosting/cars/${car.id}`);
  return { ok: true, message: "Document saved. Only you and the DriveNest team can open it." };
}

/** List, pause or relist. Listing needs a photo and the registration book. */
export async function setCarStatus(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireHost();
  const car = await ownCar(user.id, str(form, "carId", 40));
  const to = str(form, "to", 10);
  if (car.status === "SUSPENDED") return fail("This car was hidden by the DriveNest team. Contact support.");
  if (to === "LISTED") {
    if (car.photos.length === 0) return fail("Add at least one photo before listing. Three or more get more bookings.");
    if (!car.documents.some((d) => d.kind === "VEHICLE_REGISTRATION")) return fail("Upload the vehicle registration book first. Renters are never shown it.");
    await db.car.update({ where: { id: car.id }, data: { status: "LISTED" } });
  } else if (to === "PAUSED") {
    await db.car.update({ where: { id: car.id }, data: { status: "PAUSED" } });
  } else return fail("Unknown change.");
  await audit(user.id, `car.${to.toLowerCase()}`, car.id);
  revalidatePath(`/hosting/cars/${car.id}`);
  revalidatePath("/hosting/cars");
  return { ok: true, message: to === "LISTED" ? (user.hostStatus === "ACTIVE" ? "Listed. Renters can now find this car." : "Listed. It will show to renters as soon as your host account is approved.") : "Paused. Renters cannot book it until you list it again. Confirmed bookings stay as they are." };
}

export async function addBlock(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireHost();
  const car = await ownCar(user.id, str(form, "carId", 40));
  const start = parseISODate(str(form, "start", 10));
  const end = parseISODate(str(form, "end", 10));
  if (!start || !end) return fail("Choose both dates.");
  if (end <= start) return fail("The end date must be after the start date.");
  if (start < parseISODate(addDays(todayISO(), -1))!) return fail("Choose dates from today on.");
  const clash = await db.booking.count({ where: { carId: car.id, status: { in: ["CONFIRMED", "ACTIVE"] }, startDate: { lt: end }, endDate: { gt: start } } });
  if (clash) return fail("A confirmed booking falls on those dates. Cancel it first, or choose other dates.");
  await db.carBlock.create({ data: { carId: car.id, startDate: start, endDate: end, note: str(form, "note", 120) || null } });
  revalidatePath(`/hosting/cars/${car.id}`);
  return { ok: true, message: "Dates closed." };
}

export async function removeBlock(form: FormData): Promise<void> {
  const user = await requireHost();
  const car = await ownCar(user.id, str(form, "carId", 40));
  await db.carBlock.deleteMany({ where: { id: str(form, "blockId", 40), carId: car.id } });
  revalidatePath(`/hosting/cars/${car.id}`);
}
