# 0001. Rebuild DriveNest from scratch

Date: 2026-11-15

## Context
The PHP version (separate client, agent and admin accounts, plain MySQL, PDF exports through wkhtmltopdf) had test data mixed into production tables, a client account with an approved agent status, no protection against double bookings, ID documents in a public folder, and no km, fuel or deposit tracking. The owner wants it to run as a real business in Zimbabwe.

## Decision
- Same stack and conventions as Dura and Geeked for Christ (Next.js, Prisma, Postgres, strict CSP).
- One account per person: everyone can rent, anyone can apply to host. Hosting needs an admin check of their ID.
- Request to book, host accepts. No instant booking at launch: hosts in Zimbabwe want to see who is renting first.
- Payments go directly from renter to host (EcoCash, bank, cash). DriveNest records payment status but does not hold money. Online payments can be added later.
- Built for local realities: bakkies and minibuses, hire with a driver, delivery, cross border trips, USD and ZiG, SMS or WhatsApp alerts.
- Km and fuel recorded at both ends and deposit outcomes explained in the booking, because these cause most hire disputes.

## Not carried over
Old data (test bookings and accounts), PDF reports (replaced by CSV export and print-friendly pages), the separate agent role.
