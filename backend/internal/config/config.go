// Package config reads settings from environment variables. Every setting has a default that
// works for local development, so the server starts with no configuration at all.
package config

import (
	"os"
	"strings"
	"time"
)

type Config struct {
	// Port the HTTP server listens on.
	Port string
	// PostgreSQL connection string. The default matches the db service of docker-compose.yml
	// (published on host port 5433), so `go run ./cmd/server` works next to `docker compose up db`.
	DatabaseURL string
	// Browser origins allowed to call the API (CORS). "*" allows any origin.
	AllowedOrigins []string
	// How long to keep retrying the database connection on startup.
	DBConnectTimeout time.Duration
	// Whether to insert demo theatres and shows on startup.
	Seed bool
}

func Load() Config {
	return Config{
		Port:        env("PORT", "8080"),
		DatabaseURL: env("DATABASE_URL", "postgres://booking:booking@localhost:5433/booking?sslmode=disable"),
		AllowedOrigins: splitList(env("CORS_ALLOWED_ORIGINS",
			"http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000")),
		DBConnectTimeout: duration("DB_CONNECT_TIMEOUT", 60*time.Second),
		Seed:             env("SEED_DATA", "true") == "true",
	}
}

func env(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func duration(key string, fallback time.Duration) time.Duration {
	if d, err := time.ParseDuration(os.Getenv(key)); err == nil {
		return d
	}
	return fallback
}

func splitList(value string) []string {
	var items []string
	for _, item := range strings.Split(value, ",") {
		if item = strings.TrimSpace(item); item != "" {
			items = append(items, item)
		}
	}
	return items
}
