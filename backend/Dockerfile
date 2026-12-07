# Multi-stage build: compile in a full Go image, run in a tiny image with just the binary.

# ── Stage 1: build ──────────────────────────────────────────────────────────────
FROM golang:1.25-alpine AS build
WORKDIR /src

# Download dependencies first, in their own layer, so code changes do not re-download them.
COPY go.mod go.sum ./
RUN go mod download

COPY . .
# CGO_ENABLED=0 gives a static binary that runs on any Linux without extra libraries.
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

# ── Stage 2: test (used by `docker compose --profile test run --rm backend-tests`) ──
FROM build AS test
CMD ["go", "test", "-count=1", "-v", "./..."]

# ── Stage 3: run ────────────────────────────────────────────────────────────────
FROM alpine:3.22 AS runner
# Run as a non-root user. (busybox wget, used by the compose healthcheck, is built in.)
RUN apk add --no-cache ca-certificates tzdata && adduser -D -H app
USER app
COPY --from=build /out/server /usr/local/bin/server
EXPOSE 8080
CMD ["server"]
