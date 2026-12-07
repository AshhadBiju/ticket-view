# Design decisions

This document explains what I built, why, and where it falls short. Sections follow the
assignment: (a) questions and assumptions, (b) database schema, (c) edge cases and concurrency,
(d) gaps and next steps, (e) use of AI.

---

## (a) Questions and assumptions

These are the questions I had while reading the brief, and the answer I assumed for each. Where
the brief was silent, I followed how BookMyShow and District behave, since reviewers will likely
compare against them.

| Question | Assumption |
| --- | --- |
| Must every booking go through a hold, or can seats be booked directly? | Every booking goes through a 5 minute hold (the bonus). The seat map's "Continue" creates the hold, checkout confirms it. This gives one code path for claiming seats instead of two. |
| How many seats can one booking have? | At most **10**, like BookMyShow and District. |
| Can a booking be cancelled at any time? | Until **20 minutes before the show**. After that the booking is kept and the UI explains why it cannot be cancelled. |
| Is the full amount refunded? | No payment really happens, but the UI shows a refund of the total minus a ₹25 per seat processing fee (capped at the total), like real apps. It is display only. |
| How does a user prove a booking is theirs without login? | They enter the phone number used for the booking. It must match to cancel. This is not security; see gaps below. |
| What phone numbers are valid? | Indian mobile numbers: 10 digits starting with 6 to 9. `+91 98765 43210`, `098765 43210` and `9876543210` are treated as the same number. |
| Which timezone are show times in? | All theatres are in India, so times are planned and displayed in IST for everyone, like a printed ticket. The API itself uses UTC ISO 8601 timestamps. |
| Can a show be booked after it starts? | No. Holding or confirming seats for a show that has started is refused, even if the hold is still active. Started shows stay visible, marked "Started", until they end. |
| Can the admin schedule overlapping shows? | No. A theatre has one screen, so shows on it may not overlap, and need a **15 minute cleaning gap** between them. |
| Do prices exist? | Yes, per seat tier (e.g. Silver, Gold, Recliner), plus a ₹30 per seat 3D glasses fee for 3D shows. Display only, since payments are out of scope. |
| Does the admin need authentication? | No (out of scope). The admin page is open. |
| What if two admins create shows at once, or the backend runs as several copies? | Correctness may not depend on running a single backend process: every guarantee is enforced by PostgreSQL (row locks, unique and exclusion constraints), never by memory in the Go process. |

## (b) Database schema

```mermaid
erDiagram
    theatres ||--o{ seat_tiers : "has price tiers"
    theatres ||--o{ seats : "has a fixed layout"
    seat_tiers ||--o{ seats : "prices"
    theatres ||--o{ shows : "schedules"
    shows ||--o{ show_seats : "one row per seat"
    seats ||--o{ show_seats : ""
    shows ||--o{ holds : ""
    holds |o--o{ show_seats : "holds"
    shows ||--o{ bookings : ""
    holds |o--o| bookings : "becomes"
    bookings |o--o{ show_seats : "owns"
    bookings ||--o{ booking_seats : "contains (history)"
    seats ||--o{ booking_seats : ""
```

The full schema with comments is in
[`backend/internal/database/migrations/001_initial_schema.sql`](backend/internal/database/migrations/001_initial_schema.sql).

