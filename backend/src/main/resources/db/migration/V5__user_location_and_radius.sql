-- Location and radius setup for seekers and hosts
ALTER TABLE users
    ADD COLUMN looking_for VARCHAR(32),
    ADD COLUMN location_city VARCHAR(100),
    ADD COLUMN latitude DOUBLE PRECISION,
    ADD COLUMN longitude DOUBLE PRECISION,
    ADD COLUMN radius_km INTEGER,
    ADD COLUMN location_configured BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_listings_status_lat_lng
    ON listings (status, lat, lng);
