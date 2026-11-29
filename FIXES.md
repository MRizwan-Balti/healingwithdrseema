# What was fixed, and what you must do to deploy it

## 1. Do these BEFORE deploying (important)

1. **Change your MongoDB password and `JWT_SECRET`.** The old zip contained a real `.env` (and the DB
   password in a comment). Treat both as leaked. This zip has no `.env`; use `.env.example` as a template.
2. **Check your live database for the seed accounts** `admin@drseema.com`, `patient@drseema.com`,
   `dr.seema@consultancy.com`. If they exist with the old default passwords (`Admin@12345` …), change them.
3. **Copy your old receipts back**: put the files from your old `backend/uploads/` into the new
   `backend/uploads/` (they were left out on purpose: they are patient payment data).
4. Backend: `cd backend && npm install`, set the env vars (see `backend/.env.example`), then run once:
   `npm run migrate:indexes`
5. Frontend: `cd forntend && npm install`, set `VITE_API_URL` (must end with `/api`) and
   `VITE_GOOGLE_CLIENT_ID` / `VITE_APPLE_CLIENT_ID` if you use social login.
6. Backend env that is now **required in production**: `JWT_SECRET` (32+ chars), `CLIENT_URL`.
   For Google/Apple sign-in: `GOOGLE_CLIENT_ID`, `APPLE_CLIENT_ID` (same IDs as the frontend).

## 2. Security fixes

| Problem found | Fix |
|---|---|
| `/auth/social-login` logged anyone in as any email (even admin) | Endpoint disabled (410). Google/Apple tokens are verified server-side, audience-checked, email must be verified |
| `/payments/process` marked bookings PAID with no payment | Disabled (410) |
| `/payments/mock/complete` open to everyone | Dev-only, needs ownership, 404 in production |
| Anyone could pay for / upload to / cancel any booking by ID | Owner, **guest booking key**, therapist or admin only |
| `/appointments/track/.*` leaked the first patient's full record (regex from user input) | Exact match, rate-limited, returns **no personal data** |
| Client chose the payment amount (`amount \|\| 1500`) | Amount always comes from the server-side fee |
| Uploads: trusted client mimetype/extension, predictable names, no limit on admin route | Magic-byte check (PNG/JPG/WEBP only), random 128-bit names, 5 MB cap, hardened serving headers |
| Apple login accepted expired tokens | Expiry enforced |
| Pre-registered account takeover via Google link | Unverified local password is wiped when the real owner signs in with Google |
| Brute-force login | Per-IP **and** per-account limiter |
| Sessions could not be revoked | `tokenVersion`: password reset / suspension logs the user out everywhere |
| CSRF on cookie auth (SameSite=None) | Origin check on state-changing cookie requests |
| NoSQL injection | `$`/dotted keys stripped from body/query/params + strict zod schemas |
| `javascript:` meeting links / profile images | Only http(s) accepted |
| HTML injection in emails, reset links in logs | Escaped; bodies not logged in production |
| Weak ticket numbers (`Math.random`) | `crypto.randomInt`, unique index |
| Admin could set any status transition; payment approval marked other payments paid | Allowed-transitions table; atomic state changes |
| Default seed passwords, seed wiped data silently | Random passwords, needs `ALLOW_SEED=true` |
| `/settings` accepted any field | Strict schema, audit log |

## 3. Backend speed / database

- Expired-hold cleanup: 3 batched queries instead of 3 per appointment; throttled; runs in a timer (or
  `/api/internal/expire-reservations` on Vercel).
- `myAppointments`: one payments query instead of one per appointment (N+1 removed).
- `.lean()` on read-only queries, cached filter options and settings, gzip for JSON, public cache headers
  on the consultant list, DB connection pool tuned, connection awaited once per cold start.
- Indexes added: unique `ticketNumber`, unique `transactionReference`, status/date indexes, TTL (90 days)
  on notifications. Missing schema fields (refund fields, `receiptUrl`…) are now declared; no more `strict:false`.
- Card number / CVV fields removed everywhere (they were never needed).
- Emails/notifications no longer delay the API response.

## 4. Mobile UI fixes

- Logo was fixed at 100×100px → now 72px desktop / 46px phone; mobile menu opens under the header.
- Menu switches to the hamburger at ≤1024px (7 items overflowed between 820–1024px).
- Inline `gridTemplateColumns` (Footer, Contact, About, Featured consultant, Checkout, Contact success)
  could not be overridden by media queries → moved to CSS classes that stack on phones.
- Checkout: long account number/IBAN overflowed the screen; QR box and payment box now stack.
- Grids with `minmax(280px…)` forced sideways scroll on 320px phones → `min(100%, …)`.
- Tables scroll inside their own box; 16px inputs (no iOS zoom); `100dvh`; sized modals; `overflow-wrap`.
- Social login: Google/Apple used a wrong URL (`/api/api/...`) and never stored the token → fixed.
- "Reject refund" button was sending the wrong body (always failed) → fixed.
- Removed ~600 lines of dead commented-out code and the unused global Google script.

## 5. Guest bookings (behaviour change)

A guest receives a secret key when booking; the browser keeps it for that tab session so checkout and the
confirmation page work. Opening the checkout link in a *different* browser/tab will not work (by design).
Guests can always check status with their ticket number via **Track Status** (limited info).
Guest bookings made before this update have no key: they can be tracked, but not opened.

## 6. Still recommended (not possible to do inside the code alone)

- Store receipts in private object storage (S3/Cloudinary). Vercel's disk is not persistent.
- Serve site and API from the same domain, then you can drop the localStorage token and use the HttpOnly cookie only.
- Enable MongoDB Atlas backups, restrict network access to your server's IP, use a least-privilege DB user.
- Add 2-factor authentication for the admin account; run `npm audit` regularly.
- A real payment gateway webhook if you want automatic payment confirmation.
