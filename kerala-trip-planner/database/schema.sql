CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trip_plans (
    id              BIGSERIAL PRIMARY KEY,
    trip_name       VARCHAR(120) NOT NULL,
    origin_city     VARCHAR(120) NOT NULL,
    start_date      DATE NOT NULL,
    trip_days       INTEGER NOT NULL CHECK (trip_days > 0),
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trip_participants (
    trip_id             BIGINT NOT NULL REFERENCES trip_plans(id) ON DELETE CASCADE,
    participant_order   INTEGER NOT NULL,
    participant_name    VARCHAR(80) NOT NULL,
    PRIMARY KEY (trip_id, participant_order)
);

CREATE TABLE IF NOT EXISTS trip_expenses (
    id              BIGSERIAL PRIMARY KEY,
    trip_id         BIGINT NOT NULL REFERENCES trip_plans(id) ON DELETE CASCADE,
    category        VARCHAR(24) NOT NULL,
    description     VARCHAR(160) NOT NULL,
    paid_by         VARCHAR(80) NOT NULL,
    amount          NUMERIC(19, 2) NOT NULL CHECK (amount > 0),
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trip_expenses_trip_created
    ON trip_expenses(trip_id, created_at DESC);