| Table | Purpose and key decisions |
| --- | --- |
| `theatres` | One row per theatre. Each theatre has exactly one screen, so the screen's details are columns on the theatre (no separate `screens` table to join). Hall measurements used only by the 3D preview are a `JSONB` column, because they are never filtered or joined on. |
| `seat_tiers` | Price categories per theatre. Primary key `(theatre_id, id)`. |
| `seats` | The fixed layout of a hall: label (`H12`), row, number and grid column (gaps between columns are aisles, so layouts can differ per theatre). A **composite foreign key** `(theatre_id, tier_id)` guarantees a seat's tier belongs to the same theatre. Unique constraints stop duplicate labels and two seats in one grid position. |
| `shows` | A movie at a theatre at a time. Movie details are columns on the show, because the admin types them per show and there is no movie catalogue in scope. An **exclusion constraint** (`EXCLUDE USING gist`) on `(theatre_id, time range)` makes PostgreSQL itself reject overlapping shows on one screen. |
| `show_seats` | **The core of the design: one row per seat per show**, created with the show. A seat is booked if `booking_id` is set, held if `held_until` is in the future, otherwise available. Because each (show, seat) is exactly one row and `booking_id` is one column, **double booking is impossible by construction**. Check constraints stop a seat from being held and booked at once. |
| `holds` | A 5 minute reservation. Rows are kept after expiry, so a late "Confirm" gets a clear "expired" (410) instead of "not found" (404). |
| `bookings` | A confirmed or cancelled booking. Prices are **copied at booking time**, so a later price change never changes an old booking. `idempotency_key` is UNIQUE (see edge cases). `hold_id` is UNIQUE, so one hold can become at most one booking. Check constraints keep the data consistent (e.g. a cancelled booking always has a refund; total = tickets + glasses fee). |
| `booking_seats` | The permanent list of seats in a booking, with the price paid for each. Kept after cancellation so a cancelled booking still shows its seats, while `show_seats` frees them for others. |

**Indexes:** `bookings(phone)` for "My bookings"; `shows(theatre_id, starts_at)` for a theatre's
schedule; `bookings(show_id)`; partial indexes `show_seats(hold_id) WHERE hold_id IS NOT NULL` and
`show_seats(booking_id) WHERE booking_id IS NOT NULL` (most rows are NULL, so partial indexes stay
small); the GiST index behind the exclusion constraint. `show_seats`' primary key
`(show_id, seat_id)` serves the seat map query.

**Other choices:**
- Money is whole rupees in `INTEGER` columns: no floating point rounding.
- Shows, holds and bookings use UUIDs, so ids in URLs cannot be guessed by counting up. Theatres
  use readable slugs (`starlight-imax-kochi`).
- The API identifies seats by label (`"H12"`), which is unique within a theatre; internally
  seats have a numeric id.
- Migrations are plain SQL files embedded in the Go binary and applied on startup, tracked in a
  `schema_migrations` table.

**Alternatives I considered:**
- *A `booking_seats` table with a partial unique index on `(show_id, seat_id) WHERE active`.*
  This works for bookings, but holds expire by time, and an index cannot depend on the current
  time. One row per seat per show handles holds and bookings the same way.
- *Locking the whole show row* (`SELECT ... FROM shows FOR UPDATE`) for every booking. Simpler,
  but it makes every booking for a show wait in line, even for seats on opposite sides of the hall.
  Row-per-seat locking only makes users wait when they want the *same* seats.

## (c) Edge cases and how each is handled

### Concurrency: two users, one seat

This is the most important part, so here is exactly what happens. Claiming seats
(`CreateHold` in [`holds.go`](backend/internal/booking/holds.go)) runs in one transaction:

1. **Lock the requested seat rows** of the show with `SELECT ... FOR UPDATE`. If another request
   has locked any of them, PostgreSQL makes this one wait until the other commits or rolls back.
2. With the locks held, **read each seat's latest state**. No one else can change these rows
   until we finish, so "check it is free" and "claim it" cannot interleave with another request.
3. If any seat is booked, or held by someone else whose hold has not expired, **roll back** and
   return `409 SEATS_UNAVAILABLE` listing exactly those seats. Nothing is claimed: a multi-seat
   request gets all its seats or none.
4. Otherwise insert the hold and mark the seats held, then commit.

Details that matter:
- **Fixed lock order.** Rows are locked in seat id order. If user A wanted (F7, F8) and user B
  wanted (F8, F7), and each locked their first seat, they would wait for each other forever (a
  deadlock). Always locking in the same order makes that impossible.
- **The availability check uses only the locked row.** The hold's expiry is copied onto the
  `show_seats` row (`held_until`). If the check joined to the `holds` table instead, a request
  that had to wait for a lock could judge the seat using an out-of-date view of the `holds` table
  under PostgreSQL's default isolation level.
