# Mock API

A small backend that runs **inside the browser**. It follows the same contract
(`src/types/*`) and business rules the real backend will, so the whole UI can be used
and demoed before the Go backend exists.

- `lib/api/client.ts` sends requests here when `VITE_API_BASE_URL` is not set. Set it
  (e.g. `http://localhost:8080/api`) to use the real backend; this folder is then never
  downloaded.
- Requests and responses are real `Request` / `Response` objects with real status codes
  and the `{ "error": { code, message, details } }` error shape.
- Data is saved to `localStorage`, so it survives a refresh and is shared by all tabs.
  It is re-seeded each new day so there are always upcoming shows.
- Tabs take turns through the Web Locks API, so two tabs racing for the same seat get
  one success and one `SEATS_UNAVAILABLE`. This is a demo, not proof of the locking
  strategy: the real backend must do that with database transactions and constraints.

| File        | What it does                                              |
| ----------- | --------------------------------------------------------- |
| `router.ts` | The endpoint table, path matching and the request handler |
| `rules.ts`  | Business constants (hold time, max seats, fees)           |
| `seed/`     | Theatres, layouts and generated shows                     |
| `store.ts`  | The "database", saved to localStorage                     |
| `services/` | Business logic, one file per resource                     |
| `http.ts`   | Turns results and errors into JSON responses              |
