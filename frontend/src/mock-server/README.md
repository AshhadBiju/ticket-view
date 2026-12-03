# Mock API

A small in-memory backend served by Next.js route handlers under `src/app/api/mock/*`.
It follows the same contract (`src/types/*`) and business rules the real backend will,
so the whole UI can be used and demoed before the Go backend exists.

- Data lives in memory and is re-seeded when the dev server restarts.
- Switch to the real backend with `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api`.
- Not production code: there is no real concurrency here (Node runs one request at a
  time), so it cannot prove the locking strategy. The real backend must do that with
  database transactions and constraints.

| File        | What it does                                    |
| ----------- | ----------------------------------------------- |
| `rules.ts`  | Business constants (hold time, max seats, fees) |
| `seed/`     | Theatres, layouts and generated shows           |
| `store.ts`  | The in-memory "database"                        |
| `services/` | Business logic, one file per resource           |
| `http.ts`   | Turns results and errors into JSON responses    |
