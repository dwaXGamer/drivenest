# Developer guide

## Stack
Next.js 16 (App Router, server actions), React 19, TypeScript strict, Prisma 6 on Postgres 17, plain CSS (`src/app/globals.css`), pnpm via corepack, Node 24. Versions are pinned exactly.

## Accounts and roles
One account per person (`User`). Every member can rent. Hosting is switched on per account: `hostStatus` goes NONE, PENDING (ID sent), ACTIVE (approved by an admin), REJECTED or SUSPENDED. Cars are public only when the car is LISTED and its host is ACTIVE (`PUBLIC_CAR` in `src/lib/search.ts`). Admins (`role = ADMIN`) cannot rent or host.

Self drive needs a date of birth (checked against the car's `minAge`) and a driver's licence sent for checking (`licenceStatus`). Hosts see whether the licence was checked and must confirm they saw it in person at hand over. Trips with the host's driver need neither and carry no deposit.

## Booking life cycle
`REQUESTED` -> `CONFIRMED` (host accepts) -> `ACTIVE` (hand over, km and fuel recorded) -> `COMPLETED` (return, km, fuel, deposit outcome).
Side exits: `DECLINED` (host), `CANCELLED` (renter, host or admin before hand over), `EXPIRED` (host did not answer by `respondBy`).

- Who may make each move: `canMove` in `src/lib/bookingflow.ts`. Every move goes through `moveBooking` (`src/lib/bookings.ts`), which only succeeds if the booking is still in the expected status and writes a `BookingEvent` in the same transaction.
- Double booking is impossible at the database level: the init migration adds an exclusion constraint so two CONFIRMED or ACTIVE bookings of one car can never share a day. The return day is free for the next renter (`[start, end)`). Accepting a request auto-declines other requests for the same days.
- Prices are copied into the booking when requested (`quote` in `src/lib/pricing.ts`, shared by the form, the server and the tests).
- `src/lib/sweep.ts` expires unanswered requests and releases confirmed cars never collected (`NO_SHOW_DAYS`). It runs from the daily Vercel cron (`/api/cron/sweep`) and at most every 10 minutes after booking pages load.

## Dates
Rental days are DATE columns, handled as `YYYY-MM-DD` strings in Africa/Harare time (`src/lib/dates.ts`). Do not do date maths with local `Date` methods.

## Money
Whole cents in the car's currency (USD or ZWG). Totals are never added across currencies.

## Files
- Car photos and avatars: re-encoded to WebP by sharp (strips EXIF and GPS), stored in Vercel Blob, or `.data/uploads` locally (served by `/media/...`).
- Private documents (ID, licence, registration book, insurance, business registration): encrypted with AES-256-GCM before storage, opened only through `/doc/[id]` by the owner or an admin. Admin views are written to the audit log.

## Messages and alerts
`notify()` writes an in-app notification; with `alert: true` it also queues SMS or WhatsApp (Twilio) and email (Resend) in the `Outbox` table. Without providers, development prints messages to the server log, and production marks them SKIPPED.

## Forms
Client forms use `useFormAction` (`src/components/useFormAction.ts`) instead of `action={...}` so inputs survive a server-side validation error.

## Tests
- `tests/unit`: pricing, dates, booking rules, helpers.
- `tests/e2e`: the full journey (host application and approval, listing with photos and papers, licence, requests, accept with auto-decline, payment, hand over, return, reviews), document privacy, the sweep. Each run creates its own `dn_e2e_<timestamp>` database and drops only that one.

## Local ports
Postgres container `drivenest-pg` on 127.0.0.1:55436 (role `dn_app` / `app_local`, db `drivenest`). Dev 3400, e2e 3401.
