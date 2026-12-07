# Reelseat: theatre seat booking

Book cinema seats across several theatres, each with its own screen and seat layout. Users pick a
theatre and a show, choose seats on a live seat map (with a 3D "view from your seat" preview), hold
them for 5 minutes while checking out, confirm, and can later look up and cancel bookings by phone
number. An admin page schedules new shows.

- **Backend:** Go 1.25, standard library HTTP server, PostgreSQL via `pgx`
- **Frontend:** React 19 + Vite + TypeScript, Tailwind CSS, TanStack Query, three.js
- **Database:** PostgreSQL 17
- **Design notes:** see [DECISIONS.md](DECISIONS.md)

## Run it

You need Docker Desktop (or Docker Engine with the Compose plugin). From the repository root:

```bash
docker compose up --build
```

The first build takes a few minutes. When the logs settle, open:

| What            | URL                                                    |
| --------------- | ------------------------------------------------------ |
| **App**         | http://localhost:5173                                  |
| **Admin page**  | http://localhost:5173/admin (also the "Admin" link in the navbar) |
| **API**         | http://localhost:8080/api (e.g. http://localhost:8080/api/theatres) |
| API health      | http://localhost:8080/health                           |
| PostgreSQL      | `localhost:5433`, user / password / database `booking` |

Tables and demo data are created automatically on startup: 8 theatres in 4 cities, with 4 shows a
day for the next 7 days, partly sold so the seat maps look realistic.

**Demo booking:** on the "My bookings" page, look up phone number **9876543210** to see a ready-made
booking you can cancel.

To stop: `Ctrl+C`, then `docker compose down`. To also wipe the database: `docker compose down -v`.

### Settings

Every setting has a working default in `docker-compose.yml`. To change ports or credentials, copy
`.env.example` to `.env` and edit it. For example, if port 5173 or 8080 is already in use on your
machine, set `FRONTEND_PORT` or `BACKEND_PORT` (and update `VITE_API_BASE_URL` and
`CORS_ALLOWED_ORIGINS` to match).

## Try the edge cases

- **Two users, one seat:** open the same show in two browser windows (one of them private), select
  the same seat in both, and click Continue in both. One gets the seat; the other is told exactly
  which seat was taken and the map refreshes.
- **Hold expiry:** go to checkout and wait 5 minutes (or watch the countdown). The seats are released
  and confirming shows a clear "hold expired" message.
- **Double confirm:** double-click "Confirm booking"; only one booking is created.
- **Cancellation:** cancel from the booking page; the seats immediately show as available again.
  Cancelling is closed 20 minutes before the show.
- **Admin:** try to schedule a show that overlaps an existing one (shows on the same screen need a
  15 minute cleaning gap).

## Tests

The booking logic is tested against a real PostgreSQL database, including concurrency tests that
send 50 simultaneous requests for one seat and check that exactly one succeeds.

```bash
# With Docker only (no Go needed):
docker compose --profile test run --rm backend-tests

# Or with Go installed, while `docker compose up db` is running:
cd backend
TEST_DATABASE_URL="postgres://booking:booking@localhost:5433/booking_test?sslmode=disable" go test ./...
```

Tests use a separate `booking_test` database, so they never touch the app's data.

## Develop without Docker for the app

```bash
docker compose up db                 # only PostgreSQL, on localhost:5433
cd backend && go run ./cmd/server    # API on http://localhost:8080 (defaults match the db above)
cd frontend && npm install && npm run dev   # http://localhost:3000
```

The frontend calls `http://localhost:8080/api` by default. To work on the UI with no backend at
all, set `VITE_USE_MOCK_API=true` in `frontend/.env.local`: requests then go to a mock API that
runs in the browser (see `frontend/src/mock-server/README.md`).

## API

All endpoints are under `/api`. Errors always look like
`{ "error": { "code": "SEATS_UNAVAILABLE", "message": "...", "details": { "seatIds": ["F7"] } } }`.

| Method   | Path                          | What it does                                     | Success |
| -------- | ----------------------------- | ------------------------------------------------ | ------- |
| `GET`    | `/theatres`                   | List theatres                                    | 200     |
| `GET`    | `/theatres/{id}`              | One theatre                                      | 200     |
| `GET`    | `/theatres/{id}/shows`        | Shows that have not ended, with seats left       | 200     |
| `GET`    | `/shows/{id}/seats`           | Seat layout and live status of every seat        | 200     |
| `POST`   | `/shows/{id}/holds`           | Hold seats for 5 minutes `{ seatIds: [...] }`    | 201     |
| `GET`    | `/holds/{id}`                 | A hold with seats, price and expiry              | 200     |
| `DELETE` | `/holds/{id}`                 | Release a hold early (safe to repeat)            | 204     |
| `POST`   | `/bookings`                   | Confirm a hold `{ holdId, customerName, phone }`, optional `Idempotency-Key` header | 201 |
| `GET`    | `/bookings?phone=...`         | Bookings for a phone number                      | 200     |
| `GET`    | `/bookings/{id}`              | One booking                                      | 200     |
| `POST`   | `/bookings/{id}/cancel`       | Cancel `{ phone }`                               | 200     |
| `GET`    | `/admin/shows?theatreId=...`  | Upcoming shows (optionally for one theatre)      | 200     |
| `POST`   | `/admin/shows`                | Create a show                                    | 201     |

Error status codes: `400` malformed JSON · `403` phone does not match the booking · `404` not found
(or hold already used) · `409` seat taken, show overlap, already cancelled · `410` hold expired ·
`422` validation failed, too many seats, show started, cancellation closed · `500` unexpected.

## Project layout

```
docker-compose.yml        db + backend + frontend (+ backend-tests profile)
backend/
  cmd/server/main.go      Startup: config, DB connect with retry, migrate, seed, serve, shutdown
  internal/config/        Settings from environment variables, with defaults
  internal/database/      Connection pool, transactions, migration runner + SQL migrations
  internal/booking/       Business logic, one file per resource, plus tests
  internal/httpapi/       Routes, JSON in/out, CORS, logging, panic recovery
  internal/seed/          Demo theatres, layouts and shows
frontend/                 React app (see frontend/README.md)
```
