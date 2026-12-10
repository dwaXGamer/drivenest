import { expect, test } from "@playwright/test";
import { addDays, todayISO } from "../../src/lib/dates";
import { ADMIN } from "./global-setup";
import { db, PHOTO, register, signIn } from "./helpers";

test.describe.configure({ mode: "serial" });

const host = { name: "Tendai Moyo", email: "tendai@test.local", phone: "0772000001" };
const renter = { name: "Rufaro Chikomo", email: "rufaro@test.local", phone: "0772000002" };
const renter2 = { name: "Nyasha Banda", email: "nyasha@test.local", phone: "0772000003" };
const start = addDays(todayISO(), 1);
const end = addDays(todayISO(), 4);
let carId = "";
let bookingId = "";

test("a member applies to host and is approved by an admin", async ({ page }) => {
  await register(page, { ...host, host: true });
  await page.getByLabel("Province").selectOption("Harare");
  await page.getByLabel("Town or city").fill("Harare");
  await page.getByLabel(/National ID or passport/).setInputFiles(PHOTO);
  await page.getByLabel(/host rules/).check();
  await page.getByRole("button", { name: "Send my application" }).click();
  await expect(page).toHaveURL(/\/hosting$/);
  await expect(page.getByText("We are checking your ID")).toBeVisible();

  await signIn(page, ADMIN.email, ADMIN.password);
  await page.goto("/admin/hosts");
  await expect(page.getByText("Tendai Moyo")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Nobody here")).toBeVisible();
  expect((await db.user.findUniqueOrThrow({ where: { email: host.email } })).hostStatus).toBe("ACTIVE");
});

test("the host lists a car with photos and papers", async ({ page }) => {
  await signIn(page, host.email);
  await page.goto("/hosting/cars/new");
  await page.getByLabel("Make").fill("Toyota");
  await page.getByLabel("Model").fill("Hilux 2.4 GD-6");
  await page.getByLabel("Year").fill("2021");
  await page.getByLabel("Type").selectOption("PICKUP");
  await page.getByLabel("Gearbox").selectOption("MANUAL");
  await page.getByLabel("Fuel", { exact: true }).selectOption("DIESEL");
  await page.getByLabel("Seats").fill("5");
  await page.getByLabel("Suburb or landmark").fill("Belvedere");
  await page.getByLabel("Description").fill("Double cab bakkie, serviced every 10,000 km. Good on gravel roads and long trips to Nyanga.");
  await page.getByLabel("Price per day", { exact: true }).fill("60");
  await page.getByLabel("Refundable deposit").fill("100");
  await page.getByLabel("I can provide a driver").check();
  await page.getByLabel("Driver price per day").fill("20");
  await page.getByRole("button", { name: "Save and add photos" }).click();
  await expect(page).toHaveURL(/\/hosting\/cars\/[a-z0-9]+\?added=1/);
  carId = page.url().split("/hosting/cars/")[1]!.split("?")[0]!;

  // Cannot list without photos and papers
  await page.getByRole("button", { name: "List this car" }).click();
  await expect(page.getByText(/Add at least one photo/)).toBeVisible();

  await page.getByLabel("Add photos").setInputFiles(PHOTO);
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByText("1 photo added.")).toBeVisible();
  await page.getByLabel("File").setInputFiles(PHOTO);
  await page.getByRole("button", { name: "Upload document" }).click();
  await expect(page.getByText(/Document saved/)).toBeVisible();
  await page.getByRole("button", { name: "List this car" }).click();
  await expect(page.getByText("Listed. Renters can now find this car.")).toBeVisible();

  await page.goto("/cars?type=PICKUP");
  await expect(page.getByRole("link", { name: /Toyota Hilux 2.4 GD-6 2021/ })).toBeVisible();
});

test("a renter adds a licence and requests the car", async ({ page }) => {
  await register(page, renter);
  await page.goto(`/cars/${carId}?start=${start}&end=${end}`);
  // Self drive needs a licence first
  await page.getByLabel(/I have read the host/).check();
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page.getByText(/date of birth under Account/)).toBeVisible();

  await page.goto("/account");
  await page.getByLabel("Date of birth").fill("1995-03-01");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByLabel("Licence number").fill("ZW 12345678");
  await page.getByLabel("Expiry date").fill(addDays(todayISO(), 900));
  await page.getByLabel(/Photo of your licence/).setInputFiles(PHOTO);
  await page.getByRole("button", { name: "Send for checking" }).click();
  await expect(page.getByText(/We will check your licence/)).toBeVisible();

  await page.goto(`/cars/${carId}?start=${start}&end=${end}`);
  await expect(page.locator(".quote .total")).toContainText("$180.00");
  await page.getByLabel(/I have read the host/).check();
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page).toHaveURL(/\/trips\/[a-z0-9]+\?sent=1/);
  bookingId = page.url().split("/trips/")[1]!.split("?")[0]!;
  await expect(page.getByText("Waiting for the host")).toBeVisible();
});

