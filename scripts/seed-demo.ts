// LOCAL PREVIEW ONLY. Fills an empty development database with a demo host, cars and a renter
// so the pages can be looked at. Refuses to run against anything but localhost.
//   pnpm db:seed-demo
import { readFile } from "node:fs/promises";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import sharp from "sharp";

const url = process.env.DATABASE_URL || "";
if (!/@(127\.0\.0\.1|localhost):/.test(url)) {
  console.error("seed-demo only runs against a local database.");
  process.exit(1);
}
const db = new PrismaClient();
if (await db.car.count()) {
  console.log("Database already has cars. Nothing done.");
  process.exit(0);
}
const OLD = path.join(process.env.HOME || "", "Desktop/DriveNest/assets/images/cars");
async function photo(file: string): Promise<string | null> {
  try {
    const out = await sharp(await readFile(path.join(OLD, file))).rotate().resize({ width: 1600, height: 1200, fit: "inside" }).webp({ quality: 76 }).toBuffer();
    const name = `cars/demo/${randomBytes(8).toString("hex")}.webp`;
    const full = path.join(process.cwd(), ".data/uploads", name);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, out);
    return `/media/${name}`;
  } catch {
    return null;
  }
}
const pw = await hash("demo password for preview", { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 });
const host = await db.user.create({ data: { name: "Demo Host", email: "host@demo.local", phone: "+263770000001", passwordHash: pw, hostStatus: "ACTIVE", businessName: "Demo Car Hire", province: "Harare", city: "Harare", bio: "Demo account for local preview.", payEcocash: "0770 000 001 (Demo Host)" } });
await db.user.create({ data: { name: "Demo Renter", email: "renter@demo.local", phone: "+263770000002", passwordHash: pw, dateOfBirth: new Date("1994-05-10"), licenceNumber: "DEMO123", licenceExpiry: new Date("2030-01-01"), licenceStatus: "VERIFIED" } });
const cars = [
  { make: "Toyota", model: "Corolla Cross", year: 2023, bodyType: "SUV", seats: 5, dayCents: 7500, files: ["car_6_1757836675_0.jpg", "car_6_1757836675_1.jpg", "car_6_1757836675_3.jpg"] },
  { make: "BMW", model: "X5", year: 2021, bodyType: "LUXURY", seats: 5, dayCents: 15000, files: ["car_6_1757836400.jpg"] },
  { make: "Audi", model: "A4", year: 2020, bodyType: "SEDAN", seats: 5, dayCents: 9000, files: ["car_6_1757836444.jpg"] },
  { make: "Jaguar", model: "F-Pace", year: 2019, bodyType: "SUV", seats: 5, dayCents: 12000, files: ["car_6_1758007205_0.jpg", "car_6_1758007205_1.jpg"] },
] as const;
for (const c of cars) {
  const urls = (await Promise.all(c.files.map(photo))).filter(Boolean) as string[];
  await db.car.create({
    data: {
      hostId: host.id, make: c.make, model: c.model, year: c.year, bodyType: c.bodyType, transmission: "AUTOMATIC", fuel: "PETROL", seats: c.seats,
      description: "Demo listing for local preview. Clean, serviced and ready for town or long trips.", features: ["aircon", "bluetooth", "reverse-camera"],
      province: "Harare", city: "Harare", pickupArea: "Avondale", currency: "USD", dayCents: c.dayCents, weekDiscountPct: 10, depositCents: 10000,
      kmPerDay: 250, extraKmCents: 30, driverDayCents: 2500, deliveryCents: 1500, status: "LISTED",
      photos: { create: urls.map((url, i) => ({ url, sort: i })) },
    },
  });
}
console.log("Demo data ready. Sign in as host@demo.local or renter@demo.local with password: demo password for preview");
await db.$disconnect();
