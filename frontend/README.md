# Reelseat frontend

React 19 + Vite + TypeScript, styled with Tailwind CSS v4 and animated with Motion.
Book cinema seats and preview the view from any seat in 3D, using each theatre's real
screen size and format (IMAX, EPIQ, Dolby Cinema, ScreenX...).

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

The app talks to the Go backend at `http://localhost:8080/api` (start it from the repository
root with `docker compose up db backend`). To work on the UI without a backend, use the
**built-in mock API**, which runs in the browser: copy `.env.example` to `.env.local` and set

```
VITE_USE_MOCK_API=true
```

| Script              | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Dev server with hot reload                 |
| `npm run build`     | Type check, then production build (`dist`) |
| `npm run preview`   | Serve the production build locally         |
| `npm run typecheck` | TypeScript only                            |
| `npm run lint`      | Oxlint                                     |
| `npm run format`    | Prettier (4 spaces, no semicolons)         |

Docker (nginx serving the static build, with SPA fallback):

```bash
docker build -t reelseat-frontend .
docker run -p 3000:80 reelseat-frontend
# Frontend-only demo: docker build --build-arg VITE_USE_MOCK_API=true ...
```

## Pages

| URL                 | Page                                                |
| ------------------- | --------------------------------------------------- |
| `/`                 | Theatres, filter by city                            |
| `/theatres/:id`     | Screen details, date strip, show times              |
| `/shows/:id`        | Seat map + 3D "view from your seat"                 |
| `/checkout/:holdId` | 5 minute hold countdown, name + phone, confirm      |
| `/bookings/:id`     | Ticket / confirmation, cancel with refund breakdown |
| `/bookings?phone=`  | Look up bookings by phone (demo: `9876543210`)      |
| `/admin`            | Create shows, see occupancy per show                |

All routes are listed in `src/router.tsx`. Each page's code is downloaded the first time
it is visited, and three.js only when the 3D view opens.

## Folder structure

Code is grouped **by feature**; `pages/` only holds thin files that read the URL.

```
src/
  main.tsx              Entry: fonts, styles, renders <App>
  App.tsx               Providers (theme, TanStack Query) + router + toaster
  router.tsx            Every URL and the page it shows
  layouts/              RootLayout: navbar + current page
  pages/                One file per route; reads params and renders a feature view
  components/
    icons/              One placeholder icon per file (replace with real SVGs)
    layout/             Navbar, Container, PageHeader, ThemeToggle, BackLink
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
  hooks/                useNow, usePageTitle, useRouteParam
  lib/                  API client, formatting, phone helpers, theme
  providers/            Theme and TanStack Query (+ the useTheme hook)
  types/                API contract shared by the UI and the mock API
  mock-server/          In-browser backend used when VITE_USE_MOCK_API=true (see its README)
```

Each feature has an `api.ts` (requests + TanStack Query hooks) and `components/`.
All query keys live in `lib/api/query-keys.ts`.

## Conventions

- **Styling:** colours are tokens in `src/index.css` (`bg-surface`, `text-content-muted`,
  `bg-accent`...). They switch automatically for dark mode. Do not hard-code hex colours.
- **Components:** content goes in `children`, styles via `variant` / `size` props, extra
  classes merged with `cn()`. Props types live next to the component. Shared class
  helpers live in `*-styles.ts` files so component files only export components.
- **Icons:** `import { SeatIcon } from '@/components/icons'`. To use a real icon, replace
  the shapes inside `<IconBase>` in that icon's file.
- **Toasts:** `import { toast } from 'sonner'`, then `toast.success(title, { description })`.
  Styling lives in `components/ui/Toaster.tsx`.
- **Errors:** every request goes through `apiRequest` and throws `ApiError` with a `code`.
  The UI switches on `code`, never on message text.
- **Imports:** always `@/...` (maps to `src/`), never long `../../` paths.

## API contract

Types: `src/types/*.ts`. Errors are always `{ "error": { "code", "message", "details" } }`.

| Method | Path                             | Success | Errors                                                                                   |
| ------ | -------------------------------- | ------- | ---------------------------------------------------------------------------------------- |
| GET    | `/theatres`                      | 200     |                                                                                          |
| GET    | `/theatres/:id`                  | 200     | 404                                                                                      |
| GET    | `/theatres/:id/shows`            | 200     | 404                                                                                      |
| GET    | `/shows/:id/seats`               | 200     | 404                                                                                      |
| POST   | `/shows/:id/holds` `{seatIds}`   | 201     | 404, 409 `SEATS_UNAVAILABLE`, 422 `TOO_MANY_SEATS` / `SHOW_STARTED` / `VALIDATION_ERROR` |
| GET    | `/holds/:id`                     | 200     | 404, 410 `HOLD_EXPIRED`                                                                  |
| DELETE | `/holds/:id`                     | 204     |                                                                                          |
| POST   | `/bookings` + `Idempotency-Key`  | 201     | 404, 409, 410, 422                                                                       |
| GET    | `/bookings?phone=`               | 200     | 422                                                                                      |
| GET    | `/bookings/:id`                  | 200     | 404                                                                                      |
| POST   | `/bookings/:id/cancel` `{phone}` | 200     | 403 `PHONE_MISMATCH`, 404, 409 `ALREADY_CANCELLED`, 422 `CANCELLATION_CLOSED`            |
| GET    | `/admin/shows?theatreId=`        | 200     |                                                                                          |
| POST   | `/admin/shows`                   | 201     | 409 `SHOW_OVERLAP`, 422 `VALIDATION_ERROR`                                               |

Business rules (mirrored in `mock-server/rules.ts`): 5 minute holds, max 10 seats per
booking, cancellation until 20 minutes before the show, ₹25 per seat processing fee,
₹30 per seat for 3D glasses, 15 minute gap between shows on a screen.
