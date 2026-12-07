-- Initial schema for the theatre seat booking system.
--
-- Shape of the data:
--   theatres 1─* seat_tiers 1─* seats              (the fixed hall: one screen per theatre)
--   theatres 1─* shows 1─* show_seats *─1 seats    (one row per seat per show = live seat state)
--   shows 1─* holds                                 (5 minute reservations during checkout)
--   shows 1─* bookings 1─* booking_seats            (confirmed bookings, kept after cancellation)
--
-- Money is stored as whole rupees in INTEGER columns. There is no real payment and no paise,
-- and integers never have floating point rounding errors.

-- btree_gist lets one exclusion constraint mix "=" on theatre_id with "&&" (overlaps) on a
-- time range. It ships with PostgreSQL and is a trusted extension.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ─────────────────────────────────────────────────────────────────────────────
-- Theatres and their single screen
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE theatres (
    id                   TEXT PRIMARY KEY,                -- readable slug, e.g. 'starlight-imax-kochi'
    name                 TEXT NOT NULL,
    city                 TEXT NOT NULL,
    address              TEXT NOT NULL,

    -- A theatre has exactly one screen, so its details live on the theatre row.
    screen_name          TEXT NOT NULL,
    screen_format        TEXT NOT NULL CHECK (screen_format IN
                             ('FLAT', 'SCOPE', 'IMAX', 'EPIQ', 'DOLBY_CINEMA', 'SCREENX', 'LED', 'FOUR_DX')),
    screen_width_m       DOUBLE PRECISION NOT NULL CHECK (screen_width_m > 0),
    screen_height_m      DOUBLE PRECISION NOT NULL CHECK (screen_height_m > 0),
    screen_bottom_edge_m DOUBLE PRECISION NOT NULL CHECK (screen_bottom_edge_m >= 0),
    screen_curve_depth_m DOUBLE PRECISION NOT NULL CHECK (screen_curve_depth_m >= 0),

    -- Hall measurements used only by the 3D "view from your seat" preview. They are never
    -- filtered or joined on, so a JSON document is simpler than six more columns.
    hall_geometry        JSONB NOT NULL,

    -- Width of the seat grid, including aisle columns.
    layout_columns       INTEGER NOT NULL CHECK (layout_columns > 0),

    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Price categories inside one theatre (Silver, Gold, Recliner...).
CREATE TABLE seat_tiers (
    theatre_id TEXT    NOT NULL REFERENCES theatres (id) ON DELETE CASCADE,
    id         TEXT    NOT NULL,                          -- e.g. 'gold', unique within the theatre
    name       TEXT    NOT NULL,
    price      INTEGER NOT NULL CHECK (price >= 0),
    PRIMARY KEY (theatre_id, id)
);

-- The fixed seat layout of a theatre's hall.
CREATE TABLE seats (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    theatre_id   TEXT     NOT NULL REFERENCES theatres (id) ON DELETE CASCADE,
    tier_id      TEXT     NOT NULL,
    label        TEXT     NOT NULL,                       -- what users see and send, e.g. 'H12'
    row_label    TEXT     NOT NULL,                       -- 'H'
    row_position SMALLINT NOT NULL CHECK (row_position >= 0), -- 0 = row nearest the screen
    seat_number  SMALLINT NOT NULL CHECK (seat_number > 0),
    grid_column  SMALLINT NOT NULL CHECK (grid_column >= 0), -- gaps between columns are aisles

    UNIQUE (theatre_id, label),
    UNIQUE (theatre_id, row_label, seat_number),
    -- Two seats cannot occupy the same spot in the grid.
    UNIQUE (theatre_id, row_position, grid_column),
    -- Composite foreign key: a seat's tier must belong to the SAME theatre.
    FOREIGN KEY (theatre_id, tier_id) REFERENCES seat_tiers (theatre_id, id)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Shows
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE shows (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    theatre_id       TEXT        NOT NULL REFERENCES theatres (id) ON DELETE CASCADE,
    movie_title      TEXT        NOT NULL CHECK (char_length(movie_title) BETWEEN 1 AND 100),
    language         TEXT        NOT NULL CHECK (char_length(language) BETWEEN 1 AND 40),
    certificate      TEXT        NOT NULL CHECK (certificate IN ('U', 'UA', 'UA 7+', 'UA 13+', 'UA 16+', 'A')),
    duration_minutes INTEGER     NOT NULL CHECK (duration_minutes BETWEEN 30 AND 300),
    projection       TEXT        NOT NULL CHECK (projection IN ('2D', '3D')),
    glasses_fee      INTEGER     NOT NULL DEFAULT 0 CHECK (glasses_fee >= 0), -- per seat, 3D only
    starts_at        TIMESTAMPTZ NOT NULL,
    ends_at          TIMESTAMPTZ NOT NULL,
    -- End of the cleaning gap after the show; the screen is busy until then. Stored rather
    -- than computed because an exclusion constraint only accepts immutable expressions, and
    -- "timestamptz + interval" is not immutable in PostgreSQL.
    screen_free_at   TIMESTAMPTZ NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),

    CHECK (ends_at > starts_at),
    CHECK (screen_free_at >= ends_at),
    CHECK (projection = '3D' OR glasses_fee = 0),

    -- The database itself refuses two shows whose busy time overlaps on the same screen,
    -- even if two admins create them at the same instant.
    CONSTRAINT shows_no_overlap EXCLUDE USING gist (
        theatre_id WITH =,
        tstzrange(starts_at, screen_free_at) WITH &&
    )
);

CREATE INDEX shows_theatre_starts_idx ON shows (theatre_id, starts_at);
CREATE INDEX shows_ends_at_idx ON shows (ends_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- Holds and bookings
-- ─────────────────────────────────────────────────────────────────────────────

-- A 5 minute reservation while the user fills in the checkout form. Rows are kept after
-- they expire so a late "Confirm" gets a clear "hold expired" (410) instead of "not found".
CREATE TABLE holds (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id    UUID        NOT NULL REFERENCES shows (id) ON DELETE CASCADE,
    status     TEXT        NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RELEASED', 'CONFIRMED')),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bookings (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference          TEXT        NOT NULL UNIQUE,      -- short code shown to the user, e.g. 'BK7F3K2'
    show_id            UUID        NOT NULL REFERENCES shows (id) ON DELETE CASCADE,
    -- The hold this booking came from. UNIQUE: one hold can become at most one booking.
    hold_id            UUID        UNIQUE REFERENCES holds (id) ON DELETE SET NULL,
    customer_name      TEXT        NOT NULL CHECK (char_length(customer_name) BETWEEN 2 AND 60),
    phone              TEXT        NOT NULL CHECK (phone ~ '^[0-9]{10}$'), -- normalised, 10 digits
    status             TEXT        NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CANCELLED')),

    -- Prices are copied at booking time, so a later price change never alters an old booking.
    tickets_amount     INTEGER     NOT NULL CHECK (tickets_amount >= 0),
    glasses_fee_amount INTEGER     NOT NULL CHECK (glasses_fee_amount >= 0),
    total_amount       INTEGER     NOT NULL,

    -- Filled in when the booking is cancelled.
    refund_amount      INTEGER     CHECK (refund_amount >= 0),
    processing_fee     INTEGER     CHECK (processing_fee >= 0),

    -- Sent by the client with "Confirm". A retried or double clicked request with the same
    -- key returns the original booking instead of creating a second one.
    idempotency_key    TEXT        UNIQUE CHECK (char_length(idempotency_key) BETWEEN 1 AND 100),

    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at       TIMESTAMPTZ,

    CHECK (total_amount = tickets_amount + glasses_fee_amount),
    -- A cancelled booking always has its cancellation details, and a confirmed one never does.
    CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL)),
    CHECK ((status = 'CANCELLED') = (refund_amount IS NOT NULL AND processing_fee IS NOT NULL)),
    CHECK (refund_amount IS NULL OR refund_amount + processing_fee = total_amount)
);

