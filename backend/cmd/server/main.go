// Command server runs the theatre booking REST API.
//
// On startup it: reads config → connects to PostgreSQL (retrying until it is ready) →
// applies migrations → seeds demo data → serves HTTP. On Ctrl+C or `docker stop` it stops
// accepting new requests and lets in-flight ones finish before exiting.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"moviebooking/internal/booking"
	"moviebooking/internal/config"
	"moviebooking/internal/database"
	"moviebooking/internal/httpapi"
	"moviebooking/internal/seed"
)

func main() {
	slog.SetDefault(slog.New(slog.NewTextHandler(os.Stdout, nil)))
	if err := run(); err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	cfg := config.Load()

	// ctx is cancelled when the process is asked to stop (Ctrl+C, docker stop).
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := database.Connect(ctx, cfg.DatabaseURL, cfg.DBConnectTimeout)
	if err != nil {
		return err
	}
	defer pool.Close()
	slog.Info("connected to database")

	if err := database.Migrate(ctx, pool); err != nil {
		return err
	}
	if cfg.Seed {
		if err := seed.Run(ctx, pool, time.Now()); err != nil {
			return err
		}
		go seed.RunPeriodically(ctx, pool, time.Hour)
	}

	service := booking.New(pool, time.Now)
	server := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           httpapi.NewRouter(service, pool, cfg.AllowedOrigins),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	serverErr := make(chan error, 1)
	go func() {
		slog.Info("listening", "addr", "http://localhost:"+cfg.Port)
		serverErr <- server.ListenAndServe()
	}()

	select {
	case err := <-serverErr:
		return err
	case <-ctx.Done():
	}

	slog.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(shutdownCtx); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