- **Tested, and the test was checked.** `TestConcurrentHoldsOnSameSeat_ExactlyOneWins` fires 50
  simultaneous requests for one seat and requires exactly 1 success.
  `TestConcurrentOverlappingSelections_NoSeatSoldTwice` fires 40 requests for random overlapping
  groups of 3 seats and checks that no seat is in two holds, every successful hold has all 3
  seats, and there are no deadlock errors. To check the tests can actually catch a bug, I removed
  `FOR UPDATE` temporarily: the overlapping test failed, with one user's hold silently losing its
  seats to another user.

### All edge cases

| # | Edge case | Handling | Response |
| --- | --- | --- | --- |
| 1 | Two users select the same seat at the same moment | Row locks (above). The loser is told which seats were taken; the UI refreshes the map. | 409 `SEATS_UNAVAILABLE` + `seatIds` |
| 2 | Overlapping multi-seat selections | All or nothing per request; fixed lock order prevents deadlocks. | 409 |
| 3 | Seat is held by someone at checkout | Shown as "held" on the map; cannot be selected or claimed until the hold ends. | 409 |
| 4 | User takes longer than 5 minutes at checkout | Holds expire **by time**: a seat whose `held_until` has passed simply counts as available. No background job is needed, so seats are released on time even if the server restarts. Confirming an expired hold is refused, even if nobody took the seats in between. | 410 `HOLD_EXPIRED` |
| 5 | Double-click on Confirm, or the browser retries after a dropped connection | The client sends an `Idempotency-Key` header; a repeated key returns the original booking. A UNIQUE constraint on the key also covers two requests arriving at the same instant. The hold row is locked while confirming, so two confirms of one hold run one at a time. | Same booking returned |
| 6 | A hold is confirmed twice without a key | The second request sees the hold was already used. | 404 with a clear message |
| 7 | User goes back from checkout to change seats | The frontend releases the hold; releasing is safe to repeat. | 204 |
| 8 | Show has already started | Holding and confirming are both refused, even with a still-active hold made just before the start. | 422 `SHOW_STARTED` |
| 9 | Cancelling too close to the show | Closed 20 minutes before the start; the cancel dialog shows the cutoff time in advance. | 422 `CANCELLATION_CLOSED` |
| 10 | Cancelling twice (or two cancel requests at once) | The booking row is locked; the second request sees it is already cancelled. The refund is recorded once. | 409 `ALREADY_CANCELLED` |
| 11 | Cancelling with a different phone number | Refused. | 403 `PHONE_MISMATCH` |
| 12 | Phone typed in different formats | Normalised to 10 digits before storing and comparing. | — |
| 13 | More than 10 seats, no seats, unknown seats, duplicates | Limit enforced on the server too (not only in the UI); unknown seats named; duplicates merged. | 422 `TOO_MANY_SEATS` / `VALIDATION_ERROR` |
| 14 | Invalid name or phone at checkout | Field-level messages shown next to each input. | 422 with `details.fields` |
| 15 | Malformed ids in URLs, malformed JSON, wrong field types | Ids are checked before querying, so they get a 404 rather than a database error. | 404 / 400 |
| 16 | Admin schedules overlapping shows (including the cleaning gap) | A friendly check names the clashing show; the database exclusion constraint also catches two admins at the same instant (tested). | 409 `SHOW_OVERLAP` |
| 17 | Admin enters a past start time, or bad duration, certificate or projection | Field-level validation, also mirrored in database CHECK constraints. | 422 |
| 18 | Seat map goes stale while a user is looking at it | The map refreshes every 5 seconds and when the tab regains focus. The server re-checks on every hold, so a stale map can never cause a double booking. | — |
| 19 | User's device clock is wrong | Responses include `serverTime`; the checkout countdown uses it instead of the device clock. | — |
| 20 | Browser disconnects mid-booking | The write runs with a context that is not cancelled by the disconnect, so the transaction always finishes (commit or rollback) and a retry with the same key finds the result. | — |
| 21 | Prices change after a booking | Prices are copied into the booking. | — |
| 22 | Database not ready when the backend starts | Compose healthcheck + `depends_on: service_healthy`, and the backend also retries the connection for up to 60 seconds. | — |
| 23 | Several backend copies start together | Migrations and seeding take a PostgreSQL advisory lock, so they run once. | — |
| 24 | App started on a later day, or left running for days | Seeding tops up the next 7 days of shows on startup and every hour, so there are always upcoming shows. | — |
| 25 | Unexpected server error | Logged with details on the server; the user gets a generic message, never internals. | 500 `UNKNOWN` |