-- "My bookings" looks bookings up by phone number.
CREATE INDEX bookings_phone_idx ON bookings (phone);
CREATE INDEX bookings_show_idx ON bookings (show_id);

-- Which seats a booking contains, with the price paid for each. This is the permanent record:
-- it stays after a cancellation so the cancelled booking can still show its seats.
CREATE TABLE booking_seats (
    booking_id UUID    NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    seat_id    BIGINT  NOT NULL REFERENCES seats (id),
    tier_name  TEXT    NOT NULL,
    price      INTEGER NOT NULL CHECK (price >= 0),
    PRIMARY KEY (booking_id, seat_id)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Live seat state: the heart of concurrency control
-- ─────────────────────────────────────────────────────────────────────────────

-- One row per seat per show, created together with the show. A seat is
--   BOOKED    when booking_id is set,
--   HELD      when held_until is in the future,
--   AVAILABLE otherwise (an expired hold counts as available: this is how holds release
--             "automatically" without any background job).
--
-- Because each (show, seat) is exactly one row, double booking is impossible by construction:
-- a single column cannot point at two bookings. Claiming seats locks these rows
-- (SELECT ... FOR UPDATE), so two users racing for one seat are processed one after the other.
CREATE TABLE show_seats (
    show_id    UUID   NOT NULL REFERENCES shows (id) ON DELETE CASCADE,
    seat_id    BIGINT NOT NULL REFERENCES seats (id),
    hold_id    UUID   REFERENCES holds (id),
    -- Copy of the hold's expiry, kept on this row so "is this seat free?" can be answered from
    -- the locked row alone, without looking at another table.
    held_until TIMESTAMPTZ,
    booking_id UUID   REFERENCES bookings (id) ON DELETE SET NULL,

    PRIMARY KEY (show_id, seat_id),
    CHECK ((hold_id IS NULL) = (held_until IS NULL)),
    -- A seat is either held or booked, never both.
    CHECK (hold_id IS NULL OR booking_id IS NULL)
);

-- Find a hold's or a booking's seats quickly. Partial indexes skip the many NULL rows.
CREATE INDEX show_seats_hold_idx ON show_seats (hold_id) WHERE hold_id IS NOT NULL;
CREATE INDEX show_seats_booking_idx ON show_seats (booking_id) WHERE booking_id IS NOT NULL;
