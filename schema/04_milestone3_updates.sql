BEGIN;

ALTER TABLE users
  ADD COLUMN full_name VARCHAR(100),
  ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE users
  ADD CONSTRAINT users_full_name_not_blank
  CHECK (full_name IS NULL OR LENGTH(TRIM(full_name)) > 0);

ALTER TABLE rentals
  ADD COLUMN distance_km NUMERIC(10,3) NOT NULL DEFAULT 0
    CHECK (distance_km >= 0),
  ADD COLUMN co2_saved_g NUMERIC(12,2) NOT NULL DEFAULT 0
    CHECK (co2_saved_g >= 0),
  ADD COLUMN calories_burned NUMERIC(12,2) NOT NULL DEFAULT 0
    CHECK (calories_burned >= 0);

COMMIT;