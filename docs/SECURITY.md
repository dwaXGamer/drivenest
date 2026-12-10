# Security

- Passwords: argon2id (OWASP baseline), at least 12 characters, timing-safe checks for unknown emails.
- Sessions: random 256-bit token in an httpOnly, SameSite=Lax cookie (`__Host-` prefixed on https). Only the sha256 is stored. 30 day absolute and 7 day idle limits; admins 7 days and 12 hours. Suspending a member deletes their sessions.
- Every protected page and every server action checks the user itself (`requireUser`, `requireHost`, `requireRenter`, `requireAdmin`). The proxy redirect is only a convenience.
- Booking actions check that the user is the renter, the host, or an admin of that exact booking.
- Strict CSP with a per-request nonce, no inline styles (never use `style=` or `next/image`), HSTS, frame-ancestors none, no referrer leaks.
- Rate limits in Postgres for sign in, sign up, resets, codes, uploads, messages and booking requests.
- Password reset and phone checks use 6 digit codes; only an HMAC is stored; 15 minutes, 5 tries.
- Identity documents are encrypted at rest (AES-256-GCM, key derived from APP_SECRET) and never shown to other members. Hosts only see a "licence checked" badge. The number plate and phone numbers are shown only after a booking is confirmed.
- Uploads: images are re-encoded (EXIF and GPS stripped, non-images rejected); PDFs must start with a PDF header; 8 MB limit.
- CSV exports neutralise spreadsheet formulas.
- Audit log for sign ins, approvals, booking moves and every admin view of a private document.
- The database enforces booking overlap, date order, money and rating ranges with constraints.
