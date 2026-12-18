-- Separate seeker search settings from the host's flat pin.
-- Existing columns are left untouched so deployments remain non-destructive.
ALTER TABLE users ADD COLUMN seeker_city VARCHAR(100);
ALTER TABLE users ADD COLUMN seeker_latitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN seeker_longitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN seeker_radius_km INTEGER;
ALTER TABLE users ADD COLUMN seeker_location_configured BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE users ADD COLUMN host_city VARCHAR(100);
ALTER TABLE users ADD COLUMN host_latitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN host_longitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN host_location_configured BOOLEAN NOT NULL DEFAULT FALSE;

-- Preferences are the source of truth for mode, with the user mirror as a
-- fallback for accounts that have not saved preferences yet.
UPDATE users
SET seeker_city = location_city,
    seeker_latitude = latitude,
    seeker_longitude = longitude,
    seeker_radius_km = radius_km,
    seeker_location_configured = location_configured
WHERE COALESCE(
    (SELECT p.looking_for FROM preferences p WHERE p.user_id = users.id),
    looking_for
) = 'NEED_ROOM';

-- Hosts receive their existing flat location, but never a search radius.
UPDATE users
SET host_city = location_city,
    host_latitude = latitude,
    host_longitude = longitude,
    host_location_configured = location_configured
WHERE COALESCE(
    (SELECT p.looking_for FROM preferences p WHERE p.user_id = users.id),
    looking_for
) = 'HAVE_ROOM';