## (d) What is incomplete, known issues, and what I would do with more time

Being honest about the gaps:

- **No real authentication.** Knowing a phone number is enough to see its bookings, and knowing a
  booking id (a UUID in the URL) is enough to view it. Cancelling requires the matching phone,
  which anyone who knows it could enter. With more time: OTP verification by SMS, or a secret
  token in the booking link.
- **Seat hoarding.** One person can create many holds of 10 seats and block a show for 5 minutes
  at a time. Real systems limit active holds per user/device and rate-limit per IP. I would add
  a limit on active holds per browser session plus rate limiting.
- **No rate limiting** on any endpoint, including the phone lookup, which could be used to probe
  numbers.
- **The admin can only create shows**, not edit or delete them. Deleting a show with bookings
  would need a policy (refund everyone, notify customers).
- **Expired holds are never cleaned up.** They are harmless (an expired hold blocks nothing), but
  `holds` rows and stale `hold_id` values on `show_seats` accumulate. A periodic cleanup job would
  remove them.
- **Show availability counts are computed on every request** (`COUNT` over `show_seats`). Fine at
  this scale (≈ 300 seats per show); with heavy traffic I would cache them or keep a counter.
- **The database does not enforce that a `show_seats` row's seat belongs to the show's theatre.**
  The code that creates show seats guarantees it. Enforcing it in SQL would need `theatre_id` on
  `show_seats` with two composite foreign keys.
- **An idempotency key is not tied to the request body** beyond the hold. Reusing a key with a
  different hold returns the first booking instead of an error. Stripe-style APIs reject that.
- **Tests cover the booking logic**, not the HTTP layer or the frontend. I would add handler
  tests (status codes and JSON shapes) and a few Playwright end-to-end tests of the main flow.
- **IST is hard-coded** as the display timezone, which is fine for Indian theatres only.
- **No pagination** on lists (bookings by phone, admin shows). Fine for demo data volumes.

## (e) How I used AI

I used Claude Code (Anthropic's coding agent) throughout, as a pair programmer: for the frontend
first, then for the Go backend, which was new to me. I had it explain the concepts (transactions,
row locks, exclusion constraints, idempotency keys, Docker multi-stage builds) before and while
writing code, and I reviewed every file. I can walk through any part of it.

How I worked with it:
- I gave it the assignment PDF and made the product decisions myself (10 seat limit, cancellation
  cutoff and processing fee, the 3D seat preview, IST times).
- I had it build an in-browser mock API first, so the UI could be finished and tested before the
  backend existed. The Go backend then implements the exact same contract.
- I required tests that prove the concurrency guarantees. I also had it break the lock on
  purpose, to confirm the tests can detect a real race.

Things the AI got wrong that were caught and fixed:
1. **A foreign key that contradicted a check constraint.** The first schema had
   `show_seats.hold_id REFERENCES holds ON DELETE SET NULL` together with a CHECK that `hold_id`
   and `held_until` are both set or both empty. Deleting a hold would have set only `hold_id` to
   NULL and violated the check. The `ON DELETE SET NULL` was removed (holds are never deleted).
2. **A malformed id caused a 500 instead of a 404.** The first version of `CreateHold` queried the
   database before checking that the show id was a valid UUID, so `/shows/abc/holds` would have
   hit a PostgreSQL type error and returned "something went wrong". Ids are now checked first.
3. **Quadratic duplicate removal on user input.** Seat id deduplication first used a list
   lookup inside a loop (O(n²)) on an unbounded request array; a huge request could waste CPU.
   It now uses a map.
4. **CORS did not allow the Vite dev server.** CORS was configured for port 5173 (the Docker
   frontend), but `npm run dev` runs on port 3000, so local development against the real backend
   would have been blocked by the browser. Port 3000 was added to the defaults.

<!-- Write this section in your own words before submitting, and keep only examples you checked yourself. -->