test("a second renter asks for the same days with a driver", async ({ page }) => {
  await register(page, renter2);
  await page.goto(`/cars/${carId}?start=${start}&end=${end}`);
  await page.getByLabel(/With the host's driver/).check();
  await expect(page.locator(".quote .total")).toContainText("$240.00");
  await page.getByLabel(/I have read the host/).check();
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page).toHaveURL(/\/trips\/[a-z0-9]+\?sent=1/);
});

test("the host accepts, which declines the clashing request and holds the dates", async ({ page }) => {
  await signIn(page, host.email);
  await page.goto(`/hosting/bookings/${bookingId}`);
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page.getByRole("heading", { name: "Hand over the car" })).toBeVisible();
  const other = await db.booking.findFirstOrThrow({ where: { renter: { email: renter2.email } } });
  expect(other.status).toBe("DECLINED");
  // The database itself refuses a second hold on the same days
  const b = await db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  await expect(db.booking.update({ where: { id: other.id }, data: { status: "CONFIRMED" } })).rejects.toThrow();
  expect(b.status).toBe("CONFIRMED");
  // And the car no longer shows for those dates
  await page.goto(`/cars?start=${start}&end=${end}`);
  await expect(page.getByRole("link", { name: /Toyota Hilux/ })).toHaveCount(0);
});

test("payment, hand over, return and reviews", async ({ page }) => {
  await signIn(page, renter.email);
  await page.goto(`/trips/${bookingId}`);
  await expect(page.getByText("You are booked. Next: pay the host")).toBeVisible();
  await page.getByLabel("Reference").fill("MP261116.1234.A00001");
  await page.getByRole("button", { name: "I have paid" }).click();
  await expect(page.getByText(/Waiting for the host to confirm/)).toBeVisible();

  await signIn(page, host.email);
  await page.goto(`/hosting/bookings/${bookingId}`);
  await expect(page.locator(".notice").getByText("MP261116.1234.A00001")).toBeVisible();
  await page.getByRole("button", { name: "Mark as paid" }).click();
  await expect(page.getByText(/Received by EcoCash/)).toBeVisible();

  await page.getByLabel("Odometer (km)").fill("50000");
  await page.getByLabel("Fuel level").selectOption("100");
  await page.getByLabel(/I saw the renter/).check();
  await page.getByLabel(/I received the \$100.00 deposit/).check();
  await page.getByRole("button", { name: "Hand over the car" }).click();
  await expect(page.getByRole("heading", { name: "When the car is back" })).toBeVisible();

  await page.getByLabel("Odometer (km)").fill("49000");
  await page.getByLabel("Fuel level").selectOption("100");
  await page.getByRole("button", { name: "Car is back" }).click();
  await expect(page.getByText(/cannot be below the pick up reading/)).toBeVisible();
  await page.getByLabel("Odometer (km)").fill("50640");
  await page.getByRole("button", { name: "Car is back" }).click();
  await expect(page.getByRole("heading", { name: "Leave a review" })).toBeVisible();
  await expect(page.locator("dl.kv").getByText("640 km driven")).toBeVisible();
  await page.getByLabel("5 stars").check();
  await page.getByLabel("Your review").fill("Returned clean and on time. Easy to deal with.");
  await page.getByRole("button", { name: "Post review" }).click();
  await expect(page.getByText("Returned clean and on time.")).toBeVisible();

  await signIn(page, renter.email);
  await page.goto(`/trips/${bookingId}`);
  await expect(page.getByText(/returned in full/)).toBeVisible();
  await page.getByLabel("4 stars").check();
  await page.getByLabel("Your review").fill("Strong bakkie, honest host. Pick up was quick.");
  await page.getByRole("button", { name: "Post review" }).click();
  await expect(page.locator(".review").getByText("Strong bakkie, honest host.")).toBeVisible();
  await page.goto(`/cars/${carId}`);
  await expect(page.getByText("Strong bakkie, honest host.")).toBeVisible();
  const car = await db.car.findUniqueOrThrow({ where: { id: carId } });
  expect([car.tripCount, car.ratingCount, car.ratingSum]).toEqual([1, 1, 4]);
});

test("private documents open only for their owner and admins", async ({ page }) => {
  const idDoc = await db.document.findFirstOrThrow({ where: { kind: "NATIONAL_ID", user: { email: host.email } } });
  await signIn(page, renter.email);
  expect((await page.request.get(`/doc/${idDoc.id}`)).status()).toBe(404);
  await signIn(page, host.email);
  const own = await page.request.get(`/doc/${idDoc.id}`);
  expect(own.status()).toBe(200);
  expect(own.headers()["content-type"]).toBe("image/jpeg");
  await signIn(page, ADMIN.email, ADMIN.password);
  expect((await page.request.get(`/doc/${idDoc.id}`)).status()).toBe(200);
  expect(await db.auditLog.count({ where: { action: "document.view", target: idDoc.id } })).toBe(1);
});
