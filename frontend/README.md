# Reelseat frontend

Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + Motion. Book cinema seats and preview
the view from any seat in 3D, using each theatre's real screen size and format.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

By default the app talks to the **built-in mock API** (`/api/mock`), so it works with no backend.
To use the real backend, copy `.env.example` to `.env.local` and set:

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api
```

| Script                | What it does                         |
| --------------------- | ------------------------------------ |
| `npm run dev`         | Dev server with hot reload           |
| `npm run build`       | Production build (standalone output) |
| `npm run typecheck`   | Generate route types + `tsc`         |
| `npm run lint`        | ESLint                               |
| `npm run format`      | Prettier (4 spaces, no semicolons)   |

Docker: `docker build -t reelseat-frontend . && docker run -p 3000:3000 reelseat-frontend`
(pass `--build-arg NEXT_PUBLIC_API_BASE_URL=...` to point at the real backend).

## Pages

| URL                     | Page                                                        |
| ----------------------- | ----------------------------------------------------------- |
| `/`                     | Theatres, filter by city                                    |
| `/theatres/:id`         | Screen details, date strip, show times                      |
| `/shows/:id`            | Seat map + 3D "view from your seat"                         |
| `/checkout/:holdId`     | 5 minute hold countdown, name + phone, confirm              |
| `/bookings/:id`         | Ticket / confirmation, cancel with refund breakdown         |
| `/bookings?phone=`      | Look up bookings by phone (demo: `9876543210`)              |
| `/admin`                | Create shows, see occupancy per show                        |

## Folder structure

Code is grouped **by feature**; `app/` only holds thin route files.

```
src/
  app/                  Routes (page.tsx files) and the mock API route handlers
  components/
    icons/              One placeholder icon per file (replace with real SVGs)
    layout/             Navbar, Container, PageHeader, ThemeToggle
    ui/                 Button, Modal, Alert, Badge, fields (+ Formik versions), ...
  features/
    theatres/           Theatre list
    shows/              Theatre page: dates, show times, availability
    seat-map/           Seat selection page: map, legend, selection bar
    seat-view/          3D preview: viewing-angle maths (lib/) and three.js scene (scene/)
    screen/             Screen formats (IMAX, EPIQ, ScreenX, LED...) and their UI
    booking/            Checkout, ticket, cancellation
    my-bookings/        Phone lookup
    admin/              Create shows
  lib/                  API client, formatting, phone helpers, theme
  providers/            Theme, TanStack Query, toasts
  types/                API contract shared by the UI and the mock API
  mock-server/          In-memory backend used by /api/mock (see its README)
```

Each feature has an `api.ts` (requests + TanStack Query hooks) and `components/`.
All query keys live in `lib/api/query-keys.ts`.

## Conventions

- **Styling:** colours are tokens in `app/globals.css` (`bg-surface`, `text-content-muted`,
  `bg-accent`...). They switch automatically for dark mode. Do not hard-code hex colours.
- **Components:** content goes in `children`, styles via `variant` / `size` props, extra
  classes merged with `cn()`. Props types live next to the component.
- **Icons:** `import { SeatIcon } from '@/components/icons'`. To use a real icon, replace
  the shapes inside `<IconBase>` in that icon's file.
- **Errors:** every request goes through `apiRequest` and throws `ApiError` with a `code`.
  The UI switches on `code`, never on message text.
- **Next.js 16 Cache Components:** pages read `params` / search params inside
  `<Suspense>`; client components that fetch or read the clock sit under a Suspense boundary.

## API contract

Types: `src/types/*.ts`. Errors are always `{ "error": { "code", "message", "details" } }`.

| Method | Path                                | Success | Errors                                                        |
| ------ | ----------------------------------- | ------- | ------------------------------------------------------------- |
| GET    | `/theatres`                         | 200     |                                                               |
| GET    | `/theatres/:id`                     | 200     | 404                                                           |
| GET    | `/theatres/:id/shows`               | 200     | 404                                                           |
| GET    | `/shows/:id/seats`                  | 200     | 404                                                           |
| POST   | `/shows/:id/holds` `{seatIds}`      | 201     | 404, 409 `SEATS_UNAVAILABLE`, 422 `TOO_MANY_SEATS` / `SHOW_STARTED` / `VALIDATION_ERROR` |
| GET    | `/holds/:id`                        | 200     | 404, 410 `HOLD_EXPIRED`                                       |
| DELETE | `/holds/:id`                        | 204     |                                                               |
| POST   | `/bookings` + `Idempotency-Key`     | 201     | 404, 409, 410, 422                                            |
| GET    | `/bookings?phone=`                  | 200     | 422                                                           |
| GET    | `/bookings/:id`                     | 200     | 404                                                           |
| POST   | `/bookings/:id/cancel` `{phone}`    | 200     | 403 `PHONE_MISMATCH`, 404, 409 `ALREADY_CANCELLED`, 422 `CANCELLATION_CLOSED` |
| GET    | `/admin/shows?theatreId=`           | 200     |                                                               |
| POST   | `/admin/shows`                      | 201     | 409 `SHOW_OVERLAP`, 422 `VALIDATION_ERROR`                    |

Business rules (mirrored in `mock-server/rules.ts`): 5 minute holds, max 10 seats per
booking, cancellation until 20 minutes before the show, ₹25 per seat processing fee,
₹30 per seat for 3D glasses, 15 minute gap between shows on a screen.
